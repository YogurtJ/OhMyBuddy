(() => {
    const t = globalThis.PiI18n?.t || (text => text);
    const labels = new Map([['progress', '任务进度'], ['result', '任务结果'], ['attention', '需要关注'], ['receipt', '请求回执']]);
    const routes = new Map([['prompt', '发送到主线程'], ['steer', '引导当前任务'], ['follow_up', '排入后续队列'], ['status', '查询进度'], ['stop', '停止当前任务']]);
    const outcomes = new Map([['accepted', '已接收'], ['queued', '已排队'], ['status', '已查询'], ['handled', '扩展已处理'], ['stopped', '已确认停止'], ['busy', '线程忙碌'], ['attention', '等待确认'], ['rejected', '已拒绝'], ['uncertain', '结果待核对']]);
    const previews = new Map([['partial', '正在转写'], ['waiting', '正在等待语音转录…'], ['final', '核对完整发言'], ['pending', '等待线程回执']]);
    const stages = new Map([['queued', '等待播报'], ['first_frame', '已收到语音'], ['play_scheduled', '本段已排播'], ['play_ended', '本段已播完'], ['play_interrupted', '本段已打断'], ['play_budget', '本段播放已截短']]);
    const validId = id => typeof id === 'string' && id.length > 0 && id.length <= 256;

    // A bounded view of one bound call. Only operation.turnId can settle an input card.
    class PiVoiceCallActivity {
        constructor({ node, replay, next, reviewThread }) {
            this.node = node;
            this.replay = replay;
            this.next = next;
            this.reviewThread = reviewThread;
            this.log = node('div', 'pi-rtv-transcript pi-rtv-agent-log');
            this.log.setAttribute('role', 'log');
            this.log.setAttribute('aria-live', 'off'); // Interim captions can change on every recognition packet.
            this.log.setAttribute('aria-label', t('当前线程的通话动态'));
            this.empty = node('p', 'pi-rtv-empty', t('通话期间，这里会显示当前线程的进度、结果、提醒和回执。'));
            this.clear();
        }
        clear() {
            this.rows = [];
            this.byTurn = new Map();
            this.byAnswer = new Map();
            this.last = this.latestAnswer = null;
            this.answerRevision = 0;
            this.empty.hidden = false;
            this.log.replaceChildren(this.empty);
        }
        remove(row) {
            if (row.turnId) this.byTurn.delete(row.turnId);
            if (row.answerRevision) this.byAnswer.delete(row.answerRevision);
            if (this.latestAnswer === row) this.latestAnswer = null;
            this.rows.splice(this.rows.indexOf(row), 1);
            row.card.remove();
            if (this.last === row) this.last = this.rows.at(-1);
            this.empty.hidden = this.rows.length > 0;
        }
        create(turnId) {
            if (this.rows.length >= 40) this.remove(this.rows[0]);
            const card = this.node('article', 'pi-rtv-turn ' + (turnId ? 'is-user' : 'is-assistant'));
            const heading = this.node('strong', 'pi-rtv-turn-head');
            const body = this.node('div', 'pi-rtv-turn-body');
            const row = { card, heading, body, turnId };
            card.append(heading, body);
            this.empty.hidden = true;
            this.rows.push(row);
            if (turnId) this.byTurn.set(turnId, row);
            this.log.append(card);
            return row;
        }
        paint(row, heading, body, compact) {
            row.heading.textContent = heading;
            row.body.textContent = body;
            row.summary = heading + '　' + compact.slice(0, 160);
            this.last = row;
        }
        follow() { return this.log.scrollHeight - this.log.scrollTop - this.log.clientHeight < 60; }
        get currentInput() { return this.rows.findLast(row => row.turnId && !row.settled); }
        input({ turnId, stage, text = '' }) {
            if (!validId(turnId)) return;
            let row = this.byTurn.get(turnId);
            if (row?.settled) return;
            if (stage === 'clear') {
                if (row) this.remove(row);
                return;
            }
            if (!previews.has(stage) || typeof text !== 'string' || (!text && stage !== 'waiting') || text.length > 480) return;
            const follow = this.follow();
            row ||= this.create(turnId);
            row.stage = stage;
            row.card.dataset.kind = 'preview';
            this.paint(row, t(previews.get(stage)), text, text);
            if (follow) this.log.scrollTop = this.log.scrollHeight;
        }
        clearPreviews() {
            for (const row of [...this.rows]) if (row.turnId && !row.settled) this.remove(row);
        }
        cursor(row, cursor) {
            if (!row || !Number.isSafeInteger(cursor?.index) || !Number.isSafeInteger(cursor?.total)
                || cursor.index < 0 || cursor.total < cursor.index || cursor.total > (this.continuous ? 1024 : 24)) return;
            row.cursor = { index: cursor.index, total: cursor.total };
            if (this.continuous && cursor.total) row.position.textContent = t('第 {0}/{1} 段', cursor.index + 1, cursor.total + 1);
            else row.position.textContent = cursor.total ? (cursor.index ? t('细节 {0}/{1}', cursor.index, cursor.total) : t('摘要 · {0} 段细节', cursor.total)) : '';
        }
        syncNext(active, pending) {
            const row = this.latestAnswer;
            if (!row?.nextButton) return;
            row.nextButton.hidden = !row.cursor || row.cursor.index >= row.cursor.total;
            row.nextButton.disabled = !active || Boolean(pending);
        }
        event(event) {
            if (event?.type === 'reading') {
                if (event.answerRevision === this.latestAnswer?.answerRevision) {
                    this.cursor(this.latestAnswer, event.cursor);
                    if (this.continuous && typeof event.text === 'string') this.latestAnswer.body.textContent = event.text.slice(0, 1000);
                }
                return;
            }
            if (!labels.has(event?.type) || typeof event.text !== 'string' || !event.text.trim()) return;
            const versionedResult = event.type === 'result' && Number.isSafeInteger(event.answerRevision) && event.answerRevision > 0;
            if (versionedResult && event.answerRevision <= this.answerRevision) return;
            const op = event.type === 'receipt' && event.operation;
            const matched = op && validId(op.turnId) && outcomes.has(op.status) && typeof op.inputText === 'string' && op.inputText.length <= 8000;
            let row = matched && this.byTurn.get(op.turnId);
            if (row?.settled) return;
            const follow = this.follow();
            row ||= this.create(matched ? op.turnId : null);
            row.settled = true;
            row.card.dataset.kind = matched ? op.status : event.type;
            const message = matched ? t(event.text.slice(0, 4000)) : event.text.slice(0, 4000);
            if (matched) {
                const route = routes.get(op.route) || (op.action === 'submit' ? '发送到主线程' : routes.get(op.action));
                const heading = [route && t(route), t(outcomes.get(op.status))].filter(Boolean).join(' · ');
                const explain = op.route === 'status' || ['rejected', 'uncertain', 'busy', 'attention'].includes(op.status);
                this.paint(row, heading, op.inputText, explain ? message : op.inputText);
                const summary = op.status === 'accepted' && op.route === 'prompt' ? '收到你的话了'
                    : op.status === 'queued' && op.route === 'steer' ? '当前任务补充已排队'
                    : op.status === 'queued' && op.route === 'follow_up' ? '已排到本轮之后' : null;
                if (summary) row.summary = t(summary) + '　' + op.inputText.slice(0, 160);
                row.card.append(this.node('small', '', message));
                if (op.status === 'uncertain') {
                    const button = this.node('button', '', t('查看原线程'));
                    button.type = 'button'; button.addEventListener('click', this.reviewThread);
                    row.card.append(button);
                }
            } else {
                this.paint(row, t(labels.get(event.type)), message, message);
            }
            if (versionedResult) {
                this.answerRevision = event.answerRevision;
                if (this.latestAnswer) {
                    this.latestAnswer.button.disabled = true;
                    this.latestAnswer.nextButton.disabled = true;
                }
                row.answerRevision = event.answerRevision;
                row.playback = this.node('small', 'pi-rtv-playback');
                row.button = this.node('button', '', t('重听结果'));
                row.button.type = 'button';
                row.button.addEventListener('click', () => this.replay(row.answerRevision, row.button));
                row.position = this.node('small', 'pi-rtv-position');
                row.nextButton = this.node('button', '', this.continuous ? t('跳到下一段') : t('读下一段'));
                row.nextButton.hidden = true; row.nextButton.type = 'button';
                row.nextButton.addEventListener('click', () => this.next(row));
                this.cursor(row, event.cursor);
                const actions = this.node('div', 'pi-rtv-read-actions');
                actions.append(row.button, row.nextButton);
                row.card.append(row.position, row.playback, actions);
                this.latestAnswer = row;
                this.byAnswer.set(row.answerRevision, row);
            }
            if (follow) this.log.scrollTop = this.log.scrollHeight;
        }
        endCall() {
            this.clearPreviews();
            for (const row of this.byAnswer.values()) {
                if (row.passageId && !row.ended) this.playback(row.answerRevision, row.passageId, 'ended', 'call_closed');
            }
        }
        playback(revision, passageId, stage, reason) {
            const row = this.byAnswer.get(revision);
            if (!row || !Number.isSafeInteger(passageId) || passageId < 1) return;
            if (stage === 'queued') {
                if (row.passageId >= passageId) return;
                row.passageId = passageId;
                row.ended = false;
            }
            if (passageId !== row.passageId || row.ended) return;
            let label = stages.get(stage);
            if (stage === 'ended') {
                label = reason === 'no_device_voice' ? '本机朗读暂不可用，可在这里阅读本段。' : reason === 'interrupted' ? '本段已打断' : ['quiet', 'superseded', 'call_closed'].includes(reason) ? '本次播报已结束' : '本段播报未完成';
            }
            if (!label) return;
            row.ended = ['play_ended', 'play_interrupted', 'play_budget', 'ended'].includes(stage);
            row.playback.textContent = t(label);
            if (this.last === row) row.summary = t(label) + '　' + row.body.textContent.slice(0, 160);
        }
    }
    window.PiVoiceCallActivity = PiVoiceCallActivity;
})();
