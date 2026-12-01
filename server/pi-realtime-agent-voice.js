'use strict';

const { randomUUID } = require('node:crypto');

const { wrapPrompt } = require('./pi-realtime-voice-prompt');
const { VoiceAnswer } = require('./pi-realtime-voice-answer');
const { playbackAction } = require('./pi-realtime-voice-commands');
const ACTIONS = new Set(['submit', 'steer', 'follow_up', 'status', 'stop', 'repeat', 'next_passage']);
const ended = () => new Error('语音与原线程的连接已失效，请重新发起通话');
const validId = id => typeof id === 'string' && id.length > 0 && id.length <= 256;
const validOwner = (a, b) => a && b && a.kind === b.kind && a.tag === b.tag && a.idHash === b.idHash;
const isStopRequest = text => /^(?:(?:请|帮我)?(?:停止|取消|中止|终止)(?:当前|正在运行的|这个|这项|本次)?(?:agent\s*)?(?:任务|工作|执行)|(?:please\s+)?(?:stop|cancel|abort)\s+(?:the\s+|this\s+|current\s+)*(?:agent\s+)?(?:task|job|run))[。！.!\s]*$/i.test(text.trim());

// A call observes a single already-open worker. Neither voice-provider calls nor
// presentation events can select a different worker or append directly to history.
class AgentVoiceCall {
    constructor(worker, { current, enter, notify, revoked, continuousReading }) {
        Object.assign(this, { worker, current, enter, notify, revoked, continuousReading });
        this.listeners = new Set();
        this.inputs = new Map();
        this.seen = new Set();
        this.generation = 0;
        this.runNumber = 0;
        this.runInputs = worker.activity.running ? 1 : 0;
        this.answerRevision = 0;
        this.readOperations = new Map();
        this.unsubscribe = worker.subscribe(event => this.onEvent(event));
    }
    check() {
        if (this.closed || !this.current()) throw ended();
    }
    beginTurn(turnId, { conversational = false } = {}) {
        this.check();
        if (!validId(turnId) || this.inputs.has(turnId) || this.seen.has(turnId)) return;
        if (this.inputs.size >= 128) this.inputs.delete(this.inputs.keys().next().value);
        const w = this.worker;
        const starting = !w.activity.running && (w.promptPending || [...w.runStartupCalls].some(id => !this.settled?.calls.has(id)));
        this.inputs.set(turnId, { generation: this.generation, running: w.activity.running, runNumber: this.runNumber,
            runInputs: this.runInputs, starting: Boolean(starting), conversational,
            answerRevision: this.answerRevision, readIndex: this.lastAnswer?.index });
    }
    subscribe(fn) {
        this.check();
        this.listeners.add(fn);
        return () => this.listeners.delete(fn);
    }
    send(type, text, answerRevision, speak = true) {
        if (this.closed || !this.current()) return;
        const event = { type, text, ...(answerRevision ? { answerRevision } : {}) };
        this.notify(type === 'result' && this.lastAnswer ? { ...event, cursor: this.lastAnswer.cursor() } : event);
        if (speak && type !== 'receipt') for (const fn of this.listeners) fn(event);
    }
    notice(text = '语音未配对到完整原文，请重新说明。') {
        // Local explanation only; feeding this back to the playout observer could loop on a speech error.
        this.send('receipt', text);
    }
    receipt(status, message, operation) {
        if (!this.closed && this.current()) {
            this.notify({ type: 'receipt', text: message, ...(operation ? { operation: { ...operation, status } } : {}) });
        }
        return { status, message };
    }
    cursorChanged() {
        const cursor = this.lastAnswer.cursor();
        this.notify({ type: 'reading', answerRevision: this.answerRevision, cursor, ...(this.continuousReading ? { text: this.lastAnswer.current() } : {}) });
        return cursor;
    }
    nextFromCard({ answerRevision, expectedIndex, operationId }) {
        this.check();
        if (answerRevision !== this.answerRevision || !this.lastAnswer || !Number.isSafeInteger(expectedIndex)
            || typeof operationId !== 'string' || !/^[\w-]{1,80}$/.test(operationId)) throw new Error('结果已更新，请选择当前结果。');
        const previous = this.readOperations.get(operationId);
        if (previous === expectedIndex) return { duplicate: true, cursor: this.lastAnswer.cursor() };
        if (previous !== undefined || this.lastAnswer.index + 1 !== expectedIndex || expectedIndex >= this.lastAnswer.details.length)
            throw new Error('朗读位置已变化，请查看结果卡。');
        this.readOperations.set(operationId, expectedIndex);
        const text = this.lastAnswer.next();
        return { text, cursor: this.cursorChanged() };
    }
    status() {
        const w = this.worker;
        if (w.pendingUi.size) return '当前线程正在等待你在聊天中回答或确认。';
        if (w.controlPending) return '正在核对停止或队列操作。';
        if (w.promptAdmissionUncertain || w.controlUncertain) return '上次操作的结果待核对，请查看原线程。';
        if (w.shell.busy) return '当前线程的 Shell 正在运行。';
        const phase = w.activity.snapshot().phase;
        if (phase === 'compacting') return '当前线程正在压缩上下文。';
        if (phase === 'retrying') return 'Agent 正在重试。';
        if (w.retainsBackgroundWork()) return '当前线程还有后台子 Agent 工作或完成通知待处理。';
        if (w.activity.running) {
            const step = w.progress?.plan?.find(item => item.status === 'in_progress')?.step;
            return step ? `Agent 的计划显示当前步骤为“${step.slice(0, 180)}”。` : phase === 'tool' ? 'Agent 正在执行工具。' : 'Agent 正在处理当前任务。';
        }
        if (w.promptPending || w.runStartupCalls.size) return 'Agent 正在接收任务。';
        if (phase === 'error') return '最近一轮遇到错误，请查看原线程。';
        if (phase === 'stopped') return '最近一轮已停止。';
        return this.lastAnswer ? `当前回合已结束。上次结果：${this.lastAnswer.intro}` : '当前线程空闲。';
    }
    acceptsTarget(turn, action) {
        if (!turn) return false;
        const running = this.worker.activity.running;
        if (turn.generation === this.generation && turn.running === running) {
            return running || (action !== 'stop' && action !== 'steer');
        }
        // A conversation can cross the start or normal end of the observed run.
        // A subsequent user input, replacement run, or a task-bound control cannot.
        if (!turn.conversational || action !== 'submit' || (!running && this.settled?.generation !== this.generation)) return false;
        if (turn.running) return this.runNumber === turn.runNumber && this.runInputs <= Math.max(1, turn.runInputs);
        return turn.starting && this.runNumber === turn.runNumber + 1 && this.runInputs <= 1;
    }
    async dispatch({ action, text, turnId }) {
        this.check();
        if (!ACTIONS.has(action) || !validId(turnId) || typeof text !== 'string' || !text.trim() || text.length > 8000)
            return this.receipt('rejected', '缺少可核对的语音原文。');
        if (this.seen.has(turnId)) return { status: 'duplicate', message: '这句话已处理，请在原线程核对回执。' };
        let route = null;
        const receipt = (status, message) => this.receipt(status, message, { action, turnId, inputText: text, route });
        if (this.seen.size >= 512) return receipt('rejected', '通话指令数量已达上限，请重新连接。');
        this.seen.add(turnId);
        const atStart = this.inputs.get(turnId);
        this.inputs.delete(turnId);
        // A literal stop request has the same meaning even when the voice model chose submit.
        if (isStopRequest(text)) action = 'stop';
        const local = playbackAction(text);
        if (local === 'quiet' || local === 'choose_playback') return this.receipt('status', '这是一条播放指令。');
        if (local) action = local;
        if (action === 'status') {
            route = 'status';
            const message = this.status();
            const spoken = message.startsWith('当前回合已结束。上次结果：') ? '刚做完。' + this.lastAnswer.intro
                : message === '当前线程空闲。' ? '我在听。'
                : message === 'Agent 正在执行工具。' ? '我在查，等有结果就告诉你。'
                : message === 'Agent 正在处理当前任务。' ? '我还在做这件事。' : message;
            return { ...receipt('status', message), spoken };
        }
        if (action === 'repeat' || action === 'next_passage') {
            if (!this.lastAnswer) return this.receipt('status', '我还没有可以重读的回答。');
            if (atStart?.answerRevision !== this.answerRevision) return this.receipt('status', '刚收到一条新的结果，请听完再选择。');
            if (atStart.readIndex !== this.lastAnswer.index) return this.receipt('status', '刚换了一段，我们从这里继续。');
            const message = action === 'next_passage' ? this.lastAnswer.next() : this.lastAnswer.current();
            if (action === 'next_passage') this.cursorChanged();
            return { status: 'reading', message, answerRevision: this.answerRevision };
        }
        const w = this.worker;
        const running = w.activity.running;
        const target = this.generation;
        const conversational = atStart?.conversational && action === 'submit';
        if (!this.acceptsTarget(atStart, action)) return receipt('rejected', '说话时的任务已变化或没有正在运行的任务，请重新说明。');
        if (action === 'stop' && !isStopRequest(text)) return receipt('rejected', '要停止线程里的工作，请明确说“停止当前任务”，也可以使用聊天里的停止按钮。');
        if (w.pendingUi.size && action !== 'stop') return receipt('attention', '请在原聊天中处理当前的提问或确认。');
        const finishing = conversational && !running && this.settled?.generation === target && w.runStartupCalls.size > 0
            && [...w.runStartupCalls].every(id => this.settled.calls.has(id));
        if (this.sending || w.promptPending || !running && w.runStartupCalls.size && !finishing || w.controlPending || w.promptAdmissionUncertain || w.controlUncertain || w.navigation.busy || w.operation || w.shell.busy || w.activity.compacting || w.compactPending || w.modelChangesPending || w.modelChangeUncertain)
            return receipt('busy', '当前线程正在处理另一项操作，请在聊天中查看状态。');
        if (/^\s*[!\/]/.test(text) || /<pivane_(?:attachment|document)\b/i.test(text) || /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(text))
            return receipt('rejected', '语音只能提交自然语言请求，命令请使用主输入框。');
        const leave = this.enter();
        this.sending = true;
        const delivery = running ? action === 'follow_up' ? 'follow_up' : 'steer' : 'prompt';
        // A queue-intended native prompt makes a single decision if the spoken-to
        // run settles between the gateway check and Pi's actual RPC preflight.
        const flexiblePrompt = conversational && running;
        if (flexiblePrompt) this.supersededSpeech = { run: this.runNumber, inputs: Math.max(1, this.runInputs) };
        let sent = false;
        try {
            if (finishing && !(await this.waitForRunRelease(target))) return receipt('busy', '当前线程正在处理另一项操作，请在聊天中查看状态。');
            const beforeSend = () => {
                this.check();
                if (!this.acceptsTarget(atStart, action) || (!flexiblePrompt && target !== this.generation) || w.operation || w.navigation.busy
                    || w.pendingUi.size || w.controlUncertain || w.controlPending || w.promptAdmissionUncertain
                    || w.activity.compacting || w.compactPending || w.shell.busy || w.modelChangesPending || w.modelChangeUncertain
                    || w.promptPending > 1 || (!w.activity.running && [...w.runStartupCalls].some(id => !this.settled?.calls.has(id)))) throw ended();
                route = flexiblePrompt && !w.activity.running ? 'prompt' : delivery;
                sent = true;
            };
            if (action === 'stop') {
                await w.recoverQueue(true, () => { this.check(); if (target !== this.generation || !w.activity.running) throw ended(); route = 'stop'; sent = true; });
                return receipt('stopped', '当前线程的停止请求已获确认。已执行的操作不会回滚。');
            }
            const message = delivery === 'prompt' && w.managed && w.navigationToken ? wrapPrompt(text, w.navigationToken) : text;
            const result = flexiblePrompt
                ? await w.request('prompt', { message, streamingBehavior: 'steer' }, undefined, undefined, beforeSend)
                : await w.request(delivery, { message }, undefined, undefined, beforeSend);
            if (result?.disposition === 'handled') return receipt('handled', '输入已由线程扩展处理，请以原聊天中的结果为准。');
            if (flexiblePrompt && result?.disposition === 'started') route = 'prompt';
            if (flexiblePrompt && result?.disposition === 'queued') route = 'steer';
            return route === 'prompt' ? receipt('accepted', '好，我来看看。') : receipt('queued', route === 'steer' ? '记下了，会把这个要求补进当前任务。' : '好，做完手上这件事就接着处理。');
        } catch (error) {
            const uncertain = sent && error.code !== 'RPC_REJECTED' || error.code === 'RPC_TIMEOUT' || action === 'stop' && sent;
            return uncertain ? receipt('uncertain', '未取得确定的操作回执，请在原线程核对。')
                : receipt('rejected', '当前线程未能接纳这项操作，请查看聊天中的状态。');
        } finally { this.sending = false; leave(); }
    }
    // agent_settled precedes the end of the original native prompt call.
    // Wait only for that known call to unwind. Timeouts never authorize a write.
    waitForRunRelease(generation) {
        const w = this.worker;
        return new Promise(resolve => {
            const finish = () => {
                clearTimeout(timer);
                w.off('run-startup-finished', check);
                this.endRunWait = null;
                resolve(!this.closed && this.generation === generation && !w.runStartupCalls.size);
            };
            const check = () => {
                if (this.closed || this.generation !== generation || !w.runStartupCalls.size) finish();
            };
            const timer = setTimeout(finish, 3000);
            this.endRunWait = finish;
            w.on('run-startup-finished', check);
            check();
        });
    }
    onEvent(event) {
        if (this.closed) return;
        if (['gateway_navigation', 'gateway_context_changed', 'gateway_reconnect', 'gateway_runtime_ended'].includes(event.type)) { this.revoked(); return; }
        const newInput = event.type === 'message_start' && event.message?.role === 'user';
        if (event.type === 'agent_start') {
            this.runNumber++;
            this.runInputs = 0;
        }
        if (newInput) this.runInputs++;
        if (event.type === 'agent_start' || event.type === 'agent_settled' || newInput) {
            this.generation++;
            this.settled = null;
            this.endRunWait?.();
        }
        if (event.type === 'agent_start' || newInput) {
            this.pendingAnswer = null;
            clearTimeout(this.statusTimer);
            this.statusTimer = setTimeout(() => {
                if (!this.closed && this.current() && this.worker.activity.running) this.send('progress', this.status());
            }, 15000);
            this.statusTimer.unref?.();
        }
        if (event.type === 'message_end' && event.message?.role === 'assistant') {
            this.pendingAnswer = ['stop', 'length'].includes(event.message.stopReason) ? VoiceAnswer.from(event.message, this.continuousReading) : null;
        } else if (event.type === 'extension_ui_request' && ['confirm', 'input', 'select', 'editor'].includes(event.method)) {
            this.send('attention', 'Agent 需要你在原聊天中回答或确认。');
        } else if (event.type === 'gateway_progress' && this.worker.activity.running) {
            // Only announce a changed step to the UI. Status is available to speech on request.
            const step = event.progress?.plan?.find(item => item.status === 'in_progress')?.step;
            if (step && step !== this.lastStep && this.current()) this.notify({ type: 'progress', text: step.slice(0, 180) });
            this.lastStep = step;
        } else if (event.type === 'agent_settled') {
            clearTimeout(this.statusTimer);
            const outcome = this.worker.activity.snapshot().phase;
            if (!event.aborted && outcome === 'idle') this.settled = { generation: this.generation, calls: new Set(this.worker.runStartupCalls) };
            if (event.aborted || outcome === 'stopped') this.send('attention', '当前回合已停止。');
            else if (outcome === 'error') this.send('attention', '当前回合遇到错误，请查看原聊天。');
            else if (this.pendingAnswer) {
                this.lastAnswer = this.pendingAnswer;
                this.readOperations.clear();
                const superseded = this.supersededSpeech?.run === this.runNumber && this.runInputs <= this.supersededSpeech.inputs;
                this.send('result', this.lastAnswer.current(), ++this.answerRevision, !superseded);
            }
            this.pendingAnswer = null; this.lastStep = null;
        }
    }
    close() {
        this.closed = true;
        this.endRunWait?.();
        this.lastAnswer = this.pendingAnswer = null;
        clearTimeout(this.statusTimer);
        this.unsubscribe(); this.listeners.clear(); this.inputs.clear(); this.seen.clear();
    }
}

