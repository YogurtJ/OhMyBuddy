document.addEventListener('DOMContentLoaded', () => {
    const translateUi = globalThis.PiI18n?.t || ((text, ...values) => text.replace(/\{(\d+)\}/g, (_, index) => values[index] ?? `{${index}}`));
    const $ = id => document.getElementById(id);
    const attachments = window.PiAttachments;
    let voice = null, realtimeVoice = null;
    const LOCAL_COMMANDS = [
        { name: 'tree', description: translateUi("查看会话分支，选择从哪里继续"), source: 'web' },
        { name: 'trust', description: translateUi("管理当前项目的信任"), source: 'web' },
        { name: 'export', description: translateUi("打开当前线程的导出记录窗口"), source: 'web' },
        { name: 'import', description: translateUi("打开 Pi 会话导入窗口，选择文件与目标项目"), source: 'web' },
        { name: 'templates', description: translateUi("打开设置中的提示词模板入口"), source: 'web' },
        { name: 'copy', description: translateUi("复制最近一条 Agent 回复"), source: 'web' },
        { name: 'compact', description: translateUi("压缩上下文，可附加摘要要求"), source: 'web' },
        { name: 'quit', description: translateUi("退出当前 Pi runtime"), source: 'web' },
        { name: 'btw', description: translateUi("打开临时侧聊，可附加问题"), source: 'web' }
    ];
    const elements = {
        projectButton: $('pi-project-button'),
        projectName: $('pi-project-name'),
        projectPath: $('pi-project-path'),
        projectDialog: $('pi-project-dialog'),
        projectDialogClose: $('pi-project-dialog-close'),
        projectForm: $('pi-project-form'),
        projectInput: $('pi-project-input'),
        projectList: $('pi-project-list'),
        showHiddenProjects: $('pi-show-hidden-projects'),
        directoryList: $('pi-directory-list'),
        directoryCurrent: $('pi-directory-current'),
        directoryUp: $('pi-directory-up'),
        tokenDialog: $('pi-token-dialog'),
        tokenForm: $('pi-token-form'),
        tokenInput: $('pi-token-input'),
        sessionPane: $('pi-session-pane'),
        sessionList: $('pi-session-list'),
        sessionListContent: $('pi-session-list-content'),
        sessionSearch: $('pi-session-search'),
        sessionSearchField: $('pi-session-search-field'),
        sessionSearchToggle: $('pi-session-search-toggle'),
        sessionHeadingTitle: $('pi-session-heading-title'),
        sessionFilters: $('pi-session-filters'),
        requestDialog: $('pi-request-dialog'),
        requestForm: $('pi-request-form'),
        requestFields: $('pi-request-fields'),
        requestTitle: $('pi-request-title'),
        requestSubmit: $('pi-request-submit'),
        requestCancel: $('pi-request-cancel'),
        sessionCount: $('pi-session-count'),
        refreshSessions: $('pi-refresh-sessions'),
        newSession: $('pi-new-session'),
        transcript: $('pi-transcript-content'),
        connectionBanner: $('pi-connection-banner'),
        connectionText: $('pi-connection-text'),
        modelSelect: $('pi-model-select'),
        mobileSummary: $('pi-mobile-summary'),
        mobileTitle: $('pi-mobile-title'),
        mobileThreadTitle: $('pi-mobile-thread-title'),
        mobileComposerSummary: $('pi-mobile-composer-summary'),
        mobileComposerModel: $('pi-mobile-composer-model'),
        mobileComposerThinking: $('pi-mobile-composer-thinking'),
        mobileComposerUsage: $('pi-mobile-composer-usage'),
        mobileContextTrigger: $('pi-mobile-context-trigger'),
        mobileContextPercent: $('pi-mobile-context-percent'),
        mobileDialog: $('pi-mobile-session-dialog'),
        modelRefresh: $('pi-model-refresh'),
        modelGuidance: $('pi-model-guidance'),
        modelGuidanceText: $('pi-model-guidance-text'),
        modelChoose: $('pi-model-choose'),
        modelSetup: $('pi-model-setup'),
        thinkingSelect: $('pi-thinking-select'),
        contextButton: $('pi-context-button'),
        contextPercent: $('pi-context-percent'),
        contextTokens: $('pi-context-tokens'),
        contextFill: $('pi-context-fill'),
        contextFraction: $('pi-context-fraction'),
        input: $('pi-input'),
        sendButton: $('pi-send-button'),
        stopButton: $('pi-stop-button'),
        deliveryMode: $('pi-delivery-mode'),
        fileInput: $('pi-file-input'),
        attachButton: $('pi-attach-button'),
        attachments: $('pi-attachments'),
        queue: $('pi-queue'),
        commandMenu: $('pi-command-menu'),
        composerStatus: $('pi-composer-status'),
        inspector: $('pi-inspector'),
        toggleInspector: $('pi-toggle-inspector'),
        closeInspector: $('pi-close-inspector'),
        toggleSessions: $('pi-toggle-sessions'),
        agentStateDot: $('pi-agent-state-dot'),
        agentState: $('pi-agent-state'),
        agentDetail: $('pi-agent-detail'),
        autoCompact: $('pi-auto-compact'),
        autoRetry: $('pi-auto-retry'),
        compactButton: $('pi-compact-button'),
        compactionStatus: $('pi-compaction-status'),
        metaName: $('pi-meta-name'),
        metaId: $('pi-meta-id'),
        metaMessages: $('pi-meta-messages'),
        metaFile: $('pi-meta-file'),
        currentThreadMenu: $('pi-current-thread-menu'),
        toastRegion: $('pi-toast-region')
    };

    new window.PiSessionScroll({
        viewport: elements.sessionList,
        content: elements.sessionListContent,
        track: $('pi-session-track')
    });
    const transcriptScroll = new window.PiTranscriptScroll({
        viewport: $('pi-transcript'),
        content: elements.transcript,
        archive: $('pi-transcript-archive'),
        track: $('pi-transcript-track'),
        thumb: $('pi-transcript-thumb'),
        latest: $('pi-jump-latest')
    });

    const transcriptView = new window.PiTranscriptView({
        content: elements.transcript,
        controls: $('pi-transcript-modes'),
        scroll: transcriptScroll,
        plain: () => $('chat-tab').classList.contains('pi-bot-mode')
    });

    // What Pi is doing before visible output arrives, and the last compaction result, at the tail.
    let execution;
    const activityRoot = $('pi-transcript-activity');
    const transcriptActivity = activityRoot && window.PiTranscriptActivity?.create({ root: activityRoot, content: elements.transcript,
        onChange: () => { transcriptScroll.update(); execution?.update(); if (state.botMode) { transcriptView.schedule(); if (botUi) refreshAgentState(); } }, locateSummary: () => locateCompactionSummary(),
        plain: () => state.botMode, waiting: () => state.pendingUi.size > 0 }) || null;
    transcriptView.botActivity = () => transcriptActivity;
    if (activityRoot) transcriptScroll.resizeObserver?.observe(activityRoot);
    function locateCompactionSummary() {
        const notice = [...elements.transcript.querySelectorAll(':scope > .pi-summary-notice.compactionSummary')].at(-1);
        if (!notice || !transcriptView.reveal(notice)) return false;
        if (notice.tagName === 'DETAILS') notice.open = true;
        requestAnimationFrame(() => { if (notice.isConnected) transcriptScroll.scrollToNode(notice); });
        return true;
    }
    function syncTranscriptActivity() {
        transcriptActivity?.sync({ connected: state.connected, streaming: state.streaming,
            compacting: state.compacting || state.compactRequested, compaction: state.compaction });
    }

    const modelPicker = new window.PiModelPicker({ button: elements.modelSelect, onSelect: changeModel, api: apiFetch });

    const RECENT_PROJECTS_KEY = 'pi.web.recentProjects';
    const EXPANDED_PROJECTS_KEY = 'pi.web.expandedProjects';
    const COLLAPSED_WORK_SECTIONS_KEY = 'pi.web.collapsedWorkSections';
    const TASK_BATCH_SIZE = 10;

    function readStoredArray(key) {
        try {
            const value = JSON.parse(localStorage.getItem(key) || '[]');
            return Array.isArray(value) ? value : [];
        } catch {
            return [];
        }
    }

    // Bot mode presentation (pi-bot.js); created once the chat controllers exist.
    let botUi = null;
    const state = {
        token: sessionStorage.getItem('pi.web.token') || '',
        botMode: window.PiWorkspaceRoute?.current().tab === 'bot',
        bot: null,
        botReturnCwd: null,
        windowRotation: null,
        profileInventory: [],
        navigationEpoch: 0,
        routeKey: location.hash || '#/chat',
        creatingSession: false,
        deletedSessions: new Set(),
        projects: [],
        pinnedProjects: [],
        hiddenProjects: [],
        archiveEnabled: false,
        archiveRevision: -1,
        archivedProjects: new Set(),
        archivedSessions: new Set(),
        archiveRequests: new Set(),
        archiveProjectsOpen: false,
        archiveThreadsOpen: new Set(),
        includeArchived: false,
        visibilityRequests: new Set(),
        projectAliases: new Map(),
        projectIdentity: false,
        projectPreferenceRevision: 0,
        noticeRevision: 0,
        manualUnread: false,
        unreadRequests: new Set(),
        pinRequests: new Set(),
        activity: new Map(),
        replyNotices: new Map(),
        deferredSummary: new Map(),
        readRequests: new Set(),
        renderedCompletion: null,
        runtimeNotices: null,
        sessionFilter: 'all',
        recentSortSnapshot: new Map(),
        recentSessionsExpanded: false,
        recentlyOpened: new Map(),
        recentOpenSequence: 0,
        pendingUi: new Map(),
        shownUiId: null,
        activityFresh: false,
        activityLoaded: false,
        activityEnabled: false,
        // Loading placeholders: never show "no projects" or a welcome page before the answer is known.
        projectsDiscovered: false,
        transcriptBooting: true,
        pendingRestore: false,
        projectSessions: new Map(),
        loadingProjects: new Set(),
        sessionListRequests: new Map(),
        sessionListRevisions: new Map(),
        projectSelectionEpoch: 0,
        expandedProjects: new Set(readStoredArray(EXPANDED_PROJECTS_KEY).filter(value => typeof value === 'string')),
        expandedThreadLists: new Set(),
        collapsedWorkSections: new Set(readStoredArray(COLLAPSED_WORK_SECTIONS_KEY).filter(value => ['tasks', 'projects'].includes(value))),
        taskVisibleLimit: TASK_BATCH_SIZE,
        archivedTaskVisibleLimit: TASK_BATCH_SIZE,
        archiveTasksOpen: false,
        taskListQuery: '',
        choosingComposerProject: false,
        roots: [],
        defaultProject: null,
        standaloneSupported: false,
        composerProjectChoiceSupported: false,
        nativeDirectoryPicker: false,
        directoryRequest: 0,
        cwd: '',
        sessions: [],
        session: null,
        sessionNavigation: null,
        socket: null,
        socketGeneration: 0,
        chatSocket: null,
        reconnectTimer: null,
        intentionalClose: false,
        connected: false,
        streaming: false,
        compacting: false,
        compactRequested: false,
        controlRequested: false,
        recoveryNotice: null,
        failedToolId: null,
        checkingDelivery: null,
        compaction: null,
        runtimeRevision: 0,
        model: null,
        models: [],
        modelCatalogSupported: false,
        modelRefreshOp: null,
        thinkingChangeOp: null,
        modelRefreshPending: false,
        modelRefreshError: '',
        modelAuthError: false,
        thinkingLevel: 'off',
        thinkingLevels: ['off'],
        stats: null,
        autoCompactionEnabled: null,
        commands: [],
        lastAssistantText: '',
        attachmentFiles: [],
        attachmentRecoveries: new Map(),
        documentStorageSupported: false,
        attachmentEpoch: 0,
        attachmentReads: 0,
        attachmentQueue: Promise.resolve(),
        submittingDrafts: new Set(),
        composerSubmissionVersion: 0,
        uncertainDrafts: new Set(),
        liveMessage: null,
        toolRows: new Map(),
        renderedTranscript: null,
        dirtyTranscriptIndex: Infinity,
        currentDirectory: null,
        directoryParent: null,
        composerDrafts: new Map(),
        composerSessionKey: null
    };

    const modelSpeed = new window.PiModelSpeed({ request: input => requestRpc('set_model_speed', input),
        generation: () => state.socketGeneration, changed: () => { syncMobileHeader(); setStreaming(state.streaming); }, toast });
    const mobileSheet = (() => {
        const dialog = elements.mobileDialog;
        const composer = elements.input.closest('.pi-composer');
        let releaseFrame = 0;
        const releasePointerSummary = () => {
            cancelAnimationFrame(releaseFrame); releaseFrame = 0;
            delete composer.dataset.pointerSummary;
        };
        // Blurring the composer can move buttons above it before pointerup.
        // Keep the focused summary's space until the original click is delivered.
        document.addEventListener('pointerdown', event => {
            if (!event.isPrimary) return;
            releasePointerSummary();
            if (innerWidth <= 680 && event.button === 0 && composer.matches(':focus-within') && !composer.contains(event.target)) {
                composer.dataset.pointerSummary = 'true';
            }
        }, true);
        document.addEventListener('click', () => {
            if (composer.dataset.pointerSummary) releaseFrame = requestAnimationFrame(releasePointerSummary);
        }, true);
        document.addEventListener('pointercancel', releasePointerSummary, true);
        window.addEventListener('blur', releasePointerSummary);
        window.addEventListener('resize', releasePointerSummary);
        dialog.setAttribute('aria-label', `${translateUi('模型')} · ${translateUi('上下文占用')}`);
        const head = document.createElement('div'); head.className = 'pi-mobile-sheet-head';
        const heading = document.createElement('strong'); heading.textContent = dialog.getAttribute('aria-label');
        const close = document.createElement('button'); close.type = 'button'; close.innerHTML = '<i class="fa-solid fa-xmark" aria-hidden="true"></i>';
        close.setAttribute('aria-label', translateUi('关闭')); close.addEventListener('click', () => dialog.close());
        head.append(heading, close);
        const group = document.createElement('div'); group.className = 'pi-mobile-sheet-group'; dialog.append(head, group);
        const row = (id, label, icon, action) => {
            const button = document.createElement('button'); button.type = 'button'; button.id = id; button.className = 'pi-mobile-sheet-row';
            const symbol = document.createElement('i'); symbol.className = `fa-solid ${icon}`; symbol.setAttribute('aria-hidden', 'true');
            const name = document.createElement('span'); name.textContent = translateUi(label);
            const detail = document.createElement('small'); button.append(symbol, name, detail);
            button.addEventListener('click', () => { dialog.close(); action(); }); group.append(button);
            return { button, detail };
        };
        const model = row('pi-mobile-choose-model', '模型', 'fa-wand-magic-sparkles', () => modelPicker.open());
        const thinkingRow = document.createElement('label'); thinkingRow.className = 'pi-mobile-sheet-row pi-mobile-thinking';
        const thinkingIcon = document.createElement('i'); thinkingIcon.className = 'fa-solid fa-brain'; thinkingIcon.setAttribute('aria-hidden', 'true');
        const thinkingName = document.createElement('span'); thinkingName.textContent = translateUi('思考');
        const thinking = document.createElement('select'); thinking.id = 'pi-mobile-thinking'; thinking.setAttribute('aria-label', translateUi('思考'));
        thinking.addEventListener('change', () => { elements.thinkingSelect.value = thinking.value; void changeThinking(); });
        const thinkingChoice = document.createElement('span'); thinkingChoice.className = 'pi-mobile-thinking-choice';
        const thinkingChevron = document.createElement('i'); thinkingChevron.className = 'fa-solid fa-chevron-down'; thinkingChevron.setAttribute('aria-hidden', 'true');
        thinkingChoice.append(thinking, thinkingChevron);
        thinkingRow.append(thinkingIcon, thinkingName, thinkingChoice); group.append(thinkingRow, modelSpeed.mobileRow());
        const context = row('pi-mobile-context', '上下文占用', 'fa-layer-group', () => sideChat.showPane('details'));
        const open = () => {
            if (innerWidth > 680 || dialog.open) return;
            syncMobileHeader(); dialog.showModal(); close.focus({ preventScroll: true });
            elements.mobileContextTrigger.setAttribute('aria-expanded', 'true');
            elements.mobileComposerSummary.setAttribute('aria-expanded', 'true');
        };
        elements.mobileContextTrigger.addEventListener('click', open);
        elements.mobileComposerSummary.addEventListener('click', open);
        elements.mobileSummary.addEventListener('click', () => elements.projectButton.click());
        dialog.addEventListener('close', () => {
            elements.mobileContextTrigger.setAttribute('aria-expanded', 'false');
            elements.mobileComposerSummary.setAttribute('aria-expanded', 'false');
        });
        window.addEventListener('resize', () => { if (innerWidth > 680 && dialog.open) dialog.close(); });
        return { model, thinking, context };
    })();

    const thinkingPicker = window.PiThinkingPicker ? new window.PiThinkingPicker(elements.thinkingSelect) : null;
    const mobileThinkingPicker = window.PiThinkingPicker ? new window.PiThinkingPicker(mobileSheet.thinking, { beforeOpen: () => mobileSheet.thinking.closest('dialog')?.close() }) : null;

    function syncMobileHeader() {
        const selecting = state.modelRefreshOp?.kind === 'selection' ? state.modelRefreshOp.target : null;
        const currentModel = state.model?.id === 'unknown' || state.model?.provider === 'unknown' ? null : state.model;
        const modelName = selecting ? translateUi('切换至 {0}…', selecting.name || selecting.id) : currentModel?.name || currentModel?.id || translateUi(state.connected ? state.models.length ? '请选择模型' : '尚未配置模型' : '等待会话');
        elements.mobileComposerSummary.setAttribute('aria-busy', String(Boolean(selecting)));
        const thinkingName = state.connected && state.session
            ? [...elements.thinkingSelect.options].find(option => option.value === state.thinkingLevel)?.textContent || '' : '';
        const percent = elements.contextPercent.textContent;
        elements.mobileTitle.textContent = elements.projectName.textContent;
        elements.mobileThreadTitle.textContent = state.session ? getSessionTitle(state.session)
            : state.cwd ? translateUi('选择会话开始工作') : translateUi('从一次对话开始');
        elements.mobileThreadTitle.title = state.session ? elements.mobileThreadTitle.textContent : '';
        elements.connectionBanner.toggleAttribute('data-has-session', Boolean(state.session));
        elements.mobileSummary.title = elements.projectPath.textContent;
        elements.mobileSummary.setAttribute('aria-label', `${translateUi('切换项目目录')}：${elements.mobileTitle.textContent}`);
        elements.mobileComposerModel.textContent = modelName;
        elements.mobileComposerThinking.textContent = thinkingName ? ` · ${thinkingName}` : '';
        elements.mobileComposerUsage.textContent = percent;
        elements.mobileComposerSummary.setAttribute('aria-label', `${modelName}${thinkingName ? ` · ${thinkingName}` : ''}${modelSpeed.summary.textContent} · ${translateUi('上下文占用')} ${percent}`);
        elements.mobileContextPercent.textContent = percent.replace(/%$/, '');
        const contextLabel = elements.contextButton.title || translateUi('上下文用量暂无统计');
        elements.mobileContextTrigger.title = contextLabel;
        elements.mobileContextTrigger.setAttribute('aria-label', `${contextLabel} · ${percent}`);
        elements.mobileContextTrigger.dataset.level = elements.contextFill.dataset.level || 'unknown';
        mobileSheet.model.detail.textContent = modelName;
        mobileSheet.model.button.disabled = elements.modelSelect.disabled;
        mobileSheet.thinking.replaceChildren(...[...elements.thinkingSelect.options].map(option => option.cloneNode(true)));
        mobileSheet.thinking.value = state.thinkingLevel;
        mobileSheet.thinking.disabled = elements.thinkingSelect.disabled;
        thinkingPicker?.sync(Boolean(state.thinkingChangeOp)); mobileThinkingPicker?.sync(Boolean(state.thinkingChangeOp));
        mobileSheet.context.detail.textContent = elements.contextFraction.textContent;
    }

    const shell = new window.PiShell({
        transcript: elements.transcript,
        context: () => ({ text: elements.input.value, enabled: state.userShell, queueModes: state.queueModes, connected: state.connected, streaming: state.streaming,
            blocked: state.compacting || state.compactRequested || state.controlRequested || state.controlsStopping || state.resourceRequested }),
        request: requestRpc, toast, reconcile: reconcileSession, scroll: scrollTranscript,
        changed: () => {
            state.shellBusy = shell.busy; setStreaming(state.streaming);
            if (state.connected && !state.shellBusy && !state.streaming && !state.compacting) {
                setConnection('connected', translateUi("Agent 已连接")); setAgentState('connected', translateUi("空闲"), state.model?.id || 'Agent');
            }
        }
    });

    let titleUiRevision = 0;
    let titleServerRevision = null;
    function sessionNamed(session, cwd, name) {
        titleUiRevision++;
        session.name = name;
        const listed = (state.projectSessions.get(cwd) || []).find(item => item.id === session.id);
        if (listed) listed.name = name;
        if (state.cwd === cwd && state.session?.id === session.id) {
            state.session.name = name; updateSessionMeta(); syncMobileHeader();
        }
        renderSessions();
    }
    const titleEditor = window.PiSessionTitles ? new window.PiSessionTitles({ apiFetch, saved: sessionNamed }) : null;
    const transfer = new window.PiSessionTransfer({
        apiFetch, toast, headers: () => apiHeaders(), projects: () => orderedProjects(),
        canMove: () => {
            if (state.attachmentReads || state.submittingDrafts.has(state.composerSessionKey)) {
                toast(translateUi('请等待附件读取或消息投递完成'), 'info'); return false;
            }
            return true;
        },
        moved: sessionMoved,
        refresh: async cwd => { state.projectPreferenceRevision++; await loadProjects(); await loadSessions(cwd); },
        open: session => navigateToSession(session)
    });

    const documentAttachments = new window.PiDocumentAttachments({
        context: () => ({ cwd: state.cwd, session: state.session, connected: state.connected, generation: state.socketGeneration }),
        api: apiFetch, toast, fetchBytes: url => (window.WorkspaceAccess?.fetch || fetch)(url, { headers: apiHeaders() })
    });
    documentAttachments.audioTranscripts = new window.PiAudioTranscripts({
        api: apiFetch, attachments: documentAttachments,
        openSettings: () => window.PiMediaConnections?.open({ kind: 'tts', section: 'asr', origin: 'settings' }),
        useTranscript: reference => {
            const prompt = translateUi('请读取所附录音的转写全文，整理结论、待办和待确认项。关键条目附上已有的原文时间戳。');
            const draft = `${elements.input.value}${elements.input.value ? '\n\n' : ''}${prompt}`;
            const files = state.attachmentFiles.some(file => file.reference?.id === reference.id) ? state.attachmentFiles
                : [...state.attachmentFiles, { id: attachments.id(), kind: 'document', name: reference.name, format: reference.format, size: reference.size, reference }];
            attachments.validateDraft(draft, files);
            elements.input.value = draft;
            state.attachmentFiles = files;
            renderAttachments();
            autoResizeInput();
            queueMicrotask(() => elements.input.focus({ preventScroll: true }));
        }
    });
    const documentStorageOpen = document.createElement('button');
    documentStorageOpen.id = 'pi-document-storage-open'; documentStorageOpen.type = 'button'; documentStorageOpen.hidden = true;
    documentStorageOpen.setAttribute('role', 'menuitem'); documentStorageOpen.tabIndex = -1;
    const storageIcon = document.createElement('i'); storageIcon.className = 'fa-solid fa-box-archive'; storageIcon.setAttribute('aria-hidden', 'true');
    const storageCaption = document.createElement('span'); storageCaption.textContent = translateUi('我的上传');
    const storageHelp = document.createElement('small'); storageHelp.textContent = translateUi('选择之前上传的文件，添加到当前对话'); storageCaption.append(storageHelp);
    documentStorageOpen.append(storageIcon, storageCaption); elements.attachButton.after(documentStorageOpen);
    const documentStorageSettings = document.createElement('button');
    documentStorageSettings.id = 'settings-document-storage'; documentStorageSettings.type = 'button'; documentStorageSettings.hidden = true;
    documentStorageSettings.className = 'settings-secondary-button'; documentStorageSettings.textContent = translateUi('附件用量与清理');
    $('settings-usage-panel').querySelector('.settings-panel-header').after(documentStorageSettings);
    function currentDocumentDraftIds() {
        const allDrafts = [state.attachmentFiles, ...[...state.composerDrafts.values()].map(draft => draft.files)];
        if (allDrafts.some(files => files.some(file => file.kind === 'pending-upload'))) throw new Error(translateUi('有附件上传结果待确认，请先查询结果或移除该项'));
        const ids = new Set();
        const collect = message => { for (const part of window.PiDocumentReferences.split(message || '')) if (part.reference) ids.add(part.reference.id); };
        collect(attachments.payload(elements.input.value, state.attachmentFiles).message);
        for (const [key, draft] of state.composerDrafts) if (key !== state.composerSessionKey) collect(attachments.payload(draft.text, draft.files).message);
        if (workflows.editor) {
            collect($('pi-workflow-message')?.value);
            for (const reference of [...(workflows.editor.documents || []), ...(workflows.editor.imageOriginals || []).filter(Boolean)]) ids.add(reference.id);
        }
        return [...ids];
    }
    const documentStorage = window.PiDocumentStorage?.mount({
        t: translateUi, getContext: () => ({ cwd: state.cwd, sessionId: state.session?.id }), getDraftIds: currentDocumentDraftIds,
        getProjects: () => state.projects.filter(p => !state.hiddenProjects.includes(p.cwd)),
        bindDraft() {
            const epoch = state.attachmentEpoch, version = state.composerSubmissionVersion;
            const { assertCurrent } = documentAttachments.prepareUpload(() => epoch === state.attachmentEpoch && version === state.composerSubmissionVersion);
            return (items, commit) => {
                documentAttachments.target();
                assertCurrent();
                if (state.attachmentReads || state.submittingDrafts.has(state.composerSessionKey)) throw new Error(translateUi('请等待当前附件或消息处理完成'));
                const files = [...state.attachmentFiles];
                for (const item of items) {
                    if (files.some(file => file.reference?.id === item.reference.id)) throw new Error(translateUi('草稿中已有此文件') + '：' + item.name);
                    files.push(item);
                }
                attachments.validateDraft(elements.input.value, files);
                if (!commit) return;
                state.attachmentFiles = files;
                renderAttachments(); autoResizeInput(); workflows.update();
            };
        },
        sessionImagesEnabled: () => state.sessionImageStorageSupported === true,
        getSessions: async cwd => (await apiFetch('/api/pi/sessions?cwd=' + encodeURIComponent(cwd))).sessions || [],
        openSession: target => window.PiChatNavigation.openSession(target),
        fetchFile: async ({ cwd, item, signal }) => {
            const query = new URLSearchParams({ cwd, sessionId: item.sessionId, id: item.id });
            const response = await (window.WorkspaceAccess?.fetch || fetch)('/api/pi/uploads?' + query, { headers: apiHeaders(), signal });
            if (!response.ok) {
                const result = await response.json().catch(() => ({}));
                throw new Error(translateUi(result.error || '附件暂时无法下载，请打开来源对话查看。'));
            }
            return response.blob();
        },
        request: (route, options) => apiFetch('/api/pi' + route, { ...options,
            ...(options.body === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(options.body) }) }),
        onDeleted: () => toast(translateUi('已清理附件原件'), 'success')
    });
    for (const button of [documentStorageOpen, documentStorageSettings]) button.addEventListener('click', () => {
        if (!state.documentStorageSupported) return;
        try { documentStorage.open({ cwd: state.cwd, picker: button === documentStorageOpen }); } catch (error) { toast(error.message, 'error'); }
    });
    const workflows = new window.PiSessionWorkflows({
        getContext: () => ({ cwd: state.cwd, session: state.session, connected: state.connected, model: state.model, generation: state.socketGeneration, botMode: state.botMode,
            canExport: transfer.enabled, topicTitle: state.botMode ? botUi?.window()?.title : null,
            busy: state.shellBusy || state.streaming || state.compacting || state.compactRequested || state.controlRequested || state.controlsStopping || state.pendingUi.size > 0,
            draftBusy: state.attachmentReads > 0 || state.submittingDrafts.has(state.composerSessionKey) }),
        apiFetch, toast, prepareDocumentUpload: current => documentAttachments.prepareUpload(current), preserveImages: () => documentAttachments.generic, documentCard: reference => documentAttachments.card(reference),
        reconcile: reconcileSession, beginNavigation: beginConversationNavigation, isCurrentNavigation,
        getDraft: () => {
            if (window.PiShell.parse(elements.input.value)) throw new Error(translateUi("Shell 命令不支持延迟发送，请在当前会话空闲时直接执行"));
            if (state.attachmentReads || state.submittingDrafts.has(state.composerSessionKey)) throw new Error(translateUi("请等待附件读取或消息投递完成"));
            if (state.uncertainDrafts.has(state.composerSessionKey) && !window.confirm(translateUi("上次发送结果不确定。请先核对会话，重复预约可能重复执行任务。确认仍要预约此草稿？"))) throw new Error(translateUi("已取消预约，草稿已保留"));
            attachments.validateDraft(elements.input.value, state.attachmentFiles);
            return { key: state.composerSessionKey, generation: state.socketGeneration, text: elements.input.value, files: [...state.attachmentFiles], payload: attachments.payload(elements.input.value, state.attachmentFiles) };
        },
        commitDraft: draft => {
            if (draft.key !== state.composerSessionKey || draft.generation !== state.socketGeneration) throw new Error(translateUi('草稿线程已变化，请重新预约'));
            state.composerSubmissionVersion++;
        },
        consumeDraft: draft => {
            if (draft.key === state.composerSessionKey && draft.generation === state.socketGeneration && elements.input.value === draft.text && state.attachmentFiles.length === draft.files.length
                && state.attachmentFiles.every((file, index) => file === draft.files[index])) {
                state.uncertainDrafts.delete(state.composerSessionKey);
                execution.update();
                elements.input.value = ''; clearAttachments(); autoResizeInput();
            }
        },
        openFork: async (result, navigation) => {
            if (!isCurrentNavigation(navigation, result.session.cwd)) return;
            invalidateSessionList(result.session.cwd);
            if (result.session.botWindow) {
                const { profileId, windowId } = result.session.botWindow;
                const key = JSON.stringify([result.session.cwd, result.session.id]);
                if (result.draft && !state.composerDrafts.has(key)) state.composerDrafts.set(key, attachments.fromPayload(result.draft));
                botUi.focusNextOpen = windowId;
                if (window.PiWorkspaceRoute.navigate('bot', { profileId, windowId }) === false) throw new Error(translateUi('导航已改变；会话未打开'));
                return;
            }
            await loadSessions(result.session.cwd);
            upsertSession(result.session);
            if (!await navigateToSession(result.session, navigation)) return;
            if (result.draft && state.cwd === result.session.cwd && state.session?.id === result.session.id) {
                const draft = attachments.fromPayload(result.draft);
                elements.input.value = draft.text;
                state.attachmentFiles = draft.files;
                renderAttachments(); autoResizeInput(); elements.input.focus();
            }
        }
    });

    const taskProgress = new window.PiTaskProgress(document.getElementById('pi-task-progress'));
    const sideChat = new window.PiSideChat({
        changed: () => queueMicrotask(refreshAgentState),
        context: () => ({ cwd: state.cwd, session: state.session, token: state.token, connected: state.connected,
            identity: state.botMode ? botUi?.identity() : null,
            busy: state.streaming || state.compacting || state.compactRequested, waiting: state.pendingUi.size > 0 }),
        prepare: options => requestRpc('prepare_side_chat', options, 65000),
        modelOptions: () => requestRpc('get_side_model_options', {}, 45000),
        previewAttachment: file => previewAttachment(file),
        uploadSideAttachment: async ({ sideSessionId, file, requestId, purpose }) => {
            const query = new URLSearchParams({ sideSessionId, name: file.name, requestId, ...(purpose ? { purpose } : {}) });
            const matches = result => window.PiDocumentReferences?.valid(result?.reference) && result.reference.name === file.name && result.reference.size === file.size;
            try {
                const result = await apiFetch(`/api/pi/side-chat/uploads?${query}`, { method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: file });
                if (!matches(result)) throw new Error(translateUi('附件上传返回无效，请核对原上传'));
                return result;
            } catch (error) {
                const uncertain = !error.status || error.status >= 500;
                if (uncertain) {
                    try {
                        const statusQuery = new URLSearchParams({ sideSessionId, requestId });
                        const saved = await apiFetch(`/api/pi/side-chat/uploads/status?${statusQuery}`);
                        if (matches(saved)) return saved;
                    } catch {}
                    error.message = translateUi('上传结果未确认，未自动重试（标识 {0}）', requestId) + '：' + error.message;
                    error.uploadUnknown = true;
                    error.requestId = requestId;
                }
                throw error;
            }
        },
        sideAttachmentStatus: ({ sideSessionId, requestId }) => apiFetch(`/api/pi/side-chat/uploads/status?${new URLSearchParams({ sideSessionId, requestId })}`),
        downloadSideAttachment: async (sideSessionId, reference) => {
            const query = new URLSearchParams({ sideSessionId, id: reference.id });
            const response = await (window.WorkspaceAccess?.fetch || fetch)(`/api/pi/side-chat/uploads?${query}`, { headers: apiHeaders() });
            if (!response.ok) {
                let message; try { message = (await response.json()).error; } catch {}
                throw new Error(translateUi(message || `HTTP ${response.status}`));
            }
            const blob = await response.blob();
            const url = URL.createObjectURL(blob), link = document.createElement('a');
            link.href = url; link.download = reference.name; link.hidden = true; document.body.append(link); link.click(); link.remove();
            setTimeout(() => URL.revokeObjectURL(url), 10000);
        },
        renderMarkdown, renderStreamingMarkdown, finalReplyIndices, copyText: copyTextToClipboard, toast,
        focusMain: () => {
            elements.inspector.classList.remove('open');
            if (state.pendingUi.size) openPendingRequest();
            else queueMicrotask(() => elements.input.focus());
        }
    });

    const mainQuotes = document.createElement('div'); mainQuotes.className = 'pi-composer-quotes';
    elements.attachments.before(mainQuotes);
    const selectionActions = new window.PiSelectionActions({
        context: () => ({ connected: state.connected, key: JSON.stringify([state.cwd, state.session?.id, state.socketGeneration]) }),
        sideEnabled: () => sideChat.enabled,
        sideHidden: () => false,
        addMain: quote => {
            if (state.attachmentReads || state.submittingDrafts.has(state.composerSessionKey)) throw new Error(translateUi('请等待附件读取或消息投递完成'));
            const file = { ...quote, kind: 'quote', id: attachments.id() };
            const files = [...state.attachmentFiles, file];
            attachments.validateDraft(elements.input.value, files);
            state.attachmentFiles = files; renderAttachments(); autoResizeInput();
            if (innerWidth <= 900) elements.inspector.classList.remove('open');
            elements.input.focus();
        },
        addSide: quote => sideChat.open({ quote }), toast
    });

    const revealButton = document.createElement('button');
    revealButton.id = 'pi-reveal-project'; revealButton.type = 'button'; revealButton.hidden = true;
    const revealIcon = document.createElement('i'); revealIcon.className = 'fa-solid fa-arrow-up-right-from-square';
    revealIcon.setAttribute('aria-hidden', 'true'); revealButton.append(revealIcon);
    $('pi-project-button').after(revealButton);
    function syncReveal() {
        revealButton.hidden = !state.nativeReveal || !state.cwd || state.botMode;
        if (state.nativeReveal) {
            revealButton.ariaLabel = state.nativeReveal === 'win32' ? translateUi('在资源管理器中打开')
                : state.nativeReveal === 'darwin' ? translateUi('在 Finder 中打开') : translateUi('在文件管理器中打开');
            revealButton.title = revealButton.ariaLabel + '\n' + state.cwd;
        }
    }
    async function revealFolder(cwd, file) {
        if (!state.nativeReveal || !cwd) return;
        try {
            await apiFetch('/api/pi/directories/reveal', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ cwd, file }) });
        } catch (error) { toast(error.message, 'error'); }
    }
    revealButton.addEventListener('click', () => revealFolder(state.cwd));
    const filesPanel = new window.PiFilesPanel({
        attachFiles: files => handleFiles(files), attachmentHeaders: () => apiHeaders(),
        revealFolder, canReveal: () => Boolean(state.nativeReveal),
        showPane: mode => sideChat.showPane(mode), copy: copyTextToClipboard, notify: toast,
        api: apiFetch, context: () => ({ cwd: state.cwd, sessionId: state.session?.id || null, key: JSON.stringify([state.cwd, state.session?.id]), generation: state.socketGeneration })
    });
    const deliveryCards = window.PiDeliveryCards.create({ context: filesPanel.host.context, downloads: filesPanel.downloads, api: apiFetch,
        open: target => filesPanel.openDelivery(target), notify: toast });
    // ask_user_question requests are answered in a panel above the composer; other
    // extension requests keep the generic dialog.
    const userQuestions = window.PiUserQuestion.create({
        calls: () => [...state.toolRows].reverse()
            .filter(([, row]) => row.dataset.toolName === 'ask_user_question' && row._piToolArgs && typeof row._piToolArgs === 'object')
            .map(([id, row]) => ({ id, args: row._piToolArgs })),
        respond: payload => sendExtensionResponse(payload),
        sessionKey: () => JSON.stringify([state.cwd, state.session?.id || null]),
        transcript: elements.transcript,
        focusComposer: () => { if (!elements.input.disabled) elements.input.focus({ preventScroll: true }); },
        changed: () => renderPendingBanner()
    });
    document.querySelector('.pi-composer-wrap > .pi-composer')?.before(userQuestions.element);
    // Bot setup proposals are confirmed on an editable card in Bot mode; elsewhere the
    // generic request dialog remains, which cannot save anything by itself.
    const botSetup = window.PiBot?.setupCards({
        enabled: () => state.botMode,
        calls: () => [...state.toolRows].reverse()
            .filter(([, row]) => row.dataset.toolName === 'bot_setup_propose' && !row._piResult && row._piToolArgs && typeof row._piToolArgs === 'object')
            .map(([id, row]) => ({ id, args: row._piToolArgs })),
        respond: payload => sendExtensionResponse(payload),
        save: (toolCallId, changes, options) => botUi.saveSetup(toolCallId, changes, options),
        face: () => botUi?.face('sm') || document.createElement('span'),
        identity: () => botUi?.setupIdentity?.() || null,
        uploadPicture: dataUrl => botUi.uploadAvatar(dataUrl),
        notify: message => toast(message, 'info'),
        later: (toolCallId, options) => botUi.leaveSetupForLater(toolCallId, options),
        changed: () => renderPendingBanner()
    });
    if (botSetup) document.querySelector('.pi-composer-wrap > .pi-composer')?.before(botSetup.element);
    // Careful presets: the Bot's approval requests become an inline card in Bot mode.
    const botApproval = window.PiBot?.approvalCards({
        enabled: () => state.botMode,
        respond: payload => sendExtensionResponse(payload),
        face: () => botUi?.face('sm') || document.createElement('span'),
        name: () => botUi?.identity()?.name || '',
        // "Always allow" saves the offered grant first; the step is then allowed only if this
        // conversation (Bot window, session and socket) is still the one showing the request.
        remember: rule => botUi.rememberRule(rule),
        owner: () => JSON.stringify([state.cwd, state.session?.id, state.socketGeneration, botUi?.current()]),
        notify: message => toast(message, 'info'),
        changed: () => renderPendingBanner()
    });
    if (botApproval) document.querySelector('.pi-composer-wrap > .pi-composer')?.before(botApproval.element);
    const panelOwns = event => userQuestions.owns(event) || Boolean(botSetup?.owns(event)) || Boolean(botApproval?.owns(event));
    const questionReceipts = window.PiUserQuestion.receipts(id => state.toolRows.get(id)?._piToolArgs);
    const scheduleCards = window.PiBotScheduleCards.create({ api: apiFetch, notify: toast,
        context: () => JSON.stringify([state.cwd, state.session?.id]), generation: () => state.socketGeneration });
    // Topics the Bot opened: a receipt with an explicit way in; it never switches chats by itself.
    const topicCards = window.PiBotTopics?.receipts({ api: apiFetch, notify: toast,
        context: () => JSON.stringify([state.cwd, state.session?.id]), generation: () => state.socketGeneration });
    const botTurnReceipts = window.PiBotTurns.createReceipts({ enabled: () => state.botMode,
        context: () => JSON.stringify([state.cwd, state.session?.id]), profileId: () => state.bot?.profileId,
        sessionId: () => state.session?.id, args: id => state.toolRows.get(id)?._piToolArgs, notebook: ids => botUi?.openNotebook(ids), settings: () => botUi?.openSettings() });
    const resultCards = message => [botTurnReceipts.render(message), deliveryCards.render(message), questionReceipts.render(message), scheduleCards.render(message), topicCards?.render(message)].filter(Boolean);
    const turnEdits = new window.PiTurnEdits({
        transcript: elements.transcript, showPane: () => filesPanel.showHistory(), copy: copyTextToClipboard, notify: toast,
        viewer: filesPanel.viewer, context: () => ({ cwd: state.cwd, key: JSON.stringify([state.cwd, state.session?.id]), generation: state.socketGeneration })
    });
    filesPanel.bindHistory(turnEdits);

    const subagentRuns = new window.PiSubagentRuns(document.getElementById('pi-subagent-runs'), {
        connected: () => state.connected, toast, changed: () => execution?.update(),
        request: (method, params, timeoutMs) => requestRpc('subagent_control', { method, params }, timeoutMs)
    });
    const nativeControls = new window.PiRuntimeControls({
        connected: () => state.connected,
        changed: () => { subagentRuns.apply(nativeControls.value?.subagents); state.controlsStopping = Boolean(nativeControls.value?.stopping); editorSuggestions.apply(nativeControls.value); setStreaming(state.streaming); },
        toast, copy: copyTextToClipboard,
        take: stop => takeRuntimeQueue(stop),
        readRecovery: async (recoveryId, identity) => {
            const generation = state.socketGeneration, key = state.composerSessionKey;
            const value = await requestRpc('get_recovery_payload', { recoveryId, ...identity }, 60000);
            if (generation !== state.socketGeneration || key !== state.composerSessionKey) throw new Error(translateUi('会话已切换，取回内容未加入当前草稿'));
            return value;
        },
        ack: async (recoveryId, identity) => {
            const generation = state.socketGeneration;
            const value = await requestRpc('ack_recovery', { recoveryId, ...identity });
            return generation === state.socketGeneration ? value : null;
        },
        appendRecovery: payload => {
            if (!state.connected || state.attachmentReads || state.submittingDrafts.has(state.composerSessionKey)) throw new Error(translateUi('请等待连接、附件读取或消息投递完成'));
            const restored = attachments.fromPayload(payload);
            const text = elements.input.value + (elements.input.value && restored.text ? '\n\n' : '') + restored.text;
            const files = [...state.attachmentFiles, ...restored.files];
            attachments.validateDraft(text, files);
            elements.input.value = text; state.attachmentFiles = files; renderAttachments(); autoResizeInput();
        },
        append: text => {
            if (!state.connected || state.attachmentReads || state.submittingDrafts.has(state.composerSessionKey)) throw new Error(translateUi("请等待连接、附件读取或消息投递完成"));
            const draft = `${elements.input.value}${elements.input.value ? '\n\n' : ''}${text}`;
            attachments.validateDraft(draft, state.attachmentFiles);
            elements.input.value = draft; autoResizeInput();
        }
    });

    const editorSuggestions = new window.PiEditorSuggestions({
        connected: () => state.connected, text: () => elements.input.value, toast,
        canAutofill: () => state.connected && elements.input.value === '' && !state.attachmentFiles.length && !state.attachmentReads && !state.submittingDrafts.has(state.composerSessionKey),
        ack: (runtimeId, draftId) => requestRpc('ack_extension_draft', { runtimeId, draftId }),
        accept: (text, mode) => {
            if (!state.connected || state.attachmentReads || state.submittingDrafts.has(state.composerSessionKey)) { toast(translateUi("请等待附件读取或消息提交结束"), 'info'); return false; }
            const draft = mode === 'replace' ? text : elements.input.value + (elements.input.value ? '\n\n' : '') + text;
            try { attachments.validateDraft(draft, state.attachmentFiles); }
            catch (e) { toast(e.message, 'error'); return false; }
            elements.input.value = draft; autoResizeInput(); return true;
        }
    });

    const historyView = new window.PiHistoryView({
        context: () => ({ key: JSON.stringify([state.cwd, state.session?.id]), generation: state.socketGeneration, session: state.session, connected: state.connected,
            busy: state.treeBusy || state.streaming || state.shellBusy || state.compacting || state.compactRequested || state.controlRequested || state.resourceRequested || state.pendingUi.size > 0 || state.attachmentReads || state.submittingDrafts.has(state.composerSessionKey) }),
        request: (type, input, timeout = 45000) => requestRpc(type, input, timeout), copy: copyTextToClipboard, toast, renderMarkdown,
        navigationBusy: busy => { if (state.treeBusy !== busy) { state.treeBusy = busy; setStreaming(state.streaming); } },
        useDraft: (draft, onlyEmpty) => {
            if (!state.connected || state.attachmentReads || state.submittingDrafts.has(state.composerSessionKey) || state.streaming || state.compacting) {
                if (onlyEmpty) return false;
                throw new Error(translateUi("请等待连接、任务和附件读取完成后追加"));
            }
            if (onlyEmpty && (elements.input.value || state.attachmentFiles.length)) return false;
            const images = draft.images.map((image, i) => ({ id: `tree-${Date.now()}-${i}`, kind: 'image', name: translateUi("原问题图片 {0}", i + 1), data: image.data, mimeType: image.mimeType, preview: `data:${image.mimeType};base64,${image.data}` }));
            const text = `${elements.input.value}${elements.input.value && draft.message ? '\n\n' : ''}${draft.message}`;
            const files = [...state.attachmentFiles, ...images];
            attachments.validateDraft(text, files); elements.input.value = text; state.attachmentFiles = files; renderAttachments(); autoResizeInput();
            return true;
        },
        showPane: mode => sideChat.showPane(mode),
        locate: async entryId => {
            // Archived (pre-compaction) records load their segment before locating.
            const node = timeline?.nodeFor(entryId) || await archive?.revealEntry(entryId);
            return locateTranscriptNode(node, true);
        },
        canLocate: entryId => Boolean(timeline?.nodeFor(entryId) || archive?.has(entryId))
    });

    // Unfold, scroll to and briefly highlight one transcript node: question outline
    // jumps and the history panel's "show in conversation".
    function locateTranscriptNode(node, closeOverlay) {
        if (!node?.isConnected || !transcriptView.reveal(node)) return false;
        if (closeOverlay && document.querySelector('.pi-workbench').classList.contains('pi-inspector-overlay')) elements.inspector.classList.remove('open');
        transcriptScroll.scrollToNode(node);
        node.classList.remove('pi-transcript-located'); void node.offsetWidth; node.classList.add('pi-transcript-located');
        node.addEventListener('animationend', () => node.classList.remove('pi-transcript-located'), { once: true });
        return true;
    }
    // Background history reads (outline bookmarks, archived turns) run one at a time so the
    // history panel keeps a slot of the worker's two. Only the read-only "busy" refusal is
    // retried, once; writes never pass through here.
    let backgroundHistoryChain = Promise.resolve();
    function backgroundHistory(type, input, timeout = 45000) {
        // A read queued for one thread or connection never reaches another one.
        const key = JSON.stringify([state.cwd, state.session?.id]), generation = state.socketGeneration;
        const current = () => key === JSON.stringify([state.cwd, state.session?.id]) && generation === state.socketGeneration;
        const send = async () => {
            // Opening a thread also refreshes its model catalog, which takes the worker's
            // operation lock. Wait for that local operation instead of racing its history read.
            while (current() && state.modelRefreshOp?.finished) await state.modelRefreshOp.finished;
            if (!current()) {
                return Promise.reject(Object.assign(new Error(translateUi("线程已切换")), { stale: true }));
            }
            return requestRpc(type, input, timeout);
        };
        const attempt = async () => {
            try { return await send(); } catch (error) {
                const busy = ['历史查询正在进行，请稍后重试', '会话正在执行命令、切换或重新加载，请稍后查询历史'].some(text => error.message === text || error.message === translateUi(text));
                if (!busy) throw error;
                await new Promise(resolve => setTimeout(resolve, 1200));
                return send();
            }
        };
        const run = backgroundHistoryChain.then(attempt, attempt);
        backgroundHistoryChain = run.catch(() => {});
        return run;
    }
    const historyRead = (type, input, timeout = 45000) => type === 'set_history_bookmark' ? requestRpc(type, input, timeout) : backgroundHistory(type, input, timeout);

    // Read-only pre-compaction turns above the live transcript, loaded in segments on demand.
    const archive = window.PiTranscriptArchive?.create({
        scroller: $('pi-transcript'), content: elements.transcript, container: $('pi-transcript-archive'), track: $('pi-transcript-track'),
        request: backgroundHistory, scroll: transcriptScroll, toast,
        context: () => ({ key: JSON.stringify([state.cwd, state.session?.id]), generation: state.socketGeneration, session: state.session, connected: state.connected }),
        render: renderArchivedMessage,
        openEntry: (entryId, view) => historyView.show(entryId, view),
        onChange: () => timeline?.archiveChanged(),
        // A Bot never mentions compaction: its earlier turns are simply earlier conversation.
        labels: () => state.botMode ? { head: count => count ? translateUi("更早的聊天 · {0} 条", count) : translateUi("更早的聊天"), note: () => '' } : null
    });
    // Earlier generations of a Bot window, above the current generation's own earlier turns.
    const botHistoryHost = document.createElement('section');
    botHistoryHost.id = 'pi-bot-history'; botHistoryHost.hidden = true;
    $('pi-transcript-archive').before(botHistoryHost);
    const botHistory = window.PiBot?.history({ host: botHistoryHost, api: apiFetch, scroll: transcriptScroll,
        current: () => state.botMode && state.bot && state.connected ? state.bot : null,
        archive: { scroller: $('pi-transcript'), content: elements.transcript, scroll: transcriptScroll, toast, render: renderArchivedMessage,
            context: () => ({ key: JSON.stringify([state.cwd, state.session?.id]), generation: state.socketGeneration, session: state.session, connected: state.connected }),
            openEntry: () => toast(translateUi("更早的聊天只能在这里回看"), 'info') } });
    // Codex-style question outline with previews and native-label bookmarks.
    const timeline = window.PiTranscriptTimeline?.create({
        host: $('pi-transcript').parentElement, scroller: $('pi-transcript'), content: elements.transcript, archive,
        anchors: () => state.messageAnchors,
        context: () => ({ key: JSON.stringify([state.cwd, state.session?.id]), generation: state.socketGeneration, session: state.session, connected: state.connected, streaming: state.streaming }),
        request: historyRead, toast,
        locate: node => locateTranscriptNode(node, false),
        openHistory: () => historyView.open('search')
    });

    const conversationSearch = new window.PiSessionSearch({
        api: apiFetch, cwd: () => state.cwd, toast,
        contextKey: () => 'chat',
        open: async (row, q) => {
            const navigation = beginConversationNavigation();
            const data = await apiFetch('/api/pi/sessions?cwd=' + encodeURIComponent(row.cwd));
            if (!isCurrentNavigation(navigation)) return;
            const session = data.sessions.find(s => s.id === row.sessionId);
            if (!session) throw new Error(translateUi("线程已被移动或删除，请重新搜索"));
            if (state.session?.ephemeral && !confirm(translateUi("打开搜索结果会结束当前临时会话，是否继续？"))) return;
            if (!await navigateToSession(session, navigation) || !isCurrentNavigation(navigation, row.cwd) || state.session?.id !== row.sessionId) return;
            historyView.sync(); historyView.query.value = q; historyView.scope.value = 'all';
            historyView.open(); historyView.queueSearch(0);
            await historyView.openEntry(row.entryId, Math.max(0, row.matchOffset - 1000), 'body');
        }
    });

    const composer = new window.PiComposerTools({
        context: () => ({ cwd: state.cwd, key: JSON.stringify([state.composerSessionKey, state.socketGeneration]), connected: state.connected,
            submitting: state.submittingDrafts.has(state.composerSessionKey), submissionVersion: state.composerSubmissionVersion }),
        api: apiFetch, toast, changed: autoResizeInput, reload: reloadResources,
        locals: () => LOCAL_COMMANDS.filter(c => c.name !== 'btw' || sideChat.enabled).map(c =>
            c.name === 'tree' && !historyView.tree.enabled ? { ...c, available: false, description: translateUi("当前后端尚未启用会话树") } :
            c.name === 'trust' && !state.nativeSettings ? { ...c, available: false, description: translateUi("当前后端尚未启用项目信任设置") } :
            ['import', 'export'].includes(c.name) && !transfer.enabled
                ? { ...c, available: false, description: translateUi("当前后端尚未启用会话导入与导出，请启用后刷新页面") } : c),
        commands: commands => { state.commands = commands; }
    });

    voice = window.PiComposerVoice ? new window.PiComposerVoice({
        api: apiFetch, toast, copy: copyTextToClipboard,
        context: () => ({ cwd: state.cwd, key: state.composerSessionKey, generation: state.socketGeneration, connected: state.connected,
            submitting: state.submittingDrafts.has(state.composerSessionKey), submissionVersion: state.composerSubmissionVersion }),
        append: text => {
            if (!state.connected || state.submittingDrafts.has(state.composerSessionKey)) return false;
            const draft = elements.input.value + (elements.input.value ? '\n\n' : '') + text;
            attachments.validateDraft(draft, state.attachmentFiles);
            elements.input.value = draft; autoResizeInput(); elements.input.focus(); return true;
        }
    }) : null;

    realtimeVoice = window.PiRealtimeVoice ? new window.PiRealtimeVoice({
        api: apiFetch, toast, token: () => state.token,
        context: () => {
            const tab = window.PiWorkspaceRoute?.current().tab;
            const connected = state.connected && state.socket?.readyState === WebSocket.OPEN && ['chat', 'bot'].includes(tab);
            const runtimeId = nativeControls.value?.runtimeId;
            const session = state.session;
            return { cwd: state.cwd, key: state.composerSessionKey, generation: state.socketGeneration,
                route: location.hash, routeEpoch: state.navigationEpoch, navigation: state.projectSelectionEpoch, connected,
                submitting: state.submittingDrafts.has(state.composerSessionKey),
                agent: connected && session?.id && !session.ephemeral && runtimeId ? {
                    sessionId: session.id, runtimeId, title: getSessionTitle(session), profile: session.agentProfile?.name,
                    modelName: state.model?.name || state.model?.id,
                    step: state.streaming && state.threadStatus === translateUi('执行中') ? taskProgress.value?.plan.find(item => item.status === 'in_progress')?.step : '',
                    status: state.threadStatus || elements.agentState.textContent, pending: state.pendingUi.size > 0
                } : null };
        },
        prepareAgent: () => requestRpc('prepare_realtime_agent_voice'),
        reviewConfirmation: () => { if (!elements.requestDialog.open) openPendingRequest(); },
        focusThread: ({ compose = false } = {}) => {
            if (!isViewingSession()) return;
            elements.inspector.classList.remove('open');
            elements.sessionPane.classList.remove('open');
            if (compose) elements.input.focus();
            else {
                elements.transcript.tabIndex = -1;
                elements.transcript.focus({ preventScroll: true });
            }
        },
        beforeStart: () => voice?.cancel(),
        append: text => {
            if (!state.connected || state.submittingDrafts.has(state.composerSessionKey)) return false;
            const draft = elements.input.value + (elements.input.value ? '\n\n' : '') + text;
            attachments.validateDraft(draft, state.attachmentFiles);
            elements.input.value = draft; autoResizeInput(); return true;
        }
    }) : null;

    if (window.marked) {
        window.marked.setOptions({ gfm: true, breaks: true });
    }

    function escapeHtml(value) {
        return String(value ?? '').replace(/[&<>"']/g, char => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        }[char]));
    }

    function markdownBase() {
        return /^[a-z]:[\\/]/i.test(state.cwd || '') ? state.cwd.replace(/\\/g, '/') + '/' : '';
    }
    function renderMarkdown(text) {
        const source = String(text || '');
        if (!window.marked || !window.DOMPurify) return `<p>${escapeHtml(source).replace(/\n/g, '<br>')}</p>`;
        return window.PiFileViewer.markdown(source, markdownBase());
    }
    function renderStreamingMarkdown(root, text, decorate) {
        window.PiFileViewer.renderStreamingMarkdown(root, text, { base: markdownBase(), decorate });
    }

    function apiHeaders(extra = {}) {
        return {
            ...(state.token ? { Authorization: `Bearer ${state.token}` } : {}),
            ...extra
        };
    }

    async function apiFetch(url, options = {}) {
        const response = await (window.WorkspaceAccess?.fetch || fetch)(url, {
            ...options,
            headers: apiHeaders(options.headers || {})
        });
        let data = null;
        try {
            data = await response.json();
        } catch {}
        if (response.status === 401) {
            showTokenDialog();
            throw new Error(translateUi("需要 Pi Web 访问令牌"));
        }
        if (!response.ok) throw Object.assign(new Error(translateUi(data?.error || `HTTP ${response.status}`)), { status: response.status, data, code: data?.code || data?.errorCode });
        return data;
    }

    function toast(message, type = 'info', timeout = 4200) {
        message = translateUi(message);
        const item = document.createElement('div');
        item.className = `pi-toast ${type}`;
        item.innerHTML = `<i class="fa-solid ${type === 'error' ? 'fa-circle-exclamation' : type === 'success' ? 'fa-circle-check' : 'fa-circle-info'}"></i><span></span>`;
        item.querySelector('span').textContent = message;
        elements.toastRegion.appendChild(item);
        requestAnimationFrame(() => item.classList.add('visible'));
        setTimeout(() => {
            item.classList.remove('visible');
            setTimeout(() => item.remove(), 220);
        }, timeout);
    }

    // Transcript placeholder while a thread opens or the saved thread is being restored.
    // The label follows connection phases (setConnection); the skeleton keeps the reading layout.
    function transcriptLoadingMarkup(label, placeholder = '') {
        const skeleton = window.PiSkeleton?.html('chat', { rows: 2, decorative: true }) || '';
        return `<div class="pi-transcript-loading" role="status" aria-live="polite" aria-busy="true"${placeholder ? ` data-placeholder="${placeholder}"` : ''}><span class="pi-transcript-loading-label"><span class="pi-spinner" aria-hidden="true"></span><span data-loading-label>${escapeHtml(label)}</span></span>${skeleton}</div>`;
    }

    // Boot and restore placeholders give way to the real welcome page once the answer is known.
    function settleTranscriptPlaceholder() {
        if (state.session || state.transcriptBooting || state.pendingRestore) return;
        if (elements.transcript.querySelector(':scope > .pi-transcript-loading[data-placeholder]')) renderEmptySession();
    }

    function setConnection(kind, text) {
        elements.connectionBanner.dataset.state = kind;
        elements.connectionText.textContent = text;
        if (state.botMode && (kind === 'connecting' || kind === 'error')) botUi?.status(kind === 'connecting' ? 'connecting' : 'offline');
        // Only the loading placeholder follows connection phases. Reconnecting
        // an already visible transcript must not replace the reader's content.
        const loading = elements.transcript.querySelector('.pi-transcript-loading');
        // Boot/restore placeholders only follow progress and errors; an interim idle text would flash.
        if (loading && !(kind === 'idle' && loading.dataset.placeholder)) {
            loading.setAttribute('role', kind === 'error' ? 'alert' : 'status');
            loading.setAttribute('aria-busy', String(kind === 'connecting'));
            loading.querySelector('.pi-spinner')?.toggleAttribute('hidden', kind !== 'connecting');
            const label = loading.querySelector('[data-loading-label]');
            if (label) label.textContent = text;
        }
    }

    // One projection for the footer: related work does not lock the main composer.
    function refreshAgentState() {
        if (state.connected) setAgentState('connected', translateUi('空闲'), state.model?.id || 'Agent');
    }

    function setAgentState(kind, title, detail) {
        const labels = [];
        let threadTitle;
        if (state.connected) {
            const controls = nativeControls.value;
            const side = sideChat.activity();
            const runs = controls?.subagents?.snapshot?.runs || [];
            const active = runs.filter(run => ['queued', 'running'].includes(run.state)).length;
            const attention = runs.filter(window.PiSubagentRuns.needsReview).length;
            const append = (label, fromThread = true) => {
                labels.push(label);
                if (fromThread && !threadTitle) threadTitle = label;
            };
            const add = (condition, text, fromThread = true) => { if (condition) append(translateUi(text), fromThread); };
            add(state.pendingUi.size > 0, '等待确认');
            add(controls?.stopping || state.controlRequested, '正在停止 / 取回');
            add(side.waiting, '侧聊等待确认', false);
            add(state.treeBusy, '正在切换对话位置');
            add(state.resourceRequested, '正在重新加载原生资源');
            add(state.shellBusy, 'Shell 执行中');
            add(state.retrying || state.compaction?.status === 'retrying', '重试中');
            add(state.compacting || state.compactRequested, '压缩中');
            add(state.streaming, '执行中');
            add(state.modelRefreshOp, '正在刷新模型');
            if (attention) append(translateUi('子 Agent 需处理 · {0}', attention));
            if (active) append(translateUi('子 Agent 运行中 · {0}', active));
            else add(controls?.subagents?.background?.active, '后台工作进行中');
            add(side.busy, '侧聊运行中', false);
            add(side.starting, '正在启动侧聊', false);
            add(side.uncertain, '侧聊状态待核对', false);
            const queued = (controls?.queue?.steering?.length || 0) + (controls?.queue?.followUp?.length || 0);
            if (queued) append(translateUi('待执行 {0} 条', queued));
            title = labels[0] || translateUi('空闲');
            kind = state.pendingUi.size || side.waiting || side.uncertain || attention && !active && !state.streaming && !side.busy && !controls?.subagents?.background?.active
                ? 'waiting' : labels.length ? 'working' : 'connected';
            detail = state.model ? `${state.model.provider}/${state.model.id}` : 'Agent';
        }
        execution?.update();
        state.threadStatus = state.connected ? threadTitle || translateUi('空闲') : title;
        elements.agentStateDot.dataset.state = kind;
        if (state.botMode) {
            const controls = nativeControls.value;
            const queue = (controls?.queue?.steering?.length || 0) + (controls?.queue?.followUp?.length || 0);
            const runs = controls?.subagents?.snapshot?.runs || [];
            const active = runs.filter(run => ['queued', 'running'].includes(run.state)).length;
            const attention = runs.filter(window.PiSubagentRuns.needsReview).length;
            const working = Boolean(state.streaming || state.shellBusy || state.compacting || state.retrying || state.resourceRequested
                || controls?.subagents?.background?.active || runs.some(run => run.state === 'running'));
            const queued = queue > 0 || runs.some(run => run.state === 'queued');
            const phase = transcriptActivity?.phase?.kind;
            const thinking = working && !state.shellBusy && !state.compacting && !state.retrying
                && !runs.some(run => run.state === 'running') && (phase === 'thinking' || phase === 'waiting' && !transcriptActivity?.phase?.afterTool);
            const pending = state.pendingUi.size;
            const attentionLabel = pending ? ([...state.pendingUi.values()].some(item => userQuestions.owns(item)) ? translateUi('等你回复') : translateUi('等你确认'))
                + (pending > 1 ? ` · ${pending}` : '') : translateUi('等你处理');
            const mainWaiting = pending > 0 || attention > 0 && !active && !working;
            const mainLabel = mainWaiting ? attentionLabel : controls?.stopping || state.controlRequested ? translateUi('正在停止 / 取回')
                : state.compacting ? translateUi('压缩中') : state.retrying ? translateUi('重试中')
                    : working ? translateUi('执行中') : queued ? (queue ? translateUi('待执行 {0} 条', queue) : translateUi('子 Agent 运行中 · {0}', active)) : translateUi('空闲');
            botUi?.status(!state.connected ? (kind === 'connecting' ? 'connecting' : 'offline') : mainWaiting ? 'waiting' : working ? 'working' : 'connected',
                { key: botMotionKey(), label: mainLabel, working, thinking, queued, attentionLabel,
                    sleepAllowed: !labels.length && !state.submittingDrafts.size && !state.attachmentReads && !state.treeBusy,
                    stopping: Boolean(controls?.stopping || state.controlRequested) });
        }
        sideChat.current?.updateMain();
        if (state.botMode) botUi?.sideActivity(sideChat.activity());
        elements.agentState.textContent = title;
        elements.agentDetail.textContent = detail;
        elements.agentState.parentElement.title = [...labels, detail].join('\n');
        if (realtimeVoice?.dialog?.open || realtimeVoice?.isCallActive()) realtimeVoice.sync();
    }

    function formatTokens(value) {
        const n = Number(value);
        if (!Number.isFinite(n)) return '--';
        if (n >= 1000000) return `${(n / 1000000).toFixed(n >= 10000000 ? 0 : 1)}M`;
        if (n >= 1000) return `${(n / 1000).toFixed(n >= 100000 ? 0 : 1)}k`;
        return String(n);
    }

    function formatDate(value) {
        if (!value) return '';
        const date = new Date(value);
        const now = new Date();
        if (date.toDateString() === now.toDateString()) {
            return date.toLocaleTimeString(globalThis.PiI18n?.locale || 'zh-CN', { hour: '2-digit', minute: '2-digit' });
        }
        return date.toLocaleDateString(globalThis.PiI18n?.locale || 'zh-CN', { month: '2-digit', day: '2-digit' });
    }

    function truncate(value, length = 72) {
        const text = String(value || '').replace(/\s+/g, ' ').trim();
        return text.length > length ? `${text.slice(0, length)}...` : text;
    }

    function showTokenDialog() {
        if (window.WorkspaceAccess?.requireLogin()) return;
        elements.tokenDialog.classList.remove('hidden');
        setTimeout(() => elements.tokenInput.focus(), 0);
    }

    window.PiUpdateNotifications.start({ apiFetch });
    window.PiFeatures.configureCron({ api: apiFetch, currentCwd: () => state.cwd });
    const cronAddButton = document.createElement('button');
    cronAddButton.id = 'pi-cron-add-button'; cronAddButton.type = 'button'; cronAddButton.hidden = true;
    cronAddButton.disabled = true; cronAddButton.tabIndex = -1; cronAddButton.setAttribute('role', 'menuitem');
    const cronAddIcon = document.createElement('i'); cronAddIcon.className = 'fa-regular fa-calendar-check'; cronAddIcon.setAttribute('aria-hidden', 'true');
    const cronAddLabel = document.createElement('span'); cronAddLabel.textContent = translateUi('创建定时任务');
    const cronAddHelp = document.createElement('small'); cronAddHelp.textContent = translateUi('在当前会话中安排任务');
    cronAddLabel.append(cronAddHelp); cronAddButton.append(cronAddIcon, cronAddLabel);
    $('pi-schedule-button').after(cronAddButton);
    const wechat = document.createElement('button');
    wechat.id = 'pi-wechat-add-button'; wechat.type = 'button'; wechat.hidden = true;
    wechat.tabIndex = -1; wechat.setAttribute('role', 'menuitem');
    const channelIcon = document.createElement('i'); channelIcon.className = 'fa-regular fa-comments'; channelIcon.ariaHidden = 'true';
    const channelLabel = document.createElement('span'), channelHelp = document.createElement('small');
    wechat.append(channelIcon, channelLabel); cronAddButton.after(wechat);
    const wechatTarget = () => state.messageChannels && !state.botMode && state.session && !state.session.ephemeral
        ? { cwd: state.cwd, sessionId: state.session.id } : null;
    function showWechat(bound) {
        channelLabel.textContent = bound ? translateUi('管理微信连接') : translateUi('连接微信…');
        channelHelp.textContent = bound ? translateUi('当前线程已绑定微信') : translateUi('在微信中继续当前对话');
        channelLabel.append(channelHelp);
    }
    let channelCheck = 0;
    $('pi-composer-add-menu').addEventListener('pi:opening', async () => {
        const target = wechatTarget(), revision = ++channelCheck;
        wechat.hidden = !target;
        if (!target) return;
        showWechat(false);
        try {
            const { bindings } = await apiFetch('/api/pi/channels');
            if (revision === channelCheck && state.session?.id === target.sessionId && state.cwd === target.cwd && !wechat.parentElement.hidden) {
                showWechat(bindings?.some(b => b.cwd === target.cwd && b.sessionId === target.sessionId && !b.bot));
                composer.placeActions();
            }
        } catch { /* The settings page handles channel availability. */ }
    });
    wechat.addEventListener('click', () => {
        const channelTarget = wechatTarget();
        if (channelTarget) window.dispatchEvent(new CustomEvent('workspace:open-settings', { detail: { tab: 'channels', channelTarget } }));
    });
    cronAddButton.addEventListener('click', () => {
        if (cronAddButton.disabled || !state.scheduledTasks || !state.session || state.session.ephemeral) return;
        window.PiWorkspaceRoute.navigate('cron', { cwd: state.cwd, sessionId: state.session.id });
    });
    const taskResults = window.PiTaskResults?.create({ root: document.getElementById('pi-task-results'), fetch: apiFetch,
        scope: () => state.session && !state.session.ephemeral ? { cwd: state.cwd, id: state.session.id, generation: state.socketGeneration,
            busy: !state.connected || state.compacting || state.compactRequested || state.controlRequested || state.resourceRequested || state.shellBusy } : null,
        changed: () => execution?.update(), link: appendAgentThreadLink, error: message => toast(message, 'error'), locate: locateTaskResult });
    function latestFailedTool() {
        if (!state.streaming || !state.failedToolId) return null;
        const row = state.toolRows.get(state.failedToolId);
        return row?.isConnected && row.dataset.toolId === state.failedToolId && row.dataset.state === 'error' ? row : null;
    }
    execution = window.PiExecutionSummary.create({
        root: $('pi-execution-summary'),
        read() {
            if (!state.connected || !state.session || state.botMode) return null;
            const phase = transcriptActivity?.phase, controls = nativeControls.value;
            return { phase, phaseLabel: phase && phase.kind !== 'tool' ? transcriptActivity.label(phase) : '',
                plan: taskProgress.value?.plan, results: taskResults?.overview,
                failure: latestFailedTool()?.dataset.toolName, uncertain: state.uncertainDrafts.has(state.composerSessionKey),
                runs: subagentRuns.rows(), background: subagentRuns.background?.active,
                streaming: state.streaming, compacting: state.compacting || state.compactRequested, retrying: state.retrying,
                stopping: controls?.stopping || state.controlRequested, shell: state.shellBusy, pending: state.pendingUi.size,
                queued: (controls?.queue?.steering?.length || 0) + (controls?.queue?.followUp?.length || 0) };
        },
        review: openPendingRequest,
        locateFailure() {
            const row = latestFailedTool();
            if (!row) return;
            row.open = true;
            row._piEnsureDetails?.();
            if (locateTranscriptNode(row, true)) row.querySelector('summary')?.focus({ preventScroll: true });
        },
        async verifyDelivery() {
            const generation = state.socketGeneration, key = state.composerSessionKey;
            if (state.checkingDelivery === generation || !state.uncertainDrafts.has(key)) return;
            state.checkingDelivery = generation;
            try {
                const refreshed = await reconcileSession();
                if (generation !== state.socketGeneration || key !== state.composerSessionKey || !state.connected || !state.uncertainDrafts.has(key)) return;
                if (refreshed) {
                    if (!elements.queue.hidden) nativeControls.button.click();
                    toast(translateUi('已刷新当前状态；请同时核对运行队列与取回内容。'), 'info');
                } else if (refreshed === undefined) toast(translateUi('上次发送结果不确定，草稿已保留，请先核对会话'), 'info');
            } finally { if (state.checkingDelivery === generation) state.checkingDelivery = null; }
        },
        work() {
            elements.inspector.classList.remove('open');
            if (innerWidth <= 900) elements.sessionPane.classList.add('open');
            const filter = elements.sessionFilters.querySelector('[data-filter="work"]');
            filter.click(); filter.focus();
        },
        details() {
            sideChat.showPane('details');
            const reply = $('pi-reply-usage');
            if (!reply.hidden) { reply.open = true; reply.querySelector('summary').focus(); }
            else $('pi-inspector-details').scrollTop = 0;
        }
    });
    // A result chip row jumps to the delivered card: unfold its turn, open its body and scroll to it.
    function locateTaskResult(deliveryId) {
        const card = [...elements.transcript.querySelectorAll('.pi-agent-card[data-agent-card="result"]')].find(node => node.dataset.deliveryId === deliveryId);
        if (!card || !transcriptView.reveal(card)) return false;
        if (document.querySelector('.pi-workbench').classList.contains('pi-inspector-overlay')) elements.inspector.classList.remove('open');
        const body = card.querySelector('.pi-agent-card-body');
        if (body && !body.open) body.open = true;
        requestAnimationFrame(() => requestAnimationFrame(() => {
            if (!card.isConnected) return;
            transcriptScroll.scrollToNode(card);
            card.classList.remove('pi-agent-card-located'); void card.offsetWidth; card.classList.add('pi-agent-card-located');
        }));
        return true;
    }
    // The reload button (U2.4) stays disabled while the session is busy, matching reloadResources().
    function knowledgeBusy() {
        return !state.connected || state.streaming || state.compacting || state.compactRequested || state.controlRequested
            || state.resourceRequested || state.pendingUi.size > 0;
    }
    const chatKnowledge = window.PiChatKnowledge?.create({ root: document.getElementById('pi-chat-knowledge'), fetch: apiFetch,
        transcript: elements.transcript, anchors: () => state.messageAnchors,
        agentName: () => state.botMode ? botUi?.identity()?.name || '' : '',
        scope: () => state.connected && state.session?.agentProfile?.id && !state.session.ephemeral && state.profileLearningSupported
            ? { cwd: state.cwd, sessionId: state.session.id, profileId: state.session.agentProfile.id, generation: state.socketGeneration, busy: knowledgeBusy() } : null });
    // Media plans become confirmation cards in the conversation (chat is the main media entry).
    const mediaRequests = window.PiMediaRequests?.create({ fetch: apiFetch });
    let accessBootstrapped = false;
    async function bootstrap() {
        await window.WorkspaceAccess?.ready;
        if (window.WorkspaceAccess?.supported) {
            state.token = '';
            if (!window.WorkspaceAccess.authenticated) return;
        }
        elements.projectButton.disabled = true;
        setConnection('connecting', translateUi("正在连接 Agent"));
        try {
            const status = await apiFetch('/api/pi/status');
            state.scheduledTasks = status.scheduledTasks === true;
            state.messageChannels = status.messageChannels === true;
            cronAddButton.hidden = !state.scheduledTasks;
            accessBootstrapped = true;
            state.modelCatalogSupported = status.modelCatalog === true;
            state.standaloneSupported = status.standaloneSessions === true;
            state.composerProjectChoiceSupported = status.composerProjectChoice === true;
            state.nativeDirectoryPicker = status.nativeDirectoryPicker?.available === true;
            state.nativeReveal = status.nativeReveal;
            syncReveal();
            $('pi-native-picker-section').hidden = !state.nativeDirectoryPicker;
            taskResults?.setEnabled(status.agentTaskResults === true);
            state.runtimeConfiguration = status.runtimeConfiguration === true;
            conversationSearch.setEnabled(status.sessionSearch === true);
            state.extensionDrafts = status.extensionDrafts === true;
            state.userShell = status.userShell === true;
            state.queueModes = status.queueModes === true;
            if (titleEditor) { titleEditor.enabled = status.sessionTitles === true; titleEditor.modelSelection = status.sessionTitleModels === true; }
            transfer.setEnabled(status.sessionTransfer === true);
            transfer.movesEnabled = status.sessionMoves === true;
            historyView.setEnabled(status.historySearch === true);
            timeline?.setEnabled(status.historySearch === true);
            archive?.setEnabled(status.historySearch === true && status.historyArchive === true);
            historyView.setCapabilities(status);
            filesPanel.viewer.setEnabled(status.fileViewer === true);
            filesPanel.setEnabled(status.fileBrowser === true);
            filesPanel.setCapabilities({ previews: status.filePreviews === true, deliverables: status.deliverables === true, roots: status.fileRoots === true, downloads: status.fileDownloads === true, limits: status.fileLimits });
            composer.setEnabled(status.composerTools === true);
            state.composerTools = status.composerTools === true;
            voice?.setEnabled(status.transcription === true);
            realtimeVoice?.setEnabled(status.realtimeVoice === true, status.realtimeVoiceAgent === true);
            documentAttachments.enabled = status.documentUploads === true;
            documentAttachments.generic = status.attachmentUploads === true;
            documentAttachments.audioTranscripts.enabled = status.audioTranscription === true;
            state.documentStorageSupported = status.documentStorage === true && Boolean(documentStorage);
            state.sessionImageStorageSupported = status.sessionImageStorage === true;
            for (const button of [documentStorageOpen, documentStorageSettings]) {
                button.hidden = !state.documentStorageSupported; button.disabled = !state.cwd;
            }
            state.nativeSettings = status.nativeSettings === true;
            state.nativeResources = status.nativeResources === true;
            extensionAssistant.setEnabled(status.extensionAssistant === true);
            state.systemPrompts = status.systemPrompts === true;
            state.profileLearningSupported = status.profileLearning === true;
            state.agentProfilesEnabled = status.agentProfiles === true;
            if (status.agentProfiles === true) {
                void apiFetch('/api/pi/profiles').then(data => {
                    if (Array.isArray(data?.profiles)) { state.profileInventory = data.profiles; syncActualIdentity(); }
                }).catch(() => {});
            }
            window.dispatchEvent(new CustomEvent('workspace:agent-profiles-status', { detail: { enabled: status.agentProfiles === true, autoLearn: status.profileMemory?.installed === true && status.profileMemory?.autoLearn === true } }));
            nativeContext.sync();
            state.roots = status.projectRoots || [];
            state.defaultProject = status.defaultProject || state.roots[0] || null;
            state.projectIdentity = status.projectIdentity === true;
            state.manualUnread = status.manualUnread === true;
            state.archiveEnabled = status.archives === true;
            conversationSearch.setArchivesEnabled(state.archiveEnabled);
            workflows.setEnabled(status.sessionWorkflows === true, status.sessionForkRequests === true, status.buddyTopicForks === true);
            sideChat.setEnabled(status.sideChat === true, status.sideChatContext === true, status.sideChatRetention === true, status.sideChatTools === true, status.sideChatModels === true, status.sideChatLifecycle === true, status.sideChatAttachments !== false && status.documentUploads !== false);
            window.PiReplyTts.setEnabled(status.replyTts === true);
            elements.tokenDialog.classList.add('hidden');
            $('workspace-bot-toggle').hidden = status.bots !== true;
            document.body.classList.toggle('pv-bots-on', status.bots === true);
            if (window.PiWorkspaceRoute?.current().tab === 'assistant') {
                // Opened at an old assistant link: leave the retired page before anything loads there.
                await leaveAssistantPage(window.PiWorkspaceRoute?.current().params);
            }
            const initialParams = window.PiWorkspaceRoute?.current().params;
            // Global discovery may scan every native project. Reserve it, but validate
            // the saved cwd and visibility independently so its own thread can open first.
            const selectionEpoch = state.projectSelectionEpoch;
            const discovery = loadProjects();
            void discovery.catch(() => {}); // The fallback below still observes failures.
            let restored = false;
            const savedProject = localStorage.getItem('pi.web.cwd');
            if (!state.botMode && transfer.movesEnabled && initialParams?.get('cwd') && initialParams?.get('sessionId')) {
                const result = await apiFetch('/api/pi/sessions/' + encodeURIComponent(initialParams.get('sessionId')) + '/resolve?cwd=' + encodeURIComponent(initialParams.get('cwd')));
                if (selectionEpoch === state.projectSelectionEpoch && !state.botMode) {
                    await navigateToSession(result.session);
                    restored = true;
                }
            }
            if (!restored && !state.botMode && state.projectIdentity && savedProject) {
                const preferenceRevision = state.projectPreferenceRevision;
                try {
                    const [resolved, activity] = await Promise.all([
                        apiFetch(`/api/pi/projects/resolve?cwd=${encodeURIComponent(savedProject)}`),
                        apiFetch('/api/pi/activity', { signal: AbortSignal.timeout(8000) })
                    ]);
                    if (resolved?.cwd && Array.isArray(activity?.hiddenProjects)
                        && !activity.hiddenProjects.includes(resolved.cwd)
                        && !state.hiddenProjects.includes(resolved.cwd)
                        && preferenceRevision === state.projectPreferenceRevision
                        && selectionEpoch === state.projectSelectionEpoch && !state.botMode) {
                        state.projectAliases.set(savedProject, resolved.cwd);
                        await selectProject(resolved.cwd, { restoreSession: true, passive: true });
                        restored = true;
                    }
                } catch { /* Missing validation falls back to the authoritative project list. */ }
            }
            if (!restored && !state.botMode) {
                await discovery;
                if (selectionEpoch === state.projectSelectionEpoch && !state.botMode) {
                    const preferred = state.projectAliases.get(savedProject) || savedProject;
                    const visibleProjects = orderedProjects();
                    const project = visibleProjects.find(item => item.cwd === preferred) || visibleProjects[0];
                    if (project) await selectProject(project.cwd, { restoreSession: true });
                    else { setConnection('idle', translateUi('等待会话')); renderEmptySession(); }
                }
            }
            state.activityEnabled = true;
            void refreshActivity();
            if (state.botMode && botUi) void botUi.activate(window.PiWorkspaceRoute?.current().params || new URLSearchParams());
        } catch (error) {
            if (!elements.tokenDialog.classList.contains('hidden')) return;
            setConnection('error', error.message);
            toast(error.message, 'error');
        } finally {
            elements.projectButton.disabled = false;
            if (accessBootstrapped) { state.transcriptBooting = false; settleTranscriptPlaceholder(); syncComposerProject(); }
        }
    }

    async function loadProjects() {
        const revision = state.projectPreferenceRevision;
        const selectionEpoch = state.projectSelectionEpoch;
        const recentProjects = readStoredArray(RECENT_PROJECTS_KEY)
            .filter(project => project && typeof project.cwd === 'string');
        const recent = [...new Set([localStorage.getItem('pi.web.cwd'), ...recentProjects.map(item => item.cwd),
            ...state.projects.map(item => item.cwd), ...state.expandedProjects].filter(Boolean))].slice(0, 64);
        const query = state.projectIdentity ? `?recent=${encodeURIComponent(JSON.stringify(recent))}` : '';
        let data;
        // The boot placeholder names the step it is actually waiting on.
        if (!state.projectsDiscovered) {
            const label = elements.transcript.querySelector(':scope > .pi-transcript-loading[data-placeholder] [data-loading-label]');
            if (label) label.textContent = translateUi("正在读取项目");
        }
        try { data = await apiFetch(`/api/pi/projects${query}`); }
        catch (error) {
            // A failed discovery is still an answer: stop the placeholder and show the real empty/error state.
            if (!state.projectsDiscovered) { state.projectsDiscovered = true; renderSessions(); }
            throw error;
        }
        state.projectsDiscovered = true;
        if (revision !== state.projectPreferenceRevision || state.visibilityRequests.size || state.pinRequests.size) { renderSessions(); return; }
        for (const { input, cwd } of data.projectAliases || []) {
            state.projectAliases.set(input, cwd);
            if (cwd && cwd !== input) {
                const saved = localStorage.getItem(`pi.web.session:${input}`);
                if (saved && !localStorage.getItem(`pi.web.session:${cwd}`)) localStorage.setItem(`pi.web.session:${cwd}`, saved);
            }
        }
        const canonical = cwd => state.projectAliases.has(cwd) ? state.projectAliases.get(cwd) : cwd;
        state.expandedProjects = new Set([...state.expandedProjects].map(canonical).filter(Boolean));
        const serverProjects = (data.projects || []).map(project => project.standalone ? { ...project, name: translateUi('任务') } : project);
        // Discovery already read native metadata. Seed unopened independent tasks from that
        // projection instead of issuing one HTTP request per workspace on every fresh page.
        for (const project of serverProjects) {
            if (project.standalone && Array.isArray(project.sessions) && !state.projectSessions.has(project.cwd))
                state.projectSessions.set(project.cwd, project.sessions);
        }
        state.pinnedProjects = data.pinnedProjects || [];
        if (selectionEpoch === state.projectSelectionEpoch) applyHiddenProjects(data.hiddenProjects || []);
        else state.hiddenProjects = data.hiddenProjects || [];
        applyArchives(data.archives);
        const projectsByCwd = new Map(serverProjects.map(project => [project.cwd, project]));
        const orderedCwds = [...new Set([
            ...state.projects.map(project => canonical(project.cwd)),
            ...recentProjects.map(project => canonical(project.cwd)),
            ...serverProjects.map(project => project.cwd)
        ].filter(Boolean))];
        state.projects = orderedCwds.map(cwd => {
            const serverProject = projectsByCwd.get(cwd);
            const recentProject = recentProjects.find(project => canonical(project.cwd) === cwd);
            return serverProject || {
                cwd,
                name: recentProject?.name || getProjectName(cwd),
                standalone: data.projectAliases?.find(alias => alias.cwd === cwd)?.standalone
                    ?? state.projects.find(project => project.cwd === cwd)?.standalone ?? recentProject?.standalone ?? false,
                sessionCount: 0,
                modified: recentProject?.modified || null
            };
        });
        localStorage.setItem(RECENT_PROJECTS_KEY, JSON.stringify(state.projects
            .filter(project => !state.hiddenProjects.includes(project.cwd)).slice(0, 24)
            .map(({ cwd, name, modified, standalone }) => ({ cwd, name, modified, standalone }))));
        state.roots = data.roots || state.roots;
        renderProjects();
        renderSessions();
        // Expanded unrelated histories must never delay restoration of the selected thread.
        const saved = localStorage.getItem('pi.web.cwd');
        for (const project of state.projects) {
            if (project.cwd !== state.cwd
                && (state.cwd || project.cwd !== (state.projectAliases.get(saved) || saved))
                && !state.hiddenProjects.includes(project.cwd)
                && (project.standalone || state.expandedProjects.has(project.cwd)) && !state.projectSessions.has(project.cwd))
                void loadSessions(project.cwd).catch(() => {});
        }
    }

    function getProjectName(cwd) {
        return state.projects.find(project => project.cwd === cwd)?.standalone ? translateUi('任务')
            : String(cwd || '').split(/[\\/]/).filter(Boolean).pop() || cwd || translateUi("项目");
    }

    function rememberProject(cwd) {
        const existing = state.projects.find(project => project.cwd === cwd);
        const project = existing || { cwd, name: getProjectName(cwd), sessionCount: 0, modified: null };
        if ((state.projectSessions.get(cwd) || []).some(session => session.standalone)) {
            project.standalone = true; project.name = translateUi('任务');
        }
        if (!existing) state.projects.push(project);
        const recent = state.projects.filter(item => !state.hiddenProjects.includes(item.cwd)).slice(0, 24).map(item => ({
            cwd: item.cwd,
            name: item.name || getProjectName(item.cwd),
            modified: item.modified || null,
            standalone: item.standalone
        }));
        localStorage.setItem(RECENT_PROJECTS_KEY, JSON.stringify(recent));
    }

    function saveExpandedProjects() {
        localStorage.setItem(EXPANDED_PROJECTS_KEY, JSON.stringify([...state.expandedProjects]));
    }

    function orderedProjects(includeHidden = false) {
        const pins = new Map(state.pinnedProjects.map((cwd, index) => [cwd, index]));
        return state.projects.filter(project => includeHidden || !state.hiddenProjects.includes(state.projectAliases.get(project.cwd) || project.cwd))
            .sort((a, b) => (pins.get(a.cwd) ?? pins.size) - (pins.get(b.cwd) ?? pins.size));
    }

    function isThreadArchived(cwd, id) {
        return state.archivedProjects.has(cwd) || state.archivedSessions.has(activityKey(cwd, id));
    }

    function applyArchives(data) {
        if (!data || !Number.isSafeInteger(data.revision) || data.revision <= state.archiveRevision) return false;
        state.archiveRevision = data.revision;
        state.archivedProjects = new Set(data.projects || []);
        state.archivedSessions = new Set((data.sessions || []).map(item => activityKey(item.cwd, item.sessionId)));
        for (const cwd of state.archivedProjects) {
            if (!state.projects.some(project => project.cwd === cwd)) state.projects.push({ cwd, name: getProjectName(cwd), sessionCount: 0 });
        }
        return true;
    }

    async function setArchive(cwd, session, archived) {
        const key = activityKey(cwd, session?.id || '');
        if (!state.archiveEnabled || session?.ephemeral || state.archiveRequests.has(key)) return;
        state.archiveRequests.add(key);
        try {
            const url = session ? `/api/pi/sessions/${encodeURIComponent(session.id)}/archive` : '/api/pi/projects/archive';
            const data = await apiFetch(url, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ cwd, archived }) });
            if (!data.archives || !Number.isSafeInteger(data.archives.revision)) throw new Error(translateUi('归档状态未确认，请刷新核对'));
            applyArchives(data.archives);
            renderProjects();
            renderSessions();
            const effective = session ? state.archivedSessions.has(activityKey(cwd, session.id)) : state.archivedProjects.has(cwd);
            toast(effective ? translateUi('已归档') : translateUi('已恢复'), 'success');
            const summary = session
                ? elements.sessionList.querySelector(`[data-archive-kind="threads"][data-cwd="${CSS.escape(cwd)}"] > summary`)
                : elements.sessionList.querySelector('[data-archive-kind="projects"] > summary');
            if (effective) summary?.focus({ preventScroll: true });
        } finally { state.archiveRequests.delete(key); }
    }

    function applyHiddenProjects(hidden) {
        state.hiddenProjects = hidden;
        const recent = readStoredArray(RECENT_PROJECTS_KEY).filter(project => !hidden.includes(state.projectAliases.get(project?.cwd) || project?.cwd));
        localStorage.setItem(RECENT_PROJECTS_KEY, JSON.stringify(recent));
        for (const cwd of hidden) state.expandedProjects.delete(cwd);
        saveExpandedProjects();
        if (hidden.includes(state.projectAliases.get(state.cwd) || state.cwd) && !state.session) {
            state.cwd = '';
            state.sessions = [];
            localStorage.removeItem('pi.web.cwd');
            window.PiAgentProfilesUI?.projectChanged();
            nativeContext.sync();
            elements.projectName.textContent = translateUi("工作台");
            elements.projectPath.textContent = '';
            elements.projectInput.value = '';
            syncReveal();
            clearSessionView();
            setConnection('idle', translateUi("等待会话"));
        }
    }

    async function removeEmptyProject(cwd) {
        if (state.visibilityRequests.has(cwd)) return;
        state.visibilityRequests.add(cwd);
        state.projectPreferenceRevision++;
        try {
            const data = await apiFetch('/api/pi/projects/visibility', {
                method: 'PATCH', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ cwd, hidden: true })
            });
            const resolved = data.cwd || state.projectAliases.get(cwd) || cwd;
            if (!Array.isArray(data.hiddenProjects) || !data.hiddenProjects.includes(resolved)) {
                throw new Error(translateUi("服务端未确认项目已移出，请刷新后重试"));
            }
            state.projectAliases.set(cwd, resolved);
            state.pinnedProjects = data.pinnedProjects || [];
            applyArchives(data.archives);
            applyHiddenProjects(data.hiddenProjects);
            for (const item of state.projects) {
                if ((state.projectAliases.get(item.cwd) || item.cwd) === resolved) item.sessionCount = 0;
            }
            invalidateSessionList(cwd);
            state.projectSessions.delete(cwd);
            renderProjects();
            renderSessions();
            toast(translateUi("项目已从列表移除，目录和文件保留"), 'success');
        } catch (error) {
            toast(error.message, 'error');
        } finally {
            state.visibilityRequests.delete(cwd);
            state.projectPreferenceRevision++;
        }
    }

    async function toggleProjectPin(cwd) {
        if (state.pinRequests.has(cwd)) return;
        state.pinRequests.add(cwd);
        state.projectPreferenceRevision++;
        renderSessions();
        try {
            const data = await apiFetch('/api/pi/projects/pin', {
                method: 'PATCH', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ cwd, pinned: !state.pinnedProjects.includes(cwd) })
            });
            state.pinnedProjects = data.pinnedProjects;
            if (data.hiddenProjects) applyHiddenProjects(data.hiddenProjects);
            renderProjects();
        } catch (error) {
            toast(error.message, 'error');
        } finally {
            state.pinRequests.delete(cwd);
            state.projectPreferenceRevision++;
            renderSessions();
            elements.sessionList.querySelector(`[data-project-cwd="${CSS.escape(cwd)}"] [data-project-action="pin"]`)?.focus();
        }
    }

    function activityKey(cwd, id) { return JSON.stringify([cwd, id]); }

    const ACTIVITY_LABELS = {
        running: [translateUi("处理中"), 'fa-spinner fa-spin'], tool: [translateUi("工具执行"), 'fa-screwdriver-wrench'],
        background: [translateUi("后台运行中"), 'fa-layer-group'],
        compacting: [translateUi("压缩中"), 'fa-compress'], retrying: [translateUi("重试中"), 'fa-rotate-right'],
        idle: [translateUi("空闲"), 'fa-circle-check'], error: [translateUi("失败"), 'fa-circle-exclamation'],
        stopped: [translateUi("已停止"), 'fa-stop'], waiting: [translateUi("等待确认"), 'fa-hand'], inactive: [translateUi("未运行"), 'fa-circle'], unknown: [translateUi("状态未知"), 'fa-question-circle'],
        // Before the first activity answer the state is not "unknown" yet; keep rows quiet.
        pending: ['', 'fa-circle']
    };

    // Presentation only: background retention never makes the main turn busy.
    function processingThread(activity, phase = activity?.phase) {
        return phase !== 'waiting' && (activity?.backgroundWork === true || Boolean(activity?.busy)
            || ['running', 'tool', 'compacting', 'retrying'].includes(phase));
    }

    // Each thread has one row; section placement is only a reversible DOM projection.
    function restoreWorkSessionRows() {
        elements.sessionList.querySelectorAll('.pi-work-session').forEach(row => {
            row._piWorkOrigin?.replaceWith(row);
            row._piWorkOrigin = null;
            row.classList.remove('pi-work-session', 'pi-recent-session');
        });
    }

    function workSessionSection(kind, label) {
        let section = elements.sessionList.querySelector(`[data-work-section="${kind}"]`);
        if (!section) {
            section = document.createElement('section');
            section.className = `pi-work-sessions${kind === 'recent' ? ' pi-recent-sessions' : ''}`;
            section.dataset.workSection = kind;
            section.setAttribute('aria-label', label);
            const heading = document.createElement('h3');
            heading.textContent = label;
            const count = document.createElement('span');
            count.className = 'pi-work-session-count';
            heading.appendChild(count);
            const rows = document.createElement('div');
            rows.className = 'pi-work-session-rows';
            rows.id = `pi-work-${kind}-rows`;
            section.append(heading, rows);
            if (kind === 'recent') {
                const toggle = document.createElement('button');
                toggle.type = 'button';
                toggle.className = 'pi-thread-more';
                toggle.dataset.workAction = 'toggle-recent';
                toggle.setAttribute('aria-controls', rows.id);
                section.appendChild(toggle);
            }
            elements.sessionListContent.appendChild(section);
        }
        return section;
    }

    function renderWorkSessions() {
        if (state.sessionFilter !== 'work' || !state.activityFresh) {
            elements.sessionList.querySelectorAll('[data-work-section]').forEach(section => section.remove());
            return 0;
        }
        const rows = [...elements.sessionList.querySelectorAll('.pi-project-group [data-session-id]')];
        const recent = rows.filter(row => row.dataset.workStage === 'recent')
            .map(row => {
                const key = activityKey(row.dataset.cwd, row.dataset.sessionId);
                // Freeze visit priority and timestamps for this visit to the work view.
                // Selecting a row must not move a different thread under the pointer.
                let rank = state.recentSortSnapshot.get(key);
                if (rank?.modified === undefined) {
                    const session = state.projectSessions.get(row.dataset.cwd)?.find(item => item.id === row.dataset.sessionId);
                    rank = { opened: rank?.opened || 0, modified: Date.parse(session?.modified) || 0 };
                    state.recentSortSnapshot.set(key, rank);
                }
                return { row, key, ...rank };
            })
            .sort((a, b) => b.opened - a.opened || b.modified - a.modified || a.key.localeCompare(b.key));
        const recentLimit = state.recentSessionsExpanded ? 12 : 6;
        const sections = [
            ['attention', translateUi("需处理"), rows.filter(row => row.dataset.workStage === 'attention')],
            ['running', translateUi("处理中"), rows.filter(row => row.dataset.workStage === 'running')],
            ['unknown', translateUi("状态待更新"), rows.filter(row => row.dataset.workStage === 'unknown')],
            ['recent', translateUi("最近会话"), recent.slice(0, recentLimit).map(item => item.row)],
            ['archive', translateUi('已归档'), rows.filter(row => row.dataset.workStage === 'archive')]
        ];
        let count = 0;
        for (const [kind, label, items] of sections) {
            const section = workSessionSection(kind, label);
            section.hidden = !items.length;
            section.querySelector('.pi-work-session-count').textContent = String(items.length);
            const container = section.querySelector('.pi-work-session-rows');
            for (const row of items) {
                const origin = document.createComment('work session position');
                row.before(origin);
                row._piWorkOrigin = origin;
                row.classList.add('pi-work-session');
                row.classList.toggle('pi-recent-session', kind === 'recent');
                row.hidden = false;
                container.appendChild(row);
            }
            if (kind === 'recent') {
                const toggle = section.querySelector('[data-work-action]');
                toggle.hidden = recent.length <= 6 && !state.recentSessionsExpanded;
                toggle.setAttribute('aria-expanded', String(state.recentSessionsExpanded));
                toggle.textContent = state.recentSessionsExpanded ? translateUi("收起（显示 6 条）") : translateUi("展开更多（{0} 条）", Math.min(recent.length, 12));
            }
            count += items.length;
        }
        return count;
    }

    function captureSessionListAnchor() {
        const list = elements.sessionList, top = list.getBoundingClientRect().top;
        const row = [...list.querySelectorAll('[data-session-id]')].find(node => node.getClientRects().length
            && node.getBoundingClientRect().bottom > top);
        return row ? { cwd: row.dataset.cwd, id: row.dataset.sessionId, offset: row.getBoundingClientRect().top - top, top: list.scrollTop } : { top: list.scrollTop };
    }

    function restoreSessionListAnchor(saved) {
        const list = elements.sessionList;
        const row = saved.id && list.querySelector(`[data-cwd="${CSS.escape(saved.cwd)}"][data-session-id="${CSS.escape(saved.id)}"]`);
        list.scrollTop = row?.getClientRects().length
            ? list.scrollTop + row.getBoundingClientRect().top - list.getBoundingClientRect().top - saved.offset : saved.top;
    }

    function temporarySessionPhase() {
        return !state.connected ? 'unknown' : state.pendingUi.size ? 'waiting' : state.shellBusy ? 'tool' : state.compacting ? 'compacting' : state.streaming ? 'running' : 'idle';
    }

    // The session list is an aria-live region. Avoid moving focused rows and announcing
    // the same badges every poll. A new list always invalidates this projection.
    let renderedActivity = null;
    function renderActivityBadges() {
        // Bot mode shows the same runtimes and reply notices as Bot and chat badges (pi-bot-home.js).
        if (state.botMode && state.activityLoaded) botUi?.activity({ runtimes: [...state.activity.values()], replyNotices: [...state.replyNotices.values()] }, state.activityFresh);
        const projection = JSON.stringify([
            state.activityFresh, state.activityLoaded, state.activityEnabled, Boolean(state.loadingProjects.size),
            state.sessionFilter, state.recentSessionsExpanded, state.session?.ephemeral && temporarySessionPhase(),
            Array.from(state.activity, ([key, item]) => [key, item.phase, item.busy, item.backgroundWork]),
            Array.from(state.replyNotices, ([key, item]) => [key, item.manual]),
            Array.from(state.deferredSummary, ([key, item]) => [key, item.count, item.attention])
        ]);
        if (projection === renderedActivity) return;
        const anchor = captureSessionListAnchor();
        const focused = elements.sessionList.contains(document.activeElement) ? document.activeElement : null;
        restoreWorkSessionRows();
        elements.sessionList.querySelectorAll('[data-session-id]').forEach(row => {
            const key = activityKey(row.dataset.cwd, row.dataset.sessionId);
            const activity = state.activityFresh ? state.activity.get(key) : null;
            let phase = state.activityFresh ? activity?.phase || 'inactive' : state.activityLoaded ? 'unknown' : 'pending';
            if (row.classList.contains('ephemeral')) {
                phase = temporarySessionPhase();
            }
            if (!ACTIVITY_LABELS[phase]) phase = 'unknown';
            const background = activity?.backgroundWork === true && !row.classList.contains('ephemeral');
            const displayPhase = background && phase === 'idle' ? 'background' : phase;
            const [label, icon] = ACTIVITY_LABELS[displayPhase];
            const badge = row.querySelector('.pi-session-activity');
            const text = background && displayPhase !== 'background' ? translateUi("{0} · 后台运行中", label) : label;
            if (badge.dataset.phase !== displayPhase || badge.textContent !== text) {
                badge.dataset.phase = displayPhase;
                const mark = document.createElement('i');
                mark.className = `fa-solid ${icon}`;
                mark.setAttribute('aria-hidden', 'true');
                const caption = document.createElement('span');
                caption.textContent = text;
                badge.replaceChildren(mark, caption);
            }
            badge.title = phase === 'inactive' ? translateUi("本实例没有此会话的运行实例；不代表外部终端状态")
                : displayPhase === 'idle' ? translateUi("运行实例仍保留") : text;
            const notice = state.replyNotices.get(key);
            const unread = Boolean(notice);
            const unreadBadge = row.querySelector('.pi-session-unread');
            unreadBadge.hidden = !unread;
            unreadBadge.lastChild.textContent = notice?.manual ? translateUi(" 未读") : translateUi(" 新回复");
            const deferred = state.deferredSummary.get(key);
            const delayedBadge = row.querySelector('.pi-session-deferred');
            delayedBadge.hidden = !deferred?.count;
            delayedBadge.textContent = deferred?.count ? translateUi("{0} 条待发送{1}", deferred.count, deferred.attention ? translateUi(" · 需确认") : '') : '';
            const attention = unread || deferred?.attention || ['waiting', 'error'].includes(phase);
            const busy = processingThread(activity, phase);
            row.dataset.workStage = attention ? 'attention' : busy ? 'running' : ['unknown', 'pending'].includes(phase) ? 'unknown'
                : !row.classList.contains('ephemeral') && !isThreadArchived(row.dataset.cwd, row.dataset.sessionId) ? 'recent'
                    : state.includeArchived && elements.sessionSearch.value.trim() && !row.classList.contains('ephemeral') ? 'archive' : '';
            row.hidden = state.sessionFilter === 'work' && state.activityFresh;
        });
        elements.sessionList.querySelectorAll('[data-project-cwd]').forEach(group => {
            const runtimes = [...state.activity.values()].filter(item => item.cwd === group.dataset.projectCwd);
            const busy = runtimes.filter(item => processingThread(item)).length;
            refreshThreadOverflow(group, runtimes);
            const waiting = runtimes.filter(item => item.phase === 'waiting').length;
            const failed = runtimes.filter(item => item.phase === 'error').length;
            const unread = [...state.replyNotices.values()].filter(item => item.cwd === group.dataset.projectCwd).length;
            const delayedAttention = [...state.deferredSummary.values()].filter(item => item.cwd === group.dataset.projectCwd && item.attention).length;
            const badge = group.querySelector('.pi-project-activity');
            badge.textContent = !state.activityFresh ? (state.activityLoaded ? translateUi("状态未知") : '') : [delayedAttention && translateUi("{0} 个延迟待确认", delayedAttention), waiting && translateUi("{0} 个待确认", waiting), unread && translateUi("{0} 个未读", unread), busy && translateUi("{0} 个处理中", busy), failed && translateUi("{0} 个失败", failed)].filter(Boolean).join(' · ');
            badge.dataset.phase = !state.activityFresh ? 'unknown' : waiting ? 'waiting' : unread ? 'unread' : busy ? 'running' : failed ? 'error' : 'idle';
            badge.hidden = !badge.textContent;
            group.hidden = state.sessionFilter === 'work' && state.activityFresh;
        });
        let empty = elements.sessionList.querySelector('.pi-filter-empty');
        if (!empty) {
            empty = document.createElement('div');
            empty.className = 'pi-list-state pi-filter-empty';
            elements.sessionListContent.appendChild(empty);
        }
        const count = renderWorkSessions();
        const work = state.sessionFilter === 'work';
        empty.textContent = !state.activityFresh ? (state.activityEnabled ? translateUi("工作状态暂不可用，显示已加载会话") : translateUi("正在读取工作状态"))
            : state.loadingProjects.size ? translateUi("正在读取会话") : elements.sessionSearch.value.trim() ? translateUi("没有匹配的工作会话") : translateUi("暂无需处理、处理中或最近会话");
        empty.hidden = !work || state.activityFresh && count > 0;
        empty.classList.toggle('pi-work-notice', work);
        renderedActivity = projection;
        restoreSessionListAnchor(anchor);
        if (focused?.isConnected && focused !== document.activeElement) focused.focus({ preventScroll: true });
    }

    let activityInFlight = false;
    async function refreshActivity() {
        if (!state.activityEnabled || document.hidden || activityInFlight) return;
        activityInFlight = true;
        const projectRevision = state.projectPreferenceRevision;
        const noticeRevision = state.noticeRevision;
        try {
            const data = await apiFetch('/api/pi/activity', { signal: AbortSignal.timeout(8000) });
            void taskResults?.refresh();
            if (document.hidden) return;
            if (data.titleRevision && data.titleRevision !== titleServerRevision) {
                const revision = titleUiRevision;
                const results = await Promise.allSettled([...state.projectSessions.keys()].map(cwd =>
                    loadSessions(cwd, { render: false }).finally(scheduleSessionListRender)));
                if (revision === titleUiRevision && results.every(result => result.status === 'fulfilled')) {
                    titleServerRevision = data.titleRevision;
                    const current = (state.projectSessions.get(state.cwd) || []).find(item => item.id === state.session?.id);
                    if (current && state.session) { state.session.name = current.name; updateSessionMeta(); }
                }
            }
            const archivesChanged = applyArchives(data.archives);
            state.activity = new Map((data.runtimes || []).map(item => [activityKey(item.cwd, item.sessionId), item]));
            state.activityFresh = true;
            void workflows.refresh(false, { deferredRevision: data.deferred?.revision }).catch(() => {});
            const currentPreferences = projectRevision === state.projectPreferenceRevision
                && !state.visibilityRequests.size && !state.pinRequests.size;
            if (currentPreferences && data.hiddenProjects
                && JSON.stringify(data.hiddenProjects) !== JSON.stringify(state.hiddenProjects)) {
                applyHiddenProjects(data.hiddenProjects);
                renderProjects();
                renderSessions();
            }
            if (noticeRevision === state.noticeRevision && !state.unreadRequests.size && !state.readRequests.size) {
                state.replyNotices = new Map((data.replyNotices || []).map(item => [activityKey(item.cwd, item.sessionId), item]));
            }
            state.deferredSummary = new Map((data.deferred?.sessions || []).map(item => [activityKey(item.cwd, item.sessionId), item]));
            workflows.setStoreError(data.deferred?.error);
            const incomingCwds = [...new Set([...(data.runtimes || []).map(item => item.cwd), ...(data.replyNotices || []).map(item => item.cwd), ...(data.deferred?.sessions || []).map(item => item.cwd)])];
            let addedProject = false;
            for (const cwd of incomingCwds) {
                if (!state.projects.some(project => project.cwd === cwd)) {
                    state.projects.push({ cwd, name: getProjectName(cwd), sessionCount: 0 });
                    addedProject = true;
                }
            }
            if (addedProject || archivesChanged) { renderProjects(); renderSessions(); }
            if (currentPreferences && JSON.stringify(data.pinnedProjects) !== JSON.stringify(state.pinnedProjects)) {
                state.pinnedProjects = data.pinnedProjects || [];
                for (const cwd of state.pinnedProjects) {
                    if (!state.projects.some(project => project.cwd === cwd)) {
                        state.projects.push({ cwd, name: getProjectName(cwd), sessionCount: 0 });
                    }
                }
                renderProjects();
                renderSessions();
            }
            if (state.sessionFilter !== 'all') void loadFilteredProjects();
            void acknowledgeRenderedReply();
        } catch {
            state.activityFresh = false;
        } finally {
            activityInFlight = false;
            state.activityLoaded = true;
            renderActivityBadges();
        }
    }

    function renderProjects() {
        const rows = orderedProjects(elements.showHiddenProjects.checked).filter(project => !project.standalone);
        if (!rows.length) {
            elements.projectList.innerHTML = `<div class="pi-list-state">${translateUi("暂无最近项目")}</div>`;
            return;
        }
        elements.projectList.innerHTML = rows.map(project => `
            <button type="button" class="pi-project-row" data-cwd="${escapeHtml(project.cwd)}">
                <span class="pi-project-row-icon"><i class="fa-solid ${state.pinnedProjects.includes(project.cwd) ? 'fa-thumbtack' : 'fa-folder'}"></i></span>
                <span><strong>${escapeHtml(project.name || getProjectName(project.cwd))}</strong><small>${escapeHtml(project.cwd)}</small></span>
                <em>${state.hiddenProjects.includes(state.projectAliases.get(project.cwd) || project.cwd) ? translateUi("已移出") : state.archivedProjects.has(project.cwd) ? translateUi('已归档') : project.sessionCount || 0}</em>
            </button>
        `).join('');
    }

    function beginConversationNavigation() {
        const selectionEpoch = ++state.projectSelectionEpoch;
        realtimeVoice?.closeDialog();
        return { selectionEpoch, navigationEpoch: state.navigationEpoch, botMode: state.botMode };
    }

    function isCurrentNavigation(navigation, cwd) {
        return navigation.selectionEpoch === state.projectSelectionEpoch && navigation.navigationEpoch === state.navigationEpoch
            && navigation.botMode === state.botMode && (cwd === undefined || cwd === state.cwd);
    }

    async function navigateToSession(session, navigation = beginConversationNavigation()) {
        if (!session || !await selectProject(session.cwd, { navigation }) || !isCurrentNavigation(navigation, session.cwd)) return false;
        return openSession(session, navigation);
    }

    async function selectProject(cwd, options = {}) {
        const navigation = options.navigation || beginConversationNavigation();
        if (!isCurrentNavigation(navigation) || !cwd || options.passive && state.hiddenProjects.includes(state.projectAliases.get(cwd) || cwd)) return false;
        if (state.projectIdentity) {
            const input = cwd;
            cwd = state.projectAliases.get(input) || (await apiFetch(`/api/pi/projects/resolve?cwd=${encodeURIComponent(input)}`)).cwd;
            if (!isCurrentNavigation(navigation)) return false;
            if (!cwd) throw new Error(translateUi("无法确认项目路径"));
            state.projectAliases.set(input, cwd);
        }
        if (state.hiddenProjects.includes(cwd)) {
            if (options.passive) return false;
            state.projectPreferenceRevision++;
            try {
                const data = await apiFetch('/api/pi/projects/visibility', {
                    method: 'PATCH', headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ cwd, hidden: false })
                });
                if (isCurrentNavigation(navigation))
                    applyHiddenProjects(data.hiddenProjects || []);
            } finally { state.projectPreferenceRevision++; }
        }
        if (!isCurrentNavigation(navigation)) return false;
        const projectChanged = cwd !== state.cwd;
        elements.newSession.disabled = true;
        closeProjectDialog();
        state.expandedProjects.add(cwd);
        saveExpandedProjects();

        if (projectChanged) {
            disconnectSocket(true);
            state.pendingRestore = Boolean(options.restoreSession && localStorage.getItem(`pi.web.session:${cwd}`));
            state.cwd = cwd;
            state.session = null;
            state.sessions = [];
            localStorage.setItem('pi.web.cwd', cwd);
            window.PiAgentProfilesUI?.projectChanged();
            elements.projectName.textContent = getProjectName(cwd);
            elements.projectPath.textContent = state.projects.find(project => project.cwd === cwd)?.standalone ? translateUi('独立工作文件夹') : cwd;
            elements.projectPath.title = cwd;
            syncReveal();
            syncMobileHeader();
            elements.projectInput.value = cwd;
            clearSessionView();
            setConnection('connecting', translateUi("正在读取项目会话"));
        }

        try {
            await loadSessions(cwd);
            if (!isCurrentNavigation(navigation) || cwd !== state.cwd) return false;
            const selectedRows = state.projectSessions.get(cwd) || [];
            state.sessions = selectedRows;
            rememberProject(cwd);
            renderProjects();
            renderSessions();
            setConnection('idle', state.session ? elements.connectionText.textContent : translateUi("选择会话开始工作"));

            if (options.restoreSession && !state.session) {
                const savedId = localStorage.getItem(`pi.web.session:${cwd}`);
                const saved = state.sessions.find(session => session.id === savedId);
                if (saved && !await openSession(saved, navigation)) return false;
            }
            return isCurrentNavigation(navigation, cwd) ? navigation : false;
        } finally {
            if (isCurrentNavigation(navigation)) {
                state.pendingRestore = false; settleTranscriptPlaceholder(); syncComposerProject();
                elements.newSession.disabled = false;
            }
        }
    }

    function invalidateSessionList(cwd) {
        state.sessionListRevisions.set(cwd, (state.sessionListRevisions.get(cwd) || 0) + 1);
    }

    function loadSessions(cwd = state.cwd, options = {}) {
        if (!cwd) return Promise.resolve([]);
        const pending = state.sessionListRequests.get(cwd);
        if (pending) return pending;
        const titleRevision = titleUiRevision;
        const listRevision = state.sessionListRevisions.get(cwd) || 0;
        state.loadingProjects.add(cwd);
        if (options.render !== false) renderSessions();
        // Install the reservation synchronously before the first network await.
        const request = apiFetch(`/api/pi/sessions?cwd=${encodeURIComponent(cwd)}`).then(data => {
            if (listRevision !== (state.sessionListRevisions.get(cwd) || 0)) return state.projectSessions.get(cwd) || [];
            const sessions = (data.sessions || []).filter(session => !state.deletedSessions.has(JSON.stringify([cwd, session.id])));
            if (titleRevision !== titleUiRevision) {
                for (const session of sessions) {
                    const current = (state.projectSessions.get(cwd) || []).find(item => item.id === session.id);
                    if (current) session.name = current.name;
                }
            }
            state.projectSessions.set(cwd, sessions);
            if (cwd === state.cwd) state.sessions = sessions;
            const project = state.projects.find(item => item.cwd === cwd);
            if (project) project.sessionCount = sessions.length;
            return sessions;
        }).finally(() => {
            state.sessionListRequests.delete(cwd);
            state.loadingProjects.delete(cwd);
            if (options.render !== false) renderSessions();
        });
        state.sessionListRequests.set(cwd, request);
        return request;
    }

    function upsertSession(session) {
        if (!session?.id || !session.cwd) return;
        const rows = state.projectSessions.get(session.cwd) || [];
        const current = state.cwd === session.cwd && state.session?.id === session.id;
        const updated = rows.some(item => item.id === session.id)
            ? rows.map(item => item.id === session.id ? { ...item, ...session } : item) : [session, ...rows];
        state.projectSessions.set(session.cwd, updated);
        if (session.cwd === state.cwd) state.sessions = updated;
        if (current) {
            state.session = { ...state.session, ...session };
            syncActualIdentity(); updateSessionMeta(); syncMobileHeader();
        }
        renderSessions();
    }

    function getSessionTitle(session) {
        if (session.ephemeral) return translateUi("临时会话");
        if (session.name) return session.name;
        if (session.firstMessage && session.firstMessage !== '(no messages)') return truncate(session.firstMessage, 44);
        return translateUi("未命名会话");
    }

    // 展开的项目默认只列出前若干条线程，其余需显式点开；当前线程和搜索/筛选结果不受此上限约束。
    const THREAD_PREVIEW_LIMIT = 6;

    // Polls visit live signals, not every old thread in a collapsed list.
    const overflowIds = new Map();
    function refreshThreadOverflow(group, runtimes) {
        const cwd = group.dataset.projectCwd, ids = overflowIds.get(cwd);
        if (!ids) return;
        const summary = group.querySelector('.pi-thread-more em');
        if (!summary) return;
        const attention = new Set();
        let busy = 0;
        if (state.activityFresh) {
            for (const item of runtimes) {
                if (!ids.has(item.sessionId)) continue;
                if (processingThread(item)) busy++;
                if (['waiting', 'error'].includes(item.phase)) attention.add(item.sessionId);
            }
            for (const item of state.replyNotices.values()) if (item.cwd === cwd && ids.has(item.sessionId)) attention.add(item.sessionId);
            for (const item of state.deferredSummary.values()) if (item.cwd === cwd && item.attention && ids.has(item.sessionId)) attention.add(item.sessionId);
        }
        summary.textContent = [busy && translateUi("{0} 个处理中", busy), attention.size && translateUi("{0} 个需关注", attention.size)].filter(Boolean).join(' · ');
        summary.hidden = !summary.textContent;
    }

    function visibleThreads(cwd, sessions, query) {
        const capped = !query && state.sessionFilter === 'all' && !state.expandedThreadLists.has(cwd)
            && sessions.length > THREAD_PREVIEW_LIMIT;
        if (!capped) return { visible: sessions, hidden: [] };
        const visible = sessions.slice(0, THREAD_PREVIEW_LIMIT);
        const hidden = sessions.slice(THREAD_PREVIEW_LIMIT);
        const active = cwd === state.cwd && state.session
            ? hidden.find(session => session.id === state.session.id) : null;
        if (active) {
            visible.push(active);
            hidden.splice(hidden.indexOf(active), 1);
        }
        return { visible, hidden };
    }

    function threadOverflowControl(cwd, hiddenSessions, total) {
        if (hiddenSessions.length) {
            overflowIds.set(cwd, new Set(hiddenSessions.map(session => session.id)));
            return `<button class="pi-thread-more" type="button" data-project-action="more-threads" title="${translateUi("展开该项目其余 {0} 个线程", hiddenSessions.length)}"><i class="fa-solid fa-ellipsis" aria-hidden="true"></i><span>${translateUi("显示其余 {0} 个线程", hiddenSessions.length)}</span><em hidden></em></button>`;
        }
        if (state.expandedThreadLists.has(cwd) && total > THREAD_PREVIEW_LIMIT) {
            return `<button class="pi-thread-more" type="button" data-project-action="less-threads"><i class="fa-solid fa-chevron-up" aria-hidden="true"></i><span>${translateUi("仅显示前 {0} 个线程", THREAD_PREVIEW_LIMIT)}</span></button>`;
        }
        return '';
    }

    // Hover-card rows: list metadata is precomputed by the server and never loads the session.
    function sessionDetails(session) {
        if (session.ephemeral) return [];
        const stats = session.stats, rows = [];
        const modified = new Date(session.modified);
        if (!Number.isNaN(modified.getTime())) rows.push(['clock', translateUi('更新于 {0}', modified.toLocaleString(globalThis.PiI18n?.locale || undefined, { dateStyle: 'medium', timeStyle: 'short' }))]);
        rows.push(['comments', translateUi('共 {0} 条消息', stats?.messages ?? session.messageCount ?? 0)]);
        if (stats?.compactions) rows.push(['compress', translateUi('已压缩 {0} 次 · 当前上下文保留 {1} 条', stats.compactions, stats.context)]);
        if (stats?.contextTokens) rows.push(['gauge-high', translateUi('最近上下文约 {0} tokens', stats.contextTokens >= 1000 ? `${Math.round(stats.contextTokens / 1000)}k` : stats.contextTokens)]);
        if (stats?.model?.id) rows.push(['microchip', translateUi('最近模型：{0}', stats.model.id)]);
        return rows;
    }

    // One shared, mouse-only hover card; built with safe DOM and shown after a deliberate pause.
    (() => {
        const DELAY = 700;
        let card = null, timer = 0, target = null, pending = null;
        const hide = () => {
            clearTimeout(timer); timer = 0; pending = null;
            if (target) target.removeAttribute('aria-describedby');
            target = null; if (card) card.hidden = true;
        };
        const show = node => {
            if (!node.isConnected || !node.matches(':hover')) return;
            let rows; try { rows = JSON.parse(node.dataset.details || '[]'); } catch { rows = []; }
            if (!card) { card = document.createElement('div'); card.id = 'pi-session-hover'; card.className = 'pi-session-hover'; card.setAttribute('role', 'tooltip'); document.body.append(card); }
            const title = document.createElement('strong'); title.textContent = node.dataset.title || '';
            const list = document.createElement('ul');
            for (const [icon, text] of rows) {
                const item = document.createElement('li'), glyph = document.createElement('i'), label = document.createElement('span');
                glyph.className = `fa-solid fa-${String(icon).replace(/[^a-z-]/g, '')}`; glyph.setAttribute('aria-hidden', 'true'); label.textContent = text;
                item.append(glyph, label); list.append(item);
            }
            card.replaceChildren(title, ...(rows.length ? [list] : []));
            card.hidden = false; target = node; node.setAttribute('aria-describedby', card.id);
            const row = node.closest('.pi-session-item')?.getBoundingClientRect() || node.getBoundingClientRect();
            const box = card.getBoundingClientRect(), gap = 8, edge = 8;
            let left = row.right + gap, top = row.top;
            if (left + box.width > innerWidth - edge) { left = Math.max(edge, Math.min(row.left, innerWidth - box.width - edge)); top = row.bottom + gap; }
            if (top + box.height > innerHeight - edge) top = Math.max(edge, (left > row.right ? row.bottom : row.top - gap) - box.height);
            card.style.left = `${Math.round(left)}px`; card.style.top = `${Math.round(top)}px`;
        };
        document.addEventListener('pointerover', event => {
            if (event.pointerType !== 'mouse') return;
            const node = event.target.closest?.('.pi-session-main[data-details]');
            if (node === target || (node && timer && node === pending)) return;
            hide();
            if (!node) return;
            pending = node; timer = setTimeout(() => { timer = 0; pending = null; show(node); }, DELAY);
        });
        document.addEventListener('pointerdown', hide, true);
        document.addEventListener('keydown', event => { if (event.key === 'Escape') hide(); }, true);
        document.addEventListener('scroll', event => {
            const anchor = target || pending;
            if (anchor && (event.target === document || event.target?.contains?.(anchor))) hide();
        }, true);
        window.addEventListener('blur', hide);
    })();

    function renderSessionItem(session, cwd) {
        const firstMessage = session.firstMessage === '(no messages)' ? '' : String(session.firstMessage || '').replace(/\s+/g, ' ').trim();
        const named = typeof session.name === 'string' && Boolean(session.name.trim());
        const title = session.ephemeral || named ? getSessionTitle(session) : truncate(firstMessage, 160) || translateUi("未命名会话");
        const query = elements.sessionSearch.value.trim().toLowerCase();
        const match = query ? firstMessage.toLowerCase().indexOf(query) : -1;
        let preview = session.ephemeral ? translateUi("退出或断开后立即销毁") : '';
        if (!session.ephemeral && match >= 0 && (!named || !title.toLowerCase().includes(query))) {
            const start = Math.max(0, match - 24), end = Math.min(firstMessage.length, match + query.length + 60);
            preview = `${start ? '…' : ''}${firstMessage.slice(start, end)}${end < firstMessage.length ? '…' : ''}`;
        }
        const badge = session.agentProfile ? `<span class="pi-session-profile-tag">${escapeHtml(session.agentProfile.name || translateUi('身份不可用'))}</span>` : '';
        const details = JSON.stringify(sessionDetails(session));
        return `
            <article class="pi-session-item ${session.ephemeral ? 'ephemeral' : ''} ${state.cwd === cwd && state.session?.id === session.id ? 'active' : ''}" data-session-id="${escapeHtml(session.id)}" data-cwd="${escapeHtml(cwd)}">
                <button class="pi-session-main" type="button" data-title="${escapeHtml(title)}" data-details="${escapeHtml(details)}">
                    <span class="pi-session-project" title="${escapeHtml(cwd)}">${escapeHtml(state.projects.find(project => project.cwd === cwd)?.name || getProjectName(cwd))}</span>
                    <span class="pi-session-title ${!named && !session.ephemeral ? 'pi-session-title-fallback' : ''}">${escapeHtml(title)}${badge}${session.ephemeral ? `<em>${translateUi("不保存")}</em>` : ''}</span>
                    ${preview ? `<span class="pi-session-preview">${escapeHtml(preview)}</span>` : ''}
                    ${!session.ephemeral && isThreadArchived(cwd, session.id) ? `<span class="pi-session-archive-label">${state.archivedSessions.has(activityKey(cwd, session.id)) ? translateUi('已归档') : translateUi('随项目归档')}</span>` : ''}
                    <span class="pi-session-deferred" hidden></span>
                    <span class="pi-session-unread" hidden><i class="fa-solid fa-circle" aria-hidden="true"></i> ${translateUi("新回复")}</span>
                    <span class="pi-session-foot"><span class="pi-session-activity"></span><span>${session.ephemeral ? translateUi("临时") : formatDate(session.modified)}</span></span>
                </button>
                <div class="pi-session-actions">
                    <button type="button" data-action="menu" title="${translateUi("线程操作")}" aria-label="${translateUi("线程操作")}" aria-haspopup="menu" aria-expanded="false"><i class="fa-solid fa-ellipsis"></i></button>
                </div>
            </article>
        `;
    }

    function persistWorkSections() {
        try { localStorage.setItem(COLLAPSED_WORK_SECTIONS_KEY, JSON.stringify([...state.collapsedWorkSections])); } catch {}
    }

    // A title revision refreshes every loaded project, including independent tasks.
    // Show completed reads each frame without waiting for the slowest project.
    let sessionListFrame = null;
    function scheduleSessionListRender() {
        if (sessionListFrame !== null) return;
        sessionListFrame = requestAnimationFrame(() => {
            sessionListFrame = null;
            renderSessions();
        });
    }

    function renderSessions() {
        if (sessionListFrame !== null) {
            cancelAnimationFrame(sessionListFrame);
            sessionListFrame = null;
        }
        if (state.botMode) return;
        overflowIds.clear();
        const anchor = captureSessionListAnchor();
        const focused = elements.sessionList.contains(document.activeElement) ? document.activeElement : null;
        const focusedWorkAction = focused?.dataset.workAction;
        const focusedCwd = focused?.closest('[data-session-id]')?.dataset.cwd || focused?.closest('[data-project-cwd]')?.dataset.projectCwd;
        const focusedSessionId = focused?.closest('[data-session-id]')?.dataset.sessionId;
        const focusSelector = focused?.classList.contains('pi-project-group-main') ? '.pi-project-group-main'
            : focused?.dataset.projectAction ? `[data-project-action="${CSS.escape(focused.dataset.projectAction)}"]`
            : focused?.dataset.action ? `[data-action="${CSS.escape(focused.dataset.action)}"]` : '.pi-session-main';
        const query = elements.sessionSearch.value.trim().toLowerCase();
        if (query !== state.taskListQuery) {
            state.taskListQuery = query;
            state.taskVisibleLimit = state.archivedTaskVisibleLimit = TASK_BATCH_SIZE;
        }
        const standaloneRows = [], standaloneArchived = [];
        let archivedGroups = '', archivedCount = 0;
        const groups = orderedProjects().map(project => {
            const cwd = project.cwd;
            const isCurrent = cwd === state.cwd;
            const projectArchived = state.archivedProjects.has(cwd);
            if (query && projectArchived && !state.includeArchived) return '';
            const expanded = state.expandedProjects.has(cwd) || Boolean(query) || state.sessionFilter !== 'all';
            const storedSessions = state.projectSessions.get(cwd) || (isCurrent ? state.sessions : []);
            const source = isCurrent && state.session?.ephemeral
                ? [state.session, ...storedSessions]
                : storedSessions;
            const projectMatches = `${project.name || ''} ${cwd}`.toLowerCase().includes(query);
            const sessions = !query ? source : source.filter(session => {
                if (!state.includeArchived && isThreadArchived(cwd, session.id)) return false;
                return projectMatches || `${session.name || ''} ${session.firstMessage || ''} ${session.id}`.toLowerCase().includes(query);
            });
            const loading = state.loadingProjects.has(cwd);
            if (query && !loading && !projectMatches && !sessions.length) return '';
            if (project.standalone) {
                for (const session of sessions) {
                    const rows = isThreadArchived(cwd, session.id) ? standaloneArchived : standaloneRows;
                    rows.push({ session, cwd });
                }
                return '';
            }

            let threadContent = '';
            if (loading && !source.length) {
                threadContent = window.PiSkeleton?.html('threads', { rows: Math.min(4, Math.max(2, project.sessionCount || 3)), label: translateUi("正在读取线程") })
                    || `<div class="pi-project-loading"><span class="pi-spinner"></span>${translateUi("正在读取线程")}</div>`;
            } else if (expanded && sessions.length) {
                const archived = state.sessionFilter === 'all' ? sessions.filter(session => state.archivedSessions.has(activityKey(cwd, session.id))) : [];
                const regular = sessions.filter(session => state.sessionFilter !== 'all' || !state.archivedSessions.has(activityKey(cwd, session.id)));
                const { visible, hidden } = visibleThreads(cwd, regular, query);
                threadContent = visible.map(session => renderSessionItem(session, cwd)).join('')
                    + (!query && state.sessionFilter === 'all' ? threadOverflowControl(cwd, hidden, regular.length) : '')
                    + (archived.length ? `<details class="pi-archive-group" data-archive-kind="threads" data-cwd="${escapeHtml(cwd)}" ${state.archiveThreadsOpen.has(cwd) || query ? 'open' : ''}><summary>${translateUi('已归档线程（{0}）', archived.length)}</summary>${archived.map(session => renderSessionItem(session, cwd)).join('')}</details>` : '');
            } else if (expanded) {
                threadContent = `<div class="pi-project-empty">${translateUi("暂无线程")}</div>`;
            }

            const groupHtml = `
                <section class="pi-project-group ${state.pinnedProjects.includes(cwd) ? 'pinned' : ''} ${isCurrent ? 'current' : ''} ${expanded ? 'expanded' : ''}" data-project-cwd="${escapeHtml(cwd)}">
                    <div class="pi-project-group-heading">
                        <button class="pi-project-disclosure" type="button" data-project-action="toggle" title="${expanded ? translateUi("折叠线程") : translateUi("展开线程")}" aria-label="${translateUi("{0} {1} 的线程", expanded ? translateUi("折叠") : translateUi("展开"), escapeHtml(project.name || getProjectName(cwd)))}" aria-expanded="${expanded}">
                            <i class="fa-solid fa-chevron-right"></i>
                        </button>
                        <button class="pi-project-group-main" type="button" data-project-action="toggle" aria-expanded="${expanded}" title="${translateUi("{0}（点击{1}线程，点击线程打开项目）", escapeHtml(cwd), expanded ? translateUi("折叠") : translateUi("展开"))}">
                            <span class="pi-project-group-icon"><i class="fa-regular ${expanded ? 'fa-folder-open' : 'fa-folder'}"></i></span>
                            <span class="pi-project-group-copy"><strong>${escapeHtml(project.name || getProjectName(cwd))}</strong><small>${escapeHtml(cwd)}</small><span class="pi-project-activity" hidden></span></span>
                        </button>
                        <span class="pi-project-session-count">${storedSessions.length || project.sessionCount || 0}</span>
                        <button class="pi-project-pin" type="button" data-project-action="pin" aria-pressed="${state.pinnedProjects.includes(cwd)}" title="${state.pinnedProjects.includes(cwd) ? translateUi("已置顶，点击取消") : translateUi("置顶项目")}" aria-label="${state.pinnedProjects.includes(cwd) ? translateUi("取消置顶") : translateUi("置顶项目")} ${escapeHtml(project.name || getProjectName(cwd))}" ${state.pinRequests.has(cwd) ? 'disabled' : ''}><i class="fa-solid fa-thumbtack" aria-hidden="true"></i></button>
                        <button class="pi-project-new" type="button" data-project-action="new" title="${translateUi('新聊天')}" aria-label="${translateUi('新聊天')} · ${escapeHtml(project.name || getProjectName(cwd))}"><i class="fa-solid fa-plus" aria-hidden="true"></i></button>
                        <button class="pi-project-new" type="button" data-project-action="menu" title="${translateUi("项目操作")}" aria-label="${translateUi("项目操作")}" aria-haspopup="menu" aria-expanded="false"><i class="fa-solid fa-ellipsis"></i></button>
                    </div>
                    <div class="pi-project-threads ${expanded ? '' : 'hidden'}">${threadContent}</div>
                </section>
            `;
            if (projectArchived && state.sessionFilter === 'all') { archivedGroups += groupHtml; archivedCount++; return ''; }
            return groupHtml;
        }).join('');
        const archiveSection = archivedCount ? `<details class="pi-archive-group pi-archived-projects" data-archive-kind="projects" ${state.archiveProjectsOpen || query ? 'open' : ''}><summary>${translateUi('已归档项目（{0}）', archivedCount)}</summary>${archivedGroups}</details>` : '';

        const sectionHeader = (kind, label, count, action) => {
            const collapsed = state.collapsedWorkSections.has(kind) && !query;
            const toggleLabel = translateUi(collapsed ? '展开{0}' : '折叠{0}', label);
            const controls = `pi-work-${kind}-content`;
            return `<div class="pi-work-section-heading ${kind === 'tasks' ? 'pi-standalone-heading' : 'pi-project-section-heading'}">
                <button type="button" class="pi-work-section-label" data-section-toggle="${kind}" data-work-action="toggle-${kind}" aria-expanded="${!collapsed}" aria-controls="${controls}" aria-label="${escapeHtml(toggleLabel)}" ${query ? 'disabled' : ''}><strong>${label}</strong><em>${count}</em></button>
                <div class="pi-work-section-actions">${action}<button type="button" class="pi-section-icon pi-section-collapse" data-section-toggle="${kind}" data-work-action="toggle-${kind}-icon" title="${escapeHtml(toggleLabel)}" aria-label="${escapeHtml(toggleLabel)}" aria-expanded="${!collapsed}" aria-controls="${controls}" ${query ? 'disabled' : ''}><i class="fa-solid fa-chevron-${collapsed ? 'right' : 'down'}" aria-hidden="true"></i></button></div>
            </div>`;
        };
        const standaloneMarkup = (rows, archived = false) => {
            rows.sort((a, b) => String(b.session.modified).localeCompare(String(a.session.modified)) || a.session.id.localeCompare(b.session.id));
            const limit = archived ? state.archivedTaskVisibleLimit : state.taskVisibleLimit;
            const visible = rows.slice(0, limit);
            const currentIndex = rows.findIndex(row => row.cwd === state.cwd && row.session.id === state.session?.id);
            if (currentIndex >= limit) visible.push(rows[currentIndex]);
            const next = Math.min(rows.length, limit + TASK_BATCH_SIZE) + (currentIndex >= limit + TASK_BATCH_SIZE ? 1 : 0) - visible.length;
            return visible.map(({ session, cwd }) => renderSessionItem(session, cwd)).join('')
                + (next ? `<button type="button" class="pi-task-more pi-thread-more" data-task-more="${archived ? 'archived' : 'active'}" data-work-action="more-${archived ? 'archived-' : ''}tasks"><i class="fa-solid fa-ellipsis" aria-hidden="true"></i><span>${translateUi('再显示 {0} 个任务', next)}</span><small>${translateUi('已显示 {0} / {1}', visible.length, rows.length)}</small></button>` : '');
        };
        const taskCount = standaloneRows.length + standaloneArchived.length;
        const taskCollapsed = state.collapsedWorkSections.has('tasks') && !query;
        const newTask = state.standaloneSupported ? `<button type="button" class="pi-section-icon pi-new-task" data-standalone-create data-work-action="new-task" title="${translateUi('新任务')}" aria-label="${translateUi('新任务')}" ${state.creatingSession ? 'disabled' : ''}><i class="fa-solid fa-plus" aria-hidden="true"></i></button>` : '';
        const standaloneSection = state.sessionFilter === 'all' && (state.standaloneSupported || taskCount) ? `<section class="pi-standalone-group pi-work-section ${taskCollapsed ? 'is-collapsed' : ''}" data-sidebar-section="tasks">${sectionHeader('tasks', translateUi('任务'), taskCount, newTask)}<div id="pi-work-tasks-content" class="pi-work-section-content" ${taskCollapsed ? 'hidden' : ''}>${standaloneMarkup(standaloneRows)}${standaloneArchived.length ? `<details class="pi-archive-group" data-archive-kind="tasks" ${state.archiveTasksOpen || query ? 'open' : ''}><summary>${translateUi('已归档线程（{0}）', standaloneArchived.length)}</summary>${standaloneMarkup(standaloneArchived, true)}</details>` : ''}${!taskCount ? `<p class="pi-task-empty">${query ? translateUi('没有匹配的任务，试试其他关键词。') : translateUi('不需要选择项目，直接创建任务。')}</p>` : ''}</div></section>` : '';
        // Discovery is independent of the always-available task entry.
        const discovering = !groups && !archiveSection && !query && !state.projectsDiscovered;
        const projectCount = orderedProjects().filter(project => !project.standalone).length;
        elements.sessionCount.textContent = discovering ? '' : state.standaloneSupported ? translateUi('{0} 个任务 · {1} 个项目', taskCount, projectCount) : translateUi('{0} 个项目', projectCount);
        elements.sessionCount.title = translateUi("{0} 个项目 · {1} 个当前线程", projectCount, state.sessions.length);
        const projectCollapsed = state.collapsedWorkSections.has('projects') && !query;
        const projectHeading = standaloneSection ? sectionHeader('projects', translateUi('项目'), projectCount, `<button type="button" class="pi-section-icon" data-project-open data-work-action="open-project" title="${translateUi('打开文件夹')}" aria-label="${translateUi('打开文件夹')}"><i class="fa-regular fa-folder-open" aria-hidden="true"></i></button>`) : '';
        const projectContent = groups + archiveSection || (discovering ? window.PiSkeleton?.html('projects', { rows: 4, label: translateUi('正在读取') }) || `<div class="pi-list-state"><span class="pi-spinner"></span>${translateUi('正在读取')}</div>`
            : state.sessionFilter === 'work' ? '' : `<div class="pi-list-state">${query ? translateUi("没有匹配的项目或线程") : translateUi("还没有项目文件夹")}</div>`);
        elements.sessionListContent.innerHTML = standaloneSection + (standaloneSection ? `<section class="pi-work-section ${projectCollapsed ? 'is-collapsed' : ''}" data-sidebar-section="projects">${projectHeading}<div id="pi-work-projects-content" class="pi-work-section-content" ${projectCollapsed ? 'hidden' : ''}>${projectContent}</div></section>` : projectContent);
        renderedActivity = null;
        renderActivityBadges();
        if (!groups && !standaloneSection && !archiveSection && !discovering && state.sessionFilter !== 'work') {
            const action = document.createElement('button'); action.type = 'button'; action.className = 'pi-list-state-action';
            action.textContent = query ? translateUi('改搜对话正文') : translateUi('打开服务器目录');
            action.hidden = Boolean(query && $('pi-search-conversations').hidden);
            action.addEventListener('click', () => query ? $('pi-search-conversations').click() : elements.projectButton.click());
            elements.sessionList.querySelector('.pi-list-state')?.append(action);
        }
        restoreSessionListAnchor(anchor);
        if (focusedWorkAction) elements.sessionList.querySelector(`[data-work-action="${CSS.escape(focusedWorkAction)}"]`)?.focus({ preventScroll: true });
        if (focusedCwd) {
            const scope = focusedSessionId
                ? `[data-cwd="${CSS.escape(focusedCwd)}"][data-session-id="${CSS.escape(focusedSessionId)}"]`
                : `[data-project-cwd="${CSS.escape(focusedCwd)}"]`;
            elements.sessionList.querySelector(`${scope} ${focusSelector}`)?.focus({ preventScroll: true });
        }
    }

    async function loadFilteredProjects() {
        if (state.sessionFilter === 'all') return;
        const relevant = [...state.activity.values(), ...state.replyNotices.values(), ...state.deferredSummary.values()];
        const cwds = new Set(relevant.map(item => item.cwd));
        if (state.sessionFilter === 'work') {
            for (const project of orderedProjects()) if (project.sessionCount > 0) cwds.add(project.cwd);
        }
        const unloaded = [...cwds].filter(cwd => !state.loadingProjects.has(cwd)
            && (!state.projectSessions.has(cwd) || relevant.some(item => item.cwd === cwd
                && !state.projectSessions.get(cwd).some(session => session.id === item.sessionId))));
        if (unloaded.length) {
            const requests = unloaded.map(cwd => loadSessions(cwd, { render: false }));
            renderActivityBadges();
            await Promise.allSettled(requests);
            renderSessions();
        }
    }

    function isViewingSession() {
        if (innerWidth <= 900 && elements.inspector.classList.contains('open')) return false;
        return !document.hidden && $('chat-tab').classList.contains('active') && state.connected && state.session
            && !(window.innerWidth <= 900 && elements.sessionPane.classList.contains('open')) && !(state.botMode && botUi?.homeOpen);
    }

    async function markThreadUnread(session, cwd) {
        const key = activityKey(cwd, session.id);
        if (session.ephemeral || !state.manualUnread || state.unreadRequests.has(key)) return;
        state.unreadRequests.add(key);
        state.noticeRevision++;
        try {
            const { notice } = await apiFetch(`/api/pi/sessions/${encodeURIComponent(session.id)}/unread`, {
                method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ cwd })
            });
            if (!notice?.completionId || notice.cwd !== cwd || notice.sessionId !== session.id) throw new Error(translateUi("未读标记未得到确认"));
            state.replyNotices.set(key, notice);
            renderActivityBadges();
        } finally {
            state.unreadRequests.delete(key);
            state.noticeRevision++;
        }
    }

    async function markReplyRead(notice) {
        if (!notice || state.readRequests.has(notice.completionId)) return;
        state.readRequests.add(notice.completionId);
        state.noticeRevision++;
        try {
            await apiFetch(`/api/pi/sessions/${encodeURIComponent(notice.sessionId)}/read`, {
                method: 'PATCH', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ cwd: notice.cwd, completionId: notice.completionId })
            });
            const key = activityKey(notice.cwd, notice.sessionId);
            if (state.replyNotices.get(key)?.completionId === notice.completionId) state.replyNotices.delete(key);
            renderActivityBadges();
        } finally {
            state.readRequests.delete(notice.completionId);
            state.noticeRevision++;
        }
    }

    async function acknowledgeRenderedReply() {
        const notice = state.renderedCompletion;
        if (!notice || !isViewingSession() || state.session.id !== notice.sessionId || state.cwd !== notice.cwd) return;
        if (state.replyNotices.get(activityKey(notice.cwd, notice.sessionId))?.completionId !== notice.completionId) return;
        try { await markReplyRead(notice); } catch {}
    }

    const movingPages = new Map();
    function sessionMoved(sourceCwd, session) {
        const operationKey = JSON.stringify([sourceCwd, session.id, session.cwd]);
        if (movingPages.has(operationKey)) return movingPages.get(operationKey);
        const task = (async () => {
            const sourceKey = JSON.stringify([sourceCwd, session.id]), targetKey = JSON.stringify([session.cwd, session.id]);
            const active = state.cwd === sourceCwd && state.session?.id === session.id;
            const navigation = active ? state.sessionNavigation : null;
            const generation = state.socketGeneration;
            // Another page may still be reading an attachment when it receives the
            // move event. Wait for that local draft before changing its owner.
            while (active && state.attachmentReads && generation === state.socketGeneration) await new Promise(resolve => setTimeout(resolve, 50));
            const follow = active && navigation && isCurrentNavigation(navigation, sourceCwd) && generation === state.socketGeneration && state.session?.id === session.id;
            // Draft ownership follows the move even when a newer selection prevents navigation.
            const draft = state.composerSessionKey === sourceKey ? { text: elements.input.value, files: state.attachmentFiles } : state.composerDrafts.get(sourceKey);
            if (draft) state.composerDrafts.set(targetKey, draft);
            state.composerDrafts.delete(sourceKey);
            if (state.uncertainDrafts.has(sourceKey)) { state.uncertainDrafts.delete(sourceKey); state.uncertainDrafts.add(targetKey); }
            if (localStorage.getItem('pi.web.session:' + sourceCwd) === session.id) localStorage.removeItem('pi.web.session:' + sourceCwd);
            localStorage.setItem('pi.web.session:' + session.cwd, session.id);
            for (const cwd of [sourceCwd, session.cwd]) invalidateSessionList(cwd);
            state.projectSessions.set(sourceCwd, (state.projectSessions.get(sourceCwd) || []).filter(row => row.id !== session.id));
            state.projectSessions.set(session.cwd, [session, ...(state.projectSessions.get(session.cwd) || []).filter(row => row.id !== session.id)]);
            if (follow) {
                disconnectSocket(true); state.composerSessionKey = null;
                await navigateToSession(session, navigation);
            }
            try { await Promise.all([loadProjects(), loadSessions(sourceCwd), loadSessions(session.cwd), refreshActivity()]); }
            catch { toast(translateUi('线程已移动，列表暂未刷新，请稍后刷新。'), 'info'); }
        })().finally(() => movingPages.delete(operationKey));
        movingPages.set(operationKey, task); return task;
    }

    async function toggleProject(cwd) {
        if (state.expandedProjects.has(cwd)) {
            state.expandedProjects.delete(cwd);
            state.expandedThreadLists.delete(cwd);
        } else {
            state.expandedProjects.add(cwd);
            if (!state.projectSessions.has(cwd)) {
                renderSessions();
                try {
                    await loadSessions(cwd);
                } catch (error) {
                    toast(error.message, 'error');
                }
            }
        }
        saveExpandedProjects();
        renderSessions();
    }

    const locateSessionButton = document.createElement('button');
    locateSessionButton.id = 'pi-locate-session'; locateSessionButton.type = 'button';
    locateSessionButton.className = 'icon-btn subtle';
    locateSessionButton.title = translateUi('定位当前线程'); locateSessionButton.setAttribute('aria-label', locateSessionButton.title);
    locateSessionButton.innerHTML = '<i class="fa-solid fa-location-crosshairs" aria-hidden="true"></i>';
    elements.refreshSessions.before(locateSessionButton);
    locateSessionButton.addEventListener('click', () => {
        if (!state.session) return;
        // Presentation only: never unhide/unarchive a project or open a worker.
        if (!elements.sessionSearchField.hidden) setSessionSearchOpen(false);
        const task = state.session.standalone || state.projects.find(project => project.cwd === state.cwd)?.standalone;
        state.collapsedWorkSections.delete(task ? 'tasks' : 'projects');
        if (task) { state.archiveTasksOpen = true; state.archivedTaskVisibleLimit = Math.max(state.archivedTaskVisibleLimit, TASK_BATCH_SIZE); }
        persistWorkSections();
        state.expandedProjects.add(state.cwd);
        state.archiveThreadsOpen.add(state.cwd); state.archiveProjectsOpen = true;
        elements.sessionFilters.querySelector('[data-filter="all"]').click();
        renderSessions();
        const row = elements.sessionList.querySelector(`[data-cwd="${CSS.escape(state.cwd)}"][data-session-id="${CSS.escape(state.session.id)}"]`);
        if (!row?.getClientRects().length) { toast(translateUi('当前线程不在此列表中'), 'info'); return; }
        const list = elements.sessionList;
        list.scrollTop += row.getBoundingClientRect().top - list.getBoundingClientRect().top - Math.max(0, (list.clientHeight - row.offsetHeight) / 2);
        row.querySelector('.pi-session-main')?.focus({ preventScroll: true });
    });

    let beforeSidebarSearch = null;
    function setSessionSearchOpen(open) {
        if (open && elements.sessionSearchField.hidden) beforeSidebarSearch = captureSessionListAnchor();
        elements.sessionSearchField.hidden = !open;
        archiveSearchLabel.hidden = !open || !state.archiveEnabled;
        elements.sessionHeadingTitle.hidden = open;
        elements.sessionSearchToggle.setAttribute('aria-expanded', String(open));
        const label = open ? translateUi("退出搜索") : translateUi("搜索项目或线程");
        elements.sessionSearchToggle.title = label;
        elements.sessionSearchToggle.setAttribute('aria-label', label);
        elements.sessionSearchToggle.firstElementChild.className = `fa-solid ${open ? 'fa-xmark' : 'fa-magnifying-glass'}`;
        if (open) {
            elements.sessionSearch.focus({ preventScroll: true });
        } else {
            elements.sessionSearch.value = '';
            void handleSessionSearch().catch(error => toast(error.message, 'error'));
            if (beforeSidebarSearch) restoreSessionListAnchor(beforeSidebarSearch);
            beforeSidebarSearch = null;
            elements.sessionSearchToggle.focus({ preventScroll: true });
        }
    }

    let searchGeneration = 0;
    async function handleSessionSearch() {
        const generation = ++searchGeneration;
        renderSessions();
        if (!elements.sessionSearch.value.trim()) return;
        const unloaded = orderedProjects().filter(project => !state.projectSessions.has(project.cwd));
        await Promise.allSettled(unloaded.map(project => loadSessions(project.cwd, { render: false })));
        if (generation === searchGeneration) renderSessions();
    }

    async function createEphemeralSession(cwd = state.cwd) {
        if (!cwd) return openProjectDialog();
        const navigation = beginConversationNavigation();
        if (!await selectProject(cwd, { navigation }) || !isCurrentNavigation(navigation, cwd)) return;
        const now = new Date().toISOString();
        const session = {
            id: `ephemeral-${Date.now()}`,
            path: null,
            cwd: state.cwd,
            name: translateUi("临时会话"),
            firstMessage: '',
            messageCount: 0,
            created: now,
            modified: now,
            ephemeral: true
        };
        try {
            if (await openSession(session, navigation)) elements.input.focus();
        } catch (error) {
            toast(error.message, 'error');
        }
    }

    // M4-5c: the assistant chat page is retired. Its links open the Bot's chat,
    // or the thread in the Pi Agent list (identity and category kept), or else Pi Agent.
    async function leaveAssistantPage(params) {
        // Let the same route's settings handler run first: leaving the identity page with unsaved
        // edits keeps its dialog open until the user decides, and only then may this redirect.
        await null;
        if (!document.getElementById('workspace-settings-dialog')?.classList.contains('hidden')) {
            await new Promise(resolve => window.addEventListener('workspace:settings-closed', resolve, { once: true }));
            if (window.PiWorkspaceRoute?.current().tab !== 'assistant') return;
        }
        const profileId = params?.get('profileId'), sessionId = params?.get('sessionId');
        let tab = 'chat', target = {};
        try {
            if (sessionId) {
                // Only a real directory can identify an old thread now. A legacy
                // category ID is not a project and must not reactivate its registry.
                if (params?.get('cwd')) target = { cwd: params.get('cwd'), sessionId };
            } else if (profileId) {
                const data = await apiFetch('/api/pi/profiles');
                const profile = data?.profiles?.find(item => item.id === profileId);
                if (profile?.bot && profile.enabled && profile.bot.enabled !== false) { tab = 'bot'; target = { profileId }; }
            }
        } catch { /* Pi Agent is always a safe place to land. */ }
        if (window.PiWorkspaceRoute?.current().tab !== 'assistant') return;
        window.PiWorkspaceRoute.navigate(tab, target, true);
    }

    async function createSessionInProject(cwd, navigation = beginConversationNavigation()) {
        if (!await selectProject(cwd, { navigation }) || !isCurrentNavigation(navigation, cwd)) return;
        return createSession(navigation);
    }

    // M4-6 (D-025): a new ordinary Pi thread in this project that uses a chosen identity.
    async function createIdentitySession(cwd, preferredId) {
        const project = state.projects.find(item => item.cwd === cwd);
        const profileId = await window.PiIdentityThread.choose({ apiFetch, preferredId, projectName: project?.name || getProjectName(cwd),
            onCreate: () => window.PiIdentityThread.createForProject(id => {
                if (state.projects.some(item => item.cwd === cwd)) void createIdentitySession(cwd, id).catch(error => toast(error.message, 'error'));
            }) });
        if (!profileId || state.botMode) return;
        const navigation = beginConversationNavigation();
        if (!await selectProject(cwd, { navigation }) || !isCurrentNavigation(navigation, cwd)) return;
        return createSession(navigation, { profileId });
    }

    async function createSession(navigation = beginConversationNavigation(), { profileId = null } = {}) {
        if (!isCurrentNavigation(navigation) || state.creatingSession || state.choosingComposerProject) return;
        if (!state.cwd) return state.standaloneSupported ? createStandaloneSession(navigation) : openProjectDialog();
        if (state.projects.find(project => project.cwd === state.cwd)?.standalone) return createStandaloneSession(navigation);
        const cwd = state.cwd;
        state.creatingSession = true;
        elements.newSession.disabled = true;
        try {
            const session = await apiFetch('/api/pi/sessions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ cwd, profileId })
            });
            const route = window.PiWorkspaceRoute?.current();
            if (!isCurrentNavigation(navigation, cwd) || route?.tab !== 'chat') {
                toast(translateUi('线程已创建在原项目，请从项目列表打开'), 'info'); return;
            }
            state.sessions.unshift(session);
            invalidateSessionList(cwd);
            state.projectSessions.set(cwd, state.sessions);
            const project = state.projects.find(item => item.cwd === cwd);
            if (project) project.sessionCount = state.sessions.length;
            rememberProject(cwd);
            renderProjects();
            renderSessions();
            if (await openSession(session, navigation)) elements.input.focus();
        } catch (error) {
            toast(error.message, 'error');
        } finally {
            state.creatingSession = false;
            elements.newSession.disabled = false;
        }
    }

    async function createStandaloneSession(navigation = beginConversationNavigation()) {
        if (!state.standaloneSupported || !isCurrentNavigation(navigation) || state.creatingSession || state.choosingComposerProject) return;
        state.creatingSession = true;
        elements.newSession.disabled = true;
        document.querySelectorAll('[data-standalone-create]').forEach(button => { button.disabled = true; });
        closeProjectDialog();
        try {
            const session = await apiFetch('/api/pi/sessions', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ standalone: true, profileId: null })
            });
            if (!state.projects.some(project => project.cwd === session.cwd))
                state.projects.push({ cwd: session.cwd, name: translateUi('任务'), standalone: true, sessionCount: 1 });
            state.collapsedWorkSections.delete('tasks'); persistWorkSections();
            state.projectSessions.set(session.cwd, [session]);
            rememberProject(session.cwd);
            renderSessions();
            // Creation belongs to the original click even if the user has navigated away.
            if (!isCurrentNavigation(navigation) || window.PiWorkspaceRoute?.current().tab !== 'chat') {
                toast(translateUi('独立会话已创建，请从会话列表打开'), 'info'); return;
            }
            if (await selectProject(session.cwd, { navigation }) && isCurrentNavigation(navigation, session.cwd)) {
                if (await openSession(session, navigation)) elements.input.focus();
            }
        } catch (error) { toast(error.message, 'error'); }
        finally {
            state.creatingSession = false;
            elements.newSession.disabled = false;
            document.querySelectorAll('[data-standalone-create]').forEach(button => { button.disabled = false; });
        }
    }

    async function renameCurrent(session = state.session, cwd = session?.cwd || state.cwd) {
        if (!session || session.ephemeral || !cwd) return;
        const current = getSessionTitle(session);
        const name = window.prompt(translateUi("会话名称"), current);
        if (!name || name.trim() === current) return;
        try {
            const renamed = await apiFetch(`/api/pi/sessions/${encodeURIComponent(session.id)}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ cwd, name: name.trim() })
            });
            sessionNamed(session, cwd, renamed.name);
            toast(translateUi("会话已重命名"), 'success');
        } catch (error) {
            toast(error.message, 'error');
        }
    }

    let sessionDeleteDialog = null;
    function forgetDeletedSession(session, cwd, { workspaceRemoved = false } = {}) {
        const key = JSON.stringify([cwd, session.id]);
        state.deletedSessions.add(key);
        sideChat.forget(key);
        state.composerDrafts.delete(key); state.uncertainDrafts.delete(key);
        state.recentlyOpened.delete(activityKey(cwd, session.id));
        if (localStorage.getItem(`pi.web.session:${cwd}`) === session.id) localStorage.removeItem(`pi.web.session:${cwd}`);
        const nextSessions = (state.projectSessions.get(cwd) || []).filter(item => item.id !== session.id);
        invalidateSessionList(cwd);
        if (workspaceRemoved) {
            state.projectSessions.delete(cwd);
            state.projects = state.projects.filter(item => item.cwd !== cwd);
            localStorage.setItem(RECENT_PROJECTS_KEY, JSON.stringify(readStoredArray(RECENT_PROJECTS_KEY).filter(item => item?.cwd !== cwd)));
            if (localStorage.getItem('pi.web.cwd') === cwd) localStorage.removeItem('pi.web.cwd');
        } else {
            state.projectSessions.set(cwd, nextSessions);
            const project = state.projects.find(item => item.cwd === cwd);
            if (project) project.sessionCount = nextSessions.length;
        }
        if (state.cwd === cwd && state.session?.id === session.id) {
            disconnectSocket(true);
            state.session = null;
            state.composerSessionKey = null;
            elements.input.value = ''; clearAttachments();
            if (workspaceRemoved) {
                state.cwd = '';
                state.sessions = [];
                window.PiAgentProfilesUI?.projectChanged();
                nativeContext.sync();
                elements.projectName.textContent = translateUi("工作台");
                elements.projectPath.textContent = '';
                syncReveal();
                elements.projectInput.value = '';
                clearSessionView(); workflows.update();
                setConnection('idle', translateUi("等待会话"));
                if (window.PiWorkspaceRoute?.current().tab === 'chat') window.PiWorkspaceRoute.navigate('chat', {});
            } else {
                state.sessions = nextSessions;
                clearSessionView(); workflows.update();
                setConnection('idle', translateUi("选择会话开始工作"));
                if (window.PiWorkspaceRoute?.current().tab === 'chat') window.PiWorkspaceRoute.navigate('chat', { cwd });
            }
        } else if (state.cwd === cwd) {
            state.sessions = nextSessions;
        }
        renderProjects(); renderSessions();
    }

    async function deleteOneSession(session = state.session, cwd = session?.cwd || state.cwd) {
        if (!session || session.ephemeral || !cwd || sessionDeleteDialog) return;
        const isStandalone = Boolean(session.standalone || state.projects.find(project => project.cwd === cwd)?.standalone);
        const dialog = document.createElement('dialog');
        sessionDeleteDialog = dialog;
        dialog.className = 'pi-workflow-dialog pi-session-delete-dialog';
        dialog.setAttribute('aria-labelledby', 'pi-session-delete-title');
        dialog.innerHTML = `<div class="pi-request-heading"><h3 id="pi-session-delete-title">${translateUi('删除线程')}</h3><button type="button" class="icon-btn subtle" data-close aria-label="${translateUi('关闭')}"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button></div><p class="pi-delete-name"></p><p class="pi-delete-description"></p><label class="pi-workflow-check pi-delete-workspace-option" hidden><input type="checkbox" class="pi-delete-workspace-checkbox"><span></span></label><p class="pi-action-status" role="status" hidden></p><p class="pi-workflow-error" role="alert" hidden></p><div class="pi-request-actions"><button type="button" class="pi-request-cancel" data-close>${translateUi('取消')}</button><button type="button" class="primary-btn pi-delete-confirm">${translateUi('删除线程')}</button></div>`;
        dialog.querySelector('.pi-delete-name').textContent = getSessionTitle(session);
        const description = dialog.querySelector('.pi-delete-description');
        description.textContent = translateUi('会先停止此线程的运行并取消待发送消息，再尝试移入回收站；回收站不可用时将永久删除。项目文件不受影响。') + ' ' + translateUi('已保存到成果库的文件不会删除；待保存的交付请先保存。');
        const workspaceOption = dialog.querySelector('.pi-delete-workspace-option');
        const workspaceCheckbox = dialog.querySelector('.pi-delete-workspace-checkbox');
        const workspaceLabel = workspaceOption.querySelector('span');
        const submit = dialog.querySelector('.pi-delete-confirm');
        const status = dialog.querySelector('[role="status"]');
        const errorBox = dialog.querySelector('[role="alert"]');
        const closeButtons = [...dialog.querySelectorAll('[data-close]')];
        let pending = false, workspaceRevision = null, workspaceRequestId = null;
        const showDeleted = result => {
            forgetDeletedSession(session, cwd, { workspaceRemoved: result?.workspaceRemoved === true || ['removed-empty', 'trashed'].includes(result?.workspaceDisposition) });
            workspaceOption.hidden = true;
            dialog.querySelector('h3').textContent = translateUi('线程已删除');
            description.textContent = result?.trashed === true ? translateUi('会话已移入回收站') : result?.trashed === false ? translateUi('会话已永久删除') : translateUi('会话已删除');
            if (result?.workspaceDisposition === 'removed-empty') description.textContent += '；' + translateUi('空的任务工作文件夹已自动清理');
            else if (result?.workspaceDisposition === 'trashed') description.textContent += '；' + translateUi('任务工作文件夹已移入回收站');
            if (result?.workspaceCleanupWarning) description.textContent += '；' + translateUi(result.workspaceCleanupWarning);
            if (result?.workspaceRecoveryPath) description.textContent += '；' + translateUi('工作文件位置：{0}', result.workspaceRecoveryPath);
            else if (result?.workspaceStagingPath) description.textContent += '；' + translateUi('待核对位置：{0}', result.workspaceStagingPath);
            if (result?.workspaceDisposition === 'uncertain' && workspaceRequestId) description.textContent += '；' + translateUi('处理编号：{0}', workspaceRequestId);
            if (result?.queueRecoveryWarning) description.textContent += '；' + translateUi(result.queueRecoveryWarning);
            if (result?.imageCleanupWarning) description.textContent += '；' + translateUi(result.imageCleanupWarning);
            else if (result?.imageDeletionId) description.textContent += '；' + translateUi(result.trashed ? '图片恢复保护已保留，其他会话共享的图片不会删除。' : '图片已登记待核对，可在附件用量与清理中检查并回收无引用图片。');
            dialog.classList.add('is-complete'); submit.hidden = true; closeButtons[1].textContent = translateUi('完成');
        };
        const close = () => { if (!pending) { dialog.close(); dialog.remove(); sessionDeleteDialog = null; } };
        closeButtons.forEach(button => button.addEventListener('click', close));
        dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
        submit.addEventListener('click', async () => {
            if (pending) return;
            pending = true; errorBox.hidden = true;
            closeButtons.forEach(button => { button.disabled = true; });
            workspaceCheckbox.disabled = true;
            const finish = window.PiActionFeedback.begin(submit, translateUi('正在删除…'));
            status.hidden = false; status.textContent = translateUi('正在停止运行并删除线程，请稍候…');
            if (state.cwd === cwd && state.session?.id === session.id) disconnectSocket(true);
            const trashWorkspace = !workspaceOption.hidden && workspaceCheckbox.checked;
            try {
                if (isStandalone && !workspaceRequestId) workspaceRequestId = 'workspace-' + Array.from(crypto.getRandomValues(new Uint8Array(16)), value => value.toString(16).padStart(2, '0')).join('');
                const query = new URLSearchParams({ cwd, ...(workspaceRequestId ? { workspaceRequestId } : {}),
                    ...(workspaceRevision ? { workspaceRevision } : {}), ...(trashWorkspace ? { trashWorkspace: 'true' } : {}) });
                const result = await apiFetch(`/api/pi/sessions/${encodeURIComponent(session.id)}?${query}`, { method: 'DELETE', signal: AbortSignal.timeout(150000) });
                showDeleted(result);
            } catch (error) {
                if (workspaceRequestId) {
                    try {
                        const snapshot = await apiFetch(`/api/pi/workspace-cleanups/${encodeURIComponent(workspaceRequestId)}?cwd=${encodeURIComponent(cwd)}`, { signal: AbortSignal.timeout(8000) });
                        if (snapshot.sessionDeleted) {
                            showDeleted(snapshot.result || { workspaceDisposition: 'uncertain', workspaceCleanupWarning: '工作目录回收结果不确定，请核对回收站和处理记录' });
                            return;
                        }
                    } catch { /* Status reads never resubmit deletion or trash. */ }
                }
                submit.hidden = true; workspaceOption.hidden = true; closeButtons[1].textContent = translateUi('关闭');
                errorBox.hidden = false;
                errorBox.textContent = translateUi('删除未确认：{0}。请刷新线程列表核对结果后再试。', error.message);
                if (workspaceRequestId) errorBox.textContent += ' ' + translateUi('处理编号：{0}', workspaceRequestId);
                if (state.cwd === cwd && state.session?.id === session.id) {
                    try {
                        const sessions = await loadSessions(cwd);
                        if (state.cwd === cwd && state.session?.id === session.id) {
                            if (sessions.some(item => item.id === session.id)) void connectSocket(session).catch(() => {});
                            else { forgetDeletedSession(session, cwd); submit.hidden = true; workspaceOption.hidden = true; }
                        }
                    } catch { /* Keep the result unconfirmed; do not enter a reconnect loop. */ }
                }
            } finally {
                pending = false; finish(); status.hidden = true;
                workspaceCheckbox.disabled = false;
                closeButtons.forEach(button => { button.disabled = false; });
                closeButtons[1].focus();
            }
        });
        document.body.appendChild(dialog); dialog.showModal(); closeButtons[1].focus();
        const checks = [];
        if (isStandalone) {
            checks.push(apiFetch(`/api/pi/sessions/${encodeURIComponent(session.id)}/workspace-cleanup?cwd=${encodeURIComponent(cwd)}`, { signal: AbortSignal.timeout(8000) }).then(info => {
                if (sessionDeleteDialog !== dialog || !dialog.isConnected || !info?.standalone) return;
                workspaceRevision = typeof info.workspaceRevision === 'string' && /^[a-f0-9]{64}$/.test(info.workspaceRevision) ? info.workspaceRevision : null;
                if (info.shared) {
                    description.append(document.createTextNode(' ' + translateUi('此任务工作文件夹或子目录仍有其他线程使用，文件夹将保留。')));
                } else if (info.fileCount > 0 && info.canTrash && workspaceRevision) {
                    workspaceLabel.textContent = translateUi('同时将此任务的工作文件夹移入回收站（含 {0} 项；失败时保留文件并提示恢复位置）', info.fileCount);
                    workspaceOption.hidden = false;
                } else if (info.fileCount === 0 && !info.unavailable) {
                    description.append(document.createTextNode(' ' + translateUi('此任务工作文件夹为空，删除后将自动清理。')));
                }
            }).catch(() => {}));
        }
        if (state.scheduledTasks) {
            checks.push(apiFetch('/api/pi/cron', { signal: AbortSignal.timeout(8000) }).then(snapshot => {
                if (sessionDeleteDialog !== dialog || !dialog.isConnected) return;
                const homes = new Set(snapshot.homes.filter(home => home.cwd === cwd && home.sessionId === session.id).map(home => home.profileId));
                const affected = snapshot.jobs.filter(job => job.target.kind === 'thread' ? job.target.cwd === cwd && job.target.sessionId === session.id : homes.has(job.target.profileId));
                if (affected.length) description.append(document.createTextNode(' ' + translateUi('同时暂停 {0} 个定时任务：{1}', affected.length, affected.map(job => job.name).slice(0, 5).join('、'))));
                if (homes.size) description.append(document.createTextNode(' ' + translateUi('此线程也是身份的主线程；删除后需重新指定，不会自动重建。')));
            }).catch(() => {
                if (dialog.isConnected) description.append(document.createTextNode(' ' + translateUi('关联的定时任务会暂停，主线程引用需重新指定。')));
            }));
        }
        if (checks.length) {
            submit.disabled = true;
            await Promise.allSettled(checks);
            if (dialog.isConnected && !pending) submit.disabled = false;
        }
    }

    // Resolve a Bot window to its current generation on the server, then open it like any
    // session. The Bot workspace becomes the current cwd without touching the Pi Agent
    // project list or its saved project.
    async function openBotWindow({ profileId, windowId }) {
        if (!state.botMode) return false;
        const navigation = beginConversationNavigation();
        const resolved = await apiFetch(`/api/pi/bots/${encodeURIComponent(profileId)}/windows/${encodeURIComponent(windowId)}/session`);
        if (!isCurrentNavigation(navigation) || !state.botMode) return false;
        const session = resolved.session;
        state.bot = { profileId, windowId, generation: resolved.window.generation };
        botUi?.syncWindow(profileId, resolved.window);
        if (state.cwd !== session.cwd) {
            disconnectSocket(true);
            state.cwd = session.cwd; state.session = null; state.sessions = [];
            clearSessionView();
        }
        const opened = await openSession(session, navigation);
        const source = botUi?.sourceEntry;
        if (opened && isCurrentNavigation(navigation) && source?.sessionId === session.id) {
            botUi.sourceEntry = null;
            let node = timeline?.nodeFor(source.entryId) || await archive?.revealEntry(source.entryId);
            if (!node && source.entryId && isCurrentNavigation(navigation)) {
                const record = await requestRpc('get_history_entry', { entryId: source.entryId, offset: 0, view: 'body' });
                const matches = [...elements.transcript.querySelectorAll('article')].filter(article => {
                    const message = record.kind === 'assistant' ? article._piAssistantMessage : record.kind === 'user' ? article._piUserMessage : null;
                    return message && message.timestamp === record.timestamp;
                });
                if (matches.length === 1) node = matches[0];
            }
            if (isCurrentNavigation(navigation) && source.entryId && !locateTranscriptNode(node, true)) {
                await window.PiChatNavigation.openSession({ cwd: session.cwd, sessionId: session.id });
                if (state.cwd === session.cwd && state.session?.id === session.id) historyView.show(source.entryId, 'body');
            }
        }
        return opened;
    }

    // Reconnect the open conversation. A Bot window is resolved again on the server every
    // time, because it may have moved to a new generation while this page was offline.
    function scheduleReconnect(delay = 1800) {
        clearTimeout(state.reconnectTimer);
        const attempt = state.reconnectAttempt = (state.reconnectAttempt || 0) + 1;
        state.reconnectTimer = setTimeout(() => {
            if (state.botMode && state.bot) {
                const target = { profileId: state.bot.profileId, windowId: state.bot.windowId };
                apiFetch(`/api/pi/bots/${encodeURIComponent(target.profileId)}/windows/${encodeURIComponent(target.windowId)}/session`).then(resolved => {
                    if (!state.botMode || state.bot?.windowId !== target.windowId || state.connected) return;
                    // Same generation: an ordinary reconnect. Otherwise open the window's new one.
                    if (resolved.session.id === state.session?.id && resolved.session.cwd === state.session?.cwd) return connectSocket(state.session);
                    return openBotWindow(target);
                }).catch(error => {
                    if (!state.botMode || state.connected || state.bot?.windowId !== target.windowId) return;
                    // Archived, removed or moved to the trash elsewhere: retrying cannot succeed. Only the
                    // latest attempt for this very window hands over; the Bot page then continues elsewhere.
                    if (['BOT_WINDOW_ARCHIVED', 'BOT_TOPIC_TRASHED', 'BOT_TOPIC_DELETED'].includes(error.code) || error.status === 404) {
                        if (attempt !== state.reconnectAttempt || state.bot?.profileId !== target.profileId) return;
                        clearTimeout(state.reconnectTimer);
                        void botUi?.leaveGoneWindow(target, { archived: error.code === 'BOT_WINDOW_ARCHIVED' });
                        return;
                    }
                    setConnection('error', error.code === 'BOT_WINDOW_ROTATING' ? translateUi("正在打开最新的聊天") : translateUi("连接中断，正在重连"));
                    if (attempt === state.reconnectAttempt) scheduleReconnect(Math.min(15000, Math.max(1800, delay * 2)));
                });
            } else connectSocket(state.session).catch(() => {});
        }, delay);
    }

    async function windowRotated() {
        const target = state.windowRotation; state.windowRotation = null;
        if (!target) { setConnection('error', translateUi("连接已断开")); return; }
        try {
            if (state.botMode && state.bot?.profileId === target.profileId && state.bot?.windowId === target.windowId) {
                await openBotWindow(target);
                return;
            }
            const resolved = await apiFetch(`/api/pi/bots/${encodeURIComponent(target.profileId)}/windows/${encodeURIComponent(target.windowId)}/session`);
            toast(translateUi("这个伙伴聊天已接续到新的会话文件，正在打开"), 'info');
            await window.PiChatNavigation.openSession({ cwd: resolved.session.cwd, sessionId: resolved.session.id });
        } catch (error) { toast(error.message, 'error'); }
    }

    async function openSession(session, navigation = beginConversationNavigation()) {
        if (!session || !isCurrentNavigation(navigation)) return false;
        if (!session.cwd || session.cwd !== state.cwd) throw new Error(translateUi('会话不属于当前项目，请重新选择'));
        state.sessionNavigation = navigation;
        if (state.session?.id === session.id && state.session?.cwd === session.cwd && state.connected) return true;
        if (state.session?.id !== session.id || state.session?.cwd !== session.cwd) mediaRequests?.reset();
        turnEdits.reset();
        filesPanel.reset();
        const draftKey = JSON.stringify([state.cwd, session.id]);
        if (state.composerSessionKey !== draftKey) {
            state.attachmentEpoch++;
            state.attachmentReads = 0;
            state.attachmentQueue = Promise.resolve();
            $('pi-attachment-preview').close();
            if (state.composerSessionKey) state.composerDrafts.set(state.composerSessionKey, { text: elements.input.value, files: state.attachmentFiles });
            const draft = state.composerDrafts.get(draftKey);
            elements.input.value = draft?.text || '';
            state.attachmentFiles = draft?.files || [];
            state.composerSessionKey = draftKey;
            renderAttachments(); autoResizeInput();
        }
        state.session = session;
        syncActualIdentity();
        syncMobileHeader();
        extensionAssistant.update(session);
        workflows.update();
        if (!session.ephemeral) localStorage.setItem(`pi.web.session:${state.cwd}`, session.id);
        renderSessions();
        updateSessionMeta();
        const routeTab = state.botMode ? 'bot' : 'chat';
        // A Bot window is addressed by Bot and window, never by its current session file.
        const routeParams = state.botMode ? { profileId: state.bot?.profileId, windowId: state.bot?.windowId } : { cwd: state.cwd, sessionId: session.id };
        if (['chat', 'bot'].includes(window.PiWorkspaceRoute?.current().tab)) window.PiWorkspaceRoute.navigate(routeTab, routeParams, state.botMode);
        else window.PiWorkspaceRoute?.rememberConversation(routeTab, routeParams);
        navigation.navigationEpoch = state.navigationEpoch;
        elements.input.disabled = true;
        elements.sendButton.disabled = true;
        elements.compactButton.disabled = true;
        elements.currentThreadMenu.disabled = false;
        transcriptScroll.reset();
        transcriptActivity?.reset();
        elements.transcript.innerHTML = transcriptLoadingMarkup(session.ephemeral ? translateUi("正在启动临时 Pi runtime") : translateUi("正在加载 Pi session"));
        // The previous thread's pre-compaction turns leave with its transcript.
        archive?.sync();
        document.getElementById('pi-chat-knowledge').hidden = true;
        setConnection('connecting', translateUi("正在连接 Agent"));
        setAgentState('connecting', translateUi("正在启动"), getSessionTitle(session));
        const openedCwd = state.cwd;
        const connected = await connectSocket(session);
        if (!connected || !isCurrentNavigation(navigation, openedCwd) || state.session?.id !== session.id) return false;
        if (!session.ephemeral && state.cwd === openedCwd && state.session?.id === session.id) {
            const key = activityKey(openedCwd, session.id);
            state.recentlyOpened.delete(key);
            state.recentlyOpened.set(key, ++state.recentOpenSequence);
            if (state.recentlyOpened.size > 32) state.recentlyOpened.delete(state.recentlyOpened.keys().next().value);
            renderActivityBadges();
        }
        if (window.innerWidth <= 900) elements.sessionPane.classList.remove('open');
        if (state.botMode) void botHistory?.open();
        return true;
    }

    function connectSocket(session) {
        disconnectSocket(true);
        const generation = ++state.socketGeneration;
        state.intentionalClose = false;
        return new Promise((resolve, reject) => {
            const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
            const socket = new WebSocket(`${protocol}//${location.host}/api/pi/ws`);
            state.socket = socket;
            const channel = window.PiChatSocket.create({ socket, translate: translateUi, onEvent: handlePiEvent,
                onOverflow(reason) {
                    state.intentionalClose = true;
                    setConnection('error', reason);
                    socket.close(4008, reason);
                }
            });
            state.chatSocket = channel;

            socket.addEventListener('open', async () => {
                if (generation !== state.socketGeneration) return;
                try {
                    const openCommand = session.ephemeral ? 'open_ephemeral' : 'open_session';
                    const payload = { token: state.token, cwd: state.cwd };
                    if (!session.ephemeral) payload.sessionId = session.id;
                    // A Bot window may only open its current generation; the server checks it.
                    const botTarget = state.botMode && state.bot && !session.ephemeral ? state.bot : null;
                    if (botTarget) payload.botWindow = { profileId: botTarget.profileId, windowId: botTarget.windowId };
                    setConnection('connecting', translateUi("正在加载 Pi session"));
                    const snapshot = await requestRpc(openCommand, payload, 180000);
                    if (generation !== state.socketGeneration) return resolve(false);
                    state.connected = true; state.reconnectAttempt = 0;
                    applySnapshot(snapshot);
                    channel.activate(snapshot.messages?.webLive);
                    if (generation !== state.socketGeneration) return resolve(false);
                    setConnection(state.shellBusy || state.compacting || state.streaming ? 'working' : 'connected', state.shellBusy ? translateUi("Shell 正在执行") : state.compacting ? translateUi("正在压缩上下文") : state.streaming ? translateUi("Pi 正在执行") : translateUi("Agent 已连接"));
                    voice?.refresh?.();
                    resolve(true);
                } catch (error) {
                    if (generation !== state.socketGeneration || state.socket !== socket) return resolve(false);
                    if (['BOT_WINDOW_STALE', 'BOT_WINDOW_ROTATING', 'BOT_WINDOW_ARCHIVED', 'BOT_TOPIC_TRASHED', 'BOT_TOPIC_DELETED'].includes(error.errorCode) && state.botMode && state.bot) {
                        // The window moved on: open its current generation instead of this one (an archived
                        // topic is then settled by the reconnect, which leaves it).
                        state.intentionalClose = true; socket.close(4000, 'Bot window moved');
                        setConnection('connecting', translateUi("正在打开最新的聊天"));
                        scheduleReconnect(error.errorCode === 'BOT_WINDOW_ROTATING' || (state.reconnectAttempt || 0) > 2 ? 1500 : 0);
                        resolve(false); return;
                    }
                    if (generation === state.socketGeneration && state.socket === socket) {
                        if (['STARTUP_UI_UNSUPPORTED', 'RPC_STARTUP_FAILED'].includes(error.errorCode)) {
                            state.intentionalClose = true;
                            elements.transcript.replaceChildren(); appendEventNotice('error', error.message);
                            const actions = document.createElement('div'); actions.className = 'pi-startup-actions';
                            for (const [label, action] of [[translateUi("重试连接"), () => state.botMode && state.bot ? scheduleReconnect(0) : void connectSocket(session).catch(() => {})], [translateUi("管理扩展"), () => window.dispatchEvent(new CustomEvent('workspace:open-settings', { detail: { tab: 'packages' } }))]]) {
                                const button = document.createElement('button'); button.type = 'button'; button.textContent = label; button.addEventListener('click', action); actions.append(button);
                            }
                            elements.transcript.append(actions);
                        }
                        socket.close(4000, 'Session open failed');
                        setConnection('error', error.message);
                        toast(error.message, 'error');
                    }
                    reject(error);
                }
            });
            socket.addEventListener('message', event => {
                if (generation === state.socketGeneration && state.socket === socket) channel.receive(event.data);
            });
            socket.addEventListener('close', event => {
                channel.close(event.reason || 'Agent connection closed');
                if (generation !== state.socketGeneration) return resolve(false);
                execution.reset();
                realtimeVoice?.sync();
                if (event.code === 4006) { finishRuntimeExit(Boolean(state.session?.ephemeral)); resolve(false); return; }
                if (event.code === 4005) { resolve(false); return; }
                if (event.code === 4007) {
                    state.connected = false; nativeControls.disconnected();
                    resolve(false); void windowRotated(); return;
                }
                if (event.code === 4004) {
                    forgetDeletedSession(session, session.cwd || state.cwd);
                    resolve(false); return;
                }
                flushLiveMessage();
                discardLiveMessage();
                sideChat.parentDisconnected();
                state.connected = false;
                composer.hide();
                nativeControls.disconnected();
                setAgentState('idle', translateUi('连接已断开'), translateUi('状态待更新'));
                setStreaming(state.streaming);
                state.pendingUi.clear();
                closeRequestDialog();
                renderPendingUi();
                if (event.code === 4401) {
                    clearTimeout(state.reconnectTimer);
                    if (window.WorkspaceAccess?.supported) void window.WorkspaceAccess.refresh();
                    else showTokenDialog();
                    setConnection('error', translateUi("访问验证已失效，请重新登录"));
                    return;
                }
                if (!state.intentionalClose && state.session && !state.session.ephemeral) {
                    setConnection('error', translateUi("连接中断，正在重连"));
                    scheduleReconnect(1800);
                } else if (state.session?.ephemeral) {
                    setConnection('idle', translateUi("临时会话已结束"));
                    elements.input.disabled = true;
                }
            });
            socket.addEventListener('error', () => {
                if (generation === state.socketGeneration) setConnection('error', translateUi("Agent 连接失败"));
            });
        });
    }

    function disconnectSocket(intentional = false) {
        execution.reset();
        flushLiveMessage();
        discardLiveMessage();
        taskProgress.reset();
        taskResults?.reset();
        titleEditor?.close();
        threadMenu.close(false);
        state.socketGeneration++;
        realtimeVoice?.sync();
        modelSpeed.reset();
        state.chatSocket?.close('Session changed');
        state.chatSocket = null;
        state.failedToolId = null;
        editorSuggestions.reset();
        state.resourceRequested = false;
        state.treeBusy = false;
        state.compactDraft = null;
        composer.reset();
        state.connected = false;
        state.streaming = false;
        state.retrying = false;
        nativeControls.reset();
        subagentRuns.reset();
        shell.reset(); state.shellBusy = false;
        state.mcpAuthorization = null; renderMcpAuthorization();
        state.controlRequested = false;
        state.controlsStopping = false;
        elements.queue.hidden = true;
        window.PiReplyTts.reset();
        selectionActions.hide();
        state.compactRequested = false;
        state.compacting = false;
        state.compaction = null;
        state.autoCompactionEnabled = null;
        updateStats(null);
        window.PiSessionUsage.reply(null);
        state.runtimeRevision++;
        state.pendingUi.clear();
        state.runtimeNotices = null;
        window.PiRuntimeDiagnostics?.runtime($('pi-runtime-diagnostics'), []);
        state.renderedCompletion = null;
        closeRequestDialog();
        renderPendingUi();
        clearTimeout(state.reconnectTimer);
        state.intentionalClose = intentional;
        if (state.socket) {
            state.socket.close(1000, 'Switching session');
            state.socket = null;
        }
        state.connected = false;
        nativeContext.sync();
        sideChat.updateParent();
    }

    function requestRpc(type, payload, timeoutMs) {
        if (!state.chatSocket) return Promise.reject(new Error(translateUi("Agent 尚未连接")));
        return state.chatSocket.request(type, payload, timeoutMs);
    }

    function sendExtensionResponse(payload) {
        if (!state.socket || state.socket.readyState !== WebSocket.OPEN) return;
        state.socket.send(JSON.stringify({ type: 'extension_ui_response', ...payload }));
    }

    function restoreLive(live) {
        if (!live) return;
        if (live.message) {
            startLiveMessage(live.message);
            (live.message.content || []).forEach((block, contentIndex) => {
                if (!block) return;
                if (block.type === 'toolCall') updateLiveMessage({ type: 'toolcall_end', contentIndex, toolCall: block });
                else updateLiveMessage({ type: block.type === 'thinking' ? 'thinking_delta' : 'text_delta', contentIndex, delta: block.text || block.thinking || '' });
            });
        }
        for (const event of live.tools || []) {
            updateToolExecution(event, event.type === 'tool_execution_end' ? event.isError ? 'error' : 'done' : 'running');
            if (state.streaming && event.type !== 'tool_execution_end') transcriptActivity?.toolEvent(event, event.toolName, true);
        }
        if (live.running && state.streaming) {
            if (typeof live.failedToolId === 'string' && live.failedToolId.length <= 1024) state.failedToolId = live.failedToolId;
            const retry = live.retry;
            if (Number.isSafeInteger(retry?.attempt) && retry.attempt > 0 && Number.isSafeInteger(retry.remainingMs) && retry.remainingMs >= 0) {
                state.retrying = true;
                transcriptActivity?.retry(retry.attempt, retry.remainingMs);
            }
        }
        if (live.truncated) appendEventNotice('info', translateUi("运行现场超过恢复预览限额，部分内容未显示；最终消息以 Pi 完成记录为准。"));
    }

    function applySnapshot(snapshot) {
        if (state.modelRefreshOp?.generation !== state.socketGeneration) state.modelRefreshOp = null;
        if (state.thinkingChangeOp?.generation !== state.socketGeneration) state.thinkingChangeOp = null;
        state.modelAuthError = false;
        state.modelRefreshError = '';
        state.model = snapshot.state?.model || null;
        state.thinkingLevel = snapshot.state?.thinkingLevel || 'off';
        state.streaming = Boolean(snapshot.state?.isStreaming);
        state.compacting = Boolean(snapshot.state?.isCompacting);
        state.compaction = snapshot.state?.webCompaction || null;
        state.runtimeNotices = Object.hasOwn(snapshot.state || {}, 'webNotices') ? snapshot.state.webNotices : null;
        state.models = snapshot.models?.models || [];
        state.thinkingLevels = snapshot.thinkingLevels?.levels || ['off'];
        composer.setCommands(snapshot.commands?.commands || []);
        void composer.run(() => composer.load());
        state.stats = snapshot.stats || null;
        state.session = { ...state.session, ...(snapshot.session || {}) };
        extensionAssistant.update(state.session);
        renderSessions();
        renderModels();
        renderThinkingLevels();
        state.messageAnchors = snapshot.messages?.webAnchors || null;
        renderMessages(snapshot.messages?.messages || [], snapshot.messages?.webWorkflow, snapshot.state?.webShell?.runtimeId);
        chatKnowledge?.update();
        taskProgress.apply(snapshot.messages?.webProgress);
        execution.restore(snapshot.messages?.webLive);
        restoreLive(snapshot.messages?.webLive);
        state.renderedCompletion = snapshot.completion || null;
        window.PiPageNotifications?.observeCompletion(state.renderedCompletion);
        state.pendingUi = new Map((snapshot.pendingUi || []).map(event => [event.id, event]));
        state.mcpAuthorization = snapshot.mcpAuthorization || null;
        renderPendingUi();
        void acknowledgeRenderedReply();
        updateStats(snapshot.stats);
        updateRuntimeState(snapshot.state || {});
        renderMcpAuthorization();
        updateSessionMeta(snapshot.state);
        nativeControls.apply(snapshot.controls || snapshot.state?.webControls);
        elements.input.disabled = false;
        elements.sendButton.disabled = false;
        elements.compactButton.disabled = false;
        elements.currentThreadMenu.disabled = !state.session;
        elements.autoCompact.checked = snapshot.state?.autoCompactionEnabled !== false;
        setStreaming(state.streaming);
        setAgentState(
            state.compacting || state.streaming || state.shellBusy ? 'working' : 'connected',
            state.shellBusy ? translateUi("Shell 执行中") : state.compacting ? translateUi("压缩中") : state.streaming ? translateUi("执行中") : translateUi("空闲"),
            state.model ? `${state.model.provider}/${state.model.id}` : 'Agent'
        );
        autoResizeInput();
        void workflows.refreshTranscript().catch(() => {});
        if (state.modelCatalogSupported) void refreshSessionModels();
    }

    function usableSessionModel() {
        return !state.modelAuthError && state.models.some(m => m.provider === state.model?.provider && m.id === state.model?.id);
    }

    function syncModelGuidance() {
        const ready = usableSessionModel();
        const busy = state.streaming || state.compacting || state.compactRequested || state.shellBusy || state.treeBusy || state.resourceRequested || state.controlRequested;
        elements.modelRefresh.disabled = !state.connected || busy || Boolean(state.modelRefreshOp);
        elements.modelChoose.disabled = !state.connected || busy || Boolean(state.modelRefreshOp) || !state.models.length;
        elements.modelGuidance.hidden = !state.connected || (ready && !state.modelRefreshError);
        // Only recovery states need a manual refresh; first setup has one clear next step.
        elements.modelRefresh.hidden = state.botMode || !state.modelAuthError && !state.modelRefreshError;
        elements.modelChoose.hidden = state.botMode || !state.models.length;
        elements.modelSetup.classList.toggle('is-primary', !state.models.length || state.modelAuthError);
        elements.modelSetup.textContent = translateUi(state.models.length ? '服务商与模型设置' : '配置服务商与模型');
        elements.modelChoose.classList.toggle('is-primary', Boolean(state.models.length && !state.modelAuthError));
        $('pi-model-guidance-title').textContent = translateUi(state.modelAuthError ? '重新连接模型' : state.models.length ? '选择聊天模型' : '连接你的第一个模型');
        if (state.botMode && !state.modelRefreshOp) {
            const name = botUi?.identity()?.name || translateUi('伙伴');
            elements.modelGuidanceText.textContent = state.modelAuthError ? translateUi("{0} 用的模型现在登录失效了。请在“服务商与模型”里重新登录。", name)
                : state.models.length ? translateUi("{0} 选的模型现在用不了。可以在 {0} 的设置里换一个。", name)
                    : translateUi("还没有可用的聊天模型。{0} 要接入一个模型才能回复你。", name);
            return;
        }
        elements.modelGuidanceText.textContent = state.modelRefreshOp ? (state.modelRefreshOp.kind === 'selection' ? translateUi("正在切换本会话的模型…") : translateUi("正在更新当前会话的可用模型…")) : state.modelRefreshError
            || (state.modelAuthError ? translateUi("当前模型的认证不可用。请重新登录服务商，或选择其他已接入模型。")
                : state.models.length ? translateUi("请选择本会话使用的模型。选择后即可发送，输入框中的草稿会保留。")
                    : translateUi("还没有可用的聊天模型。添加服务商并登录或填写 API Key，完成后会自动更新这里的模型列表。"));
    }

    async function refreshSessionModels() {
        if (!state.connected) return;
        state.modelRefreshPending = true;
        if (state.streaming || state.compacting || state.compactRequested || state.shellBusy || state.treeBusy || state.resourceRequested || state.controlRequested || state.modelRefreshOp) return;
        if (!$('workspace-settings-dialog').classList.contains('hidden')) return;
        state.modelRefreshPending = false;
        const operation = { generation: state.socketGeneration };
        operation.finished = new Promise(resolve => { operation.finish = resolve; });
        state.modelRefreshOp = operation; state.modelRefreshError = ''; setStreaming(state.streaming); syncModelGuidance();
        try {
            const data = await requestRpc(state.modelCatalogSupported ? 'refresh_models' : 'get_available_models', {}, 20000);
            if (operation.generation !== state.socketGeneration || state.modelRefreshOp !== operation) return;
            state.models = data.models || []; state.modelAuthError = false;
            if (!state.modelCatalogSupported && !state.models.length) state.modelRefreshError = translateUi("尚无可用模型。请先完成服务商设置；旧后端需在空闲时退出并重开线程后读取新配置。");
            renderModels();
        } catch (error) {
            if (operation.generation === state.socketGeneration && state.modelRefreshOp === operation) state.modelRefreshError = error.message;
        } finally {
            operation.finish();
            if (state.modelRefreshOp === operation) {
                state.modelRefreshOp = null;
                if (operation.generation === state.socketGeneration) {
                    setStreaming(state.streaming); syncModelGuidance();
                    if (state.modelRefreshPending) queueMicrotask(() => void refreshSessionModels());
                }
            }
        }
    }

    function renderModels() {
        modelPicker.update(state.models, state.model, elements.modelSelect.disabled);
        syncMobileHeader();
        syncModelGuidance();
    }

    function renderThinkingLevels() {
        const labels = { off: translateUi("不启用"), minimal: translateUi("极简"), low: translateUi("低"), medium: translateUi("中"), high: translateUi("高"), xhigh: translateUi("极高"), max: translateUi("最大") };
        elements.thinkingSelect.innerHTML = state.thinkingLevels.map(level => `<option value="${escapeHtml(level)}">${labels[level] || level}</option>`).join('');
        elements.thinkingSelect.value = state.thinkingLevel;
        elements.thinkingSelect.disabled = Boolean(state.modelRefreshOp || state.thinkingChangeOp) || state.thinkingLevels.length <= 1;
        syncThinkingSelectSize();
        syncMobileHeader();
    }

    function syncThinkingSelectSize() {
        // Older browsers size a select to its longest option. Measure only the selected label.
        const context = document.createElement('canvas').getContext('2d');
        context.font = getComputedStyle(elements.thinkingSelect).font;
        const label = elements.thinkingSelect.selectedOptions[0]?.textContent || '';
        elements.thinkingSelect.style.setProperty('--pi-thinking-label-width', `${Math.ceil(context.measureText(label).width) + 2}px`);
    }

    function messageText(content) {
        if (typeof content === 'string') return content;
        if (!Array.isArray(content)) return '';
        return content.filter(block => block.type === 'text' && !block.pivaneImage).map(block => block.text).join('\n');
    }

    // One identity at the top of a Bot conversation; per-message author markup stays
    // available to the shared transcript's accessibility and Pi Agent view.
    function signBotReply(header) {
        const identity = header && state.botMode ? botUi?.identity() : null;
        if (!identity) return;
        const name = header.querySelector(':scope > strong'); if (name) name.textContent = identity.name;
    }

    function createMessageElement(message, showReplyActions = false, lazyTools = false, options = {}) {
        const element = createMessageContentElement(message, showReplyActions, lazyTools, options);
        if (element && message.role === 'custom') element._piCustomMessage = message;
        if (element && message.timestamp != null) {
            element.dataset.messageKey = JSON.stringify([message.role, message.timestamp, message.toolCallId || '']);
            if (element.tagName === 'DETAILS') element.dataset.detailKey ||= element.dataset.messageKey;
            element.querySelectorAll('.pi-message-body > *').forEach((block, index) => {
                block.dataset.readingKey = `${element.dataset.messageKey}:${index}`;
                if (block.tagName === 'DETAILS') block.dataset.detailKey ||= block.dataset.readingKey;
            });
        }
        return element;
    }

    const messageTimeFormat = new Intl.DateTimeFormat(globalThis.PiI18n?.locale || 'zh-CN', {
        year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
    });

    function createMessageCopy(text, role) {
        const button = document.createElement('button');
        button.className = 'pi-message-copy pi-message-action';
        button.type = 'button';
        button.title = role === 'user' ? translateUi("复制问题") : translateUi("复制回复");
        button.setAttribute('aria-label', button.title);
        button.innerHTML = '<i class="fa-regular fa-copy" aria-hidden="true"></i>';
        button._piCopyText = text;
        button.disabled = !text.trim();
        if (button.disabled) button.title = translateUi("此消息没有可复制的文本");
        return button;
    }

    function appendAgentThreadLink(header, target, label) {
        if (!target || typeof target.cwd !== 'string' || !target.cwd || target.cwd.length > 4096
            || typeof target.id !== 'string' || !target.id || target.id.length > 300) return;
        const reference = { cwd: target.cwd, id: target.id };
        const button = document.createElement('button');
        button.type = 'button'; button.className = 'pi-agent-thread-link'; button.textContent = label;
        button.addEventListener('click', async () => {
            if (state.attachmentReads || state.submittingDrafts.has(state.composerSessionKey)) {
                toast(translateUi('请等待附件读取或消息投递完成'), 'info'); return;
            }
            const navigation = beginConversationNavigation();
            const generation = state.socketGeneration, cwd = state.cwd;
            button.disabled = true;
            try {
                // Historical task metadata keeps its original cwd. Resolve an
                // old path only on click; never navigate outside this project.
                if (reference.cwd !== cwd) {
                    const resolved = await apiFetch(`/api/pi/projects/resolve?cwd=${encodeURIComponent(reference.cwd)}`);
                    if (!isCurrentNavigation(navigation, cwd) || generation !== state.socketGeneration) return;
                    const current = state.session?.cwd || state.projectAliases.get(cwd) || cwd;
                    if (!resolved.cwd || resolved.cwd !== current) throw new Error(translateUi('原会话已不存在，请从会话列表选择其他会话。'));
                }
                const rows = await loadSessions(cwd);
                if (!isCurrentNavigation(navigation, cwd) || generation !== state.socketGeneration) return;
                const session = rows.find(row => row.id === reference.id);
                if (!session) throw new Error(translateUi('原会话已不存在，请从会话列表选择其他会话。'));
                await openSession(session, navigation);
            } catch (error) { toast(error.message, 'error'); }
            finally { button.disabled = false; }
        });
        header.appendChild(button);
    }

    function foldLongUserText(text, source, limits = { chars: 2400, lines: 30 }) {
        // Deliberately generous: ordinary multi-paragraph prompts remain fully visible.
        if (source.length <= limits.chars && source.split(/\r\n|\r|\n/).length <= limits.lines) return;
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'pi-user-text-toggle';
        const update = expanded => {
            text.classList.toggle('pi-user-text-collapsed', !expanded);
            button.setAttribute('aria-expanded', String(expanded));
            button.textContent = translateUi(expanded ? '收起全文' : '展开全文');
        };
        text.classList.add('pi-user-long-text');
        text._piSetExpanded = update;
        update(false);
        button.addEventListener('click', () => {
            const top = text.getBoundingClientRect().top;
            const expanded = button.getAttribute('aria-expanded') === 'true';
            update(!expanded);
            // Keep the beginning reachable when collapsing a message read far below it.
            if (expanded && top < transcriptScroll.viewport.getBoundingClientRect().top) {
                text.scrollIntoView({ block: 'start' });
            }
        });
        text.after(button);
    }

    // Archived (pre-compaction) records are read-only display copies: same rendering, no
    // live-transcript identity keys and no effect on the current reply state.
    function renderArchivedMessage(message) {
        const element = createMessageElement(message, message.role === 'assistant', false, { archived: true });
        if (!element) return null;
        for (const node of [element, ...element.querySelectorAll('[data-message-key], [data-reading-key], [data-detail-key]')]) {
            delete node.dataset.messageKey; delete node.dataset.readingKey; delete node.dataset.detailKey;
        }
        decorateCodeBlocks(element);
        return element;
    }

    function createMessageContentElement(message, showReplyActions, lazyTools, options = {}) {
        const role = message.role || 'custom';
        if (role === 'toolResult') return createToolResultElement(message, lazyTools);
        if (role === 'bashExecution') return createBashElement(message);
        if (role === 'compactionSummary' || role === 'branchSummary') return window.PiAgentCards?.summary(role, message, { markdown: renderMarkdown })
            || createNoticeElement(role, message.summary || message.content || '');
        if (role === 'custom' && message.display === false) return null;
        if (window.PiAgentCards?.handles(message)) return window.PiAgentCards.render(message, { link: appendAgentThreadLink, markdown: renderMarkdown });

        const isChannelTurn = role === 'custom' && message.customType === 'pivane-channel-message';
        const isUserTurn = role === 'user' || isChannelTurn;
        const cleanChannelText = text => {
            if (!isChannelTurn || typeof text !== 'string') return text || '';
            const offset = message.details?.bodyOffset;
            if (Number.isInteger(offset) && offset >= 0 && offset <= text.length) return text.slice(offset);
            return text.replace(/^\[用户通过已绑定的微信私聊发来消息。[\s\S]*?\]\r?\n\r?\n/, '');
        };

        const article = document.createElement('article');
        article.className = isChannelTurn ? 'pi-message custom user pi-channel-message pi-agent-turn-start' : `pi-message ${role}`;
        if (role === 'user') article._piUserMessage = message;
        if (role === 'assistant') article._piAssistantMessage = message;
        const header = document.createElement('header');
        const botIdentity = role === 'assistant' && state.botMode ? botUi?.identity() : null;
        const title = role === 'user' ? translateUi("你") : role === 'assistant' ? (botIdentity ? escapeHtml(botIdentity.name) : 'Pi') : translateUi("系统");
        const model = role === 'assistant' && message.model && !botIdentity ? `<span>${escapeHtml(message.model)}</span>` : '';
        if (isChannelTurn) {
            const strong = document.createElement('strong'); strong.textContent = translateUi("你");
            const badge = document.createElement('span'); badge.className = 'pi-channel-badge';
            badge.innerHTML = `<i class="fa-solid fa-comments" aria-hidden="true"></i><span>${escapeHtml(translateUi("微信"))}</span>`;
            const peerId = typeof message.details?.peerId === 'string' ? message.details.peerId : '';
            badge.title = peerId ? `${translateUi("来自已绑定的微信私聊")} · ${peerId}` : translateUi("来自已绑定的微信私聊");
            header.append(strong, badge);
        } else {
            header.innerHTML = `<strong>${title}</strong>${model}`;
            if (botIdentity) signBotReply(header);
        }
        if (role === 'assistant' && message.pivaneSpeed) {
            const speed = document.createElement('span'); speed.className = 'pi-message-speed';
            const actual = message.pivaneSpeed.serviceTier;
            speed.textContent = ['fast', 'priority'].includes(actual) ? 'Fast' : actual === 'ultrafast' ? 'Ultrafast' : actual === 'default' ? translateUi('标准 Standard') : translateUi('速度未确认');
            speed.title = translateUi('请求速度：{0}；实际服务档位：{1}', message.pivaneSpeed.requested, actual || translateUi('未确认'));
            if (message.pivaneSpeed.costBasis === 'requested-tier-estimate') speed.title += ` · ${translateUi('费用按请求档位估算')}`;
            header.append(speed);
        }
        const subagentNotice = role === 'custom' && !isChannelTurn && Boolean(window.PiSubagentNotices?.decorate(article, header, message));
        const responseText = role === 'assistant' ? messageText(message.content).trim() : '';
        if (responseText && !options.archived) state.lastAssistantText = responseText;
        if (isUserTurn) {
            if (typeof message.timestamp === 'number' || typeof message.timestamp === 'string') {
                const sentAt = new Date(message.timestamp);
                if (state.botMode && Number.isFinite(sentAt.getTime())) article.dataset.botTime = String(sentAt.getTime());
                if (Number.isFinite(sentAt.getTime())) {
                    const time = document.createElement('time');
                    time.className = 'pi-message-time';
                    time.dateTime = sentAt.toISOString();
                    time.textContent = messageTimeFormat.format(sentAt);
                    time.title = sentAt.toLocaleString(globalThis.PiI18n?.locale || 'zh-CN', { hour12: false });
                    header.appendChild(time);
                }
            }
            const actions = document.createElement('span');
            actions.className = 'pi-user-actions';
            const rawText = messageText(message.content);
            actions.appendChild(createMessageCopy(isChannelTurn ? cleanChannelText(rawText) : rawText, 'user'));
            header.appendChild(actions);
        }
        article.appendChild(header);

        const body = document.createElement('div');
        body.className = 'pi-message-body';
        const content = Array.isArray(message.content) ? message.content : [{ type: 'text', text: message.content || '' }];
        let strippedChannelHeader = false;
        for (const block of content) {
            if (block.type === 'text' && !block.pivaneImage) {
                const blockText = isChannelTurn && !strippedChannelHeader ? (strippedChannelHeader = true, cleanChannelText(block.text)) : (block.text || '');
                const text = document.createElement('div');
                text.className = 'pi-markdown';
                // pi-subagents notices are Markdown reports; renderMarkdown sanitizes them.
                // Subagent notices start collapsed; their Markdown renders on first expansion.
                if (subagentNotice) { text.dataset.pendingMarkdown = ''; text._piMarkdown = blockText; }
                else if (role === 'assistant') text.innerHTML = renderMarkdown(blockText);
                else if (isUserTurn) documentAttachments.render(text, blockText);
                else window.PiQuotes.renderUser(text, blockText);
                body.appendChild(text);
                if (isUserTurn) foldLongUserText(text, blockText);
            } else if (block.type === 'thinking') {
                body.appendChild(createThinkingBlock(block.thinking));
            } else if (block.type === 'toolCall') {
                body.appendChild(createToolCallBlock(block, lazyTools));
            } else if (block.type === 'image' || block.pivaneImage) {
                const image = document.createElement('img');
                image.className = 'pi-message-image';
                loadMessageImage(image, block);
                image.alt = translateUi("消息附件");
                body.appendChild(image);
            }
        }
        if (message.stopReason === 'aborted') {
            const stopped = document.createElement('div');
            stopped.className = 'pi-inline-stopped';
            stopped.textContent = translateUi("回复已停止");
            body.appendChild(stopped);
            if (message.errorMessage) {
                const details = document.createElement('details'); details.className = 'pi-stop-details';
                const summary = document.createElement('summary'); summary.textContent = translateUi("停止详情");
                const reason = document.createElement('pre'); reason.textContent = message.errorMessage;
                details.append(summary, reason); body.appendChild(details);
            }
        } else if (message.stopReason === 'length') {
            const notice = document.createElement('div'); notice.className = 'pi-inline-stopped';
            notice.textContent = translateUi("本次回复已达到输出上限，可发送消息要求继续。"); body.appendChild(notice);
        } else if (message.errorMessage || message.stopReason === 'error') {
            const error = document.createElement('div');
            error.className = 'pi-inline-error';
            error.textContent = message.errorMessage || translateUi("回复失败");
            body.appendChild(error);
        }
        window.PiRuntimeDiagnostics?.appendMessage(body, message, options);
        article.appendChild(body);
        if (subagentNotice) window.PiSubagentNotices.collapse(article, header, body, messageText(message.content), renderMarkdown);
        if (responseText && showReplyActions) {
            const actions = document.createElement('footer');
            actions.className = 'pi-message-actions';
            actions.setAttribute('aria-label', translateUi("回复操作"));
            actions.appendChild(createMessageCopy(responseText, role));
            if (window.PiReplyTts.enabled) {
                const speech = document.createElement('button'); speech.type = 'button'; speech.className = 'pi-message-action pi-message-tts';
                speech.title = translateUi("朗读回复（TTS）"); speech.setAttribute('aria-label', speech.title);
                speech.innerHTML = '<i class="fa-solid fa-volume-high" aria-hidden="true"></i>';
                window.PiReplyTts.bind(speech, { text: responseText,
                    key: JSON.stringify([state.cwd, state.session?.id, message.timestamp, responseText]) });
                actions.appendChild(speech);
            }
            if (typeof message.timestamp === 'number' || typeof message.timestamp === 'string') {
                const recordedAt = new Date(message.timestamp);
                if (Number.isFinite(recordedAt.getTime())) {
                    const time = document.createElement('time');
                    time.className = 'pi-reply-time';
                    time.dateTime = recordedAt.toISOString();
                    time.textContent = recordedAt.toLocaleTimeString(globalThis.PiI18n?.locale || 'zh-CN', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
                    time.title = translateUi('消息时间：{0}', messageTimeFormat.format(recordedAt));
                    time.setAttribute('aria-label', time.title);
                    actions.appendChild(time);
                }
            }
            window.PiRequestStats?.append(actions, message);
            article.appendChild(actions);
        }
        return article;
    }

    function createThinkingBlock(text = '') {
        const details = document.createElement('details');
        details.className = 'pi-thinking-block';
        details.innerHTML = `<summary><i class="fa-solid fa-brain"></i><span>${translateUi("思考过程")}</span><i class="fa-solid fa-chevron-right"></i></summary><div class="pi-thinking-content"></div>`;
        details.querySelector('.pi-thinking-content').textContent = text;
        return details;
    }

    function createToolCallBlock(toolCall, lazy = false) {
        const row = document.createElement('details');
        row.className = 'pi-tool-row';
        row.dataset.toolId = toolCall.id || '';
        row.dataset.toolName = toolCall.name || '';
        row._piToolArgs = toolCall.arguments;
        row._piArgsError = typeof toolCall.argumentsError === 'string' ? toolCall.argumentsError.slice(0, 8192) : '';
        row.innerHTML = `
            <summary>
                <span class="pi-tool-icon"><i class="fa-solid fa-wrench"></i></span>
                <strong>${escapeHtml(toolCall.name || 'tool')}</strong>
                <span class="pi-tool-status">${translateUi("等待结果")}</span>
                <i class="fa-solid fa-chevron-right"></i>
            </summary>
        `;
        row._piArgsText = formatToolArgs(toolCall.arguments);
        row._piEnsureDetails = () => {
            if (row.querySelector('.pi-tool-detail')) return;
            const detail = document.createElement('div'); detail.className = 'pi-tool-detail';
            const args = document.createElement('pre'); args.className = 'pi-tool-args'; args.textContent = row._piArgsText;
            const output = document.createElement('pre'); output.className = 'pi-tool-output';
            detail.append(args, output); row.append(detail);
            if (row._piResult?.nestedCalls && !row._piNested) window.PiNestedTools?.persisted(row, row._piResult.nestedCalls);
            if (row._piResult) renderToolOutput(row, row._piResult);
            window.PiToolLabels?.update(row);
        };
        row.querySelector('summary').addEventListener('click', row._piEnsureDetails);
        row.addEventListener('toggle', () => { if (row.open) row._piEnsureDetails(); });
        if (!lazy) row._piEnsureDetails();
        if (toolCall.id) {
            row.dataset.readingKey = `tool:${toolCall.id}`;
            row.dataset.detailKey = row.dataset.readingKey;
            const previous = state.toolRows.get(toolCall.id);
            if (previous) {
                row.dataset.state = previous.dataset.state || 'pending';
                row.querySelector('.pi-tool-status').textContent = previous.querySelector('.pi-tool-status').textContent;
                if (previous._piResult) setToolOutput(row, previous._piResult);
                row.open = previous.open;
                if (row.open) row._piEnsureDetails();
            }
            state.toolRows.set(toolCall.id, row);
        }
        window.PiToolLabels?.update(row);
        return row;
    }

    function setToolOutput(row, result, partial = false) {
        // A partial result is a snapshot, not a delta. Keep it synchronous for
        // disclosure, row replacement and receipts; coalesce only the DOM work.
        row._piResult = result;
        if (partial && !result.nestedCalls) {
            row._piOutputGeneration = state.socketGeneration;
            if (row._piOutputFrame != null) return;
            row._piOutputFrame = requestAnimationFrame(() => {
                row._piOutputFrame = null;
                if (!row.isConnected || row._piOutputGeneration !== state.socketGeneration) return;
                const before = row.dataset.state;
                paintToolOutput(row);
                if (row.dataset.state !== before || state.botMode) transcriptView.schedule(row);
            });
            return;
        }
        if (row._piOutputFrame != null) cancelAnimationFrame(row._piOutputFrame);
        row._piOutputFrame = null;
        paintToolOutput(row);
    }

    function paintToolOutput(row) {
        const result = row._piResult;
        window.PiToolLabels?.update(row);
        const materialized = row.querySelector('.pi-tool-detail');
        // Closed historical rows retain the native result until first expansion.
        // Live rows must still replace any scheduled paint immediately.
        if (result.nestedCalls && (materialized || row._piNested)) window.PiNestedTools?.persisted(row, result.nestedCalls);
        if (materialized) renderToolOutput(row, result);
    }

    const lazyImageLoads = new Map();
    const imageObserver = new IntersectionObserver(entries => {
        for (const item of entries) if (item.isIntersecting) {
            imageObserver.unobserve(item.target);
            lazyImageLoads.get(item.target)?.load();
        }
    }, { rootMargin: '200px' });
    new MutationObserver(() => {
        for (const [image, pending] of lazyImageLoads) if (!image.isConnected) {
            imageObserver.unobserve(image); pending.abort(); lazyImageLoads.delete(image);
        }
    }).observe(document.body, { childList: true, subtree: true });
    function loadMessageImage(image, block) {
        image.loading = 'lazy'; image.decoding = 'async';
        let url = block.pivaneImageUrl;
        if (!url && block.pivaneImage?.version === 1 && /^[a-f0-9]{64}$/.test(block.pivaneImage.sha256) && state.session?.id)
            url = '/api/pi/sessions/' + encodeURIComponent(state.session.id) + '/images/' + block.pivaneImage.sha256 + '?' + new URLSearchParams({ cwd: state.cwd });
        if (!url) { image.src = 'data:' + block.mimeType + ';base64,' + block.data; return; }
        if (!/^\/api\/pi\/sessions\/[^/]+\/images\/[a-f0-9]{64}\?cwd=/.test(url)) return;
        const controller = new AbortController(); let objectUrl;
        const release = () => { if (objectUrl) URL.revokeObjectURL(objectUrl); objectUrl = null; };
        const pending = { abort: () => { controller.abort(); release(); }, load: async () => {
            try {
                const response = await (window.WorkspaceAccess?.fetch || fetch)(url, { headers: apiHeaders(), signal: controller.signal });
                if (!response.ok) throw new Error('Image unavailable');
                const blob = await response.blob();
                if (!image.isConnected || controller.signal.aborted) return;
                objectUrl = URL.createObjectURL(blob);
                image.onload = image.onerror = release; image.src = objectUrl;
            } catch { if (!controller.signal.aborted) image.alt = translateUi('图片暂时无法读取'); }
        } };
        lazyImageLoads.set(image, pending);
        queueMicrotask(() => { if (image.isConnected) imageObserver.observe(image); else { pending.abort(); lazyImageLoads.delete(image); } });
    }

    function renderToolOutput(row, result) {
        row.querySelector('.pi-tool-output').textContent = contentToPlainText(result.content);
        window.PiToolDiff.render(row, result, copyTextToClipboard, toast);
        let images = row.querySelector('.pi-tool-images');
        const blocks = Array.isArray(result.content) ? result.content.filter(block => block.type === 'image' || block.pivaneImage) : [];
        if (!blocks.length && !images) return;
        if (!images) {
            images = document.createElement('div');
            images.className = 'pi-tool-images';
            row.querySelector('.pi-tool-detail').appendChild(images);
        }
        images.replaceChildren();
        for (const block of blocks) {
            if (!['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(block.pivaneImage?.image?.mimeType || block.mimeType)) continue;
            const image = document.createElement('img');
            image.className = 'pi-message-image';
            image.alt = translateUi("工具输出图片");
            loadMessageImage(image, block);
            images.appendChild(image);
        }
    }

    function createToolResultElement(message, lazy = false) {
        let row = state.toolRows.get(message.toolCallId);
        const existing = Boolean(row?.isConnected);
        if (!existing) {
            row = createToolCallBlock({ id: message.toolCallId, name: message.toolName }, lazy);
            row._piArgsText = '';
            if (row.querySelector('.pi-tool-args')) row.querySelector('.pi-tool-args').textContent = '';
        }
        row.dataset.state = message.isError ? 'error' : 'done';
        row.querySelector('.pi-tool-status').textContent = message.isError ? translateUi("失败") : translateUi("完成");
        if (!message.nestedCalls) window.PiNestedTools?.persisted(row, null);
        setToolOutput(row, message);
        return existing ? null : row;
    }

    function createBashElement(message) {
        return window.PiShell.history(message);
    }

    function createNoticeElement(type, text) {
        const notice = document.createElement('div');
        notice.className = `pi-event-notice ${type}`;
        notice.innerHTML = `<i class="fa-solid ${type === 'compactionSummary' ? 'fa-compress' : 'fa-code-branch'}"></i><div><strong>${type === 'compactionSummary' ? translateUi("上下文已压缩") : translateUi("分支摘要")}</strong><p></p></div>`;
        notice.querySelector('p').textContent = text;
        return notice;
    }

    function formatToolArgs(args) {
        if (typeof args === 'string') return args;
        try {
            return JSON.stringify(args || {}, null, 2);
        } catch {
            return String(args || '');
        }
    }

    function contentToPlainText(content) {
        if (typeof content === 'string') return content;
        if (!Array.isArray(content)) return '';
        return content.map(block => block.type === 'image' || block.pivaneImage ? '[image]' : block.type === 'text' ? block.text : '').filter(Boolean).join('\n');
    }

    function finalReplyIndices(messages, tailIsRunning) {
        const replies = new Set();
        let candidate = null;
        const finish = () => {
            if (candidate !== null) replies.add(candidate);
            candidate = null;
        };
        // Commentary can be plain text too; only the last reply in a user segment gets actions.
        messages.forEach((message, index) => {
            if (message.role === 'user' || (message.role === 'custom' && message.customType === 'pivane-channel-message')) finish();
            else if (message.role === 'assistant') {
                const hasTools = Array.isArray(message.content) && message.content.some(block => block.type === 'toolCall');
                candidate = !hasTools && !['toolUse', 'pending'].includes(message.stopReason) && messageText(message.content).trim() ? index : null;
            } else if (message.role === 'toolResult') candidate = null;
        });
        if (!tailIsRunning) finish();
        return replies;
    }

    function decorateBotTimes() {
        if (!state.botMode) return;
        let previous = null;
        for (const article of elements.transcript.querySelectorAll('.pi-message.user[data-bot-time]')) {
            const time = Number(article.dataset.botTime), gap = previous === null || Math.abs(time - previous) >= 10 * 60000;
            article.classList.toggle('pi-bot-time-gap', gap);
            previous = time;
        }
    }

    function showReasoningDrops() {
        return state.runtimeNotices ? Boolean(state.runtimeNotices.reasoningDrops) : true;
    }

    function renderMessages(messages, workflow, runtimeId) {
        workflows.setTranscriptActions(workflow, runtimeId, messages.length);
        const reasoningDropsVisible = showReasoningDrops();
        const context = JSON.stringify([state.cwd, state.session?.id, reasoningDropsVisible]);
        const previous = state.renderedTranscript?.context === context ? state.renderedTranscript.records : [];
        const finalReplies = finalReplyIndices(messages, state.streaming);
        let lastReply;
        for (const index of finalReplies) lastReply = messages[index];
        window.PiSessionUsage.reply(['stop', 'length'].includes(lastReply?.stopReason) ? lastReply.pivaneRequestStats : null);
        const anchors = new Map();
        for (const [id, role, timestamp, toolId] of state.messageAnchors || []) {
            const key = JSON.stringify([role, timestamp, toolId || '']);
            anchors.set(key, anchors.has(key) ? null : id);
        }
        const identities = new Set();
        let ambiguous = false;
        const records = messages.map((message, index) => {
            const key = JSON.stringify([message.role, message.timestamp, message.toolCallId || '']);
            // Context summaries and hidden custom entries have no native message
            // anchor. Their exact payload and position still guard this presentation-only reuse.
            const projection = ['compactionSummary', 'branchSummary'].includes(message.role) || message.role === 'custom' && message.display === false;
            const identity = anchors.has(key) ? anchors.get(key) : message.timestamp == null ? projection ? `projection:${index}:${message.role}` : null : key;
            if (!identity || identities.has(identity)) ambiguous = true;
            identities.add(identity);
            return { identity, signature: JSON.stringify(message), role: message.role, customType: message.customType, actions: finalReplies.has(index), nodes: [] };
        });
        let keep = 0;
        if (!ambiguous) while (keep < records.length && keep < previous.length
            && keep < state.dirtyTranscriptIndex && records[keep].identity === previous[keep].identity
            && records[keep].signature === previous[keep].signature && records[keep].actions === previous[keep].actions
            && previous[keep].nodes.every(node => node.parentElement === elements.transcript)) keep++;
        // Tool results can correct a call from an earlier turn. Rebuild from that
        // call's turn, never attach a corrected result to an unchanged historical row.
        const calls = new Map();
        messages.slice(0, keep).forEach((message, index) => {
            for (const block of Array.isArray(message.content) ? message.content : []) if (block.type === 'toolCall') calls.set(block.id, index);
        });
        for (const message of messages.slice(keep)) if (message.role === 'toolResult' && calls.has(message.toolCallId)) keep = Math.min(keep, calls.get(message.toolCallId));
        const boundary = record => ['user', 'compactionSummary', 'branchSummary'].includes(record?.role) || (record?.role === 'custom' && record?.customType === 'pivane-channel-message');
        if (keep < records.length || keep < previous.length || state.liveMessage || state.dirtyTranscriptIndex < Infinity) {
            while (keep > 0 && !boundary(records[keep] || previous[keep])) keep--;
        }
        if ([...records.slice(keep), ...previous.slice(keep)].some(record => ['compactionSummary', 'branchSummary'].includes(record.role))) keep = 0;
        let retained = null;
        for (let i = keep - 1; i >= 0 && !retained; i--) retained = previous[i].nodes.at(-1);
        // Bot receipts sit after the answer even when their native result precedes it.
        // Keep that turn's trailing presentation nodes when appending the next user turn.
        if (state.botMode && retained) while (retained.nextElementSibling && !retained.nextElementSibling.matches('.pi-message.user, .pi-agent-turn-start')) retained = retained.nextElementSibling;
        const removed = [];
        for (let node = retained ? retained.nextElementSibling : elements.transcript.firstElementChild; node; node = node.nextElementSibling) removed.push(node);
        const readingPosition = transcriptScroll.capture({ details: removed.length > 0, roots: removed });
        discardLiveMessage();
        for (const node of removed) node.remove();
        for (const [id, row] of state.toolRows) if (!row.isConnected) state.toolRows.delete(id);
        const editCards = turnEdits.refresh(messages, state.streaming, keep);
        const changed = [];
        const mediaSources = mediaRequests?.sources(messages);
        let previousAssistant = null;
        for (let index = 0; index < records.length; index++) {
            const message = messages[index];
            if (['compactionSummary', 'branchSummary'].includes(message.role)) previousAssistant = null;
            if (index < keep) {
                records[index].nodes = previous[index].nodes;
                if (window.PiRuntimeDiagnostics?.isDiagnosticBaseline(message)) previousAssistant = message;
                continue;
            }
            const element = createMessageElement(message, finalReplies.has(index), true, { previousAssistant, showReasoningDrops: reasoningDropsVisible });
            if (window.PiRuntimeDiagnostics?.isDiagnosticBaseline(message)) previousAssistant = message;
            if (element) {
                element.dataset.transcriptIndex = String(index);
                elements.transcript.appendChild(element); records[index].nodes.push(element); changed.push(element);
                decorateCodeBlocks(element);
            }
            const mediaCard = mediaSources?.has(index) ? mediaRequests.render(messages[index]) : null;
            if (mediaCard) { elements.transcript.appendChild(mediaCard); records[index].nodes.push(mediaCard); changed.push(mediaCard); }
            for (const card of resultCards(messages[index])) { elements.transcript.appendChild(card); records[index].nodes.push(card); changed.push(card); }
            if (editCards.has(index)) {
                const card = editCards.get(index);
                elements.transcript.appendChild(card); records[index].nodes.push(card); changed.push(card);
            }
        }
        state.renderedTranscript = { context, records };
        syncComposerProject();
        if (removed.length) { mediaRequests?.prune(); deliveryCards.prune(); questionReceipts.prune(); scheduleCards.prune(); topicCards?.prune(); botTurnReceipts.prune(); }
        mediaRequests?.refresh(messages);
        state.dirtyTranscriptIndex = Infinity;
        state.lastAssistantText = '';
        for (let i = messages.length - 1; i >= 0; i--) if (messages[i].role === 'assistant' && messageText(messages[i].content).trim()) {
            state.lastAssistantText = messageText(messages[i].content).trim(); break;
        }
        shell.setMessages(messages);
        const tailChanged = transcriptView.tailActive !== state.streaming;
        transcriptView.tailActive = state.streaming;
        if (!elements.transcript.children.length) renderEmptySession();
        else if (!keep) transcriptView.refresh();
        // Exact retained records already own their layout. Still run shell, edit,
        // knowledge and workflow reconciliation above/below; their state is not
        // determined by message equality alone.
        else if (changed.length || removed.length || tailChanged) transcriptView.refreshFrom(changed[0] || retained);
        chatKnowledge?.decorate();
        transcriptScroll.restore(readingPosition);
        workflows.decorate();
        decorateBotTimes();
        archive?.sync();
        timeline?.sync();
    }

    // Starter prompts only fill the draft. The bracketed part is selected so it can be typed over.
    const STARTERS = [
        ['fa-compass', '熟悉项目', '梳理结构、模块和入口', '请先了解这个项目，梳理主要模块、入口和运行方式，暂时不要修改文件。'],
        ['fa-stethoscope', '排查问题', '描述现象，一起定位原因', '我遇到了一个问题：（在这里描述现象、报错或复现步骤）\n请先确认范围，再开始定位原因。'],
        ['fa-lightbulb', '规划想法', '讨论可行性，整理成步骤', '我有一个想法：（在这里描述）\n请先和我讨论可行性，再整理成可执行的计划。'],
        ['fa-pen-to-square', '撰写文档', '说明、报告或总结', '请帮我写一份文档：（类型、主题和读者）\n先给出提纲让我确认。']
    ];
    const TASK_STARTERS = [
        ['fa-file-lines', '整理资料', '提炼要点、总结或对比', '请帮我整理这些资料：（粘贴内容或添加附件）\n请先提炼要点，再给出清晰的总结。'],
        STARTERS[3], STARTERS[2], STARTERS[1]
    ];
    function applyStarter(prompt) {
        if (!state.connected || state.attachmentReads || state.submittingDrafts.has(state.composerSessionKey)) return toast(translateUi('请等待连接、附件读取或消息投递完成'), 'info');
        const prefix = `${elements.input.value}${elements.input.value ? '\n\n' : ''}`, draft = prefix + prompt;
        try { attachments.validateDraft(draft, state.attachmentFiles); } catch (error) { return toast(error.message, 'error'); }
        elements.input.value = draft; autoResizeInput(); elements.input.focus();
        const blank = /[（(][^）)]*[）)]/.exec(prompt);
        if (blank) elements.input.setSelectionRange(prefix.length + blank.index, prefix.length + blank.index + blank[0].length);
        else elements.input.setSelectionRange(draft.length, draft.length);
    }

    function renderEmptySession() {
        syncComposerProject();
        if (!state.session && (state.transcriptBooting || state.pendingRestore)) {
            elements.transcript.innerHTML = transcriptLoadingMarkup(elements.connectionText.textContent || translateUi("正在连接 Agent"), 'boot');
            return;
        }
        if (state.botMode) {
            const node = botUi?.emptyState(Boolean(state.session));
            if (node) { elements.transcript.replaceChildren(node); return; }
            // Never flash the Pi Agent start page while the Bot list is still loading.
            if (!state.session) { elements.transcript.innerHTML = transcriptLoadingMarkup(translateUi("正在读取…")); return; }
        }
        const extension = state.session?.assistant?.kind === 'extensions';
        const root = document.createElement('div'); root.className = 'pi-empty-state session-ready pi-start';
        const hero = document.createElement('header'); hero.className = 'pi-start-hero';
        const mark = document.createElement('img'); mark.className = 'pi-start-logo'; mark.src = 'brand/logo-192.png'; mark.alt = ''; mark.width = 44; mark.height = 44;
        const title = document.createElement('h2');
        title.textContent = extension ? getSessionTitle(state.session) : state.session ? translateUi('今天想推进什么？') : translateUi('从一次对话开始');
        const description = document.createElement('p');
        description.textContent = extension ? translateUi('描述你想完成的任务，或粘贴技能、扩展包的链接。我会先检查已有能力，再查找适合的方案。')
            : state.session ? translateUi('描述目标、贴上资料，或从下面选一个开始。')
                : state.cwd ? translateUi('继续最近的聊天，或在当前项目开始新聊天。') : translateUi('直接开始一项任务，也可以打开文件夹，在已有项目中工作。');
        hero.append(mark, title, description);
        const projectName = state.cwd ? state.projects.find(project => project.cwd === state.cwd)?.name || getProjectName(state.cwd) : '';
        if (projectName && !extension) {
            const scope = document.createElement('span'); scope.className = 'pi-start-scope'; scope.title = state.cwd;
            const icon = document.createElement('i'); icon.className = 'fa-regular fa-folder'; icon.setAttribute('aria-hidden', 'true');
            const name = document.createElement('span'); name.textContent = projectName;
            scope.append(icon, name); hero.append(scope);
        }
        root.append(hero);
        if (!extension) {
            if (state.session) {
                const cards = document.createElement('div'); cards.className = 'pi-start-cards';
                const starters = state.session.standalone || state.projects.find(project => project.cwd === state.cwd)?.standalone ? TASK_STARTERS : STARTERS;
                for (const [icon, label, detail, prompt] of starters) {
                    const card = document.createElement('button'); card.type = 'button'; card.className = 'pi-start-card';
                    const glyph = document.createElement('i'); glyph.className = `fa-solid ${icon}`; glyph.setAttribute('aria-hidden', 'true');
                    const name = document.createElement('strong'); name.textContent = translateUi(label);
                    const note = document.createElement('span'); note.textContent = translateUi(detail);
                    card.append(glyph, name, note); card.addEventListener('click', () => applyStarter(translateUi(prompt))); cards.append(card);
                }
                root.append(cards);
            } else {
                const actions = document.createElement('div'); actions.className = 'pi-empty-actions';
                const action = (label, handler, primary = false) => {
                    const node = document.createElement('button'); node.type = 'button'; node.textContent = label;
                    if (primary) node.className = 'pi-empty-primary'; node.addEventListener('click', handler); actions.append(node); return node;
                };
                if (!state.cwd) {
                    if (state.standaloneSupported) action(translateUi('新建任务'), () => void createStandaloneSession(), true);
                    action(translateUi('打开项目文件夹'), () => elements.projectButton.click(), !state.standaloneSupported);
                }
                else {
                    const recent = state.sessions.find(item => !item.ephemeral && !isThreadArchived(state.cwd, item.id));
                    if (recent) action(translateUi('继续：{0}', getSessionTitle(recent)), () => openSession(recent).catch(error => toast(error.message, 'error')), true);
                    action(translateUi('新聊天'), () => createSession().catch(error => toast(error.message, 'error')), !recent);
                }
                root.append(actions);
            }
            const hint = document.createElement('p'); hint.className = 'pi-empty-hint';
            hint.textContent = state.session ? translateUi('点选后填入输入框，修改后再发送。') : state.cwd ? '' : state.standaloneSupported
                ? translateUi('无需先选文件夹。每个独立会话都有自己的工作目录，文件和对话会持续保存。')
                : translateUi('目录位于部署 OhMyBuddy 的服务器，不是当前浏览器所在设备。');
            if (hint.textContent) root.append(hint);
        }
        elements.transcript.replaceChildren(root);
        if (!extension) window.PiExtensions?.mountExplore(root);
        transcriptView.refresh();
    }

    function clearSessionView() {
        mediaRequests?.reset();
        deliveryCards.reset(); scheduleCards.reset(); topicCards?.reset(); botTurnReceipts.reset();
        questionReceipts.reset();
        state.recoveryNotice = null;
        transcriptActivity?.reset();
        renderRecoveryNotice();
        state.renderedTranscript = null;
        state.dirtyTranscriptIndex = Infinity;
        extensionAssistant.update(null);
        turnEdits.reset();
        filesPanel.reset();
        state.attachmentEpoch++;
        state.attachmentReads = 0;
        state.attachmentQueue = Promise.resolve();
        $('pi-attachment-preview').close();
        autoResizeInput();
        transcriptScroll.reset();
        chatKnowledge?.reset();
        renderEmptySession();
        state.model = null;
        modelSpeed.reset();
        state.models = []; state.modelRefreshOp = null; state.thinkingChangeOp = null; state.modelRefreshPending = false; state.modelRefreshError = ''; state.modelAuthError = false;
        elements.modelGuidance.hidden = true; elements.modelRefresh.disabled = true;
        state.stats = null;
        state.streaming = false;
        modelPicker.update([], null, true, translateUi('等待会话'));
        elements.thinkingSelect.innerHTML = `<option>${translateUi("关闭")}</option>`;
        elements.thinkingSelect.disabled = true;
        syncThinkingSelectSize();
        syncMobileHeader();
        elements.input.disabled = true;
        elements.sendButton.disabled = true;
        elements.compactButton.disabled = true;
        elements.currentThreadMenu.disabled = true;
        elements.composerStatus.textContent = translateUi("未打开会话");
        updateStats(null);
        window.PiSessionUsage.reply(null);
        updateSessionMeta();
        setAgentState('idle', translateUi("未连接"), translateUi("等待会话"));
    }

    function decorateCodeBlocks(root, markdownFragment = false) {
        root.querySelectorAll(markdownFragment ? 'pre' : '.pi-markdown pre').forEach(pre => {
            if (pre.querySelector('.pi-code-copy')) return;
            const button = document.createElement('button');
            button.className = 'pi-code-copy';
            button.type = 'button';
            button.title = translateUi("复制代码");
            button.innerHTML = '<i class="fa-regular fa-copy"></i>';
            pre.appendChild(button);
        });
        deliveryCards.decorateLinks(root);
    }

    const botMotionKey = () => JSON.stringify([botUi?.current(), state.session?.id, state.socketGeneration]);

    function handlePiEvent(event) {
        if (['agent_start', 'agent_settled', 'tool_execution_start', 'tool_execution_end', 'compaction_start', 'compaction_end', 'auto_retry_start', 'auto_retry_end', 'summarization_retry_scheduled', 'summarization_retry_attempt_start', 'summarization_retry_finished'].includes(event.type)) {
            state.runtimeRevision++;
            void refreshActivity();
        }
        switch (event.type) {
            case 'gateway_runtime_ended':
                if (event.reason === 'quit') finishRuntimeExit(Boolean(state.session?.ephemeral));
                break;
            case 'gateway_window_rotated':
                realtimeVoice?.closeDialog();
                state.windowRotation = { profileId: event.profileId, windowId: event.windowId };
                elements.input.disabled = true; elements.sendButton.disabled = true;
                break;
            case 'gateway_bot_notice':
                if (event.notice === 'model_unavailable') toast(state.botMode ? translateUi("设置里选的模型暂时用不了，这次先用当前模型回复")
                    : translateUi("伙伴设置的模型 {0} 暂时不可用，已沿用当前模型", `${event.provider}/${event.id}`), 'error', 7000);
                break;
            case 'gateway_session_moving':
                state.connected = false; nativeControls.disconnected(); workflows.update();
                realtimeVoice?.sync();
                setConnection('connecting', translateUi('正在移动线程，请稍候…'));
                elements.input.disabled = true; elements.sendButton.disabled = true;
                break;
            case 'gateway_session_moved':
                void sessionMoved(event.sourceCwd, event.session).catch(error => toast(error.message, 'error'));
                break;
            case 'gateway_session_removing':
                state.connected = false;
                nativeControls.disconnected(); workflows.update();
                realtimeVoice?.sync();
                setConnection('connecting', translateUi('正在停止运行并删除线程，请稍候…'));
                elements.input.disabled = true; elements.sendButton.disabled = true;
                break;
            case 'gateway_session_deleted': {
                forgetDeletedSession({ id: event.sessionId }, event.cwd, { workspaceRemoved: ['removed-empty', 'trashed'].includes(event.workspaceDisposition) });
                toast(event.trashed === true ? translateUi('会话已移入回收站') : event.trashed === false ? translateUi('会话已永久删除') : translateUi('会话已删除'), 'success');
                break;
            }
            case 'gateway_runtime_diagnostics': {
                state.runtimeRevision++;
                window.PiRuntimeDiagnostics?.runtime($('pi-runtime-diagnostics'), event.diagnostics);
                if (event.notices && typeof event.notices === 'object') {
                    const prev = showReasoningDrops();
                    state.runtimeNotices = event.notices;
                    if (prev !== showReasoningDrops() && state.connected) void reconcileSession();
                }
                break;
            }
            case 'gateway_model_speed':
                modelSpeed.apply(event.speed);
                break;
            case 'entry_appended': {
                const message = mediaRequests?.sourceMessage(event.entry);
                if (!message) break;
                state.runtimeRevision++;
                const card = mediaRequests.render(message, { live: true });
                if (card) {
                    const readingPosition = transcriptScroll.capture({ details: false });
                    elements.transcript.querySelector('.pi-empty-state')?.remove();
                    elements.transcript.appendChild(card);
                    transcriptView.refreshChanged([card]);
                    transcriptScroll.restore(readingPosition);
                }
                break;
            }
            case 'gateway_progress':
                state.runtimeRevision++;
                taskProgress.apply(event.progress);
                execution.update();
                if (realtimeVoice?.isCallActive()) realtimeVoice.sync();
                break;
            case 'gateway_session_named':
                if (event.cwd === state.cwd && event.sessionId === state.session?.id && typeof event.name === 'string') {
                    sessionNamed(state.session, event.cwd, event.name);
                    if (state.botMode) void botUi?.refresh();
                }
                break;
            case 'gateway_shell': {
                const changed = shell.value?.job?.id !== event.shell.job?.id || shell.value?.job?.status !== event.shell.job?.status;
                shell.apply(event.shell);
                if (changed) {
                    state.runtimeRevision++; void refreshActivity();
                    if (!event.shell.busy) void reconcileSession();
                }
                break;
            }
            case 'gateway_queue_modes':
                shell.applyModes(event.modes);
                break;
            case 'gateway_navigation':
                state.runtimeRevision++;
                historyView.tree.apply(event.navigation);
                void refreshActivity();
                break;
            case 'gateway_context_changed':
                historyView.changed();
                state.runtimeRevision++;
                if (Array.isArray(event.messages)) renderMessages(event.messages);
                void reconcileSession();
                break;
            case 'agent_start':
                state.retrying = false;
                execution.start();
                transcriptActivity?.agentStart();
                setStreaming(true);
                setConnection('working', translateUi("Pi 正在执行"));
                setAgentState('working', translateUi("执行中"), state.model?.id || 'Agent');
                if (state.botMode) botUi?.motionEvent('start', botMotionKey());
                break;
            case 'agent_settled':
                if (state.botMode && event.aborted) botUi?.motionEvent('result', botMotionKey(), 'aborted');
                state.retrying = false;
                state.failedToolId = null;
                execution.settle();
                transcriptActivity?.idle();
                historyView.changed();
                timeline?.settled();
                if (chatKnowledge?.settled) chatKnowledge.settled(); else void chatKnowledge?.refresh();
                setStreaming(false);
                setConnection('connected', translateUi("Agent 已连接"));
                setAgentState('connected', translateUi("空闲"), state.model?.id || 'Agent');
                if (state.botMode) botUi?.motionEvent('settled', botMotionKey());
                reconcileSession();
                break;
            case 'message_start':
                startLiveMessage(event.message);
                syncComposerProject();
                break;
            case 'message_update':
                updateLiveMessage(event.assistantMessageEvent);
                transcriptActivity?.output(event.assistantMessageEvent?.type);
                break;
            case 'message_end':
                if (state.botMode && event.message?.role === 'assistant') botUi?.motionEvent('result', botMotionKey(), event.message.stopReason);
                endLiveMessage(event.message);
                if (state.streaming && event.message?.role === 'toolResult' && event.message.isError === true && !event.message.parentToolCallId
                    && typeof event.message.toolCallId === 'string' && event.message.toolCallId.length <= 1024) {
                    state.failedToolId = event.message.toolCallId;
                    execution.update();
                }
                break;
            case 'tool_execution_start':
            case 'tool_execution_update':
            case 'tool_execution_end':
                updateToolExecution(event, event.type === 'tool_execution_end' ? event.isError ? 'error' : 'done' : 'running');
                transcriptActivity?.toolEvent(event, event.type === 'tool_execution_start'
                    ? state.toolRows.get(event.toolCallId)?.querySelector('summary > strong')?.textContent?.trim() : undefined);
                break;
            case 'gateway_history_changed':
                historyView.changed(event.entryId);
                timeline?.changed(event.entryId);
                break;
            case 'gateway_models':
                state.models = event.models || []; state.modelAuthError = false; state.modelRefreshError = '';
                renderModels(); setStreaming(state.streaming);
                break;
            case 'gateway_commands':
                composer.setCommands(event.commands);
                nativeContext.resourcesChanged();
                break;
            case 'extension_error':
                toast(event.error || translateUi("扩展命令执行失败"), 'error');
                break;
            case 'gateway_controls':
                nativeControls.apply(event.controls);
                break;
            case 'queue_update':
                renderQueue(event);
                break;
            case 'compaction_start':
                if (event.reason === 'manual' && state.compactDraft?.generation === state.socketGeneration) clearSubmittedComposer(state.compactDraft);
                state.compacting = true;
                state.compaction = { status: 'running', reason: event.reason };
                setStreaming(state.streaming);
                setConnection('working', translateUi("正在压缩上下文"));
                setAgentState('working', translateUi("压缩中"), state.model?.id || 'Agent');
                renderCompactionStatus();
                transcriptActivity?.compaction(state.compaction, { streaming: state.streaming });
                break;
            case 'compaction_end':
                state.compacting = false;
                state.compaction = {
                    status: event.aborted ? 'cancelled' : /^Compaction failed: (Already compacted|Nothing to compact \(session too small\))$/.test(event.errorMessage || '') ? 'unchanged' : event.errorMessage || !event.result ? 'error' : 'success',
                    reason: event.reason, errorMessage: event.errorMessage,
                    tokensBefore: event.result?.tokensBefore,
                    estimatedTokensAfter: event.result?.estimatedTokensAfter,
                    willRetry: Boolean(event.willRetry)
                };
                if (state.compaction.status === 'success' && state.stats?.contextUsage) {
                    // The previous estimate is no longer valid, even if refresh is delayed.
                    updateStats({ ...state.stats, contextUsage: { ...state.stats.contextUsage, tokens: null, percent: null } });
                } else renderCompactionStatus();
                transcriptActivity?.compaction(state.compaction, { streaming: state.streaming });
                setStreaming(state.streaming);
                setConnection(state.streaming ? 'working' : 'connected', state.streaming ? translateUi("Pi 正在执行") : translateUi("Agent 已连接"));
                setAgentState(state.streaming ? 'working' : 'connected', state.streaming ? translateUi("执行中") : translateUi("空闲"), state.model?.id || 'Agent');
                if (state.compaction.status === 'error' && event.errorMessage) toast(translateUi("压缩失败：{0}", event.errorMessage), 'error', 8000);
                if (event.reason === 'manual' || !state.streaming) void reconcileSession();
                else void refreshStats();
                break;
            case 'summarization_retry_scheduled':
                if (!state.compacting) break;
                state.compaction = { ...state.compaction, status: 'retrying', attempt: event.attempt, maxAttempts: event.maxAttempts, delayMs: event.delayMs };
                renderCompactionStatus();
                transcriptActivity?.compaction(state.compaction);
                setConnection('working', translateUi("压缩摘要等待重试"));
                refreshAgentState();
                break;
            case 'summarization_retry_attempt_start':
                if (!state.compacting) break;
                state.compaction = { ...state.compaction, status: 'running' };
                renderCompactionStatus();
                transcriptActivity?.compaction(state.compaction);
                setConnection('working', translateUi("正在重试压缩摘要"));
                refreshAgentState();
                break;
            case 'summarization_retry_finished':
                break;
            case 'auto_retry_start':
                state.retrying = true; refreshAgentState();
                transcriptActivity?.retry(event.attempt, event.delayMs);
                appendEventNotice('retry', translateUi("请求失败，{0} 秒后进行第 {1} 次重试", Math.ceil((event.delayMs || 0) / 1000), event.attempt));
                break;
            case 'auto_retry_end':
                state.retrying = false; refreshAgentState();
                transcriptActivity?.retryEnd();
                appendEventNotice(event.success ? 'success' : 'error', event.success ? translateUi("自动重试成功") : event.finalError || translateUi("自动重试失败"));
                break;
            case 'extension_ui_request':
                handleExtensionUi(event);
                break;
            case 'gateway_mcp_authorization':
                state.mcpAuthorization = event.authorization || null;
                renderMcpAuthorization();
                break;
            case 'gateway_ui_resolved':
                state.pendingUi.delete(event.id);
                if (state.shownUiId === event.id) closeRequestDialog();
                renderPendingUi();
                void refreshActivity();
                break;
            case 'gateway_error':
                toast(event.error || translateUi("Agent 发生错误"), 'error', 7000);
                break;
        }
    }

    function startLiveMessage(message) {
        if (message?.role === 'user') {
            const images = Array.isArray(message.content) ? message.content.filter(block => block.type === 'image') : [];
            const optimistic = [...elements.transcript.querySelectorAll('.optimistic')].find(element => element._piExpectedText === messageText(message.content) && element._piExpectedImages === imageIdentity(images));
            if (optimistic) optimistic._piNativeUserTimestamp = message.timestamp;
        }
        if (!message || message.role !== 'assistant') return;
        flushLiveMessage();
        const readingPosition = transcriptScroll.capture({ details: false });
        for (let element = elements.transcript.lastElementChild; element;) {
            if (element.matches('.pi-message.user, .pi-agent-turn-start')) break;
            const previous = element.previousElementSibling;
            if (element.matches('.pi-turn-edits')) { turnEdits.remove(element.dataset.editRound); element.remove(); }
            element.querySelector('.pi-message-actions')?.remove();
            element = previous;
        }
        const article = document.createElement('article');
        article.className = 'pi-message assistant streaming';
        if (message.timestamp != null) article.dataset.messageKey = JSON.stringify([message.role, message.timestamp, '']);
        article.innerHTML = `<header><strong>Pi</strong><span class="pi-stream-label">${translateUi("生成中")}</span></header><div class="pi-message-body"></div>`;
        signBotReply(article.querySelector(':scope > header'));
        elements.transcript.querySelector('.pi-empty-state')?.remove();
        elements.transcript.appendChild(article);
        state.liveMessage = { article, blocks: new Map(), message, pending: new Map(), frame: null,
            regroup: false, nextPaint: 0, generation: state.socketGeneration };
        transcriptView.refreshChanged([article]);
        transcriptScroll.restore(readingPosition);
    }

    function ensureLiveBlock(index, type) {
        if (!state.liveMessage) startLiveMessage({ role: 'assistant', content: [] });
        const key = `${index}:${type}`;
        if (state.liveMessage.blocks.has(key)) return state.liveMessage.blocks.get(key);
        let block;
        if (type === 'thinking') {
            block = createThinkingBlock('');
            block.open = false;
        } else if (type === 'toolcall') {
            block = createToolCallBlock({ id: '', name: 'tool', arguments: {} });
        } else {
            block = document.createElement('div');
            block.className = 'pi-markdown';
            block.dataset.raw = '';
        }
        block._piLiveText = '';
        block.dataset.readingKey = `${state.liveMessage.article.dataset.messageKey || 'live'}:${index}`;
        if (block.tagName === 'DETAILS') block.dataset.detailKey = block.dataset.readingKey;
        state.liveMessage.article.querySelector('.pi-message-body').appendChild(block);
        state.liveMessage.blocks.set(key, block);
        state.liveMessage.regroup = true;
        return block;
    }

    function discardLiveMessage() {
        const live = state.liveMessage;
        if (live?.frame != null) cancelAnimationFrame(live.frame);
        state.liveMessage = null;
    }

    function flushLiveMessage(live = state.liveMessage) {
        if (!live) return;
        if (live.frame !== null) cancelAnimationFrame(live.frame);
        live.frame = null;
        if (live !== state.liveMessage || live.generation !== state.socketGeneration || !live.article.isConnected) return;
        if (!live.regroup && !live.pending.size) return;
        const started = performance.now();
        for (const [block, type] of live.pending) {
            if (type === 'text') {
                block.dataset.raw = block._piLiveText;
                renderStreamingMarkdown(block, block._piLiveText, fragment => decorateCodeBlocks(fragment, true));
                // A visible text block separates process groups. Markdown can
                // also lose all visible text (e.g. completing a reference def).
                const visible = Boolean(block.textContent.trim());
                if (visible !== block._piHasText) live.regroup = true;
                block._piHasText = visible;
            } else {
                block.querySelector(type === 'thinking' ? '.pi-thinking-content' : '.pi-tool-args').textContent = block._piLiveText;
            }
        }
        live.pending.clear();
        // Bot summaries include live prose, whereas workbench summaries depend
        // on block structure and tool states, not each additional character.
        if (live.regroup || state.botMode) transcriptView.schedule(live.article);
        live.regroup = false;
        scrollTranscript();
        const ended = performance.now();
        live.nextPaint = ended + Math.min(48, ended - started);
    }

    function scheduleLiveMessage() {
        const live = state.liveMessage;
        if (!live || live.frame !== null || (!live.regroup && !live.pending.size)) return;
        // Give expensive renders an equivalent break (at most 48 ms). New
        // blocks and the authoritative end never wait on the previous cost.
        const paint = () => {
            live.frame = null;
            if (live !== state.liveMessage || live.generation !== state.socketGeneration || !live.article.isConnected) return;
            if (!live.regroup && performance.now() < live.nextPaint) live.frame = requestAnimationFrame(paint);
            else flushLiveMessage(live);
        };
        live.frame = requestAnimationFrame(paint);
    }

    function updateLiveMessage(delta) {
        if (!delta) return;
        const index = delta.contentIndex ?? 0;
        if (delta.type === 'text_delta' || delta.type === 'thinking_delta' || delta.type === 'toolcall_delta') {
            const type = delta.type === 'text_delta' ? 'text' : delta.type === 'thinking_delta' ? 'thinking' : 'toolcall';
            const block = ensureLiveBlock(index, type);
            block._piLiveText += delta.delta || '';
            state.liveMessage.pending.set(block, type);
        } else if (delta.type === 'toolcall_start') {
            const block = ensureLiveBlock(index, 'toolcall');
            state.liveMessage.regroup = true;
            block.dataset.toolId = delta.id || '';
            block.dataset.toolName = delta.toolName || 'tool';
            window.PiToolLabels?.update(block);
            if (delta.id) state.toolRows.set(delta.id, block);
        } else if (delta.type === 'toolcall_end' && delta.toolCall) {
            const block = ensureLiveBlock(index, 'toolcall');
            state.liveMessage.pending.delete(block);
            state.liveMessage.regroup = true;
            block.dataset.toolId = delta.toolCall.id || '';
            block.dataset.toolName = delta.toolCall.name || 'tool';
            block._piToolArgs = delta.toolCall.arguments;
            block._piArgsError = typeof delta.toolCall.argumentsError === 'string' ? delta.toolCall.argumentsError.slice(0, 8192) : '';
            window.PiToolLabels?.update(block);
            block._piLiveText = formatToolArgs(delta.toolCall.arguments);
            block.querySelector('.pi-tool-args').textContent = block._piLiveText;
            if (delta.toolCall.id) state.toolRows.set(delta.toolCall.id, block);
        }
        scheduleLiveMessage();
    }

    function previousDiagnosticBaseline(beforeNode) {
        const isBaseline = window.PiRuntimeDiagnostics?.isDiagnosticBaseline;
        if (!isBaseline) return null;
        for (let node = beforeNode?.previousElementSibling; node; node = node.previousElementSibling) {
            if (node.matches('.compactionSummary, .branchSummary')) return null;
            if (node.matches('.pi-message.assistant') && isBaseline(node._piAssistantMessage)) return node._piAssistantMessage;
        }
        return null;
    }

    function endLiveMessage(message) {
        if (message?.role === 'custom') {
            if (message.display === false) return;
            const duplicate = [...elements.transcript.querySelectorAll('.pi-message.custom')].some(element => {
                const previous = element._piCustomMessage;
                if (!previous || previous.customType !== message.customType) return false;
                if (message.customType === 'pivane-agent-task-result' && typeof message.details?.deliveryId === 'string')
                    return previous.details?.deliveryId === message.details.deliveryId;
                return message.timestamp != null && previous.timestamp === message.timestamp
                    && JSON.stringify(previous.content) === JSON.stringify(message.content)
                    && JSON.stringify(previous.details) === JSON.stringify(message.details);
            });
            if (duplicate) return;
            const element = createMessageElement(message);
            if (!element) return;
            // A persisted custom message can arrive after agent_settled. Invalidate
            // older history requests and append without disturbing a draft/live reply.
            state.runtimeRevision++;
            const readingPosition = transcriptScroll.capture({ details: false });
            elements.transcript.querySelector('.pi-empty-state')?.remove();
            elements.transcript.appendChild(element);
            transcriptView.refreshChanged([element]); workflows.decorate();
            transcriptScroll.restore(readingPosition);
            void taskResults?.refresh();
            return;
        }
        if (message?.role === 'user') {
            const key = JSON.stringify([message.role, message.timestamp, '']);
            const duplicate = [...elements.transcript.querySelectorAll(`[data-message-key="${CSS.escape(key)}"]`)].some(element => JSON.stringify(element._piUserMessage?.content) === JSON.stringify(message.content));
            if (duplicate) return;
            const images = Array.isArray(message.content) ? message.content.filter(block => block.type === 'image') : [];
            const optimistic = [...elements.transcript.querySelectorAll('.optimistic')].find(element => element._piNativeUserTimestamp === message.timestamp
                || element._piExpectedText === messageText(message.content) && element._piExpectedImages === imageIdentity(images));
            const element = createMessageElement(message);
            elements.transcript.querySelector('.pi-empty-state')?.remove();
            if (optimistic) optimistic.replaceWith(element);
            else elements.transcript.appendChild(element);
            transcriptView.refreshChanged([element]); workflows.decorate(); decorateBotTimes(); scrollTranscript();
            return;
        }
        if (message?.role === 'toolResult') {
            const old = state.toolRows.get(message.toolCallId);
            markTranscriptDirty(old);
            const row = createToolResultElement(message);
            if (row) elements.transcript.appendChild(row);
            const cards = resultCards(message);
            for (const card of cards) elements.transcript.appendChild(card);
            transcriptView.refreshChanged([row || old, ...cards]);
            scrollTranscript();
            return;
        }
        if (!message || message.role !== 'assistant' || !state.liveMessage) return;
        const readingPosition = transcriptScroll.capture({ roots: [state.liveMessage.article] });
        const element = createMessageElement(message, false, false, { previousAssistant: previousDiagnosticBaseline(state.liveMessage.article), showReasoningDrops: showReasoningDrops() });
        state.liveMessage.article.replaceWith(element);
        // The authoritative final message includes every buffered delta.
        discardLiveMessage();
        decorateCodeBlocks(element);
        workflows.decorate();
        transcriptView.refreshChanged([element]);
        transcriptScroll.restore(readingPosition);
    }

    function markTranscriptDirty(node) {
        const index = node?.closest('[data-transcript-index]')?.dataset.transcriptIndex;
        if (index !== undefined) state.dirtyTranscriptIndex = Math.min(state.dirtyTranscriptIndex, Number(index));
    }

    function updateToolExecution(event, status) {
        if (event.parentToolCallId) {
            const parent = window.PiNestedTools?.live(state.toolRows, event);
            if (parent) { markTranscriptDirty(parent); transcriptView.schedule(parent); scrollTranscript(); }
            return;
        }
        let row = state.toolRows.get(event.toolCallId)
            || elements.transcript.querySelector(`[data-tool-id="${CSS.escape(event.toolCallId || '')}"]`);
        if (!row?.isConnected || !row.classList.contains('pi-tool-row')) {
            row = createToolCallBlock({ id: event.toolCallId, name: event.toolName, arguments: event.args });
            const host = state.liveMessage?.article.querySelector('.pi-message-body') || elements.transcript;
            host.appendChild(row);
        }
        markTranscriptDirty(row);
        const continuing = event.type === 'tool_execution_update' && row.dataset.state === status;
        if (!continuing) {
            row.dataset.state = status;
            row.querySelector('.pi-tool-status').textContent = status === 'running' ? translateUi("执行中") : status === 'error' ? translateUi("失败") : translateUi("完成");
        }
        if (event.args) {
            row._piToolArgs = event.args;
            row._piArgsText = formatToolArgs(event.args);
            const args = row.querySelector('.pi-tool-args');
            if (args && args.textContent !== row._piArgsText) args.textContent = row._piArgsText;
        }
        if (event.toolName && row.dataset.toolName !== event.toolName) row.dataset.toolName = event.toolName;
        const result = event.type === 'tool_execution_end' ? event.result || event.partialResult : event.partialResult || event.result;
        if (result) setToolOutput(row, event.type === 'tool_execution_end' && event.durationMs !== undefined
            ? { ...result, durationMs: event.durationMs } : result, event.type === 'tool_execution_update');
        else if (event.type === 'tool_execution_end' && row._piOutputFrame != null && row._piOutputGeneration === state.socketGeneration) {
            setToolOutput(row, row._piResult);
        } else window.PiToolLabels?.update(row);
        if (event.type === 'tool_execution_end') {
            for (const card of resultCards({ ...event.result, toolName: event.toolName, toolCallId: event.toolCallId, isError: event.isError })) {
                elements.transcript.appendChild(card); transcriptView.schedule(card);
            }
        }
        if (!continuing || row.dataset.state !== status || state.botMode) transcriptView.schedule(row);
        scrollTranscript();
    }

    function appendEventNotice(type, text) {
        const notice = document.createElement('div');
        notice.className = `pi-runtime-notice ${type}`;
        notice.innerHTML = `<i class="fa-solid ${type === 'error' ? 'fa-circle-exclamation' : type === 'retry' ? 'fa-rotate' : type === 'compaction' ? 'fa-compress' : 'fa-circle-check'}"></i><span></span>`;
        notice.querySelector('span').textContent = text;
        elements.transcript.appendChild(notice);
        scrollTranscript();
    }

    function renderQueue(event) {
        if (nativeControls.enabled) return;
        nativeControls.renderLegacyQueue(event.steering || [], event.followUp || []);
    }

    function closeRequestDialog() {
        if (elements.requestDialog.open) elements.requestDialog.close();
        state.shownUiId = null;
    }

    function renderMcpAuthorization() {
        document.getElementById('pi-mcp-authorization')?.remove();
        const value = state.mcpAuthorization;
        if (!value || value.runtimeId !== shell.value?.runtimeId) return;
        let url;
        try { url = new URL(value.url); } catch { return; }
        if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.href.length > 8192) return;
        const banner = document.createElement('div'); banner.id = 'pi-mcp-authorization'; banner.className = 'pi-runtime-notice info';
        const caption = document.createElement('span'); caption.textContent = translateUi('MCP 授权：{0}', value.server);
        const link = document.createElement('a'); link.href = url.href; link.target = '_blank'; link.rel = 'noopener noreferrer';
        link.textContent = translateUi('打开原生 OAuth 授权页面');
        banner.append(caption, document.createTextNode(' · '), link);
        elements.transcript.before(banner);
    }

    function renderPendingUi() {
        userQuestions.sync(state.pendingUi, state.connected);
        botSetup?.sync(state.pendingUi, state.connected);
        botApproval?.sync(state.pendingUi, state.connected);
        if (state.botMode) transcriptActivity?.render();
        renderPendingBanner();
        renderActivityBadges();
        setStreaming(state.streaming);
    }

    // Questions shown in their own panel are not repeated in the confirmation banner.
    function renderPendingBanner() {
        execution?.update();
        const others = [...state.pendingUi.values()].filter(event => !panelOwns(event)).length;
        $('pi-pending-ui-banner').classList.toggle('hidden', !others || !state.connected);
        $('pi-pending-ui-count').textContent = translateUi("{0} 项等待确认", others);
    }

    function openPendingRequest() {
        if (!isViewingSession() || !state.pendingUi.size) return;
        const event = [...state.pendingUi.values()].find(item => !panelOwns(item));
        if (!event) {
            if ([...state.pendingUi.values()].some(item => userQuestions.owns(item))) { userQuestions.focus(); return; }
            const panel = [botSetup, botApproval].find(owner => [...state.pendingUi.values()].some(item => owner?.owns(item)))?.element;
            if (panel) { panel.scrollIntoView({ block: 'nearest' }); panel.querySelector('button:not(:disabled),input:not(:disabled),select:not(:disabled)')?.focus(); }
            return;
        }
        state.shownUiId = event.id;
        elements.requestTitle.textContent = event.title || translateUi("等待确认");
        elements.requestFields.replaceChildren();
        if (event.message) {
            const message = document.createElement('p');
            message.textContent = event.message;
            elements.requestFields.appendChild(message);
        }
        if (event.method !== 'confirm') {
            const field = document.createElement(event.method === 'select' ? 'select' : event.method === 'editor' ? 'textarea' : 'input');
            field.name = 'value';
            field.setAttribute('aria-label', event.title || translateUi("输入内容"));
            if (event.method === 'select') {
                for (const option of event.options || []) {
                    const item = document.createElement('option');
                    item.value = String(option);
                    item.textContent = String(option);
                    field.appendChild(item);
                }
            } else {
                field.value = event.prefill || '';
                field.placeholder = event.placeholder || '';
                if (event.method === 'editor') field.rows = 8;
            }
            elements.requestFields.appendChild(field);
        }
        elements.requestSubmit.disabled = event.method === 'select' && !event.options?.length;
        elements.requestCancel.disabled = false;
        elements.requestDialog.showModal();
    }

    function respondToPending(cancelled) {
        const event = state.pendingUi.get(state.shownUiId);
        if (!event || !state.connected) return closeRequestDialog();
        let response = { id: event.id };
        if (cancelled) response.cancelled = true;
        else if (event.method === 'confirm') response.confirmed = true;
        else response.value = elements.requestFields.querySelector('[name="value"]')?.value || '';
        elements.requestSubmit.disabled = true;
        elements.requestCancel.disabled = true;
        sendExtensionResponse(response);
    }

    async function handleExtensionUi(event) {
        if (event.method === 'notify') return toast(event.message || '', event.notifyType === 'error' ? 'error' : 'info');
        if (event.method === 'set_editor_text') {
            if (!state.extensionDrafts) editorSuggestions.legacy(event);
            return;
        }
        if (!['confirm', 'select', 'input', 'editor'].includes(event.method)) return;
        state.pendingUi.set(event.id, event);
        renderPendingUi();
        void refreshActivity();
        if (isViewingSession() && !elements.requestDialog.open && !panelOwns(event)) openPendingRequest();
    }

    async function reconcileSession({ refreshWorkflows = true } = {}) {
        const generation = state.socketGeneration;
        const revision = state.runtimeRevision;
        const sessionId = state.session?.id;
        try {
            const [messageData, stats, runtime] = await Promise.all([
                requestRpc('get_messages'),
                requestRpc('get_session_stats'),
                requestRpc('get_state')
            ]);
            if (generation !== state.socketGeneration || revision !== state.runtimeRevision || sessionId !== state.session?.id || !state.connected) return;
            if (!state.streaming && !runtime.isStreaming && !runtime.isCompacting) {
                state.messageAnchors = messageData.webAnchors || null;
                renderMessages(messageData.messages || [], messageData.webWorkflow, runtime.webShell?.runtimeId);
                taskProgress.apply(messageData.webProgress);
                execution.update();
                state.renderedCompletion = messageData.completion || null;
                window.PiPageNotifications?.observeCompletion(state.renderedCompletion);
                void acknowledgeRenderedReply();
            }
            updateStats(stats);
            updateRuntimeState(runtime);
            await loadSessions();
            if (generation !== state.socketGeneration || revision !== state.runtimeRevision || sessionId !== state.session?.id || !state.connected) return;
            const fresh = state.sessions.find(item => item.id === state.session?.id);
            if (fresh) state.session = fresh;
            updateSessionMeta(runtime);
            if (refreshWorkflows) void workflows.refreshTranscript().catch(() => {});
            if (state.modelRefreshPending && !runtime.webOperation && !runtime.pendingMessageCount) void refreshSessionModels();
            return true;
        } catch (error) {
            if (state.connected && generation === state.socketGeneration && sessionId === state.session?.id) toast(translateUi("会话同步失败：{0}", error.message), 'error');
            return false;
        }
    }

    async function refreshStats() {
        if (!state.connected) return;
        const generation = state.socketGeneration;
        const revision = state.runtimeRevision;
        try {
            const stats = await requestRpc('get_session_stats');
            if (generation === state.socketGeneration && revision === state.runtimeRevision) updateStats(stats);
        } catch {}
    }

    function updateRuntimeState(runtime = {}) {
        window.PiRuntimeDiagnostics?.runtime($('pi-runtime-diagnostics'), runtime.webDiagnostics);
        if (Object.hasOwn(runtime, 'webNotices')) state.runtimeNotices = runtime.webNotices;
        state.model = runtime.model || state.model;
        if (Object.hasOwn(runtime, 'webSpeed')) modelSpeed.apply(runtime.webSpeed);
        state.thinkingLevel = runtime.thinkingLevel || state.thinkingLevel;
        state.streaming = Boolean(runtime.isStreaming);
        if (!state.streaming) state.retrying = false;
        transcriptView.setTailActive(state.streaming);
        state.compacting = Boolean(runtime.isCompacting);
        if (Object.hasOwn(runtime, 'webNavigation')) historyView.tree.apply(runtime.webNavigation);
        if (Object.hasOwn(runtime, 'webShell')) shell.apply(runtime.webShell);
        if (Object.hasOwn(runtime, 'webQueueModes')) shell.applyModes(runtime.webQueueModes);
        if (Object.hasOwn(runtime, 'webControls')) nativeControls.apply(runtime.webControls);
        if (Object.hasOwn(runtime, 'webCompaction')) state.compaction = runtime.webCompaction;
        renderCompactionStatus();
        syncCompactionSetting(runtime.autoCompactionEnabled);
        if (state.model) {
            renderModels();
            elements.agentDetail.textContent = `${state.model.provider}/${state.model.id}`;
        }
        if (state.thinkingLevel) elements.thinkingSelect.value = state.thinkingLevel;
        syncThinkingSelectSize();
        syncMobileHeader();
        setStreaming(state.streaming);
    }

    function updateStats(stats) {
        state.stats = stats;
        const usage = window.PiSessionUsage.context(stats?.contextUsage);
        const { percent, known: hasUsage } = usage;
        const capacity = usage.capacity ? formatTokens(usage.capacity) : null;
        const fraction = hasUsage ? `${formatTokens(usage.tokens)} / ${capacity}` : capacity ? `-- / ${capacity}` : translateUi("上下文");
        elements.contextPercent.textContent = hasUsage ? `${Math.round(percent)}%` : '--';
        elements.contextTokens.textContent = fraction;
        elements.contextButton.title = hasUsage ? translateUi("会话统计") : capacity && stats.contextUsage.tokens === null
            ? translateUi("压缩后用量待更新，等待下一次模型回复") : translateUi("上下文用量暂无统计");
        elements.contextFill.style.width = `${hasUsage ? Math.max(0, Math.min(100, percent)) : 0}%`;
        elements.contextFill.dataset.level = hasUsage ? percent >= 90 ? 'danger' : percent >= 70 ? 'warn' : 'ok' : 'unknown';
        elements.contextFraction.textContent = fraction;
        elements.mobileContextTrigger.style.setProperty('--pi-context-progress', `${hasUsage ? Math.max(0, Math.min(100, percent)) : 0}%`);
        syncMobileHeader();
        renderCompactionStatus();
        window.PiSessionUsage.render(stats);
        window.PiSessionUsage.renderThreshold(stats, state.autoCompactionEnabled);
        if (stats?.totalMessages != null) elements.metaMessages.textContent = String(stats.totalMessages);
    }

    function identityAvatar(profile) {
        if (window.PiAvatar) return window.PiAvatar.render(profile, 'pi-identity-avatar');
        const span = document.createElement('span');
        span.className = 'pi-identity-avatar';
        if (profile?.avatar?.kind === 'emoji') span.textContent = profile.avatar.value;
        else if (profile?.avatar?.kind === 'image' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(profile.id) && /^[a-f0-9]{64}$/i.test(profile.avatar.version)) {
            const img = document.createElement('img');
            img.src = `/api/pi/profiles/${encodeURIComponent(profile.id)}/avatar?version=${encodeURIComponent(profile.avatar.version)}`;
            img.alt = ''; span.append(img);
        } else span.textContent = (profile?.name || '?').trim().slice(0, 1).toLocaleUpperCase();
        span.setAttribute('aria-hidden', 'true');
        return span;
    }

    function syncActualIdentity() {
        const profile = state.session?.ephemeral ? null : state.session?.agentProfile;
        const header = $('pi-actual-identity'), composer = $('pi-composer-identity');
        const authoringReturn = $('pi-profile-authoring-return');
        authoringReturn.hidden = !state.session?.profileAuthoring || Boolean(state.session?.ephemeral);
        authoringReturn.querySelector('span').textContent = translateUi('查看档案起草建议');
        for (const node of [header, composer]) {
            node.hidden = !profile;
            node.replaceChildren();
            if (!profile) continue;
            const source = state.profileInventory.find(item => item.id === profile.id) || profile;
            node.append(identityAvatar(source), document.createTextNode(source.name || profile.name || translateUi('身份不可用')));
            node.title = $('pi-session-profile').title || profile.name || '';
        }
    }

    function updateSessionMeta(runtime) {
        const ephemeral = Boolean(state.session?.ephemeral);
        elements.metaName.textContent = state.session ? getSessionTitle(state.session) : '--';
        elements.metaId.textContent = state.session?.id || runtime?.sessionId || '--';
        elements.metaMessages.textContent = state.stats?.totalMessages ?? state.session?.messageCount ?? '--';
        elements.metaFile.textContent = ephemeral ? translateUi("不保存（pi --no-session）") : state.session?.path || runtime?.sessionFile || '--';
        elements.metaFile.title = ephemeral ? translateUi("临时 runtime 不创建 session 文件") : state.session?.path || runtime?.sessionFile || '';
        window.PiAgentProfilesUI?.displaySession(state.session, state.connected, JSON.stringify([state.cwd, state.session?.id, state.socketGeneration]));
        syncActualIdentity();
    }

    function setStreaming(streaming) {
        state.streaming = streaming;
        syncTranscriptActivity();
        chatKnowledge?.setBusy?.(knowledgeBusy());
        transcriptView.setTailActive(streaming);
        nativeContext.sync();
        const compacting = state.compacting || state.compactRequested;
        const stopping = nativeControls.value?.stopping || state.controlRequested;
        const busy = state.treeBusy || state.shellBusy || streaming || compacting || stopping || state.resourceRequested || Boolean(state.modelRefreshOp || state.thinkingChangeOp) || modelSpeed.pending;
        if (state.connected && state.shellBusy) { setConnection('working', translateUi("Shell 正在执行")); setAgentState('working', translateUi("Shell 执行中"), state.model?.id || 'Agent'); }
        const cancellable = !state.modelRefreshOp && !state.thinkingChangeOp && !state.treeBusy && !state.shellBusy && state.connected && !state.resourceRequested && (nativeControls.enabled ? busy : streaming && !compacting);
        elements.stopButton.dataset.cancellable = String(cancellable);
        elements.stopButton.disabled = !state.connected || stopping;
        const stopAction = nativeControls.enabled ? compacting ? translateUi("取消压缩并取回待发文字") : translateUi("停止并取回待发文字") : translateUi("停止当前任务");
        elements.stopButton.title = state.connected ? `${stopAction}（${getSessionTitle(state.session)}）` : translateUi("等待当前会话连接");
        elements.stopButton.dataset.sessionId = state.connected ? state.session?.id || '' : '';
        elements.stopButton.setAttribute('aria-label', elements.stopButton.title);
        elements.deliveryMode.classList.add('visible');
        elements.deliveryMode.disabled = !state.connected || compacting || stopping || state.resourceRequested;
        composer.syncDelivery();
        elements.input.closest('.pi-composer').dataset.running = String(state.connected && busy);
        elements.sendButton.disabled = !state.connected || compacting;
        elements.compactButton.disabled = !state.connected || busy || state.pendingUi.size > 0;
        elements.autoCompact.disabled = !state.connected || state.shellBusy;
        elements.autoRetry.disabled = !state.connected || state.shellBusy;
        modelPicker.setPending?.(state.modelRefreshOp?.kind === 'selection' ? state.modelRefreshOp.target : null);
        modelPicker.setDisabled(busy || !state.connected || !state.models.length);
        syncModelGuidance();
        elements.thinkingSelect.disabled = busy || !state.connected || state.thinkingLevels.length <= 1;
        modelSpeed.setBlocked(busy || !state.connected || state.pendingUi.size > 0);
        elements.composerStatus.textContent = !state.connected ? translateUi("未打开会话") : state.modelRefreshOp?.kind === 'selection' ? translateUi('正在切换模型，完成后即可调整思考等级。') : state.thinkingChangeOp ? translateUi('正在设置思考等级…') : state.shellBusy ? translateUi("Shell 正在执行，可继续编辑草稿；停止请使用命令卡片") : state.treeBusy ? translateUi("正在切换对话位置，请在历史页查看进度或取消") : state.resourceRequested ? translateUi("正在重新加载原生资源") : stopping ? translateUi("正在停止 / 取回，请等待确认") : compacting ? '' : streaming ? (elements.deliveryMode.value === 'follow_up' ? translateUi("运行中 · 新消息在任务完成后送达") : translateUi("运行中 · 新消息在本轮工具后送达")) : '';
        historyView.sync();
        archive?.sync();
        timeline?.sync();
        workflows.update();
        sideChat.updateParent();
        refreshAgentState();
        syncMobileHeader();
        if (state.recoveryNotice) renderRecoveryNotice();
        autoResizeInput();
    }

    const recoveryNotice = document.createElement('section'); recoveryNotice.className = 'pi-recovery-notice'; recoveryNotice.hidden = true;
    recoveryNotice.setAttribute('role', 'status'); document.querySelector('.pi-composer-wrap').before(recoveryNotice);
    let renderedRecoveryNotice = null, renderedRecoveryState = '';
    function renderRecoveryNotice() {
        const notice = state.recoveryNotice;
        recoveryNotice.hidden = !notice || notice.key !== state.composerSessionKey;
        if (recoveryNotice.hidden) { renderedRecoveryNotice = null; renderedRecoveryState = ''; return; }
        const signature = JSON.stringify([notice.message, Boolean(notice.verifying), state.connected, Boolean(nativeControls.value)]);
        if (renderedRecoveryNotice === notice && renderedRecoveryState === signature) return;
        renderedRecoveryNotice = notice; renderedRecoveryState = signature;
        const title = document.createElement('strong'); title.textContent = translateUi('操作结果待核实');
        const detail = document.createElement('p'); detail.textContent = notice.message;
        const verify = document.createElement('button'); verify.type = 'button'; verify.textContent = translateUi('核对当前状态'); verify.disabled = !state.connected || Boolean(notice.verifying);
        verify.addEventListener('click', async () => {
            if (notice.verifying) return;
            const generation = state.socketGeneration, key = state.composerSessionKey;
            notice.verifying = true; renderRecoveryNotice();
            const reconciled = await reconcileSession();
            notice.verifying = false;
            if (generation !== state.socketGeneration || key !== state.composerSessionKey || state.recoveryNotice !== notice) { renderRecoveryNotice(); return; }
            if (reconciled) { state.recoveryNotice = null; renderRecoveryNotice(); sideChat.showPane('details'); toast(translateUi('已刷新当前状态；请同时核对运行队列与取回内容。'), 'info'); }
            else renderRecoveryNotice();
        });
        const queue = document.createElement('button'); queue.type = 'button'; queue.textContent = translateUi('查看取回内容'); queue.disabled = !nativeControls.value;
        queue.addEventListener('click', () => nativeControls.button.click());
        const dismiss = document.createElement('button'); dismiss.type = 'button'; dismiss.textContent = translateUi('收起提示');
        dismiss.addEventListener('click', () => { state.recoveryNotice = null; renderRecoveryNotice(); });
        recoveryNotice.replaceChildren(title, detail, verify, queue, dismiss);
    }

    async function takeRuntimeQueue(stop = true) {
        if (!state.connected || nativeControls.value?.stopping || state.controlRequested) return;
        if (!nativeControls.enabled) return requestRpc('abort');
        const generation = state.socketGeneration;
        state.controlRequested = true; setStreaming(state.streaming);
        try {
            const value = await requestRpc(stop ? 'stop_and_recover' : 'take_queue', {}, 150000);
            if (generation !== state.socketGeneration) return;
            nativeControls.apply(value);
            await reconcileSession();
            if (generation !== state.socketGeneration) return;
            toast(stop ? translateUi("已停止；取回文字可在运行队列中查看") : translateUi("已取回队列文字，请核对后追加到草稿"), 'success');
        } catch (error) {
            if (generation !== state.socketGeneration) return;
            const message = translateUi("{0}；请核对运行状态和取回列表，未自动重试", error.message);
            state.recoveryNotice = { key: state.composerSessionKey, message };
            renderRecoveryNotice(); toast(message, 'error', 8000);
            await reconcileSession();
        } finally {
            if (generation === state.socketGeneration) { state.controlRequested = false; setStreaming(state.streaming); }
        }
    }

    async function copyTextToClipboard(text) {
        if (!text) throw new Error(translateUi("没有可复制的内容"));
        if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(text);
            return;
        }
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        const copied = document.execCommand('copy');
        textarea.remove();
        if (!copied) throw new Error(translateUi("浏览器拒绝复制"));
    }

    function finishRuntimeExit(wasEphemeral) {
        // End only the runtime connection; the current draft, attachments and
        // persisted transcript remain available when the user reopens it.
        disconnectSocket(true);
        if (wasEphemeral) state.session = null;
        elements.input.disabled = true;
        elements.sendButton.disabled = true;
        elements.compactButton.disabled = true;
        modelPicker.setDisabled(true);
        elements.thinkingSelect.disabled = true;
        elements.currentThreadMenu.disabled = true;
        elements.composerStatus.textContent = translateUi("Pi runtime 已退出");
        setConnection('idle', translateUi("Pi runtime 已退出"));
        setAgentState('idle', translateUi("已退出"), wasEphemeral ? translateUi("临时会话已销毁") : translateUi("重新打开会话可继续"));
        renderSessions();
        updateSessionMeta();
        void refreshActivity();
    }

    async function quitRuntime() {
        if (!state.connected) return toast(translateUi("当前没有运行中的 Pi runtime"), 'error');
        const generation = state.socketGeneration, wasEphemeral = Boolean(state.session?.ephemeral);
        try {
            await requestRpc('quit_session', {}, 30000);
            if (generation !== state.socketGeneration) return false;
            finishRuntimeExit(wasEphemeral);
            toast(wasEphemeral ? translateUi("临时会话已销毁") : translateUi("Pi runtime 已退出，会话记录已保留"), 'success');
            return true;
        } catch (error) {
            if (generation === state.socketGeneration) toast(error.message, 'error');
            return false;
        }
    }

    function clearSubmittedComposer(draft) {
        if (!draft) return;
        const current = draft.key === state.composerSessionKey ? { text: elements.input.value, files: state.attachmentFiles } : state.composerDrafts.get(draft.key);
        if (current?.text === draft.text && current.files.length === draft.files.length && current.files.every((file, index) => file === draft.files[index])) {
            if (draft.key === state.composerSessionKey) { elements.input.value = ''; clearAttachments(); composer.hide(); autoResizeInput(); }
            state.composerDrafts.delete(draft.key);
        }
    }

    async function reloadResources() {
        if (!state.connected || state.shellBusy || state.streaming || state.compacting || state.compactRequested || state.controlRequested || state.resourceRequested || state.pendingUi.size) throw new Error(translateUi("请等待当前任务与确认结束后重新加载资源"));
        const generation = state.socketGeneration;
        state.resourceRequested = true; setStreaming(state.streaming);
        try {
            const data = await requestRpc('reload_resources', {}, 150000);
            if (generation !== state.socketGeneration) return;
            composer.setCommands(data.commands); await reconcileSession();
            if (generation === state.socketGeneration) toast(translateUi("原生资源已重新加载，命令目录已更新"), 'success');
        } finally {
            if (generation === state.socketGeneration) { state.resourceRequested = false; setStreaming(state.streaming); }
        }
    }

    async function executeLocalCommand(name, args, draft) {
        if (name === 'import' || name === 'export') {
            if (!transfer.enabled) throw new Error(translateUi("当前后端尚未启用会话导入与导出"));
            if (args) throw new Error(translateUi("网页 /{0} 不接收文件路径参数，请直接输入 /{1} 后在窗口中选择", name, name));
            if (name === 'export') {
                if (!state.session || state.session.ephemeral) throw new Error(translateUi("请先打开一个已保存的线程再导出"));
                return transfer.openExport(state.session, state.cwd);
            }
            return transfer.openImport(state.cwd);
        }
        if (name === 'tree') {
            if (args) throw new Error(translateUi("请输入 /tree 后在会话树中选择位置"));
            if (!historyView.tree.enabled) throw new Error(translateUi("当前后端尚未启用会话树"));
            return historyView.open('tree');
        }
        if (name === 'templates') {
            window.dispatchEvent(new CustomEvent('workspace:open-settings', { detail: { tab: 'skills' } }));
            $('settings-manage-templates').focus(); return true;
        }
        if (name === 'btw') {
            return sideChat.run(() => sideChat.open({ question: args }));
        }
        if (name === 'copy') { await copyTextToClipboard(state.lastAssistantText); toast(translateUi("已复制最近一条 Agent 回复"), 'success'); return true; }
        if (name === 'compact') return runCompact(args, draft);
        if (name === 'quit') return quitRuntime();
        if (name === 'reload') { await reloadResources(); return true; }
        if (name === 'trust') {
            if (!state.nativeSettings) throw new Error(translateUi("当前后端尚未启用项目信任设置"));
            if (args) throw new Error(translateUi("请在项目信任窗口选择操作"));
            nativeContext.openTrust(state.cwd); return true;
        }
        if (['settings', 'login', 'logout', 'scoped-models'].includes(name)) {
            const tab = ['login', 'logout'].includes(name) ? 'providers' : name === 'scoped-models' && state.nativeSettings ? 'native' : 'models';
            window.dispatchEvent(new CustomEvent('workspace:open-settings', { detail: { tab, ...(name === 'scoped-models' ? { setting: 'enabledModels' } : {}) } })); return true;
        }
        if (name === 'session') { sideChat.showPane('details'); return true; }
        if (name === 'resume') {
            if (innerWidth <= 900) elements.inspector.classList.remove('open');
            elements.sessionPane.classList.add('open'); setSessionSearchOpen(true); return true;
        }
        if (name === 'hotkeys') { toast(translateUi("输入 / 搜索命令、Skill 或模板，@ 搜索项目文件；↑↓ 选择，Tab/Enter 填入，Esc 关闭；加号内可添加附件、延迟发送或创建定时任务，Shift+Enter 换行。"), 'info', 12000); return true; }
        if (!state.connected) throw new Error(translateUi("请先打开会话"));
        if (name === 'fork' || name === 'clone') {
            if (!workflows.enabled) throw new Error(translateUi("当前后端尚未支持会话分叉"));
            if (name === 'fork') await workflows.openList('history'); else await workflows.openClone(); return true;
        }
        if (name === 'new') { await createSession(); return true; }
        if (name === 'name') {
            const value = args || window.prompt(translateUi("会话名称"), getSessionTitle(state.session));
            if (value === null || !value.trim()) return false;
            if (state.session.ephemeral) throw new Error(translateUi("临时会话不保存名称"));
            await apiFetch(`/api/pi/sessions/${encodeURIComponent(state.session.id)}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ cwd: state.cwd, name: value.trim().slice(0, 160) }) });
            if (draft.key === state.composerSessionKey) { state.session.name = value.trim().slice(0, 160); updateSessionMeta(); renderSessions(); }
            return true;
        }
        if (name === 'model' || name === 'thinking') {
            if (state.shellBusy || state.streaming || state.compacting || state.resourceRequested) throw new Error(translateUi("请等待会话空闲后切换模型或思考等级"));
            if (!args) {
                if (name === 'model' && !state.models.length) { syncModelGuidance(); elements.modelSetup.focus(); toast(translateUi("请先接入聊天模型；命令草稿已保留"), 'info'); return false; }
                if (name === 'model') modelPicker.open();
                else {
                    const picker = innerWidth <= 680 ? mobileThinkingPicker : thinkingPicker;
                    if (picker) picker.open();
                    else { elements.thinkingSelect.focus(); try { elements.thinkingSelect.showPicker?.(); } catch {} }
                }
                return true;
            }
            if (name === 'model') {
                const models = state.models.filter(m => `${m.provider}/${m.id}` === args || m.id === args);
                if (models.length !== 1) throw new Error(translateUi("请使用目录中的完整 provider/model，或不带参数打开选择器"));
                await requestRpc('set_model', { provider: models[0].provider, modelId: models[0].id });
                if (draft.generation === state.socketGeneration) {
                    state.modelAuthError = false; state.modelRefreshError = '';
                    const levels = await requestRpc('get_available_thinking_levels');
                    if (draft.generation === state.socketGeneration) { state.thinkingLevels = levels.levels; renderThinkingLevels(); }
                }
            } else {
                if (!state.thinkingLevels.includes(args)) throw new Error(translateUi("该模型不支持此思考等级，请从当前下拉框选择"));
                await requestRpc('set_thinking_level', { level: args });
            }
            if (draft.generation === state.socketGeneration) await reconcileSession(); return true;
        }
        throw new Error(translateUi("此终端命令尚未接入网页，请使用对应终端功能"));
    }

    async function sendMessage() {
        const key = state.composerSessionKey;
        if (state.shellBusy && elements.input.value.trim() !== '/quit') return toast(translateUi("Shell 正在执行，请等待命令结束后发送；/quit 可退出运行实例"), 'info');
        if (nativeControls.value?.stopping || state.controlRequested) return toast(translateUi("正在停止或取回队列，请等待状态确认"), 'info');
        if (state.submittingDrafts.has(key)) return;
        if (state.attachmentReads) return toast(translateUi("附件正在读取，请稍候"), 'info');
        if (state.treeBusy) return toast(translateUi("正在切换对话位置，请等待结果；可在历史页取消导航"), 'info');
        if (state.modelRefreshOp) return toast(translateUi("正在更新模型目录，请稍候；草稿已保留"), 'info');
        if (state.thinkingChangeOp) return toast(translateUi('正在设置思考等级，请稍候；草稿已保留'), 'info');
        if (state.resourceRequested) return toast(translateUi("正在重新加载原生资源，请稍候"), 'info');
        const text = elements.input.value.trim();
        const hasQuotes = state.attachmentFiles.some(file => file.kind === 'quote');
        const shellInput = window.PiShell.parse(elements.input.value);
        if (hasQuotes && (shellInput || /^\/[^\s/]+(?:\s|$)/.test(text))) return toast(translateUi('请先移除引用，再执行命令'), 'info');
        if (shellInput) return sendShell(shellInput);
        const slash = text.match(/^\/([^\s/]+)(?:\s+([\s\S]*))?$/);
        const selectedCommand = slash && state.commands.find(c => c.name === slash[1]);
        if (slash && !selectedCommand) return toast(translateUi("未找到此命令，请输入 / 查看可用命令；刚保存的模板需重新加载资源"), 'info');
        if (selectedCommand?.available === false) return toast(selectedCommand.description, 'info');
        if (selectedCommand && ['web', 'builtin'].includes(selectedCommand.source)) {
            if (state.attachmentFiles.length) return toast(translateUi("此命令不接收上传附件，请先处理附件"), 'info');
            const draft = { key, generation: state.socketGeneration, text: elements.input.value, files: [...state.attachmentFiles] };
            state.composerSubmissionVersion++;
            state.submittingDrafts.add(key); composer.hide(); autoResizeInput();
            try { if (await executeLocalCommand(slash[1], slash[2]?.trim() || '', draft)) clearSubmittedComposer(draft); }
            catch (error) { if (key === state.composerSessionKey) toast(translateUi("{0}；命令草稿已保留", error.message), 'error'); }
            finally { state.submittingDrafts.delete(key); autoResizeInput(); }
            return;
        }
        if (selectedCommand?.source === 'extension' && state.attachmentFiles.length) return toast(translateUi("扩展命令不接收上传附件，请先处理附件"), 'info');
        if (!text && !state.attachmentFiles.length) return;
        if (!state.connected) return toast(translateUi("请先打开会话"), 'error');
        if (state.modelRefreshOp) return toast(translateUi("正在更新模型目录，请稍候；草稿已保留"), 'info');
        if (selectedCommand?.source !== 'extension' && !usableSessionModel()) {
            syncModelGuidance();
            (state.models.length ? elements.modelChoose : elements.modelSetup).focus();
            return toast(state.models.length ? translateUi("请先选择已接入的模型；草稿已保留") : translateUi("请先在服务商与模型设置中完成接入；草稿已保留"), 'info');
        }
        if (state.compacting || state.compactRequested) return toast(translateUi("上下文正在压缩，请等待完成"), 'info');

        try { attachments.validateDraft(elements.input.value, state.attachmentFiles); }
        catch (error) { return toast(error.message, 'error'); }
        if (state.uncertainDrafts.has(key) && !window.confirm(translateUi("上次发送结果不确定。请先核对会话，重复发送可能重复执行任务。确认仍要发送此草稿？"))) return;
        const { message, images } = attachments.payload(selectedCommand ? elements.input.value.trimStart() : elements.input.value, state.attachmentFiles);
        if (images.length && !state.model?.input?.includes('image')) {
            return toast(translateUi("当前模型不支持图片输入，请先切换多模态模型"), 'error', 6500);
        }
        const textAttachments = state.attachmentFiles.filter(file => ['text', 'document'].includes(file.kind));
        const command = selectedCommand?.source === 'extension' ? 'prompt' : state.streaming ? elements.deliveryMode.value : 'prompt';
        const draft = { text: elements.input.value, files: [...state.attachmentFiles] };
        // Dispatch starts a new submission boundary even if its acknowledgement is lost.
        state.composerSubmissionVersion++;
        state.submittingDrafts.add(key);
        autoResizeInput(); workflows.update();
        composer.hide();
        if (command === 'prompt' && !selectedCommand && !state.streaming) transcriptActivity?.sending();
        // Pi can resize images and append notes before the native echo, then externalize
        // their bytes. Use submission feedback until that echo instead of guessing which
        // optimistic image message to replace from its original text or image content.
        const optimistic = selectedCommand || images.length ? null : appendOptimisticUser(hasQuotes || state.attachmentFiles.some(file => file.kind === 'document') ? attachments.payload(text, state.attachmentFiles.filter(file => ['quote', 'document'].includes(file.kind))).message : text || textAttachments.map(file => translateUi("附件：{0}", file.name)).join(', '), images, message);
        try {
            await requestRpc(command, { message, images }, 60000);
            if (key === state.composerSessionKey) transcriptActivity?.accepted();
            if (state.botMode && !selectedCommand && key === state.composerSessionKey) botUi?.ownMessage();
            state.uncertainDrafts.delete(key);
            execution.update();
            const current = key === state.composerSessionKey ? { text: elements.input.value, files: state.attachmentFiles } : state.composerDrafts.get(key);
            if (current?.text === draft.text && current.files.length === draft.files.length && current.files.every((file, index) => file === draft.files[index])) {
                if (key === state.composerSessionKey) { elements.input.value = ''; clearAttachments(); }
                state.composerDrafts.delete(key);
            }
        } catch (error) {
            optimistic?.remove();
            if (key === state.composerSessionKey) transcriptActivity?.cancelSending();
            if (error.errorCode === 'MODEL_AUTH_REQUIRED') { state.modelAuthError = true; syncModelGuidance(); }
            if (error.deliveryUnknown) { state.uncertainDrafts.add(key); execution.update(); }
            const notice = error.deliveryUnknown ? translateUi("发送结果不确定，草稿已保留；请先核对会话，勿直接重复发送") : translateUi("{0}；草稿已保留", error.message);
            if (key === state.composerSessionKey) appendEventNotice('error', notice);
            toast(notice, 'error', 8000);
        } finally {
            state.submittingDrafts.delete(key);
            autoResizeInput(); workflows.update();
        }
    }

    async function sendShell(input) {
        if (!state.userShell) return toast(translateUi("当前后端尚未启用 Shell，命令草稿已保留"), 'info');
        if (!state.connected || state.streaming || state.shellBusy || state.compacting || state.compactRequested || state.pendingUi.size) return toast(translateUi("请等待当前会话空闲后执行 Shell"), 'info');
        if (state.attachmentFiles.length) return toast(translateUi("Shell 命令不接收附件，请先移除或发送附件"), 'info');
        if (!input.command || input.command.length > 32768) return toast(translateUi("请输入非空命令，最多 32768 字符"), 'info');
        const draft = { key: state.composerSessionKey, generation: state.socketGeneration, text: elements.input.value, files: [...state.attachmentFiles] };
        if (state.uncertainDrafts.has(draft.key) && !window.confirm(translateUi("上次提交结果不确定。请先核对原生记录和命令状态；重复执行可能再次修改文件。仍要执行？"))) return;
        state.composerSubmissionVersion++;
        state.submittingDrafts.add(draft.key); autoResizeInput(); composer.hide();
        try {
            const value = await requestRpc('bash', input, 60000);
            state.uncertainDrafts.delete(draft.key);
            execution.update();
            clearSubmittedComposer(draft);
            if (draft.generation === state.socketGeneration) shell.apply(value);
        } catch (error) {
            if (error.deliveryUnknown) { state.uncertainDrafts.add(draft.key); execution.update(); }
            if (draft.generation === state.socketGeneration) {
                toast(translateUi("{0}；草稿已保留{1}", error.message, error.deliveryUnknown ? translateUi("，请先核对命令状态，勿直接重复执行") : ''), 'error', 8000);
                void reconcileSession();
            }
        } finally { state.submittingDrafts.delete(draft.key); autoResizeInput(); workflows.update(); }
    }

    function imageIdentity(images) {
        // RPC decoding can reorder fields or add metadata. Compare image content, not object serialization.
        return JSON.stringify(images.map(image => [image.mimeType, image.data]));
    }

    function appendOptimisticUser(text, images, expectedText) {
        elements.transcript.querySelector('.pi-empty-state')?.remove();
        const content = [];
        if (text) content.push({ type: 'text', text });
        content.push(...images);
        const element = createMessageElement({ role: 'user', content });
        element.classList.add('optimistic');
        element._piExpectedText = expectedText;
        element._piExpectedImages = imageIdentity(images);
        elements.transcript.appendChild(element);
        scrollTranscript();
        return element;
    }

    function scrollTranscript() {
        transcriptScroll.update();
    }

    function isUnstartedComposerSession() {
        const session = state.session;
        return !state.botMode && !state.transcriptBooting && !state.pendingRestore
            && (!session || !session.ephemeral && !session.assistant && !session.profileAuthoring && !session.agentProfile
                && !(session.messageCount > 0) && !(state.stats?.totalMessages > 0))
            && !state.renderedTranscript?.records.some(record => ['user', 'assistant', 'toolResult'].includes(record.role))
            && !elements.transcript.querySelector('.pi-message.user, .pi-message.assistant, .pi-tool-card')
            && !state.submittingDrafts.has(state.composerSessionKey) && !state.uncertainDrafts.has(state.composerSessionKey);
    }

    function syncComposerProject() {
        const button = $('pi-composer-project');
        const available = state.composerProjectChoiceSupported && isUnstartedComposerSession() && (!state.session || transfer.movesEnabled);
        button.hidden = !available;
        button.disabled = state.choosingComposerProject || state.creatingSession || state.attachmentReads > 0 || state.treeBusy
            || state.streaming || state.shellBusy || state.compacting || state.compactRequested || state.resourceRequested
            || state.controlRequested || state.pendingUi.size > 0 || Boolean(state.session && !state.connected)
            || state.attachmentFiles.some(file => file.kind === 'pending-upload');
        const project = state.projects.find(project => project.cwd === state.cwd);
        const label = state.cwd && !state.session?.standalone && !project?.standalone ? getProjectName(state.cwd) : translateUi('选择项目');
        button.querySelector('span').textContent = label;
        button.title = state.cwd && !state.session?.standalone && !project?.standalone ? state.cwd : translateUi('选择项目');
        button.setAttribute('aria-label', translateUi('选择项目，当前：{0}', label));
    }

    function autoResizeInput() {
        syncComposerProject();
        composer.observeEditor();
        elements.input.style.height = 'auto';
        elements.input.style.height = `${Math.min(180, Math.max(26, elements.input.scrollHeight))}px`;
        const submitting = state.submittingDrafts.has(state.composerSessionKey);
        const pending = state.attachmentReads > 0;
        const unconfirmed = state.attachmentFiles.some(file => file.kind === 'pending-upload');
        const shellInput = window.PiShell.parse(elements.input.value);
        shell.sync();
        const hasDraft = Boolean(elements.input.value.trim() || state.attachmentFiles.length || pending);
        const showStop = elements.stopButton.dataset.cancellable === 'true' && !hasDraft;
        elements.stopButton.classList.toggle('hidden', !showStop);
        elements.sendButton.classList.toggle('hidden', showStop);
        voice?.sync();
        realtimeVoice?.sync();
        elements.sendButton.title = shellInput ? translateUi("执行 Shell 命令") : state.streaming ? elements.deliveryMode.value === 'follow_up' ? translateUi("发送后续消息") : translateUi("发送引导消息") : translateUi("发送");
        elements.sendButton.setAttribute('aria-label', elements.sendButton.title);
        elements.sendButton.querySelector('i').className = shellInput ? 'fa-solid fa-terminal' : 'fa-solid fa-arrow-up';
        elements.sendButton.disabled = Boolean(state.modelRefreshOp || state.thinkingChangeOp) || state.treeBusy || !state.connected || (state.shellBusy && elements.input.value.trim() !== '/quit') || (shellInput && (state.streaming || state.pendingUi.size > 0)) || state.resourceRequested || nativeControls.value?.stopping || state.controlRequested || state.compacting || state.compactRequested || pending || unconfirmed || submitting || (!elements.input.value.trim() && !state.attachmentFiles.length);
        elements.attachButton.disabled = !state.connected || submitting;
        for (const button of [documentStorageOpen, documentStorageSettings]) button.disabled = !state.documentStorageSupported || !state.cwd;
        cronAddButton.disabled = !state.connected || !state.session || Boolean(state.session.ephemeral);
        const status = $('pi-attachment-status');
        status.textContent = pending ? translateUi("正在读取附件…") : unconfirmed ? translateUi('附件上传结果待确认；点击该项查询结果，原请求不会重传') : submitting ? (window.PiTranscriptActivity ? '' : translateUi("正在提交消息…")) : state.uncertainDrafts.has(state.composerSessionKey) ? translateUi("上次发送结果不确定，草稿已保留，请先核对会话") : '';
        status.hidden = !status.textContent;
        elements.attachments.setAttribute('aria-busy', String(pending));
    }

    function recoverAttachmentText(text, anchor) {
        if (!text) return;
        const original = elements.input.value;
        const start = original === anchor?.value ? anchor.start ?? original.length : original.length;
        const end = original === anchor?.value ? anchor.end ?? start : start;
        const separator = start && original[start - 1] !== '\n' ? '\n' : '';
        const addition = separator + text;
        const value = original.slice(0, start) + addition + original.slice(end);
        try { attachments.validateDraft(value, state.attachmentFiles, { allowPending: true }); }
        catch {
            const previous = state.attachmentRecoveries.get(state.composerSessionKey);
            state.attachmentRecoveries.set(state.composerSessionKey, [previous, text].filter(Boolean).join('\n'));
            toast(translateUi('回退内容超过草稿限额，已保留在输入框旁，可复制取回'), 'info', 6500);
            return;
        }
        elements.input.value = value;
        elements.input.setSelectionRange(start + addition.length, start + addition.length);
    }

    function handleFiles(fileList, metadata = {}) {
        const files = [...fileList];
        const anchor = metadata.anchor || { value: elements.input.value, start: elements.input.selectionStart, end: elements.input.selectionEnd };
        elements.fileInput.value = '';
        if (!state.connected || state.submittingDrafts.has(state.composerSessionKey)) {
            recoverAttachmentText(attachments.recoveryText({ ...metadata, files }, files), anchor);
            renderAttachments(); autoResizeInput();
            return toast(translateUi(state.connected ? '请等待消息投递完成；文件未上传，文字或名称已保留' : '请先打开会话；文件未上传，文字或名称已保留'), 'info');
        }
        const epoch = state.attachmentEpoch;
        const preparedUpload = documentAttachments.prepareUpload(() => epoch === state.attachmentEpoch);
        state.attachmentReads++;
        autoResizeInput(); workflows.update();
        state.attachmentQueue = state.attachmentQueue.then(async () => {
            const errors = [...(metadata.errors || [])], accepted = [], failed = [];
            for (const file of files) {
                if (epoch !== state.attachmentEpoch) return;
                try {
                    const format = attachments.classify(file);
                    if (state.attachmentFiles.length >= attachments.limits.files) throw new Error(translateUi("一次最多添加 8 个附件"));
                    if (state.attachmentFiles.reduce((sum, item) => sum + (item.size || 0), 0) + file.size > attachments.limits.batchBytes) throw new Error(translateUi('附件总量不能超过 200 MiB'));
                    if (format.kind === 'image' && state.attachmentFiles.filter(item => item.kind === 'image').length >= attachments.limits.images) throw new Error(translateUi("一次最多添加 6 张图片"));
                    if (format.kind === 'document' && format.format !== 'file' && state.attachmentFiles.filter(item => item.kind === 'document' && !['file', 'image'].includes(item.format)).length >= attachments.limits.documents) throw new Error(translateUi('一次最多添加 5 个文档附件'));
                    const item = await attachments.read(file, { ...preparedUpload, preserveImages: documentAttachments.generic });
                    if (epoch !== state.attachmentEpoch) return;
                    preparedUpload.assertCurrent();
                    attachments.validateDraft(elements.input.value, [...state.attachmentFiles, item], { allowPending: true });
                    state.attachmentFiles.push(item); accepted.push(file);
                } catch (error) {
                    if (epoch !== state.attachmentEpoch) return;
                    if (error.uploadUnknown) {
                        state.attachmentFiles.push({ id: attachments.id(), kind: 'pending-upload', name: file.name, size: file.size, source: file, requestId: error.requestId });
                        accepted.push(file); // No name-only fallback for an uncertain upload.
                    } else failed.push(file);
                    errors.push(`${file.name}: ${error.message}`);
                }
                renderAttachments();
            }
            if (epoch !== state.attachmentEpoch) return;
            const recovery = attachments.recoveryText({ ...metadata, files }, failed, accepted);
            recoverAttachmentText(recovery, anchor);
            renderAttachments();
            if (errors.length) toast(attachments.errorSummary(errors) + (recovery ? '\n' + translateUi('已保留文字／路径／文件名；标为未上传的内容不含文件正文') : ''), 'error', 8000);
            return { accepted, failed };
        }).finally(() => {
            if (epoch === state.attachmentEpoch) {
                state.attachmentReads--;
                autoResizeInput(); workflows.update();
            }
        });
        return state.attachmentQueue;
    }

    async function checkAttachmentUpload(file) {
        if (file.checking) return;
        const epoch = state.attachmentEpoch; file.checking = true;
        try {
            const saved = await documentAttachments.status(file.requestId);
            const item = await attachments.read(file.source, { upload: async () => saved, preserveImages: attachments.classify(file.source).kind === 'image' });
            if (epoch !== state.attachmentEpoch || !state.attachmentFiles.includes(file)) return;
            const files = state.attachmentFiles.map(existing => existing === file ? item : existing);
            attachments.validateDraft(elements.input.value, files, { allowPending: true });
            state.attachmentFiles = files;
            toast(translateUi('已确认原件上传成功'), 'success');
        } catch (error) { if (epoch === state.attachmentEpoch) toast(translateUi('上传结果仍待确认：{0}；保留原标识，未重新上传', error.message), 'info', 8000); }
        finally { file.checking = false; if (epoch === state.attachmentEpoch) { renderAttachments(); autoResizeInput(); } }
    }

    function renderAttachments() {
        elements.attachments.classList.toggle('hidden', !state.attachmentFiles.some(file => file.kind !== 'quote'));
        mainQuotes.replaceChildren();
        elements.attachments.innerHTML = state.attachmentFiles.filter(file => file.kind !== 'quote').map(file => `
            <div class="pi-attachment-chip" data-attachment-id="${file.id}">
                <button class="pi-attachment-open" type="button" data-preview-attachment title="${translateUi(file.kind === 'pending-upload' ? '查询上传结果' : '预览附件')}" aria-label="${translateUi("预览 {0}", escapeHtml(file.name))}">${file.kind === 'image' ? `<img src="${file.preview}" alt="">` : `<span class="pi-file-mark"><i class="fa-solid ${file.kind === 'pending-upload' ? 'fa-circle-question' : 'fa-file'}"></i></span>`}</button>
                <span title="${escapeHtml(file.name)}"><strong>${escapeHtml(file.name)}</strong><small>${file.kind === 'pending-upload' ? translateUi('上传结果待确认 · 点击查询') : file.reference ? translateUi('已上传 · 待发送') : translateUi('待随消息发送')}${file.size == null ? '' : ` · ${Math.ceil(file.size / 1024)} KiB`}</small></span>
                <button type="button" data-remove-attachment title="${translateUi("移除附件")}" aria-label="${translateUi("移除附件")}"><i class="fa-solid fa-xmark"></i></button>
            </div>
        `).join('');
        let recovery = $('pi-attachment-recovery');
        if (!recovery) {
            recovery = document.createElement('div'); recovery.id = 'pi-attachment-recovery'; recovery.className = 'pi-attachment-recovery';
            const label = document.createElement('label'); label.textContent = translateUi('未加入草稿的回退内容（文件未上传）');
            const text = document.createElement('textarea'); text.readOnly = true; text.rows = 3; text.setAttribute('aria-label', label.textContent); label.append(text);
            const copy = document.createElement('button'); copy.type = 'button'; copy.textContent = translateUi('复制内容');
            copy.addEventListener('click', () => copyTextToClipboard(text.value).then(() => toast(translateUi('已复制'), 'success')).catch(error => toast(error.message, 'error')));
            const close = document.createElement('button'); close.type = 'button'; close.textContent = translateUi('移除回退内容');
            close.addEventListener('click', () => { state.attachmentRecoveries.delete(state.composerSessionKey); renderAttachments(); });
            recovery.append(label, copy, close); elements.attachments.after(recovery);
        }
        recovery.hidden = !state.attachmentRecoveries.has(state.composerSessionKey);
        recovery.querySelector('textarea').value = state.attachmentRecoveries.get(state.composerSessionKey) || '';
        for (const file of state.attachmentFiles.filter(file => file.kind === 'quote')) {
            mainQuotes.append(window.PiQuotes.card(file, () => {
                state.attachmentFiles = state.attachmentFiles.filter(item => item !== file);
                renderAttachments(); autoResizeInput(); workflows.update();
            }));
        }
    }

    function previewAttachment(file) {
        if (file.kind === 'pending-upload') { void checkAttachmentUpload(file); return; }
        if (file.kind === 'document') { void documentAttachments.download(file.reference, file.uploadSource).catch(error => toast(error.message, 'error')); return; }
        $('pi-attachment-preview-name').textContent = file.name;
        const body = $('pi-attachment-preview-content');
        const original = $('pi-attachment-original');
        body.replaceChildren();
        original.hidden = file.kind !== 'image';
        if (original._piObjectUrl) URL.revokeObjectURL(original._piObjectUrl);
        original.removeAttribute('href');
        original._piObjectUrl = null;
        if (file.kind === 'image') {
            const image = document.createElement('img'); image.src = file.preview; image.alt = file.name;
            body.appendChild(image);
            const bytes = Uint8Array.from(atob(file.data), char => char.charCodeAt(0));
            original._piObjectUrl = URL.createObjectURL(new Blob([bytes], { type: file.mimeType }));
            original.href = original._piObjectUrl;
        } else {
            const text = document.createElement('pre'); text.textContent = file.text; body.appendChild(text);
        }
        $('pi-attachment-preview').showModal();
    }

    function clearAttachments() {
        state.attachmentFiles = [];
        renderAttachments();
    }

    function renderCommandMenu() { composer.complete(); }

    async function changeModel(selection) {
        if (elements.modelSelect.disabled || state.modelRefreshOp || !state.connected) return;
        if (!state.models.some(model => model.provider === selection?.provider && model.id === selection?.id)) return;
        const { provider, id: modelId } = selection;
        const generation = state.socketGeneration;
        const operation = { generation, kind: 'selection', target: selection };
        operation.finished = new Promise(resolve => { operation.finish = resolve; });
        state.modelRefreshOp = operation;
        setStreaming(state.streaming);
        try {
            const model = await requestRpc('set_model', { provider, modelId });
            if (generation !== state.socketGeneration) return;
            state.model = model; state.modelAuthError = false; state.modelRefreshError = '';
            renderModels();
            const [levels, runtime, stats] = await Promise.all([
                requestRpc('get_available_thinking_levels'), requestRpc('get_state'), requestRpc('get_session_stats')
            ]);
            if (generation !== state.socketGeneration) return;
            state.thinkingLevels = levels.levels || ['off'];
            renderThinkingLevels();
            updateRuntimeState(runtime);
            updateStats(stats);
            toast(translateUi("已切换到 {0}", state.model.name || state.model.id), 'success');
        } catch (error) {
            if (generation !== state.socketGeneration) return;
            toast(error.message, 'error');
            renderModels();
        } finally {
            operation.finish();
            if (state.modelRefreshOp === operation) state.modelRefreshOp = null;
            if (generation === state.socketGeneration) {
                setStreaming(state.streaming);
                if (state.modelRefreshPending) queueMicrotask(() => void refreshSessionModels());
            }
        }
    }

    async function changeThinking() {
        if (elements.thinkingSelect.disabled || state.modelRefreshOp || state.thinkingChangeOp || !state.connected) return;
        const level = elements.thinkingSelect.value;
        if (!state.thinkingLevels.includes(level)) return;
        const generation = state.socketGeneration, operation = { generation };
        state.thinkingChangeOp = operation; setStreaming(state.streaming);
        try {
            await requestRpc('set_thinking_level', { level });
            if (generation !== state.socketGeneration) return;
            state.thinkingLevel = level;
            toast(translateUi("思考等级：{0}", [...elements.thinkingSelect.options].find(option => option.value === level)?.textContent || level), 'success');
        } catch (error) {
            if (generation === state.socketGeneration) toast(error.message, 'error');
        } finally {
            if (state.thinkingChangeOp === operation) state.thinkingChangeOp = null;
            if (generation === state.socketGeneration) {
                elements.thinkingSelect.value = state.thinkingLevel;
                syncThinkingSelectSize(); setStreaming(state.streaming);
            }
        }
    }

    async function runCompact(customInstructions = '', draft = null) {
        if (!state.connected || state.shellBusy || state.compacting || state.compactRequested || state.streaming || state.pendingUi.size) {
            toast(translateUi("请等待当前任务完成，或先停止任务再压缩"), 'info');
            return false;
        }
        const generation = state.socketGeneration;
        const previousCompaction = state.compaction;
        state.compactDraft = draft;
        state.compactRequested = true;
        setStreaming(state.streaming);
        try {
            await requestRpc('compact', customInstructions ? { customInstructions } : {}, 11 * 60 * 1000);
            return generation === state.socketGeneration;
        } catch (error) {
            const reported = state.compaction !== previousCompaction && ['error', 'cancelled', 'unchanged'].includes(state.compaction?.status);
            if (generation === state.socketGeneration && state.connected && !reported) {
                toast(/timed out|超时/i.test(error.message) ? translateUi("压缩等待超时，正在重新同步运行状态；后台操作可能仍在继续") : error.message, 'error', 8000);
            }
            return false;
        } finally {
            if (generation === state.socketGeneration) {
                state.compactDraft = null;
                state.compactRequested = false;
                await reconcileSession();
                setStreaming(state.streaming);
            }
        }
    }

    function renderCompactionStatus() {
        const compact = state.compaction;
        const status = compact?.status;
        let text = '';
        const reason = compact?.reason === 'manual' ? translateUi("手动压缩") : compact?.reason === 'overflow' ? translateUi("溢出恢复压缩") : translateUi("自动压缩");
        if (status === 'running') text = translateUi("{0}中", reason);
        else if (status === 'retrying') text = translateUi("{0}：{1} 秒后重试 {2}/{3}", reason, Math.ceil((compact.delayMs || 0) / 1000), compact.attempt, compact.maxAttempts);
        else if (status === 'cancelled') text = translateUi("{0}已取消", reason);
        else if (status === 'unchanged') text = translateUi("暂无新增内容需要压缩");
        else if (status === 'error') text = translateUi("{0}失败：{1}", reason, compact.errorMessage || translateUi("未返回压缩结果"));
        else if (status === 'success') {
            text = translateUi("{0}完成", reason);
            if (Number.isFinite(compact.tokensBefore)) text += translateUi("，压缩前 {0}", formatTokens(compact.tokensBefore));
            if (Number.isFinite(compact.estimatedTokensAfter)) text += translateUi("，压缩后约 {0}", formatTokens(compact.estimatedTokensAfter));
            const change = window.PiSessionUsage.reduction(compact);
            if (change) text += ` · ${change}`;
        }
        if (state.stats?.contextUsage?.tokens === null) text += translateUi("{0}当前用量待下一次回复更新", text ? '。' : '');
        elements.compactionStatus.hidden = !text;
        elements.compactionStatus.dataset.status = status || 'unknown';
        elements.compactionStatus.textContent = text;
    }

    function syncCompactionSetting(enabled) {
        elements.autoCompact.checked = enabled !== false;
        state.autoCompactionEnabled = enabled;
        window.PiSessionUsage.renderThreshold(state.stats, enabled);
    }

    async function toggleAutoCompaction() {
        const generation = state.socketGeneration;
        const enabled = elements.autoCompact.checked;
        elements.autoCompact.disabled = true;
        try {
            await requestRpc('set_auto_compaction', { enabled });
        } catch (error) {
            if (generation === state.socketGeneration) {
                elements.autoCompact.checked = !enabled;
                toast(error.message, 'error');
            }
        } finally {
            if (generation === state.socketGeneration) {
                try {
                    const runtime = await requestRpc('get_state');
                    if (generation === state.socketGeneration) syncCompactionSetting(runtime.autoCompactionEnabled);
                } catch {
                    if (generation === state.socketGeneration) {
                        state.autoCompactionEnabled = null;
                        window.PiSessionUsage.renderThreshold(state.stats, null);
                    }
                }
                if (generation === state.socketGeneration) elements.autoCompact.disabled = !state.connected;
            }
        }
    }

    let directoryPickerController = null, directoryFilterTimer = 0, projectDialogContext = null;
    function openProjectDialog({ composer = false } = {}) {
        if (state.choosingComposerProject || composer && !isUnstartedComposerSession()) return;
        projectDialogContext = composer ? { cwd: state.cwd, sessionId: state.session?.id || null, generation: state.socketGeneration } : null;
        $('pi-directory-select').textContent = translateUi(composer ? '使用此项目' : '打开项目');
        directoryPickerController?.abort(); directoryPickerController = null;
        elements.projectDialog.classList.remove('hidden');
        const start = state.projects.find(project => project.cwd === state.cwd)?.standalone
            ? state.projects.find(project => !project.standalone)?.cwd || state.defaultProject : state.cwd || state.defaultProject;
        state.currentDirectory = null;
        $('pi-directory-select').disabled = true;
        $('pi-directory-filter').value = '';
        elements.projectInput.value = start || '';
        $('pi-project-scope').textContent = state.nativeDirectoryPicker ? translateUi('点击文件夹进入，点击路径中的任意一级返回。') : translateUi('浏览运行 OhMyBuddy 的电脑上的文件夹；点击路径可返回。');
        renderProjects();
        void browseDirectories(start);
        setTimeout(() => { if (!elements.projectDialog.classList.contains('hidden')) (state.nativeDirectoryPicker ? $('pi-native-directory-picker') : elements.projectDialogClose).focus(); }, 0);
    }

    function closeProjectDialog() {
        state.directoryRequest++; clearTimeout(directoryFilterTimer);
        directoryPickerController?.abort(); directoryPickerController = null;
        elements.projectDialog.classList.add('hidden');
        projectDialogContext = null;
    }

    async function applySelectedProject(cwd, navigation = beginConversationNavigation()) {
        const context = projectDialogContext;
        if (!context) return createSessionInProject(cwd, navigation);
        const current = () => projectDialogContext === context && !elements.projectDialog.classList.contains('hidden')
            && isCurrentNavigation(navigation) && state.cwd === context.cwd && (state.session?.id || null) === context.sessionId
            && state.socketGeneration === context.generation && isUnstartedComposerSession();
        if (!current() || state.choosingComposerProject) return;
        if (!context.sessionId) return createSessionInProject(cwd, navigation);
        if (cwd === context.cwd) { closeProjectDialog(); elements.input.focus(); return; }
        state.choosingComposerProject = true; syncComposerProject();
        $('pi-directory-select').disabled = true;
        let submitted = false;
        try {
            const preview = await apiFetch(`/api/pi/sessions/${encodeURIComponent(context.sessionId)}/move?${new URLSearchParams({ cwd: context.cwd, targetCwd: cwd, onlyEmpty: 'true' })}`, { signal: AbortSignal.timeout(120000) });
            if (!current()) return;
            if (!preview.canMove) throw new Error(preview.blockers.join('；'));
            const requestId = 'draft-project-' + Array.from(crypto.getRandomValues(new Uint8Array(16)), value => value.toString(16).padStart(2, '0')).join('');
            submitted = true; closeProjectDialog();
            const result = await apiFetch(`/api/pi/sessions/${encodeURIComponent(context.sessionId)}/move`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ cwd: context.cwd, targetCwd: preview.targetCwd, onlyEmpty: true, expectedRevision: preview.revision, requestId }), signal: AbortSignal.timeout(120000) });
            await sessionMoved(context.cwd, result.session);
            if (isCurrentNavigation(navigation) && window.PiWorkspaceRoute.current().tab === 'chat') await navigateToSession(result.session, navigation);
        } catch (error) {
            toast(submitted ? translateUi('{0}。请先核对项目与会话列表，原请求不会自动重试。', error.message) : error.message, 'error', 7000);
        } finally {
            state.choosingComposerProject = false; syncComposerProject();
            if (projectDialogContext === context) $('pi-directory-select').disabled = !state.currentDirectory;
        }
    }

    async function pickNativeDirectory() {
        if (directoryPickerController || !state.nativeDirectoryPicker) return;
        const controller = new AbortController(), revision = state.directoryRequest, navigation = beginConversationNavigation();
        directoryPickerController = controller;
        const button = $('pi-native-directory-picker'); button.disabled = true; button.setAttribute('aria-busy', 'true');
        try {
            const data = await apiFetch('/api/pi/directories/picker', { method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ path: state.currentDirectory || elements.projectInput.value || state.defaultProject }), signal: controller.signal });
            if (controller.signal.aborted || revision !== state.directoryRequest || !isCurrentNavigation(navigation)
                || elements.projectDialog.classList.contains('hidden') || data.cancelled) return;
            directoryPickerController = null;
            await applySelectedProject(data.cwd, navigation);
        } catch (error) { if (!controller.signal.aborted) toast(error.message, 'error'); }
        finally {
            if (directoryPickerController === controller) directoryPickerController = null;
            if (!directoryPickerController) { button.disabled = false; button.removeAttribute('aria-busy'); }
        }
    }

    async function browseDirectories(directory, keepFilter = false) {
        if (!keepFilter) $('pi-directory-filter').value = '';
        const revision = ++state.directoryRequest, draft = elements.projectInput.value, filter = $('pi-directory-filter').value;
        elements.directoryUp.disabled = true;
        $('pi-directory-select').disabled = true;
        elements.directoryList.setAttribute('aria-busy', 'true');
        try {
            const query = new URLSearchParams({ ...(directory ? { path: directory } : {}), ...(filter ? { q: filter } : {}) });
            const data = await apiFetch(`/api/pi/directories?${query}`);
            if (revision !== state.directoryRequest || elements.projectDialog.classList.contains('hidden')) return;
            state.currentDirectory = data.current;
            state.directoryParent = data.parent;
            if (elements.projectInput.value === draft) elements.projectInput.value = data.current || '';
            const breadcrumbs = data.breadcrumbs || (data.current ? [{ name: data.current, path: data.current }] : []);
            elements.directoryCurrent.innerHTML = `<button type="button" data-browse-path="" title="${translateUi('可选位置')}"><i class="fa-solid fa-computer" aria-hidden="true"></i></button>` + breadcrumbs.map((part, index) => `<i class="fa-solid fa-chevron-right" aria-hidden="true"></i><button type="button" data-browse-path="${escapeHtml(part.path)}" title="${escapeHtml(part.path)}" ${index === breadcrumbs.length - 1 ? 'aria-current="page" disabled' : ''}>${escapeHtml(part.name)}</button>`).join('');
            elements.directoryCurrent.lastElementChild?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
            $('pi-directory-select').disabled = !data.current || elements.projectInput.value.trim() !== data.current;
            elements.directoryUp.disabled = !data.current;
            elements.directoryUp.querySelector('span').textContent = data.parent ? translateUi('上一级') : translateUi('位置');
            elements.directoryUp.title = elements.directoryUp.ariaLabel = data.parent ? translateUi('上级目录') : translateUi('返回可选位置');
            elements.directoryList.innerHTML = (data.directories || []).map(item => `
                <button type="button" data-path="${escapeHtml(item.path)}" title="${escapeHtml(item.name)}"><i class="fa-solid fa-folder" aria-hidden="true"></i><span>${escapeHtml(item.name)}</span><i class="fa-solid fa-chevron-right" aria-hidden="true"></i></button>
            `).join('') || `<div class="pi-list-state">${filter ? translateUi('没有匹配的文件夹') : translateUi('没有子目录')}</div>`;
            if (data.truncated) elements.directoryList.insertAdjacentHTML('beforeend', `<p class="pi-directory-limit">${translateUi('文件夹较多，请输入名称筛选。')}</p>`);
        } catch (error) {
            if (revision !== state.directoryRequest || elements.projectDialog.classList.contains('hidden')) return;
            elements.directoryUp.disabled = !state.currentDirectory;
            toast(error.message, 'error');
        } finally { if (revision === state.directoryRequest) elements.directoryList.removeAttribute('aria-busy'); }
    }

    const threadMenu = new window.PiThreadMenu();

    function historyWorkflowItems() {
        if (!workflows.enabled) return [];
        return [
            ...workflows.forkable() ? [{ label: translateUi("从历史问题分叉"), icon: 'fa-code-branch', disabled: !workflows.usable(), run: () => workflows.run(() => workflows.openList('history')) }] : [],
            { label: translateUi("恢复旧版本"), icon: 'fa-clock-rotate-left', disabled: workflows.busy(), run: () => workflows.run(() => workflows.openList('versions')) }
        ];
    }
    $('pi-history-more').addEventListener('click', event => {
        const items = historyWorkflowItems();
        const { session, cwd } = state;
        if (transfer.enabled && session && !session.ephemeral) items.push({ label: translateUi('导出记录'), icon: 'fa-download',
            divider: items.length > 0, run: () => transfer.openExport(session, cwd) });
        threadMenu.open(event.currentTarget, items);
        threadMenu.element.setAttribute('aria-label', translateUi("历史操作"));
    });
    // A menu cannot retain actions for a different thread or a hidden inspector pane.
    new MutationObserver(() => {
        const anchor = threadMenu.anchor;
        if (anchor && (!anchor.getClientRects().length || anchor.disabled)) threadMenu.close(false);
    }).observe($('chat-tab'), { attributes: true, subtree: true, attributeFilter: ['hidden', 'class', 'disabled'] });

    function showThreadMenu(target, point, current = false) {
        const row = target.closest('[data-session-id]');
        const group = target.closest('[data-project-cwd]');
        const cwd = current ? state.cwd : row?.dataset.cwd || group?.dataset.projectCwd;
        if (!cwd) return;
        const anchor = current ? target : row?.querySelector('[data-action="menu"]') || group?.querySelector('[data-project-action="menu"]');
        const command = (label, icon, run, options = {}) => ({ label, icon, ...options,
            run: () => Promise.resolve().then(run).catch(error => toast(error.message, 'error')) });
        const copy = async value => { await copyTextToClipboard(value); toast(translateUi('已复制'), 'success'); };
        const folder = command(revealButton.ariaLabel, 'fa-folder-open', () => revealFolder(cwd), { divider: true });
        const more = children => ({ label: translateUi('更多操作'), icon: 'fa-ellipsis', children });
        let items;
        if (row || current) {
            const session = current ? state.session : state.session?.ephemeral && state.session.id === row.dataset.sessionId ? state.session
                : (state.projectSessions.get(cwd) || []).find(item => item.id === row.dataset.sessionId);
            if (!session) return;
            const archived = state.archivedSessions.has(activityKey(cwd, session.id));
            const moreItems = [
                ...(titleEditor?.enabled && !session.ephemeral ? [command(translateUi('重新生成标题'), 'fa-wand-magic-sparkles', () => titleEditor.open(session, cwd))] : []),
                ...(current && !historyView.enabled ? historyWorkflowItems() : []),
                ...(!historyView.enabled && transfer.enabled && !session.ephemeral ? [command(translateUi('导出记录'), 'fa-download', () => transfer.openExport(session, cwd))] : []),
                ...(workflows.buddyTopicForks && session.botWindow ? [command(translateUi('在伙伴中打开'), 'fa-comment', () => {
                    window.PiWorkspaceRoute.navigate('bot', { profileId: session.botWindow.profileId, windowId: session.botWindow.windowId });
                })] : []),
                ...(workflows.buddyTopicForks && session.buddyForkCandidate ? [command(translateUi('收录为伙伴话题…'), 'fa-comment-medical', async () => {
                    if (!await navigateToSession(session)) return;
                    await workflows.openAdopt();
                }, { disabled: session.ephemeral })] : []),
                ...(state.manualUnread && !session.ephemeral ? [command(translateUi('标记为未读'), 'fa-envelope', () => markThreadUnread(session, cwd),
                    { disabled: state.unreadRequests.has(activityKey(cwd, session.id)) })] : []),
                command(translateUi('复制线程名称'), 'fa-font', () => copy(getSessionTitle(session)), { divider: true }),
                command(translateUi('复制会话 ID'), 'fa-fingerprint', () => copy(session.id)),
                ...(state.nativeReveal ? [command(translateUi('复制工作目录路径'), 'fa-copy', () => copy(cwd))] : []),
                ...(state.documentStorageSupported && !session.ephemeral && state.connected && cwd === state.cwd && session.id === state.session?.id
                    ? [command(translateUi('退出运行实例'), 'fa-right-from-bracket', () => {
                        if (cwd !== state.cwd || session.id !== state.session?.id || !state.connected) throw new Error(translateUi('运行实例已变化'));
                        if ((state.streaming || state.compacting || state.shellBusy || state.controlRequested || state.controlsStopping)
                            && !window.confirm(translateUi('退出运行实例会中断当前任务，已发生的外部操作不会撤销。仍要退出吗？'))) return;
                        return quitRuntime();
                    }, { disabled: state.attachmentReads > 0 || state.submittingDrafts.has(state.composerSessionKey) || state.pendingUi.size > 0
                        || Boolean(nativeControls.value?.drafts?.length) || Boolean(nativeControls.value?.subagents?.background?.active)
                        || Boolean(nativeControls.value && !nativeControls.value.durable && (nativeControls.value.recoveries.length
                            || nativeControls.value.queue.steering.length || nativeControls.value.queue.followUp.length)) })] : []),
            ];
            items = [
                ...(!session.ephemeral ? [command(translateUi('重命名'), 'fa-pen', () => renameCurrent(session, cwd))] : []),
                ...(workflows.enabled && !session.ephemeral ? [command(translateUi('复制为新线程'), 'fa-code-branch', async () => {
                    if (await navigateToSession(session)) await workflows.openClone();
                })] : []),
                ...(!session.ephemeral && !session.agentProfile && transfer.movesEnabled
                    ? [command(translateUi('移动到项目…'), 'fa-folder-open', () => transfer.openMove(session, cwd))] : []),
                state.nativeReveal ? folder : command(translateUi('复制工作目录路径'), 'fa-copy', () => copy(cwd), { divider: true }),
                more(moreItems),
                ...(state.archiveEnabled && !session.ephemeral ? [command(archived ? translateUi('恢复线程') : translateUi('归档线程'),
                    'fa-box-archive', () => setArchive(cwd, session, !archived),
                    { divider: true, disabled: state.archiveRequests.has(activityKey(cwd, session.id)) })] : []),
                ...(!session.ephemeral ? [command(translateUi('删除线程'), 'fa-trash', () => deleteOneSession(session, cwd), { divider: !state.archiveEnabled, danger: true })] : [])
            ];
        } else {
            const archived = state.archivedProjects.has(cwd);
            const removable = !state.visibilityRequests.has(cwd) && !(state.projectSessions.get(cwd)?.length
                ?? state.projects.find(project => project.cwd === cwd)?.sessionCount ?? 0) && !(state.cwd === cwd && state.session);
            items = [
                { label: translateUi('新聊天'), icon: 'fa-plus', children: [
                    command(translateUi('普通聊天'), 'fa-comment', () => createSessionInProject(cwd)),
                    ...(state.agentProfilesEnabled && window.PiIdentityThread ? [command(translateUi('使用身份新建…'), 'fa-user-pen', () => createIdentitySession(cwd))] : []),
                    command(translateUi('临时会话（不保存）'), 'fa-bolt', () => createEphemeralSession(cwd))
                ] },
                command(state.pinnedProjects.includes(cwd) ? translateUi("取消置顶") : translateUi("置顶项目"), 'fa-thumbtack', () => toggleProjectPin(cwd), { disabled: state.pinRequests.has(cwd) }),
                ...(state.nativeReveal ? [folder] : []),
                command(translateUi('复制项目路径'), 'fa-copy', () => copy(cwd), { divider: !state.nativeReveal }),
                { ...more([
                    command(translateUi('刷新线程'), 'fa-rotate', () => loadSessions(cwd)),
                    ...(transfer.enabled ? [command(translateUi('导入会话…'), 'fa-file-import', () => transfer.openImport(cwd))] : []),
                    ...(removable ? [command(translateUi('从列表移除'), 'fa-folder-minus', () => removeEmptyProject(cwd), { divider: true })] : [])
                ]), divider: true },
                ...(state.archiveEnabled ? [command(archived ? translateUi('恢复项目') : translateUi('归档项目'),
                    'fa-box-archive', () => setArchive(cwd, null, !archived), { disabled: state.archiveRequests.has(activityKey(cwd, '')) })] : []),
            ];
        }
        threadMenu.open(anchor, items, point);
    }

    const archiveSearchLabel = document.createElement('label');
    archiveSearchLabel.className = 'pi-archive-search';
    archiveSearchLabel.hidden = true;
    const archiveSearchInput = document.createElement('input');
    archiveSearchInput.type = 'checkbox';
    archiveSearchInput.id = 'pi-include-archived';
    archiveSearchLabel.append(archiveSearchInput, document.createTextNode(translateUi('包含已归档')));
    elements.sessionFilters.after(archiveSearchLabel);
    archiveSearchInput.addEventListener('change', () => {
        state.includeArchived = archiveSearchInput.checked;
        renderSessions();
        void handleSessionSearch().catch(error => toast(error.message, 'error'));
    });
    elements.sessionList.addEventListener('click', event => {
        const summary = event.target.closest('summary');
        const details = summary?.parentElement;
        if (!details?.matches('details[data-archive-kind]')) return;
        const opening = !details.open;
        if (details.dataset.archiveKind === 'projects') state.archiveProjectsOpen = opening;
        else if (details.dataset.archiveKind === 'tasks') state.archiveTasksOpen = opening;
        else if (opening) state.archiveThreadsOpen.add(details.dataset.cwd);
        else state.archiveThreadsOpen.delete(details.dataset.cwd);
    });

    elements.sessionFilters.addEventListener('click', event => {
        const filter = event.target.closest('[data-filter]')?.dataset.filter;
        if (!['all', 'work'].includes(filter) || filter === state.sessionFilter) return;
        state.recentSortSnapshot = new Map(filter === 'work'
            ? [...state.recentlyOpened].map(([key, opened]) => [key, { opened }]) : []);
        state.sessionFilter = filter;
        elements.sessionFilters.querySelectorAll('button').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.filter === filter)));
        renderSessions();
        void loadFilteredProjects();
    });
    elements.sessionList.addEventListener('contextmenu', event => {
        if (!event.target.closest('[data-project-cwd], [data-session-id]') || event.target.closest('input, textarea, [contenteditable]') || window.getSelection()?.toString()) return;
        event.preventDefault();
        showThreadMenu(event.target, { x: event.clientX, y: event.clientY });
    });
    elements.sessionList.addEventListener('keydown', event => {
        if (event.key === 'ContextMenu' || event.key === 'F10' && event.shiftKey) {
            if (!event.target.closest('[data-project-cwd], [data-session-id]')) return;
            event.preventDefault();
            showThreadMenu(event.target);
        }
    });
    $('pi-review-pending-ui').addEventListener('click', openPendingRequest);
    $('pi-request-later').addEventListener('click', closeRequestDialog);
    elements.requestDialog.addEventListener('cancel', event => { event.preventDefault(); closeRequestDialog(); });
    elements.requestCancel.addEventListener('click', () => respondToPending(true));
    elements.requestForm.addEventListener('submit', event => { event.preventDefault(); respondToPending(false); });
    new MutationObserver(() => {
        if (isViewingSession()) void acknowledgeRenderedReply();
    }).observe(elements.sessionPane, { attributes: true, attributeFilter: ['class'] });
    new MutationObserver(() => {
        if (isViewingSession()) {
            void acknowledgeRenderedReply();
        } else { closeRequestDialog(); threadMenu.close(false); }
    }).observe($('chat-tab'), { attributes: true, attributeFilter: ['class'] });

    new MutationObserver(() => { if (isViewingSession()) void acknowledgeRenderedReply(); })
        .observe(elements.inspector, { attributes: true, attributeFilter: ['class'] });
    // Buddy permits file previews and side chat; workbench-only panes close again
    // (its phone scrim follows the open class, so a hidden pane must not stay open).
    const closeBotInspector = () => {
        if (state.botMode && elements.inspector.classList.contains('open') && !elements.inspector.classList.contains('show-changes') && !elements.inspector.classList.contains('show-side')) elements.inspector.classList.remove('open');
    };
    new MutationObserver(closeBotInspector).observe(elements.inspector, { attributes: true, attributeFilter: ['class'] });
    $('pi-import-session').addEventListener('click', () => { closeProjectDialog(); transfer.openImport(state.cwd); });
    $('pi-composer-project').addEventListener('click', () => openProjectDialog({ composer: true }));
    $('pi-native-directory-picker').addEventListener('click', () => void pickNativeDirectory());
    $('pi-directory-select').addEventListener('click', () => {
        if (state.currentDirectory) void applySelectedProject(state.currentDirectory).catch(error => toast(error.message, 'error'));
    });
    elements.projectInput.addEventListener('input', () => {
        $('pi-directory-select').disabled = !state.currentDirectory || elements.projectInput.value.trim() !== state.currentDirectory;
    });
    $('pi-directory-filter').addEventListener('input', () => {
        clearTimeout(directoryFilterTimer);
        const revision = ++state.directoryRequest, directory = state.currentDirectory;
        directoryFilterTimer = setTimeout(() => { if (revision === state.directoryRequest && !elements.projectDialog.classList.contains('hidden')) void browseDirectories(directory, true); }, 160);
    });
    elements.directoryCurrent.addEventListener('click', event => {
        const button = event.target.closest('[data-browse-path]');
        if (button && !button.disabled) void browseDirectories(button.dataset.browsePath || null);
    });
    elements.projectButton.addEventListener('click', openProjectDialog);
    elements.projectDialogClose.addEventListener('click', closeProjectDialog);
    elements.projectDialog.addEventListener('click', event => {
        if (event.target === elements.projectDialog) closeProjectDialog();
    });
    elements.projectForm.addEventListener('submit', async event => {
        event.preventDefault();
        const cwd = elements.projectInput.value.trim();
        if (!cwd) return;
        try {
            await browseDirectories(cwd);
        } catch (error) {
            toast(error.message, 'error');
        }
    });
    elements.showHiddenProjects.addEventListener('change', renderProjects);
    elements.projectList.addEventListener('click', event => {
        const button = event.target.closest('[data-cwd]');
        if (button) selectProject(button.dataset.cwd).catch(error => toast(error.message, 'error'));
    });
    elements.directoryList.addEventListener('click', event => {
        const button = event.target.closest('[data-path]');
        if (!button) return;
        elements.projectInput.value = button.dataset.path;
        browseDirectories(button.dataset.path);
    });
    elements.directoryUp.addEventListener('click', () => {
        if (state.currentDirectory) {
            elements.projectInput.value = state.directoryParent || '';
            browseDirectories(state.directoryParent);
        }
    });
    elements.tokenForm.addEventListener('submit', event => {
        if (window.WorkspaceAccess?.supported) return;
        event.preventDefault();
        state.token = elements.tokenInput.value.trim();
        sessionStorage.setItem('pi.web.token', state.token);
        bootstrap();
    });
    elements.newSession.addEventListener('click', () => void createSession());
    $('pi-profile-authoring-return').addEventListener('click', () => {
        const session = state.session;
        if (!session?.profileAuthoring || session.ephemeral) return;
        window.dispatchEvent(new CustomEvent('workspace:open-settings', { detail: { tab: 'profiles',
            profileId: session.profileAuthoring.profileId, authoringSession: { cwd: session.cwd || state.cwd, id: session.id } } }));
    });
    window.addEventListener('workspace:agent-profiles-changed', () => {
        void apiFetch('/api/pi/profiles').then(data => {
            if (Array.isArray(data?.profiles)) { state.profileInventory = data.profiles; syncActualIdentity(); }
        }).catch(() => {});
    });
    function switchConversationMode(botMode) {
        if (state.composerSessionKey) state.composerDrafts.set(state.composerSessionKey, { text: elements.input.value, files: state.attachmentFiles });
        state.composerSessionKey = null;
        elements.input.value = '';
        state.attachmentFiles = [];
        renderAttachments();
        disconnectSocket(true);
        state.session = null;
        // Tear down the old connection first, but render the destination's empty state.
        state.botMode = botMode;
        clearSessionView();
        setConnection('idle', translateUi('选择会话开始工作'));
    }

    window.addEventListener('workspace:tabchanged', event => {
        const { tab, params } = event.detail;
        const routeKey = location.hash || '#/chat';
        if (routeKey !== state.routeKey) {
            state.routeKey = routeKey; state.navigationEpoch++;
            realtimeVoice?.closeDialog();
        }
        if (tab !== 'chat' && tab !== 'assistant' && tab !== 'bot') return;
        if (tab === 'assistant') { void leaveAssistantPage(params); return; }
        const wasBot = state.botMode;
        if (tab === 'bot' && !wasBot) state.botReturnCwd = state.cwd;
        if (wasBot !== (tab === 'bot')) switchConversationMode(tab === 'bot');
        syncReveal();
        $('chat-tab').classList.toggle('pi-bot-mode', state.botMode);
        if (state.botMode && !wasBot) elements.inspector.classList.remove('open');
        if (state.botMode) {
            if (accessBootstrapped && botUi?.wants(params)) void botUi.activate(params);
            return;
        }
        if (wasBot) { botUi?.deactivate(); botHistory?.reset(); state.bot = null; }
        syncActualIdentity();
        syncMobileHeader();
        renderSessions();
        // Back from a Bot: return to the Pi Agent project that was open before.
        if (wasBot && accessBootstrapped && !params.get('cwd') && state.botReturnCwd && state.botReturnCwd !== state.cwd) {
            void selectProject(state.botReturnCwd, { restoreSession: true, passive: true }).catch(error => toast(error.message, 'error'));
        }
        // The startup replay runs before bootstrap(), which restores the session itself;
        // opening here as well would race it and touch controllers not created yet.
        if (accessBootstrapped && params.get('cwd') && params.get('sessionId') && (state.session?.id !== params.get('sessionId') || state.cwd !== params.get('cwd'))) {
            const navigation = beginConversationNavigation();
            void (async () => {
                const resolved = transfer.movesEnabled ? await apiFetch('/api/pi/sessions/' + encodeURIComponent(params.get('sessionId')) + '/resolve?cwd=' + encodeURIComponent(params.get('cwd'))) : null;
                if (!isCurrentNavigation(navigation)) return;
                const cwd = resolved?.session.cwd || params.get('cwd');
                if (!await selectProject(cwd, { navigation }) || !isCurrentNavigation(navigation, cwd)) return;
                const rows = await loadSessions(cwd), session = resolved?.session || rows.find(item => item.id === params.get('sessionId'));
                if (isCurrentNavigation(navigation, cwd) && session) await openSession(session, navigation);
            })().catch(error => toast(error.message, 'error'));
        }
    });
    // Bot greeting chips speak through the normal composer path, never over a draft.
    // A refused or failed send keeps the text in the composer (sendMessage keeps drafts), so the
    // user can send it again; an existing draft or attachment is never replaced.
    const botDraft = () => Boolean(elements.input.value.trim() || state.attachmentFiles.length);
    const botSay = text => {
        if (botDraft()) { toast(translateUi("输入框里还有草稿，先发送或清空它"), 'info'); return false; }
        elements.input.value = text; autoResizeInput(); void sendMessage();
        return true;
    };
    botUi = window.PiBot?.create({ api: apiFetch, toast, open: openBotWindow, say: botSay, pane: $('pi-bot-pane'), header: $('pi-bot-header'), input: elements.input,
        draft: botDraft, openSource: async origin => {
            const bot = botUi.bot(), source = bot?.windows.find(item => item.id === origin.windowId);
            if (!source || source.archivedAt || source.trashedAt) { toast(translateUi('来源聊天不可用，请先在话题列表中核对或恢复'), 'info'); return; }
            if (source.sessionId === origin.sessionId) {
                botUi.sourceEntry = origin; botUi.go(bot.id, source.id);
            } else {
                const cwd = state.cwd;
                await window.PiChatNavigation.openSession({ cwd, sessionId: origin.sessionId });
                if (state.cwd === cwd && state.session?.id === origin.sessionId && origin.entryId) historyView.show(origin.entryId, 'body');
            }
        }, focusComposer: () => { if (!elements.input.disabled) elements.input.focus({ preventScroll: true }); },
        sideChat: options => sideChat.run(() => sideChat.open(options)),
        sideAvailable: () => sideChat.enabled && state.connected,
        focusAttention: key => {
            if (!state.botMode || !state.connected || !isViewingSession() || key !== botMotionKey()) return;
            if (state.pendingUi.size) openPendingRequest();
            else {
                const panel = document.getElementById('pi-subagent-runs');
                if (panel && !panel.hidden) { panel.open = true; panel.scrollIntoView({ block: 'nearest' }); panel.querySelector('summary')?.focus(); }
            }
        },
        onChange: kind => {
            // A new name or face shows in the open conversation's replies at once.
            if (kind === 'identity' && state.botMode && elements.transcript.querySelector(':scope > .pi-bot-empty')) renderEmptySession();
            if (kind === 'identity' && state.botMode) elements.transcript.querySelectorAll('.pi-message.assistant > header').forEach(signBotReply);
            if (kind === 'empty' && state.botMode) { disconnectSocket(true); state.session = null; clearSessionView(); }
        } });
    if (botUi?.closure) document.querySelector('.pi-composer-wrap > .pi-composer')?.before(botUi.closure.element);
    window.addEventListener('workspace:agent-profiles-changed', () => { void botUi?.refresh(); });
    const route = window.PiWorkspaceRoute?.current();
    if (route?.tab === 'assistant' || route?.tab === 'chat' || route?.tab === 'bot') window.dispatchEvent(new CustomEvent('workspace:tabchanged', { detail: route }));
    window.PiChatNavigation = Object.freeze({
        async openSession({ cwd, sessionId, draft }) {
            if (!cwd || !sessionId) throw new Error(translateUi('会话地址无效'));
            if (window.PiWorkspaceRoute.navigate('chat') === false) throw new Error(translateUi('导航已改变；会话未打开'));
            const navigation = beginConversationNavigation();
            if (transfer.movesEnabled) {
                const resolved = await apiFetch('/api/pi/sessions/' + encodeURIComponent(sessionId) + '/resolve?cwd=' + encodeURIComponent(cwd));
                if (!isCurrentNavigation(navigation)) throw new Error(translateUi('导航已改变；会话未打开'));
                cwd = resolved.session.cwd;
            }
            if (!await selectProject(cwd, { navigation }) || !isCurrentNavigation(navigation, cwd)) throw new Error(translateUi('导航已改变；会话未打开'));
            const rows = await loadSessions(cwd);
            if (!isCurrentNavigation(navigation, cwd) || window.PiWorkspaceRoute.current().tab !== 'chat') throw new Error(translateUi('导航已改变；会话未打开'));
            const target = rows.find(item => item.id === sessionId);
            if (!target) throw new Error(translateUi('会话已不存在'));
            if (!await openSession(target, navigation) || !isCurrentNavigation(navigation, cwd) || window.PiWorkspaceRoute.current().tab !== 'chat'
                || state.composerSessionKey !== JSON.stringify([cwd, sessionId]) || !state.connected) throw new Error(translateUi('导航已改变；会话未打开'));
            if (draft != null) {
                if (typeof draft !== 'string' || elements.input.value || state.attachmentFiles.length || state.attachmentReads) throw new Error(translateUi('会话已有草稿或附件；未覆盖原内容'));
                elements.input.value = draft; elements.input.dispatchEvent(new Event('input', { bubbles: true }));
            }
            return target;
        }
    });
    elements.refreshSessions.addEventListener('click', () => Promise.all([loadProjects(), loadSessions(), refreshActivity()]).catch(error => toast(error.message, 'error')));
    setInterval(() => void refreshActivity(), 3000);
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            closeRequestDialog();
            threadMenu.close(false);
            state.activityFresh = false;
            renderActivityBadges();
        } else {
            void refreshActivity();
            void acknowledgeRenderedReply();
        }
    });
    elements.sessionSearchToggle.addEventListener('click', () => setSessionSearchOpen(elements.sessionSearchField.hidden));
    elements.sessionSearch.addEventListener('keydown', event => {
        if (event.key !== 'Escape' || event.isComposing) return;
        event.preventDefault();
        event.stopPropagation();
        setSessionSearchOpen(false);
    });
    elements.sessionSearch.addEventListener('input', () => handleSessionSearch().catch(error => toast(error.message, 'error')));
    elements.sessionList.addEventListener('click', event => {
        const sectionToggle = event.target.closest('[data-section-toggle]');
        if (sectionToggle && !sectionToggle.disabled) {
            const kind = sectionToggle.dataset.sectionToggle;
            const section = sectionToggle.closest('[data-sidebar-section]');
            const content = document.getElementById(sectionToggle.getAttribute('aria-controls'));
            if (!section || !content || content.parentElement !== section) return;
            const collapsed = !state.collapsedWorkSections.has(kind);
            if (collapsed) state.collapsedWorkSections.add(kind);
            else state.collapsedWorkSections.delete(kind);
            persistWorkSections();

            // Keep the heading and its focused button mounted as the rows change visibility.
            section.classList.toggle('is-collapsed', collapsed);
            content.hidden = collapsed;
            const label = kind === 'tasks' ? translateUi('任务') : translateUi('项目');
            const action = translateUi(collapsed ? '展开{0}' : '折叠{0}', label);
            for (const toggle of section.querySelectorAll('[data-section-toggle]')) {
                toggle.setAttribute('aria-expanded', String(!collapsed));
                toggle.setAttribute('aria-label', action);
                if (toggle.classList.contains('pi-section-collapse')) {
                    toggle.title = action;
                    const icon = toggle.querySelector('i');
                    icon.classList.toggle('fa-chevron-right', collapsed);
                    icon.classList.toggle('fa-chevron-down', !collapsed);
                }
            }
            return;
        }
        const moreTasks = event.target.closest('[data-task-more]');
        if (moreTasks) {
            const archived = moreTasks.dataset.taskMore === 'archived';
            const before = moreTasks.parentElement.querySelectorAll(':scope > .pi-session-item').length;
            if (archived) state.archivedTaskVisibleLimit += TASK_BATCH_SIZE;
            else state.taskVisibleLimit += TASK_BATCH_SIZE;
            renderSessions();
            const container = archived ? elements.sessionList.querySelector('[data-archive-kind="tasks"]') : $('pi-work-tasks-content');
            const next = container?.querySelector(`[data-task-more="${archived ? 'archived' : 'active'}"]`);
            const rows = container?.querySelectorAll(':scope > .pi-session-item');
            (next || rows?.[Math.min(before, rows.length - 1)]?.querySelector('.pi-session-main'))?.focus({ preventScroll: true });
            return;
        }
        if (event.target.closest('[data-project-open]')) { openProjectDialog(); return; }
        if (event.target.closest('[data-standalone-create]')) { void createStandaloneSession(); return; }
        const recentToggle = event.target.closest('[data-work-action="toggle-recent"]');
        if (recentToggle) {
            state.recentSessionsExpanded = !state.recentSessionsExpanded;
            renderActivityBadges();
            recentToggle.focus({ preventScroll: true });
            if (!state.recentSessionsExpanded) recentToggle.scrollIntoView({ block: 'nearest' });
            return;
        }
        const projectControl = event.target.closest('[data-project-action]');
        if (projectControl) {
            const group = projectControl.closest('[data-project-cwd]');
            const cwd = group?.dataset.projectCwd;
            if (!cwd) return;
            const projectAction = projectControl.dataset.projectAction;
            if (projectAction === 'menu') {
                showThreadMenu(projectControl);
            } else if (projectAction === 'pin') {
                void toggleProjectPin(cwd);
            } else if (projectAction === 'toggle') {
                toggleProject(cwd);
            } else if (projectAction === 'more-threads') {
                state.expandedThreadLists.add(cwd);
                renderSessions();
            } else if (projectAction === 'less-threads') {
                state.expandedThreadLists.delete(cwd);
                renderSessions();
            } else if (projectAction === 'select') {
                selectProject(cwd).catch(error => toast(error.message, 'error'));
            } else if (projectAction === 'new') {
                createSessionInProject(cwd).catch(error => toast(error.message, 'error'));
            }
            return;
        }

        const item = event.target.closest('[data-session-id]');
        if (!item) return;
        const cwd = item.dataset.cwd;
        const action = event.target.closest('[data-action]')?.dataset.action;
        if (action === 'menu') { showThreadMenu(item); return; }
        (async () => {
            const navigation = beginConversationNavigation();
            if (!await selectProject(cwd, { navigation }) || !isCurrentNavigation(navigation, cwd)) return;
            const session = state.session?.ephemeral && state.session.id === item.dataset.sessionId
                ? state.session
                : (state.projectSessions.get(cwd) || state.sessions).find(candidate => candidate.id === item.dataset.sessionId);
            if (!session) return;
            if (action === 'rename') await renameCurrent(session, cwd);
            else if (action === 'delete') await deleteOneSession(session, cwd);
            else await openSession(session, navigation);
        })().catch(error => toast(error.message, 'error'));
    });
    elements.modelRefresh.addEventListener('click', () => void refreshSessionModels());
    elements.modelSetup.addEventListener('click', () => window.dispatchEvent(new CustomEvent('workspace:open-settings', { detail: { tab: 'providers' } })));
    elements.modelChoose.addEventListener('click', () => modelPicker.open());
    window.addEventListener('workspace:models-changed', () => {
        if (!state.modelCatalogSupported) return;
        state.modelRefreshPending = true;
        if ($('workspace-settings-dialog').classList.contains('hidden')) void refreshSessionModels();
    });
    window.addEventListener('workspace:settings-closed', () => { if (state.modelRefreshPending) void refreshSessionModels(); });
    // U2.4: a learned skill needs a session reload; the chat card dispatches and this reloads resources.
    window.addEventListener('chat:reload-resources', event => {
        const sessionId = event.detail?.sessionId;
        if (sessionId && state.session?.id && sessionId !== state.session.id) return;
        reloadResources().catch(error => toast(error.message, 'error'));
    });
    elements.thinkingSelect.addEventListener('change', changeThinking);
    window.addEventListener('resize', syncThinkingSelectSize);
    document.fonts.ready.then(syncThinkingSelectSize);
    elements.deliveryMode.addEventListener('change', () => { composer.closeActions(true); setStreaming(state.streaming); });
    elements.sendButton.addEventListener('click', sendMessage);
    elements.stopButton.addEventListener('click', () => takeRuntimeQueue(true).catch(error => toast(error.message, 'error')));
    elements.input.addEventListener('input', () => {
        autoResizeInput();
        renderCommandMenu();
    });
    elements.input.addEventListener('keydown', event => {
        if (composer.handleKey(event)) return;
        if (event.key === 'Enter' && !event.shiftKey && !event.isComposing && event.keyCode !== 229) {
            event.preventDefault();
            sendMessage();
        }
    });
    elements.fileInput.accept = attachments.accept;
    elements.attachButton.addEventListener('click', () => elements.fileInput.click());
    elements.fileInput.addEventListener('change', () => handleFiles(elements.fileInput.files));
    attachments.bindTransfers({ zone: document.querySelector('.pi-composer-wrap'), input: elements.input, onFiles: handleFiles, onError: message => toast(message, 'error') });
    for (const type of ['dragover', 'drop']) document.addEventListener(type, event => {
        if (!$('chat-tab').classList.contains('active') || !attachments.hasFiles(event.dataTransfer) || event.defaultPrevented) return;
        event.preventDefault();
        if (type === 'drop') toast(translateUi("请将文件拖入消息输入区域"), 'info');
    });
    $('pi-attachment-preview-close').addEventListener('click', () => $('pi-attachment-preview').close());
    $('pi-attachment-preview').addEventListener('close', () => {
        const original = $('pi-attachment-original');
        if (original._piObjectUrl) URL.revokeObjectURL(original._piObjectUrl);
        original._piObjectUrl = null; original.removeAttribute('href');
        $('pi-attachment-preview-content').replaceChildren();
    });
    elements.attachments.addEventListener('click', event => {
        const chip = event.target.closest('[data-attachment-id]');
        if (!chip || !event.target.closest('button')) return;
        const file = state.attachmentFiles.find(item => item.id === chip.dataset.attachmentId);
        if (event.target.closest('[data-preview-attachment]')) { if (file) previewAttachment(file); return; }
        state.attachmentFiles = state.attachmentFiles.filter(file => file.id !== chip.dataset.attachmentId);
        renderAttachments();
        autoResizeInput();
    });
    elements.autoCompact.addEventListener('change', toggleAutoCompaction);
    elements.autoRetry.addEventListener('change', () => requestRpc('set_auto_retry', { enabled: elements.autoRetry.checked }).catch(error => toast(error.message, 'error')));
    elements.compactButton.addEventListener('click', () => void runCompact());
    elements.currentThreadMenu.addEventListener('click', event => showThreadMenu(event.currentTarget, undefined, true));
    elements.toggleInspector.addEventListener('click', () => {
        if (elements.inspector.classList.contains('open') && $('pi-details-tab').getAttribute('aria-selected') === 'true') elements.inspector.classList.remove('open');
        else sideChat.showPane('details');
    });
    elements.closeInspector.addEventListener('click', () => elements.inspector.classList.remove('open'));
    elements.contextButton.addEventListener('click', () => {
        if (elements.inspector.classList.contains('open') && $('pi-details-tab').getAttribute('aria-selected') === 'true') elements.inspector.classList.remove('open');
        else sideChat.showPane('details');
    });
    elements.toggleSessions.addEventListener('click', () => {
        if (innerWidth <= 900) elements.inspector.classList.remove('open');
        elements.sessionPane.classList.toggle('open');
    });
    async function copyFromTranscript(event) {
        const messageCopy = event.target.closest('.pi-message-copy');
        if (messageCopy) {
            try {
                await copyTextToClipboard(messageCopy._piCopyText);
                messageCopy.innerHTML = '<i class="fa-solid fa-check"></i>';
                setTimeout(() => { messageCopy.innerHTML = '<i class="fa-regular fa-copy"></i>'; }, 1200);
            } catch (error) {
                toast(error.message, 'error');
            }
            return;
        }

        const button = event.target.closest('.pi-code-copy');
        if (!button) return;
        const code = button.parentElement.querySelector('code')?.textContent || '';
        try {
            await copyTextToClipboard(code);
            button.innerHTML = '<i class="fa-solid fa-check"></i>';
            setTimeout(() => { button.innerHTML = '<i class="fa-regular fa-copy"></i>'; }, 1200);
        } catch (error) {
            toast(error.message, 'error');
        }
    }
    elements.transcript.addEventListener('click', copyFromTranscript);
    $('pi-transcript-archive')?.addEventListener('click', copyFromTranscript);

    const extensionAssistant = window.PiExtensionAssistant.create({
        toast,
        context: () => ({ cwd: state.cwd, defaultProject: state.defaultProject,
            profileId: state.botMode ? state.bot?.profileId : state.session?.assistant?.ownerProfileId || state.session?.profileAuthoring?.profileId || null }),
        async start({ cwd, profileId, scope, language, draft, canNavigate }) {
            if (state.attachmentReads || state.submittingDrafts.has(state.composerSessionKey)) throw new Error(translateUi("请等待附件读取或消息投递完成"));
            const navigation = beginConversationNavigation();
            const originCwd = state.cwd, originId = state.session?.id, generation = state.socketGeneration;
            const session = await apiFetch('/api/pi/extension-assistant/sessions', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ cwd, profileId, scope, language,
                    returnSessionId: state.session && !state.session.ephemeral ? originId : null,
                    returnCwd: state.session && !state.session.ephemeral ? originCwd : undefined })
            });
            // Preserve the new draft even if the user navigated while creation was in flight.
            state.composerDrafts.set(JSON.stringify([session.cwd, session.id]), { text: draft, files: [] });
            const rows = state.projectSessions.get(session.cwd) || [];
            if (!rows.some(row => row.id === session.id)) rows.unshift(session);
            invalidateSessionList(session.cwd);
            state.projectSessions.set(session.cwd, rows);
            if (state.cwd === session.cwd) state.sessions = rows;
            rememberProject(session.cwd); renderProjects(); renderSessions();
            if (!canNavigate() || !isCurrentNavigation(navigation, originCwd) || state.session?.id !== originId || generation !== state.socketGeneration) {
                toast(translateUi('扩展助手会话已创建，可从会话列表打开。'), 'info'); return false;
            }
            if (state.botMode) {
                await window.PiChatNavigation.openSession({ cwd: session.cwd, sessionId: session.id });
                return true;
            }
            if (!await selectProject(session.cwd, { navigation }) || !isCurrentNavigation(navigation, session.cwd) || !canNavigate()) return false;
            return openSession(session, navigation);
        },
        async returnTo() {
            const botWindow = state.session?.assistant?.returnBotWindow;
            if (botWindow) {
                if (state.attachmentReads || state.submittingDrafts.has(state.composerSessionKey)) throw new Error(translateUi("请等待附件读取或消息投递完成"));
                window.PiWorkspaceRoute.navigate('bot', botWindow);
                return;
            }
            const id = state.session?.assistant?.returnSessionId, sourceCwd = state.cwd,
                cwd = state.session?.assistant?.returnCwd || state.cwd, generation = state.socketGeneration;
            if (!id) return;
            if (state.attachmentReads || state.submittingDrafts.has(state.composerSessionKey)) throw new Error(translateUi("请等待附件读取或消息投递完成"));
            const navigation = beginConversationNavigation();
            const rows = await loadSessions(cwd);
            if (!isCurrentNavigation(navigation, sourceCwd) || generation !== state.socketGeneration) return;
            const original = rows.find(row => row.id === id);
            if (!original) throw new Error(translateUi('原会话已不存在，请从会话列表选择其他会话。'));
            if (!await selectProject(cwd, { navigation }) || !isCurrentNavigation(navigation, cwd)) return;
            await openSession(original, navigation);
        }
    });
    window.PiNativeRuntime = {
        currentSession: () => state.connected && state.session && !state.session.ephemeral && shell.value?.runtimeId
            ? { id: state.session.id, runtimeId: shell.value.runtimeId, cwd: state.cwd } : null,
        context: () => ({ cwd: state.cwd, sessionId: state.session?.id, generation: state.socketGeneration, connected: state.connected, supported: state.nativeResources,
            systemPrompts: state.systemPrompts, busy: state.treeBusy || state.shellBusy || state.streaming || state.compacting || state.compactRequested || state.controlRequested || state.resourceRequested || state.pendingUi.size > 0 }),
        systemPrompt: async () => {
            if (!state.systemPrompts || !state.connected) throw new Error(translateUi("请先打开支持系统提示词查看的会话"));
            const generation = state.socketGeneration;
            const result = await requestRpc('get_system_prompt');
            if (generation !== state.socketGeneration) throw new Error(translateUi("线程已切换，请重新读取资源"));
            return result;
        },
        resources: async () => {
            if (!state.nativeResources || !state.connected) throw new Error(translateUi("当前会话不支持资源查看"));
            const generation = state.socketGeneration;
            const result = await requestRpc('get_native_resources');
            if (generation !== state.socketGeneration) throw new Error(translateUi("线程已切换，请重新读取资源"));
            return result;
        },
        reload: reloadResources
    };
    const nativeContext = window.PiNativeContext.create({
        apiFetch,
        context: () => ({ cwd: state.cwd, sessionId: state.session?.id, generation: state.socketGeneration, connected: state.connected,
            supported: state.nativeResources, trustSupported: state.nativeSettings, reloadSupported: state.composerTools, configurationSupported: state.runtimeConfiguration,
            busy: state.treeBusy || state.shellBusy || state.streaming || state.compacting || state.compactRequested || state.controlRequested || state.resourceRequested || state.pendingUi.size > 0 || state.attachmentReads > 0 || state.submittingDrafts.has(state.composerSessionKey) }),
        resources: () => window.PiNativeRuntime.resources(), reload: reloadResources,
        configuration: () => requestRpc('get_runtime_configuration'),
        onConfiguration: value => window.PiAgentProfilesUI?.setLoadedProfile(value.agentProfile,
            JSON.stringify([state.cwd, state.session?.id, state.socketGeneration]), state.session, state.connected),
        restart: async value => {
            const generation = state.socketGeneration; state.resourceRequested = true; setStreaming(state.streaming);
            try { await requestRpc('restart_runtime', { runtimeId: value.runtimeId, expectedRevision: value.revision, confirmed: true }); }
            finally { if (generation === state.socketGeneration) { state.resourceRequested = false; setStreaming(state.streaming); } }
        }
    });
    window.addEventListener('workspace:access-locked', () => {
        state.token = ''; sideChat.disposeAll(); disconnectSocket(true); setConnection('idle', translateUi("请登录 OhMyBuddy"));
    });
    window.addEventListener('workspace:access-ready', () => {
        state.token = '';
        if (!accessBootstrapped) void bootstrap();
        else if (state.session && !state.session.ephemeral && !state.connected) scheduleReconnect(0);
    });
    window.addEventListener('beforeunload', () => { sideChat.disposeAll(); disconnectSocket(true); });
    // Deliberate same-tab reloads (switching the interface language) keep unsent text drafts and
    // report what a reload would lose. Attachments, temporary sessions and side chats are not kept.
    const RELOAD_DRAFTS_KEY = 'pi.web.reloadDrafts';
    function composerDraftEntries() {
        const entries = new Map(state.composerDrafts);
        if (state.composerSessionKey) entries.set(state.composerSessionKey, { text: elements.input.value, files: state.attachmentFiles });
        const ephemeral = state.session?.ephemeral ? state.composerSessionKey : null;
        return [...entries].filter(([key, draft]) => key !== ephemeral && (draft?.text?.trim() || draft?.files?.length));
    }
    window.PiWorkbenchReload = Object.freeze({
        assess() {
            const drafts = composerDraftEntries(), blockers = [];
            const withFiles = drafts.filter(([, draft]) => draft.files?.length).length;
            if (withFiles) blockers.push(translateUi('{0} 个未发送草稿中的附件', withFiles));
            if (state.attachmentReads) blockers.push(translateUi('正在读取的附件'));
            if (realtimeVoice?.isCallActive()) blockers.push(translateUi('正在进行的实时语音通话'));
            if (state.submittingDrafts.size) blockers.push(translateUi('正在发送的消息'));
            if (state.session?.ephemeral) blockers.push(translateUi('当前临时会话（刷新后结束）'));
            const sides = sideChat.liveCount?.() || 0;
            if (sides) blockers.push(translateUi('{0} 个侧聊（刷新后结束）', sides));
            return { blockers, restorable: drafts.filter(([, draft]) => draft.text?.trim()).length };
        },
        prepare() {
            const drafts = composerDraftEntries().filter(([, draft]) => draft.text?.trim()).slice(0, 50)
                .map(([key, draft]) => [key, draft.text, state.uncertainDrafts.has(key) || state.submittingDrafts.has(key)]);
            try { sessionStorage.setItem(RELOAD_DRAFTS_KEY, JSON.stringify({ at: Date.now(), drafts })); } catch { return 0; }
            return drafts.length;
        }
    });
    try {
        const saved = JSON.parse(sessionStorage.getItem(RELOAD_DRAFTS_KEY) || 'null');
        sessionStorage.removeItem(RELOAD_DRAFTS_KEY);
        const age = Date.now() - saved?.at;
        if (saved && age >= 0 && age < 120000 && Array.isArray(saved.drafts)) {
            for (const entry of saved.drafts.slice(0, 50)) {
                if (!Array.isArray(entry)) continue;
                const [key, text, uncertain] = entry;
                if (typeof key !== 'string' || typeof text !== 'string' || state.composerDrafts.has(key)) continue;
                state.composerDrafts.set(key, { text, files: [] });
                if (uncertain === true) state.uncertainDrafts.add(key);
            }
        }
    } catch { /* A missing or unreadable stash only means nothing to restore. */ }
    syncMobileHeader();
    bootstrap();
});
