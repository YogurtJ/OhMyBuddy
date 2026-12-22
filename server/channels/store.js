const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { privateDir, readSafe, atomicJson, hash } = require('../pi-maintenance-files');
const { openPrivateFileSync, privateFileMode } = require('../pi-private-files');
const { MAX_QUOTE, MAX_FILES, MAX_MEDIA_BYTES, validName, releaseInput } = require('./weixin-inbound');
const digest = s => typeof s === 'string' && /^[a-f0-9]{64}$/.test(s);
const media = f => f && typeof f.encryptQueryParam === 'string' && f.encryptQueryParam.length <= 4096
    && typeof f.fullUrl === 'string' && f.fullUrl.length <= 4096 && (f.fullUrl || f.encryptQueryParam)
    && typeof f.aesKey === 'string' && f.aesKey.length > 0 && f.aesKey.length <= 256;
const empty = () => ({ version: 1, revision: randomUUID(), accounts: [], bindings: [], peers: [], jobs: [] });
// Only an unresolved execution can hold subsequent inputs, and only while its native result
// is being checked. An unconfirmed reply is a delivery receipt; it never freezes this chat.
// The worker's own exclusivity still serialises turns, so releasing the hold cannot overlap
// a run that is actually still executing. Old records without a start time never hold.
const UNRESOLVED_HOLD_MS = 5 * 60 * 1000;
const blocksFollowing = (job, now = Date.now()) => job.status === 'uncertain' && !job.sendStarted
    && !['thread', 'cron', 'notice', 'bot-push'].includes(job.kind)
    && Number.isFinite(job.uncertainAt) && now - job.uncertainAt < UNRESOLVED_HOLD_MS;
