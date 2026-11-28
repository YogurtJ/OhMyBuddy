const path = require('node:path');
const { createHash, randomUUID } = require('node:crypto');
const safeError = require('./pi-update-output').outputRedactor(process.env);
const { getSdk } = require('./pi-session-store');
const { CronStore } = require('./pi-cron-store');
const { retiredModelHint } = require('./pi-retired-models');
const { nextTimes, parseCron, latestTime } = require('./pi-cron-schedule');
const fail = (message, status = 400) => { throw Object.assign(new Error(message), { status }); };
const uuid = value => typeof value === 'string' && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(value);
const number = (value, min, max) => Number.isSafeInteger(value) && value >= min && value <= max;
const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const TERMINAL = new Set(['completed', 'silent', 'skipped', 'stopped', 'error', 'failed', 'cancelled']);
const notificationReason = value => String(value || 'Channel admission failed').slice(0, 500);
// Legacy false was the editor default, not an explicit thread subscription opt-out.
const weixinNotification = job => job?.weixinNotification || (job?.notifyWeixin ? 'on' : 'inherit');
const policy = require('./pi-cron-policy');
const { limits } = policy;
const PROACTIVE_RUNS_PER_DAY = 50;
function validateJob(input, now) {
    if (!input || typeof input.name !== 'string' || !input.name.trim() || input.name.length > 120
        || typeof input.prompt !== 'string' || !input.prompt.trim() || input.prompt.length > 40000
        || typeof input.enabled !== 'boolean' || !['text', 'work'].includes(input.mode)) fail('Invalid scheduled task');
    if (input.notifyWeixin !== undefined && typeof input.notifyWeixin !== 'boolean') fail('Invalid WeChat notification setting');
    if (input.weixinNotification !== undefined && !['inherit', 'on', 'off'].includes(input.weixinNotification)) fail('Invalid WeChat notification mode');
    if (!input.target || !['thread', 'profile'].includes(input.target.kind)) fail('Choose a target thread or profile');
    const target = input.target.kind === 'thread' ? { kind: 'thread', cwd: input.target.cwd, sessionId: input.target.sessionId }
        : { kind: 'profile', profileId: input.target.profileId, ...(input.target.windowId !== undefined ? { windowId: input.target.windowId } : {}) };
    if (target.kind === 'profile' ? !uuid(target.profileId) || target.windowId !== undefined && !uuid(target.windowId) : typeof target.cwd !== 'string' || !uuid(target.sessionId)) fail('Invalid task target');
    const schedule = { kind: input.schedule?.kind, timeZone: input.schedule?.timeZone,
        ...(input.schedule?.kind === 'once' ? { at: input.schedule.at } : { expression: parseCron(input.schedule?.expression).expression }) };
    if (schedule.kind === 'once' && (!Number.isFinite(schedule.at) || schedule.at > now + 8 * 366 * 86400000)) fail('Choose an execution time within eight years');
    const startsAt = input.startsAt ?? null;
    if (startsAt !== null && (!Number.isFinite(startsAt) || startsAt < 0 || startsAt > now + 8 * 366 * 86400000)) fail('Invalid task start time');
    const preview = nextTimes(schedule, Math.max(now, startsAt === null ? 0 : startsAt - 1));
    if (!preview.length) fail('No future execution time within eight years');
    const misfire = input.misfire || { policy: 'skip', graceMinutes: 30 };
    if (!['skip', 'latest'].includes(misfire.policy) || !number(misfire.graceMinutes, 1, 1440)) fail('Invalid missed-run policy');
    const policyVersion = input.policyVersion ?? policy.POLICY_VERSION;
    if (![1, 2, policy.POLICY_VERSION].includes(policyVersion)) fail('Unsupported scheduled execution policy');
    const execution = policy.execution(input.execution, input.mode, policyVersion);
    let model = null;
    if (input.model) {
        if (['provider', 'modelId', 'thinkingLevel'].some(key => typeof input.model[key] !== 'string' || !input.model[key] || input.model[key].length > 500)) fail('Invalid model selection');
        model = { provider: input.model.provider, modelId: input.model.modelId, thinkingLevel: input.model.thinkingLevel };
    }
    const condition = input.condition || null;
    if (condition && (condition.kind !== 'no-user-since' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(condition.time))) fail('Invalid activity condition');
    const notification = input.weixinNotification ?? (input.notifyWeixin === undefined ? 'inherit' : input.notifyWeixin ? 'on' : 'off');
    return { name: input.name.trim(), prompt: input.prompt, enabled: input.enabled, mode: input.mode,
        weixinNotification: notification, notifyWeixin: notification !== 'off', target, schedule, startsAt, model,
        condition: condition ? { kind: condition.kind, time: condition.time } : null,
        misfire: { policy: misfire.policy, graceMinutes: misfire.graceMinutes }, policyVersion, execution,
        budget: limits(input.budget, policyVersion === 1 ? { maxRunsPerDay: 8, maxTokensPerDay: 200000, maxCostPerDay: null } : undefined) };
}
class CronService {
    constructor({ store, supervisor, profiles, catalog, bots = null, reloadBotWorker = null, isSuspended = () => false, now = Date.now, filename, captureChannelNotify, onChannelNotify }) {
        Object.assign(this, { store, supervisor, profiles, catalog, bots, reloadBotWorker, isSuspended, now, filename, captureChannelNotify, onChannelNotify });
        this.stopping = false; this.running = null; this.mutating = null; this.notifying = null; this.db = null; this.error = null;
        this.ready = this.initialize();
        this.timer = setInterval(() => { void this.tick(); }, 1000); this.timer.unref?.();
    }
    async initialize() {
        try {
            const { getAgentDir } = await getSdk();
            this.db = new CronStore(this.filename || path.join(require('./ohmybuddy-compat').dataFile(getAgentDir(), 'ohmybuddy-cron'), 'scheduler.sqlite'));
            const now = this.now();
            for (const run of this.db.activeRuns()) if (run.status === 'waiting' && (run.job?.misfire.policy === 'skip'
                || now - run.scheduledAt > (run.job?.misfire.graceMinutes || 30) * 60000)) {
                this.db.saveRun({ ...run, status: 'skipped', reason: 'offline', completedAt: now });
            }
            for (const job of this.db.jobs()) if (job.enabled && job.nextAt <= now) {
                const recent = job.misfire.policy === 'latest' ? latestTime(job.schedule, job.nextAt - 1, now, job.misfire.graceMinutes) : null;
                if (recent !== null) this.db.saveJob({ ...job, nextAt: recent });
                else {
                    this.recordSkip(job, job.nextAt, 'offline');
                    this.advance(job, now);
                }
            }
        } catch (error) { this.error = error.message; }
    }
    get busy() { return Boolean(this.running || this.mutating || this.notifying); }
    healthy() { if (this.error) fail(this.error, 503); if (!this.db) fail('Scheduler is loading', 503); }
    reserve(action) {
        if (this.stopping || this.isSuspended() || this.mutating) fail('Scheduler is busy or workspace is stopping', 409);
        const pending = Promise.resolve().then(async () => { await this.ready; this.healthy(); return action(); });
        this.mutating = pending;
        return pending.finally(() => { if (this.mutating === pending) this.mutating = null; });
    }
    async snapshot() {
        await this.ready; this.healthy();
        const now = this.now(), day = new Date(now).toISOString().slice(0, 10);
        return { schedulerError: this.lastError || null, jobs: this.db.jobs().filter(job => !job.deleted).map(job => ({ ...job, today: this.db.usage(day, job.id),
            lastRun: this.db.runs(job.id)[0] || null, activeRun: this.db.activeRuns(job.id)[0] || null })), homes: await this.homesView(), limits: this.db.limits(), today: this.db.usage(day),
            channelNotifications: this.db.channelNotificationSummary(),
            capabilities: { maxJobs: 100, maxRuns: 10000, budgetDay: 'UTC', cost: 'estimated', maxConcurrent: this.db.settings().maxConcurrent,
                policyVersion: policy.POLICY_VERSION, defaults: { text: policy.executionDefaults('text'), work: policy.executionDefaults('work'), budget: policy.DEFAULT_LIMITS } },
            settings: this.db.settings(), serverTime: now };
    }
    // Saved homes, with each Bot's home shown as its main chat (derived, never stored).
    async homesView() {
        const homes = this.db.homes();
        if (!this.bots) return homes;
        const { readBot } = require('./bot/bot-settings');
        const bots = (await this.profiles.state()).state.profiles.filter(profile => readBot(profile) && profile.trashedAt === undefined);
        const ids = new Set(bots.map(profile => profile.id)), derived = [];
        for (const profile of bots) {
            const ref = await this.bots.mainWindowRef(profile.id).catch(() => null);
            if (ref) derived.push({ profileId: profile.id, status: 'ready', cwd: ref.cwd, sessionId: ref.sessionId, name: profile.name, revision: 0, bot: true });
        }
        return [...homes.filter(home => !ids.has(home.profileId)), ...derived];
    }
    // A profile's main thread, or an explicitly targeted Bot window. Resolve the current
    // native generation every time (it changes when the window rotates).
    async homeRef(profileId, windowId) {
        const profile = await this.profiles.getProfile(profileId);
        if (!profile?.enabled) fail('Target profile is unavailable');
        if (this.bots && require('./bot/bot-settings').readBot(profile)) {
            const resolved = windowId === undefined ? await this.bots.mainSession(profileId) : (await this.bots.resolve(profileId, windowId)).session;
            return { cwd: resolved.cwd, sessionId: resolved.id, status: 'ready', bot: true };
        }
        if (windowId !== undefined) fail('Window targets require a Bot profile');
        const ref = this.db.home(profileId);
        if (!ref?.sessionId || ref.status !== 'ready') fail('Choose or create the profile main thread first');
        return ref;
    }
    async target(target) {
        const ref = target.kind === 'profile' ? await this.homeRef(target.profileId, target.windowId) : target;
        const session = await this.store.getSession(ref.cwd, ref.sessionId);
        if (session.assistant || session.profileAuthoring) fail('Management threads cannot receive scheduled tasks');
        if (session.agentProfile && !session.agentProfile.available) fail('Target profile is disabled or unavailable');
        if (target.kind === 'profile' && session.agentProfile?.id !== target.profileId) fail('Main thread identity no longer matches');
        return session;
    }
    save(input) {
        return this.reserve(async () => {
            if (!uuid(input.id)) fail('A stable task ID is required');
            const previous = this.db.job(input.id);
            // Older task editors only echo kind/profileId. A same-profile edit must keep
            // its window destination; an explicit windowId can still select another window.
            const target = previous?.target.windowId !== undefined && input.target?.kind === 'profile'
                && input.target.profileId === previous.target.profileId && !Object.hasOwn(input.target, 'windowId')
                ? { ...input.target, windowId: previous.target.windowId } : input.target;
            const policyVersion = input.policyVersion ?? (previous ? previous.policyVersion || 1 : policy.POLICY_VERSION);
            const samePolicy = previous && policyVersion === (previous.policyVersion || 1);
            // Older editors cannot display the new spending/stall controls. Omission
            // must preserve them; an explicit null remains the way to remove a limit.
            const execution = samePolicy ? { ...previous.execution, ...input.execution } : input.execution;
            const budget = samePolicy ? { ...previous.budget, ...input.budget } : input.budget;
            const job = validateJob({ ...input, target, policyVersion, execution, budget }, this.now());
            if (previous?.deleted) fail('This task was deleted; use a new ID', 409);
            if (previous && previous.revision !== input.revision) {
                if (previous.fingerprint === hash(job)) return previous;
                fail('Task changed; reload before saving', 409);
            }
            if (!previous && this.db.jobs().length >= 100) fail('Task capacity reached');
            if (this.db.activeRuns(input.id).length) fail('Finish or review the active run before editing', 409);
            if (job.enabled || job.target.kind === 'thread' || job.target.windowId !== undefined) await this.target(job.target);
            if (job.model) {
                const session = await this.target(job.target), catalog = await this.catalog(session.cwd);
                const { provider, modelId, thinkingLevel } = job.model;
                const model = catalog.models.find(model => model.provider === provider && model.modelId === modelId);
                if (!model) {
                    const hint = retiredModelHint(provider, modelId,
                        (source, id) => catalog.models.some(candidate => candidate.provider === source && candidate.modelId === id));
                    fail('Model or thinking level is unavailable.' + hint);
                }
                if (!model.thinkingLevels.includes(thinkingLevel)) fail('Model or thinking level is unavailable');
            }
            if (this.stopping || this.isSuspended()) fail('Workspace is stopping', 409);
            const record = { ...job, id: input.id, revision: (previous?.revision || 0) + 1, fingerprint: hash(job),
                createdAt: previous?.createdAt || this.now(), updatedAt: this.now(), nextAt: nextTimes(job.schedule, Math.max(this.now(), (job.startsAt || 0) - 1), 1)[0] ?? null };
            this.db.saveJob(record); return record;
        });
    }
    configurePolicy(id, input) {
        return this.reserve(() => {
            const previous = this.db.job(id);
            if (!previous || previous.deleted) fail('Task not found', 404);
            if (previous.revision !== input.revision) fail('Task changed; reload before saving', 409);
            if (this.db.activeRuns(id).length) fail('Finish or review the active run before editing', 409);
            const execution = policy.execution({ ...previous.execution, ...input.execution }, previous.mode, policy.POLICY_VERSION);
            const budget = limits({ ...previous.budget, ...input.budget });
            const record = { ...previous, execution, budget, policyVersion: policy.POLICY_VERSION,
                revision: previous.revision + 1, updatedAt: this.now(), fingerprint: null };
            // A policy edit never revalidates or advances an expired schedule, resolves
            // a new target, enables a task, or runs it. It can fix a paused old task too.
            this.db.saveJob(record); return record;
        });
    }
    home(profileId, input) {
        return this.reserve(() => this.profiles.reserve(async () => {
            const profile = await this.profiles.getProfile(profileId);
            if (!profile?.enabled) fail('Profile is unavailable');
            if (this.bots && require('./bot/bot-settings').readBot(profile)) fail('伙伴的主线程就是它的主聊天，不能在这里更改', 409);
            const previous = this.db.home(profileId);
            const requestHash = hash([input.cwd, input.sessionId ?? null, input.create === true]);
            if ((previous?.revision || 0) !== input.revision) {
                if (input.requestId && previous?.requestId === input.requestId && previous.requestHash === requestHash) return previous;
                fail('Main thread changed; reload first', 409);
            }
            let session;
            if (input.create === true) {
                if (!uuid(input.requestId)) fail('A stable request ID is required');
                if (previous?.status === 'creating') fail('Previous creation needs review; choose the saved thread', 409);
                const cwd = this.store.resolveProject(input.cwd);
                this.db.saveHome(profileId, { ...previous, status: 'creating', revision: (previous?.revision || 0) + 1, requestId: input.requestId, requestHash, cwd });
                session = await this.store.createSession(cwd, `${profile.name} · ${input.language === 'en' ? 'Main conversation' : '主对话'}`,
                    { agentProfileId: profileId });
            } else {
                session = await this.store.getSession(input.cwd, input.sessionId);
                if (session.agentProfile?.id !== profileId || session.assistant || session.profileAuthoring) fail('Choose a regular thread belonging to this profile');
            }
            const result = { status: 'ready', cwd: session.cwd, sessionId: session.id, name: session.name,
                revision: (previous?.revision || 0) + 1, requestId: input.requestId || null, requestHash };
            this.db.saveHome(profileId, result); return result;
        }));
    }
    advance(job, now) {
        const latest = this.db.job(job.id);
        if (!latest || latest.revision !== job.revision) return;
        const nextAt = nextTimes(job.schedule, Math.max(now, (job.startsAt || 0) - 1), 1)[0] ?? null;
        this.db.saveJob({ ...latest, nextAt, enabled: latest.enabled && nextAt !== null });
    }
    recordSkip(job, at, reason) {
        const id = hash([job.id, job.revision, at]);
        if (!this.db.run(id)) this.db.saveRun({ id, jobId: job.id, scheduledAt: at, status: 'skipped', reason, completedAt: this.now() });
    }
    action(id, input) {
        return this.reserve(async () => {
            const job = this.db.job(id);
            if (!job || job.deleted) fail('Task not found', 404);
            if (input.revision !== job.revision) fail('Task changed; reload first', 409);
            if (input.action === 'pause' || input.action === 'delete' || input.action === 'resume') {
                if (input.action === 'resume') {
                    if (this.db.activeRuns(id).length) fail('Review the active run first', 409);
                    await this.target(job.target);
                }
                if (input.action === 'delete' && this.db.activeRuns(id).length) fail('Finish or review the active run before deleting', 409);
                const nextAt = input.action === 'resume' ? nextTimes(job.schedule, Math.max(this.now(), (job.startsAt || 0) - 1), 1)[0] : job.nextAt;
                if (input.action === 'resume' && !nextAt) fail('Choose a future execution time');
                const result = { ...job, enabled: input.action === 'resume', deleted: input.action === 'delete', fingerprint: null, revision: job.revision + 1, nextAt };
                this.db.saveJob(result);
                for (const run of this.db.activeRuns(id)) if (run.status === 'waiting') this.db.saveRun({ ...run, status: 'cancelled', completedAt: this.now() });
                return result;
            }
            if (input.action === 'run') {
                if (!uuid(input.requestId)) fail('A stable request ID is required');
                const runId = hash([id, 'manual', input.requestId]);
                const previous = this.db.run(runId); if (previous) return previous;
                return this.enqueue(job, this.now(), runId, true);
            }
            const run = this.db.run(input.runId);
            if (!run || run.jobId !== id) fail('Run not found');
            if (input.action === 'acknowledge' && run.status === 'uncertain') return this.acknowledgeRun(run);
            if (input.action === 'stop') {
                if (run.status === 'waiting') this.db.saveRun({ ...run, status: 'cancelled', completedAt: this.now() });
                else if (run.target) {
                    const session = await this.store.getSession(run.target.cwd, run.target.sessionId);
                    const worker = this.supervisor.getActiveWorker(session.path);
                    if (!worker || worker.cronRun !== run.id) fail('Execution state needs review', 409);
                    await worker.request('abort');
                }
                return this.db.run(run.id);
            }
            fail('Unsupported task action');
        });
    }
    // A message a Bot starts by itself (bot/bot-proactive.js): one run with its task inline, never a
    // saved task. runId is stable per follow-up, so asking again returns the same run. Text only, the
    // Bot's own model, a short time limit, and counted per Bot instead of in the user's budget.
    enqueueProactive({ runId, profileId, windowId, at, name, prompt, note, kind, timeZone }) {
        return this.reserve(async () => {
            if (!/^[a-f0-9]{64}$/.test(runId) || !uuid(profileId) || windowId !== undefined && !uuid(windowId) || !Number.isSafeInteger(at)
                || typeof name !== 'string' || !name || name.length > 120 || typeof prompt !== 'string' || !prompt || prompt.length > 4000
                || typeof note !== 'string' || note.length > 200 || !['due', 'checkin'].includes(kind)) fail('Invalid Bot follow-up');
            const previous = this.db.run(runId); if (previous) return previous;
            if (this.db.runCount() >= 10000) fail('Execution history capacity reached; scheduling is paused');
            const job = { id: `bot:${runId.slice(0, 32)}`, revision: 1, name, prompt, enabled: true, mode: 'text', origin: 'bot', kind, note,
                target: { kind: 'profile', profileId, ...(windowId ? { windowId } : {}) }, schedule: { kind: 'once', at, timeZone },
                model: null, condition: null, misfire: { policy: 'latest', graceMinutes: 120 },
                execution: { maxCalls: 3, maxTokens: 32000, maxDurationSeconds: 180 }, budget: limits() };
            const run = { id: runId, jobId: job.id, scheduledAt: at, status: 'waiting', manual: false, job, origin: 'bot', profileId, createdAt: this.now() };
            this.db.saveRun(run); return run;
        });
    }
    enqueue(job, at, id = hash([job.id, job.revision, at]), manual = false) {
        const previous = this.db.run(id); if (previous) return previous;
        if (this.db.runCount() >= 10000) fail('Execution history capacity reached; scheduling is paused');
        if (this.db.activeRuns(job.id).length) {
            if (manual) fail('This task already has an unfinished run', 409);
            this.recordSkip(job, at, 'overlap'); return null;
        }
        const run = { id, jobId: job.id, scheduledAt: at, status: 'waiting', manual, job, createdAt: this.now() };
        this.db.saveRun(run); return run;
    }
    async tick() {
        if (this.running || this.mutating || this.stopping || this.isSuspended()) return;
        this.running = Promise.resolve().then(async () => {
            await this.ready; this.healthy();
            await this.reconcile();
            const now = this.now();
            for (const job of this.db.jobs()) if (job.enabled && job.nextAt !== null && job.nextAt <= now) {
                const at = job.misfire.policy === 'latest' ? latestTime(job.schedule, job.nextAt - 1, now, job.misfire.graceMinutes) : job.nextAt;
                const late = at === null ? Infinity : now - at;
                if (late > (job.misfire.policy === 'skip' ? 60000 : job.misfire.graceMinutes * 60000)) this.recordSkip(job, job.nextAt, 'expired');
                else this.enqueue(job, at);
                this.advance(job, now);
            }
            for (const run of this.db.activeRuns().filter(run => run.status === 'waiting')) {
                if (this.stopping || this.isSuspended() || this.mutating) break;
                if (this.db.activeRuns().filter(run => ['dispatching', 'running', 'uncertain'].includes(run.status)).length >= this.db.settings().maxConcurrent) break;
                await this.dispatch(run);
            }
            await this.reconcileChannelNotifications();
        }).catch(error => { this.lastError = error.message; }).finally(() => { this.running = null; });
        return this.running;
    }
    async dispatch(run) {
        let handedOff = false;
        const job = run.job;
        try {
            const now = this.now();
            const grace = job.misfire.policy === 'skip' ? 60000 : job.misfire.graceMinutes * 60000;
            if (now - run.scheduledAt > grace) { this.db.saveRun({ ...run, status: 'skipped', reason: 'expired', completedAt: now }); return; }
            if (job.origin === 'bot') {
                // Switched off after it was queued: not sent.
                const owner = await this.profiles.getProfile(job.target.profileId);
                if (require('./bot/bot-settings').readBot(owner)?.notify?.proactive === false) {
                    this.db.saveRun({ ...run, status: 'skipped', reason: 'proactive-off', completedAt: now }); return;
                }
            }
            const session = await this.target(job.target);
            run = { ...run, target: { cwd: session.cwd, sessionId: session.id, name: session.name } };
            if (job.target.kind === 'profile') {
                const home = await this.homeRef(job.target.profileId, job.target.windowId);
                if (home.sessionId !== session.id || home.cwd !== session.cwd) return;
                if (home.bot) run.target.bot = { profileId: job.target.profileId, windowId: job.target.windowId ?? null };
            }
            if (!this.supervisor.isSessionIdle(session.path)) return;
            let worker = await this.supervisor.getWorker({ cwd: session.cwd, sessionId: session.id, sessionPath: session.path });
            if (session.agentProfile) {
                const profile = await this.profiles.getProfile(session.agentProfile.id);
                const current = () => worker.loadedAgentProfileConfirmed && worker.loadedAgentProfileId === profile?.id
                    && worker.loadedAgentProfileRevision === require('./pi-profile-registry').profileRevision(profile);
                // A Bot is edited from its own chat, so its idle window reopens with the saved profile
                // instead of waiting for someone to reopen it by hand.
                // reloadBotWorker is the guarded explicit-restart path: open pages reconnect.
                if (!current() && worker.loadedBot && this.reloadBotWorker && this.supervisor.isSessionIdle(session.path))
                    worker = await this.reloadBotWorker(worker);
                if (!current()) fail('Reopen the idle target thread to load its saved profile');
            }
            await worker.exclusive(async (_rpc, runtime) => {
                if (this.stopping || this.isSuspended() || this.mutating || this.db.run(run.id)?.status !== 'waiting') return;
                const day = new Date(now).toISOString().slice(0, 10);
                let pricing = runtime.model?.cost;
                if (job.model && (runtime.model?.provider !== job.model.provider || runtime.model?.id !== job.model.modelId)) {
                    const runtimeCatalog = await worker.client.request('get_available_models');
                    pricing = runtimeCatalog.models?.find(model => model.provider === job.model.provider && model.id === job.model.modelId)?.cost;
                }
                const rates = ['input', 'output', 'cacheRead', 'cacheWrite'].map(key => pricing?.[key]);
                const execution = policy.execution(job.execution, job.mode, job.policyVersion || 1);
                let maxTokens = execution.maxTokens, maxCost = execution.maxCost;
                const reject = (code, quota) => { throw Object.assign(new Error(code), { cronReason: code, cronQuota: quota }); };
                const priced = rates.every(rate => Number.isFinite(rate) && rate >= 0) && Math.max(...rates) > 0;
                if (job.origin === 'bot') {
                    if (this.db.proactiveRuns(day, job.target.profileId) >= PROACTIVE_RUNS_PER_DAY) reject('daily-runs');
                } else for (const [scope, limit, usage] of [['instance', this.db.limits(), this.db.usage(day)], ['task', job.budget, this.db.usage(day, job.id)]]) {
                    if (limit.maxRunsPerDay != null && usage.runs >= limit.maxRunsPerDay) reject('daily-runs', { scope, metric: 'runs', used: usage.runs, limit: limit.maxRunsPerDay });
                    if (limit.maxTokensPerDay != null) {
                        const remaining = limit.maxTokensPerDay - usage.tokens;
                        if (remaining <= 0 || execution.maxTokens != null && execution.maxTokens > remaining) reject('daily-tokens', { scope, metric: 'tokens', used: usage.tokens, limit: limit.maxTokensPerDay, requested: execution.maxTokens });
                        maxTokens = policy.minimum(maxTokens, remaining);
                    }
                    if (limit.maxCostPerDay != null) {
                        const remaining = limit.maxCostPerDay - usage.cost;
                        if (!priced || usage.unknownCost || remaining <= 0) reject('daily-cost', { scope, metric: 'cost', used: usage.cost, limit: limit.maxCostPerDay, unknown: !priced || usage.unknownCost });
                        maxCost = policy.minimum(maxCost, remaining);
                    }
                }
                if (maxCost != null && !priced) reject('cost-unknown');
                const reservedCost = maxCost ?? (maxTokens != null && priced ? Math.max(...rates) * maxTokens / 1000000 : null);
                if (this.stopping || this.isSuspended() || this.mutating || this.db.run(run.id)?.status !== 'waiting') return;
                let botWindow = null;
                if (job.target.kind === 'profile') {
                    const home = await this.homeRef(job.target.profileId, job.target.windowId).catch(() => null);
                    if (home?.status !== 'ready' || home.sessionId !== session.id || home.cwd !== session.cwd) return;
                    // Which Bot window ran it: WeChat chats connected to the Bot get the result (channels/bot-channel.js).
                    if (home.bot) botWindow = { profileId: job.target.profileId, windowId: job.target.windowId ?? null };
                }
                run = { ...run, status: 'dispatching', target: { cwd: session.cwd, sessionId: session.id, name: session.name, ...(botWindow ? { bot: botWindow } : {}) },
                    budgetDay: day, reservedTokens: maxTokens, reservedCost, startedAt: now,
                    execution: { ...execution, maxTokens, maxCost } };
                this.db.saveRun(run); handedOff = true;
            });
            if (!handedOff) return;
            const result = await worker.cron({ action: 'start', runId: run.id, jobId: job.id, sessionId: session.id,
                name: job.name, prompt: job.prompt, scheduledAt: run.scheduledAt, timeZone: job.schedule.timeZone,
                profile: session.agentProfile ? { id: worker.loadedAgentProfileId, revision: worker.loadedAgentProfileRevision } : null,
                mode: job.mode, condition: job.condition, model: job.model, ...run.execution, policyVersion: policy.POLICY_VERSION,
                ...(job.origin === 'bot' ? { origin: 'bot', note: job.note || '' } : {}) });
            this.applyResult(run, result);
        } catch (error) {
            if (error.code === 'SESSION_BUSY' && !handedOff) return;
            const notSubmitted = error.code === 'CRON_POLICY_UNAVAILABLE';
            const status = handedOff && !notSubmitted ? 'uncertain' : 'failed';
            const reason = notSubmitted ? 'worker-policy' : error.cronReason || (handedOff ? 'submission-uncertain' : 'admission-error');
            const feedback = { ...policy.diagnostic(reason), ...(error.cronQuota ? { quota: error.cronQuota } : {}),
                ...(!error.cronReason ? { detail: safeError(error.message).slice(0, 500) } : {}) };
            const channelNotify = status === 'failed' && run.target && job.origin !== 'bot' && weixinNotification(job) !== 'off'
                ? this.captureNotification({ runId: run.id, jobId: job.id, name: job.name, status, target: run.target,
                    notificationMode: weixinNotification(job), scheduledAt: run.scheduledAt, admissionFailure: true }) : null;
            this.db.saveRun({ ...run, status, reason, feedback, ...(notSubmitted ? { usage: { calls: 0, tokens: 0, cost: 0 } } : {}),
                ...(channelNotify ? { channelNotify } : {}), completedAt: status === 'failed' ? this.now() : undefined });
            this.reportFailure({ ...run, status, feedback });
        }
    }
    reportFailure(run) {
        if (!run.target || run.origin === 'bot') return;
        this.supervisor.emit('attention', { cwd: run.target.cwd, sessionId: run.target.sessionId, kind: 'error',
            completionId: run.id, scheduledFailure: true, reasonCode: run.feedback?.code || run.reason,
            message: policy.feedbackText(run.job?.name || this.db.job(run.jobId)?.name, run.status, run.feedback || policy.diagnostic(run.reason)) });
    }
    captureNotification(event) {
        const notification = { status: 'pending', event: { ...event, recipients: [] }, attempts: 0, nextAttemptAt: this.now() };
        try {
            if (typeof this.captureChannelNotify !== 'function') throw new Error('Channel recipient capture is unavailable');
            const recipients = this.captureChannelNotify(JSON.parse(JSON.stringify(event)));
            if (recipients && typeof recipients.then === 'function') {
                void Promise.resolve(recipients).catch(() => {});
                throw new Error('Channel recipient capture must be synchronous');
            }
            if (!Array.isArray(recipients) || recipients.length > 200) throw new Error('Invalid channel recipient snapshot');
            const encoded = JSON.stringify({ ...event, recipients });
            if (Buffer.byteLength(encoded) > 65536) throw new Error('Channel recipient snapshot exceeds its budget');
            notification.event = JSON.parse(encoded);
        } catch (error) {
            Object.assign(notification, { status: 'skipped', reason: 'capture-error', lastError: notificationReason(error?.message || error), resolvedAt: this.now() });
        }
        return notification;
    }
    applyResult(run, result) {
        if (!result) return;
        let completed = false;
        this.db.transaction(() => {
            run = this.db.run(run.id) || run;
            if (TERMINAL.has(run.status)) return;
            const status = result.status === 'prepared' ? 'uncertain' : result.status === 'settled' ? 'running' : result.status;
            const complete = ['completed', 'silent', 'skipped', 'stopped', 'error'].includes(status);
            completed = complete && status !== 'silent' && status !== 'skipped';
            const job = run.job || this.db.job(run.jobId);
            // Bot-started messages reach channels only through the Bot's push rules (M4-4), never here.
            const channelNotify = completed && job && job.origin !== 'bot' && weixinNotification(job) !== 'off' ? this.captureNotification({
                runId: run.id, jobId: job.id, name: job.name, status, target: run.target, notificationMode: weixinNotification(job),
                replyEntryId: result.replyEntryId || null, scheduledAt: run.scheduledAt
            }) : null;
            const feedback = ['stopped', 'error'].includes(status)
                ? result.feedback || policy.diagnostic(result.reason || (status === 'error' ? 'model-error' : 'user-stopped'), { usage: result.usage, limits: run.execution }) : null;
            this.db.saveRun({ ...run, status, reason: result.reason, model: result.model, thinkingLevel: result.thinkingLevel,
                usage: result.usage, replyEntryId: result.replyEntryId, ...(feedback ? { feedback } : {}), ...(complete ? { completedAt: result.completedAt || this.now() } : {}),
                ...(channelNotify ? { channelNotify } : {}) });
        });
        const latest = this.db.run(run.id);
        if (completed && ['error', 'stopped'].includes(latest?.status)) this.reportFailure(latest);
        if (completed) this.supervisor.emit('completion', { cwd: run.target.cwd, sessionId: run.target.sessionId,
            completionId: run.id, completedAt: new Date(this.now()).toISOString(),
            ...(run.origin === 'bot' ? { proactive: { profileId: run.profileId } } : {}) });
    }
    // A message a Bot started itself that bot-proactive.js cleared for pushing (outside quiet hours,
    // within the daily limit): WeChat chats connected to the Bot get it through the same durable,
    // retried admission as scheduled results. The thread's WeChat reply mode applies.
    notifyProactive(runId) {
        let queued = false;
        this.db.transaction(() => {
            const run = this.db.run(runId);
            if (!run || run.origin !== 'bot' || run.channelNotify || run.status !== 'completed' || !run.target?.bot) return;
            const job = run.job || this.db.job(run.jobId);
            const channelNotify = this.captureNotification({ runId: run.id, jobId: run.jobId, name: job?.name || '', status: run.status,
                target: run.target, notificationMode: 'inherit', replyEntryId: run.replyEntryId || null, scheduledAt: run.scheduledAt, proactive: true });
            this.db.saveRun({ ...run, channelNotify }); queued = channelNotify.status === 'pending';
        });
        if (queued) void this.reconcileChannelNotifications()?.catch?.(() => {});
        return queued;
    }
    reconcileChannelNotifications() {
        if (this.notifying || this.stopping || this.isSuspended() || this.mutating) return this.notifying;
        const pending = Promise.resolve().then(async () => {
            await this.ready; this.healthy();
            for (const run of this.db.pendingChannelNotifications()) {
                if (this.stopping || this.isSuspended() || this.mutating) break;
                const notification = run.channelNotify, job = this.db.job(run.jobId);
                // A Bot-started message has no saved task (its job is inline in the run).
                if (!notification.event?.proactive && (!job || job.deleted || weixinNotification(job) === 'off')) {
                    this.db.updateChannelNotification(run.id, notification.attempts, { ...notification,
                        status: 'skipped', reason: 'configuration-revoked', resolvedAt: this.now() });
                    continue;
                }
                if (notification.nextAttemptAt > this.now()) continue;
                const attempts = Math.min(notification.attempts + 1, 1000000);
                const backoff = Math.min(60000, 1000 * 2 ** Math.min(attempts - 1, 6));
                const attempt = { ...notification, attempts, nextAttemptAt: this.now() + backoff };
                if (!this.db.updateChannelNotification(run.id, notification.attempts, attempt)) continue;
                let response;
                try {
                    if (typeof this.onChannelNotify !== 'function') throw new Error('Channel admission is unavailable');
                    // This hook only admits locally, idempotently by runId; it must never perform a network send.
                    response = await this.onChannelNotify(JSON.parse(JSON.stringify(attempt.event)));
                    if (!['accepted', 'skipped', 'retry'].includes(response?.status)) throw new Error('Unrecognized channel admission result');
                } catch (error) { response = { status: 'retry', reason: notificationReason(error?.message || error) }; }
                const resolved = response.status === 'accepted' || response.status === 'skipped';
                this.db.updateChannelNotification(run.id, attempts, { ...attempt, status: resolved ? response.status : 'pending',
                    nextAttemptAt: this.now() + backoff,
                    reason: notificationReason(response.reason || (resolved ? response.status : 'admission-retry')),
                    ...(resolved ? { resolvedAt: this.now(), lastError: null } : { lastError: notificationReason(response.reason) }) });
            }
        });
        this.notifying = pending;
        return pending.finally(() => { if (this.notifying === pending) this.notifying = null; });
    }
    markUncertain(run, reason, detail) {
        const feedback = { ...policy.diagnostic(reason), ...(detail ? { detail: safeError(detail).slice(0, 500) } : {}) }, next = { ...run, status: 'uncertain', reason, feedback };
        this.db.saveRun(next); this.reportFailure(next);
    }
    async reconcile() {
        for (const run of this.db.activeRuns().filter(run => ['running', 'dispatching', 'uncertain'].includes(run.status))) {
            if (!run.target) continue;
            try {
                const session = await this.store.getSession(run.target.cwd, run.target.sessionId);
                const worker = this.supervisor.getActiveWorker(session.path);
                if (!worker) {
                    if (run.status !== 'uncertain') this.markUncertain(run, 'worker-exited');
                    continue;
                }
                const result = await worker.cron({ action: 'finish', runId: run.id });
                if (result && !(run.status === 'uncertain' && ['running', 'prepared'].includes(result.status))) this.applyResult(run, result);
            } catch (error) {
                // Busy, or its file was being written while it was read: the next pass looks again.
                const transient = error.code === 'SESSION_BUSY' || error.message === 'Session file changed';
                if (!transient && run.status !== 'uncertain') this.markUncertain(run, 'reconciliation-error', error.message);
            }
        }
        // A Bot-started message has no task page where someone could review an uncertain run. It is
        // text only, so closing it as stopped (after the worker records that) changes nothing else.
        this.botReviewed ??= new Map();
        for (const run of this.db.activeRuns().filter(item => item.origin === 'bot' && item.status === 'uncertain')) {
            // Only after it stayed uncertain for two minutes, and then at most every two minutes: this may start the chat's worker.
            if (!this.botReviewed.has(run.id)) { this.botReviewed.set(run.id, this.now()); continue; }
            if (this.now() - this.botReviewed.get(run.id) < 120000) continue;
            this.botReviewed.set(run.id, this.now());
            if (this.botReviewed.size > 200) this.botReviewed.delete(this.botReviewed.keys().next().value);
            // The same path as the task page's "acknowledge": the worker itself refuses while its chat
            // is running or has queued messages, and a live worker with an unreadable session keeps it uncertain.
            try { await this.acknowledgeRun(run); } catch { /* Retried on a later pass. */ }
        }
    }
    // Closes an uncertain run as stopped: the chat's worker records that first (restoring its model
    // and tools). A session that cannot be read while a worker for it is live stays uncertain.
    async acknowledgeRun(run) {
        if (run.target) {
            let session;
            try { session = await this.store.getSession(run.target.cwd, run.target.sessionId); }
            catch (error) {
                if ([...this.supervisor.workers.values()].some(worker => worker.sessionId === run.target.sessionId && !worker.disposed)) throw error;
            }
            if (session) {
                const worker = await this.supervisor.getWorker({ cwd: session.cwd, sessionId: session.id, sessionPath: session.path });
                await worker.cron({ action: 'acknowledge', runId: run.id });
            }
        }
        if (this.db.run(run.id)?.status === 'uncertain')
            this.db.saveRun({ ...this.db.run(run.id), status: 'stopped', reason: 'reviewed-uncertain', completedAt: this.now() });
        return this.db.run(run.id);
    }
    // A Bot's own follow-ups that have not started are dropped with an archived topic or a trashed Bot.
    dropBotRuns({ profileId, windowId }) {
        if (!this.db) return 0;
        let dropped = 0;
        for (const run of this.db.activeRuns()) {
            const target = run.job?.target;
            if (run.origin !== 'bot' || run.status !== 'waiting' || target?.profileId !== profileId || windowId !== undefined && target.windowId !== windowId) continue;
            this.db.saveRun({ ...run, status: 'cancelled', reason: 'dropped', completedAt: this.now() }); dropped++;
        }
        return dropped;
    }
    async removing(session) {
        await this.ready; this.healthy();
        for (const home of this.db.homes()) if (home.sessionId === session.id && home.cwd === session.cwd)
            this.db.saveHome(home.profileId, { ...home, status: 'missing', revision: home.revision + 1 });
        for (const job of this.db.jobs()) if (job.target.kind === 'thread' && job.target.cwd === session.cwd && job.target.sessionId === session.id
            || job.target.kind === 'profile' && this.db.home(job.target.profileId)?.sessionId === session.id) {
            this.db.saveJob({ ...job, enabled: false, fingerprint: null, revision: job.revision + 1 });
            for (const run of this.db.activeRuns(job.id)) if (run.status === 'waiting') this.db.saveRun({ ...run, status: 'cancelled', reason: 'target-deleted', completedAt: this.now() });
        }
    }
    async dispose() {
        this.stopping = true; clearInterval(this.timer);
        await this.ready; await this.running; await this.mutating?.catch(() => {}); await this.notifying;
        this.db?.close();
    }
}
function mountCron(router, service) {
    const route = action => async (req, res) => {
        res.set('Cache-Control', 'no-store');
        try { res.json(await action(req)); } catch (error) { res.status(error.status || 400).json({ error: error.message }); }
    };
    router.get('/cron', route(() => service.snapshot()));
    router.put('/cron/jobs', route(req => service.save(req.body)));
    router.patch('/cron/jobs/:id/policy', route(req => service.configurePolicy(req.params.id, req.body)));
    router.post('/cron/jobs/:id/actions', route(req => service.action(req.params.id, req.body)));
    router.get('/cron/jobs/:id/runs', route(async req => { await service.ready; service.healthy(); return { runs: service.db.runs(req.params.id).slice(0, 100) }; }));
    router.post('/cron/preview', route(req => {
        const startsAt = req.body.startsAt ?? 0;
        if (!Number.isFinite(startsAt) || startsAt < 0 || startsAt > service.now() + 8 * 366 * 86400000) fail('Invalid task start time');
        return { times: nextTimes(req.body.schedule, Math.max(service.now(), startsAt - 1)) };
    }));
    router.put('/cron/limits', route(req => service.reserve(() => {
        const previous = service.db.limits(), previousSettings = service.db.settings();
        if (hash({ limits: previous, settings: previousSettings }) !== req.body.revision) fail('Budget changed; reload first', 409);
        const result = limits(req.body.limits, previous), settings = req.body.settings === undefined ? previousSettings : policy.settings(req.body.settings);
        service.db.transaction(() => { service.db.setMeta('limits', result); service.db.setMeta('settings', settings); });
        return { limits: result, settings, revision: hash({ limits: result, settings }) };
    })));
    router.get('/cron/limits', route(async () => { await service.ready; service.healthy(); const result = service.db.limits(), settings = service.db.settings(); return { limits: result, settings, revision: hash({ limits: result, settings }) }; }));
    router.put('/cron/homes/:id', route(req => service.home(req.params.id, req.body)));
    router.get('/cron/models', route(req => service.catalog(service.store.resolveProject(req.query.cwd))));
}
module.exports = { CronService, mountCron, validateJob, limits, weixinNotification };