class AgentVoiceBindings {
    constructor({ ticketMs = 30000 } = {}) {
        this.ticketMs = ticketMs;
        this.tickets = new Map(); this.parents = new Map(); this.workers = new Map();
    }
    prepare(parent, worker, valid) {
        if (!worker?.sessionPath || worker.noSession || !valid()) throw ended();
        const existing = this.workers.get(worker);
        if (existing && (existing.parent !== parent || existing.bridge)) throw new Error('该线程已有 Agent 通话或正在连接');
        this.release(parent);
        const ticket = randomUUID();
        const record = { ticket, parent, worker, valid, navigationRevision: worker.navigation.revision };
        record.unsubscribe = worker.subscribe(event => {
            if (['gateway_navigation', 'gateway_context_changed', 'gateway_runtime_ended', 'gateway_reconnect'].includes(event.type)) this.release(parent);
        });
        record.timer = setTimeout(() => this.release(parent), this.ticketMs); record.timer.unref?.();
        this.tickets.set(ticket, record); this.parents.set(parent, record); this.workers.set(worker, record);
        return { ticket, sessionId: worker.sessionId, runtimeId: worker.controls.runtimeId };
    }
    claim(ticket, socket, cwd, { notify, revoke, enter, continuousReading = false }) {
        const r = this.tickets.get(ticket);
        if (!r || !validOwner(r.parent.workspaceIdentity, socket.workspaceIdentity) || cwd && cwd !== r.worker.cwd) throw ended();
        const current = () => r.valid() && !r.worker.disposed && !r.worker.exited && !r.worker.restarting && !r.worker.navigation.busy && r.worker.navigation.revision === r.navigationRevision;
        if (!current()) { this.release(r.parent); throw ended(); }
        clearTimeout(r.timer); this.tickets.delete(ticket);
        r.unsubscribe(); r.unsubscribe = null;
        r.revoke = revoke;
        const active = () => this.parents.get(r.parent) === r && current() && socket.readyState === 1 && socket.workspaceAccess.validIdentity(socket.workspaceIdentity);
        r.bridge = new AgentVoiceCall(r.worker, { current: active, notify, enter, continuousReading, revoked: () => this.release(r.parent) });
        return { bridge: r.bridge, close: () => { if (this.parents.get(r.parent) === r) this.release(r.parent, false); } };
    }
    release(parent, revoke = true) {
        const r = this.parents.get(parent);
        if (!r) return;
        clearTimeout(r.timer); this.tickets.delete(r.ticket); this.parents.delete(parent); this.workers.delete(r.worker);
        r.unsubscribe?.(); r.bridge?.close(); if (revoke) r.revoke?.();
    }
}
module.exports = { AgentVoiceBindings };