const pending = job => ['queued', 'dispatching', 'running', 'ready', 'sending'].includes(job.status) || blocksFollowing(job);
// A finished result that only waits for WeChat to accept this chat again (no or expired
// reply context). It is delivered after the next inbound message and never holds the chat.
const CONTEXT_WAIT = new Set(['reply-context-missing', 'reply-context-expired']);
const waitingForContext = job => job.status === 'ready' && CONTEXT_WAIT.has(job.reason);
class ChannelStore {
    constructor(directory) { this.directory = directory; this.file = path.join(directory, 'state.json'); this.ownerFile = path.join(directory, 'owner.sqlite'); this.owner = null; this.value = empty(); this.diskHash = null; this.load(); }
    load() {
        let bytes;
        try { bytes = readSafe(this.file); } catch (error) { if (error.code === 'ENOENT') return; throw error; }
        const value = JSON.parse(bytes);
        if (value.version !== 1 || typeof value.revision !== 'string' || !['accounts', 'bindings', 'peers', 'jobs'].every(k => Array.isArray(value[k]))
            || value.accounts.length > 10 || value.bindings.length > 200 || value.peers.length > 500 || value.jobs.length > 5000) throw new Error('消息渠道记录无效');
        const id = s => typeof s === 'string' && s.length > 0 && s.length <= 256 && !/[\x00-\x1f]/.test(s);
        if (value.accounts.some(a => !a || !id(a.id) || !id(a.userId) || typeof a.enabled !== 'boolean'
            || typeof a.token !== 'string' || !a.token || a.token.length > 8192
            || !/^https:\/\/ilink[a-z0-9-]*\.weixin\.qq\.com$/.test(a.baseUrl || '')
            || typeof a.cursor !== 'string' || a.cursor.length > 65536
            || a.voiceAsr !== undefined && (!a.voiceAsr || !id(a.voiceAsr.id) || !digest(a.voiceAsr.revision)
                || typeof a.voiceAsr.modelId !== 'string' || !a.voiceAsr.modelId || a.voiceAsr.modelId.length > 600)
            || !Array.isArray(a.allowedUsers) || a.allowedUsers.length > 100 || !a.allowedUsers.every(id))
            || new Set(value.accounts.map(a => a.id)).size !== value.accounts.length
            || value.bindings.some(b => !b || !id(b.id) || !id(b.accountId) || !id(b.peerId) || !id(b.sessionId)
                || typeof b.cwd !== 'string' || !path.isAbsolute(b.cwd) || b.cwd.length > 4096
                || b.deliveryMode !== undefined && !['full', 'smart', 'brief'].includes(b.deliveryMode)
                || b.replyMode !== undefined && !['all', 'wechat'].includes(b.replyMode)
                || b.startupNotice !== undefined && typeof b.startupNotice !== 'boolean'
                || b.boundAt !== undefined && (!Number.isFinite(b.boundAt) || b.boundAt < 0)
                || b.excludedTurnId != null && !/^[a-f0-9]{64}$/.test(b.excludedTurnId)
                || !require('./bot-channel').validBotBinding(b))
            || value.jobs.some(j => !j || typeof j.id !== 'string' || typeof j.status !== 'string'
                || ['retryCount', 'recoveryAttempts', 'readAttempts', 'contextAttempts'].some(key => j[key] !== undefined && (!Number.isSafeInteger(j[key]) || j[key] < 0 || j[key] > 1000))
                || ['nextAttemptAt', 'uncertainAt'].some(key => j[key] !== undefined && (!Number.isFinite(j[key]) || j[key] < 0))
                || j.platformCode !== undefined && !Number.isSafeInteger(j.platformCode)
                || j.deliveryError !== undefined && (typeof j.deliveryError !== 'string' || j.deliveryError.length > 64)
                || j.bot !== undefined && (!j.bot || typeof j.bot !== 'object' || !/^[a-f0-9-]{36}$/.test(j.bot.profileId || '')
                    || !(j.bot.windowId === null || /^[a-f0-9-]{36}$/.test(j.bot.windowId || '')))
                || j.commandSubmitted !== undefined && typeof j.commandSubmitted !== 'boolean'
                || j.startupNotice !== undefined && typeof j.startupNotice !== 'boolean'
                || j.deliveryIssues !== undefined && (!Array.isArray(j.deliveryIssues) || j.deliveryIssues.length > 20
                    || j.deliveryIssues.some(i => !i || typeof i.name !== 'string' || i.name.length > 120 || typeof i.reason !== 'string' || i.reason.length > 64))
                || j.fullSource !== undefined && !digest(j.fullSource)
                || j.groupId !== undefined && !digest(j.groupId)
                || j.resumeHash !== undefined && (!digest(j.resumeHash) || j.sendStarted !== true || !Number.isSafeInteger(j.sentChunks) || j.sentChunks < 1 || j.sentMedia)
                || ['resuming', 'summaryOnly'].some(k => j[k] !== undefined && typeof j[k] !== 'boolean')
                || j.quoteText !== undefined && (typeof j.quoteText !== 'string' || j.quoteText.length > MAX_QUOTE)
                || j.quoteId !== undefined && !id(j.quoteId)
                || j.mediaChoices !== undefined && (!Array.isArray(j.mediaChoices) || j.mediaChoices.length > 8
                    || j.mediaChoices.some(key => typeof key !== 'string' || !require('../pi-media-plan-format').PLAN_KEY.test(key)))
                || j.mediaMenuId !== undefined && !id(j.mediaMenuId)
                || j.mediaPresentedAt !== undefined && (!Number.isSafeInteger(j.mediaPresentedAt) || j.mediaPresentedAt <= 0)
                || j.quoteParts !== undefined && (!Array.isArray(j.quoteParts) || j.quoteParts.length > 40 || j.quoteParts.some(p => !p || !digest(p.id)
                    || !digest(p.hash) || !Number.isInteger(p.index) || p.index < 0 || p.index >= 40))
                || ['voice', 'quoted', 'transcribing'].some(k => j[k] !== undefined && typeof j[k] !== 'boolean')
                || j.audio !== undefined && (!j.voice || !media(j.audio) || !id(j.asrRevision))
                || j.files !== undefined && (!Array.isArray(j.files) || j.files.length > MAX_FILES || j.files.some(f => !media(f) || !validName(f.name)
                    || f.size !== undefined && (!Number.isSafeInteger(f.size) || f.size <= 0 || f.size > MAX_MEDIA_BYTES))))
            || value.peers.some(p => !p || !id(p.accountId) || !id(p.peerId) || typeof p.contextToken !== 'string' || p.contextToken.length > 8192
                || p.typingTicket !== undefined && (typeof p.typingTicket !== 'string' || p.typingTicket.length > 4096)
                || p.replyEpoch !== undefined && !id(p.replyEpoch)
                || p.warned !== undefined && typeof p.warned !== 'boolean'
                || ['sentSinceInbound', 'lastRestrictionAlert', 'lastSentAt'].some(k => p[k] !== undefined && (!Number.isSafeInteger(p[k]) || p[k] < 0))
                || p.contextExpiredAt !== undefined && (!Number.isFinite(p.contextExpiredAt) || p.contextExpiredAt < 0)
                || p.lastStartupNoticeAt !== undefined && (!Number.isFinite(p.lastStartupNoticeAt) || p.lastStartupNoticeAt < 0)
                || p.resumeCwd !== undefined && (typeof p.resumeCwd !== 'string' || !path.isAbsolute(p.resumeCwd) || p.resumeCwd.length > 4096)
                || p.resumeListedAt !== undefined && (!Number.isFinite(p.resumeListedAt) || p.resumeListedAt < 0)
                || p.resumeCandidates !== undefined && (!Array.isArray(p.resumeCandidates) || p.resumeCandidates.length > 20 || p.resumeCandidates.some(c => !id(c)))))
            throw new Error('消息渠道账号或绑定记录无效');
        this.value = value; this.diskHash = hash(bytes);
    }
    claim() {
        if (this.owner) return;
        privateDir(this.directory);
        for (const suffix of ['', '-journal', '-wal', '-shm']) {
            try { if (!fs.lstatSync(this.ownerFile + suffix).isFile()) throw new Error('Unsafe channel owner file'); }
            catch (error) { if (error.code !== 'ENOENT') throw error; }
        }
        if (!fs.existsSync(this.ownerFile)) { try { fs.closeSync(openPrivateFileSync(this.ownerFile)); } catch (error) { if (error.code !== 'EEXIST') throw error; } }
        privateFileMode(this.ownerFile);
        const { DatabaseSync } = require('node:sqlite');
        const lock = new DatabaseSync(this.ownerFile);
        try {
            lock.exec('PRAGMA busy_timeout=1000; PRAGMA journal_mode=DELETE; PRAGMA synchronous=FULL; CREATE TABLE IF NOT EXISTS owner (id INTEGER PRIMARY KEY CHECK(id=1), pid INTEGER NOT NULL, nonce TEXT NOT NULL); BEGIN IMMEDIATE');
            const previous = lock.prepare('SELECT pid,nonce FROM owner WHERE id=1').get();
            if (previous) {
                let alive = true;
                try { process.kill(previous.pid, 0); } catch (error) { if (error.code === 'ESRCH') alive = false; }
                if (alive) throw new Error('此身份的消息渠道已由另一个服务管理');
            }
            const owner = { pid: process.pid, nonce: randomUUID() };
            lock.prepare('INSERT OR REPLACE INTO owner VALUES (1,?,?)').run(owner.pid, owner.nonce);
            lock.exec('COMMIT'); this.owner = owner; this.lock = lock;
        } catch (error) { try { lock.exec('ROLLBACK'); } catch {} lock.close(); throw error; }
        const now = Date.now();
        this.change(value => {
            for (const job of value.jobs) if (['dispatching', 'running', 'sending'].includes(job.status)) {
                releaseInput(job);
                if (job.transcribing) {
                    job.status = 'failed'; job.reason = 'asr-interrupted'; delete job.transcribing;
                } else { job.status = 'uncertain'; job.reason = 'restart'; job.uncertainAt = now; }
            }
        });
    }
    change(fn, { config = false, revision } = {}) {
        if (!this.owner) throw new Error('渠道服务未取得写入所有权');
        const owner = this.lock.prepare('SELECT nonce FROM owner WHERE id=1').get();
        if (owner?.nonce !== this.owner.nonce) throw new Error('渠道所有者已变化');
        let diskHash = null;
        try { diskHash = hash(readSafe(this.file)); } catch (error) { if (error.code !== 'ENOENT') throw error; }
        if (diskHash !== this.diskHash || revision !== undefined && revision !== this.value.revision) throw Object.assign(new Error('消息渠道配置已变化，请刷新核对'), { status: 409 });
        const next = structuredClone(this.value), result = fn(next);
        if (config) next.revision = randomUUID();
        // Optional quote indexes must not crowd out durable admission/delivery receipts.
        if (Buffer.byteLength(JSON.stringify(next)) > 4 * 1024 * 1024) {
            for (const job of next.jobs) delete job.quoteParts;
            if (Buffer.byteLength(JSON.stringify(next)) > 4 * 1024 * 1024) throw new Error('渠道记录超过容量，请先处理待核对消息');
        }
        atomicJson(this.file, next); this.diskHash = hash(readSafe(this.file)); this.value = next; return result;
    }
    close() {
        if (!this.owner) return;
        try { this.lock.prepare('DELETE FROM owner WHERE id=1 AND nonce=?').run(this.owner.nonce); }
        finally { this.lock.close(); this.lock = null; this.owner = null; }
    }
}
module.exports = { ChannelStore, pending, blocksFollowing, waitingForContext, UNRESOLVED_HOLD_MS };
