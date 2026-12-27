# OhMyBuddy 内置能力包

当前 Pi 版本取自根 `package.json`。源码随应用交付 pi-subagents 0.91.0 和 pi-hermes-memory 0.14.2，由 OhMyBuddy 验证后统一更新。源码候选不代表已部署或公开发布；正式归档的依赖与验收见其版本说明，旧归档不改写。

## 安装与配置

在当前源码或包含内置组件的新归档目录运行 `node scripts/install.cjs`（仅生产依赖可加 `--omit=dev`），即可安装锁定依赖、准备 esbuild、校验上游文件、构建档案记忆 bundle，并检查当前 Node 的 SQLite FTS5/trigram 支持。两个上游包已经在归档的 `vendor/` 中，不再单独安装到 Pi 身份目录。vendor 不作为 npm workspace 安装：执行所需依赖由应用根 lockfile 锁定，不安装上游开发依赖及旧 Pi 副本。安装失败会明确返回非零退出码，不能当作组件已就绪。此前已发布且没有该脚本的归档仍按其原安装说明使用 `npm ci`。

Hermes 存储使用 Node 内置的 `node:sqlite`，要求 Node 22.19.0 或更高。OhMyBuddy 自己的档案只读查询和旧库预处理继续使用 `better-sqlite3@13.0.3` 随 npm 包提供的原生二进制。在 Windows、macOS 和 Linux 的受支持目标上优先使用这些文件。普通 `npm ci` 的生命周期推断可能忽略该包的 `gypfile:false`，无谓调用 node-gyp；统一安装入口使用 `npm ci --ignore-scripts` 后显式准备所需组件，因此不会为已有可用二进制的 Windows 安装要求 Visual Studio C++。不修改第三方文件。切换 Node 或平台后重新安装依赖，不复制其他平台的 `node_modules`。

手动使用 `npm ci --ignore-scripts` 后，需依次运行：

```sh
npm rebuild esbuild --foreground-scripts
node scripts/install-bundled-capabilities.cjs
```

没有可用 SQLite 二进制的目标会在就绪检查时明确失败；若要自行支持该目标，需准备 Python 与该平台的 C/C++ 工具链，并执行上游的 `npm --prefix node_modules/better-sqlite3 run build-release`，再重新运行内置组件准备。应用更新和 Pi 受管更新也执行上述组件准备，再进行隔离探测。旧 `PI_SKIP_DEFAULT_CAPABILITIES` 和身份中的安装尝试记录不控制内置组件；`PI_OFFLINE` 不代替 npm 的依赖准备。

- 新会话默认提供子 Agent。全局模型和角色覆盖沿用 `settings.json` 的 `subagents` 字段。扩展页的资源过滤保存在 `pivaneBuiltins.subagents`。安装和保存设置不启动子任务。
- 0.91 使用 `subagent` 启动，`subagent_agents` 查询角色，`subagent_status` 查询任务和待答问题，`subagent_steer` 引导，`subagent_resume` 继续，`subagent_stop` 停止或中断，`subagent_wait` 等待，`subagent_reply` 回复，`subagent_workflow` 运行或校验工作流。工作流脚本被禁用时不注册对应工具。预约、工作树等低频操作通过 `tool_search` 查找，无搜索工具时新会话直接提供可用操作。首轮已启用 Codemode 时，部分工具由脚本调用。
- 旧会话仅恢复已记录的选择。已选的 `bg_wait` 和 `subagent_supervisor` 可分别对应新版等待和回复工具。只有 `subagents_enable` 的旧会话不会自动取得委派权限，需要使用完整工具集时请新开会话。明确撤销、白名单、隐藏工具和 `noTools: all` 仍有效。重载、分支导航和待答通知不会自动恢复已撤销的工具。
- 自定义提示词应去掉对旧 `pi-subagents` 技能及 `subagents_enable` 的依赖，按上面的工具名称更新旧 `subagent(action=…)` 调用和工具清单。旧参数会被拒绝，历史记录原样保留。内置 `council-mode` 技能仍可使用。
- 档案记忆默认使用当前应用目录的 `server/profile-memory/upstream-bundle.mjs`。仍需在相应助手身份启用记忆或学习技能；后台学习模型和开关沿用原规则。无身份和临时会话不会因此获得记忆工具。
- Packages 中的内置子 Agent 显示 OhMyBuddy 与版本，不提供独立更新或移除。内置包的安装、更新、移除 API 请求返回管理说明。升级整个 OhMyBuddy 才会切换组件版本。

浏览器助手复用根 lockfile 锁定的官方 `@playwright/mcp`，通过 `pi.registerMcpServer` 接入 Pi 原生 MCP，不新增页面执行器或 MCP 协议代理。控制库随应用交付，浏览器程序按需准备；各持久对话使用独立资料。启用、登录和运行方式见[浏览器助手](BROWSER.md)。

## 旧安装兼容

原有 npm、Git 和可识别的本地同名包声明及文件保留，CLI 继续使用自己的安装。OhMyBuddy 在加载前将子 Agent 来源映射到内置版本，并保留资源过滤和全局／受信项目优先级；旧上游记忆默认扩展不加载。子 Agent 的后台与前台子会话也使用这套资源选择规则。父会话和子任务都不会因为两个来源同时存在而重复执行旧包工厂。

原来的 `ohmybuddy-profiles/runtime.json` 不重写。可用的内置记忆 bundle 优先；没有可用内置 bundle 时，仅尝试与当前版本校验值相符且带完整性检查线程文件的独立 bundle。数据继续位于原 Pi 身份的 `ohmybuddy-profiles/data/`，原生 JSONL 仍是会话事实来源。旧的独立安装目录可以保留作回退，本次安装不删除它。

已打开的 worker 继续运行原先代码；在任务完成后重开运行实例，才能核对新版本。恢复旧应用版本前，核对记忆数据库兼容性；不能用代码回退替代数据备份与迁移验证。

## 上游与适配边界

`vendor/manifest.json` 记录官方 npm 发布包 URL、版本、SHA256、许可证以及逐文件 SHA256。子 Agent 官方发布包为编译后的 JavaScript、声明、文档和资源；当前 0.91.0 包不含 source map，记忆包含 TypeScript 源码。目录内容保持发布包原样。`scripts/vendor-files.cjs` 校验字节和普通文件身份，发行和受管源码快照均使用同一清单；不会递归收集 vendor 下的依赖、缓存或用户文件。

`server/pi-bundled-capabilities.js` 是 OhMyBuddy 的接入清单；`pi-bundled-resources.js` 在内存中生成受管资源视图；`pi-managed-runtime.mjs` 使用 Pi 的公开 SDK 与原生 RPC，保留 Supervisor 的唯一 worker 和原生身份。资源重载复用同一个原生 ResourceLoader 及其缓存清理生命周期。RPC 的会话和工具接口使用公开 SDK；代理与 HTTP 空闲超时初始化复用当前 Pi 的 `dist/core/http-dispatcher.js`，这一 CLI 初始化接口也需随 Pi 升级复核。

子会话适配通过上游 child-session factory 和精确 import 映射接入已连接的 Pi 原生 MCP 目录，保留信任、资源过滤和嵌套权限 gate；上游拥有任务生命周期与存储。内部接口绑定已审查的 Pi 版本（`server/pi-reviewed-host.js`）和 pi-subagents 0.91.0，升级须重新复核，不修改上游文件。已选择的原生 MCP 工具由上游工厂等待连接就绪并核对 active／direct 状态，工厂释放时取消等待并清理子会话；OhMyBuddy 提供经过授权过滤的工厂与 Codemode 媒体限制。实现入口见[模块导航](development/MODULES.md)，授权与兼容见[原生 MCP](MCP.md)。

记忆适配继续只导出选定的存储、检索和工具组件，禁止调用上游默认 factory；生成的 bundle 及同目录下的 `db-integrity-worker.mjs` 均须匹配已审查 SHA256，所有上游许可证随包保留。0.9.10 首次打开档案 `sessions.db` 时为 `memories` 追加召回计数列（只增不删）；OhMyBuddy 的 `memory_search` 在主线程只读，索引线程按实际返回的结果异步记录召回次数，其他接入取舍见[记忆适配](PROFILE_MEMORY.md#upstream-0142-adaptation)。

0.91.0 按父会话关闭子任务。父会话关闭时会等待已开始绑定扩展的子任务完成清理。新版等待工具的名称固定为 `subagent_wait`。受管 worker 将 `session-sharing` 加入上游配置的禁用项，直接启动与恢复均由上游检查，身份中的原始配置保持原值。切换前应在旧版完成仍需继续的任务，0.82.1 的旧运行缺少新版恢复所需的可信启动记录。

## 维护更新

1. 下载精确的官方发布包，核对来源与完整性；在独立目录导入原始文件，更新逐文件清单，保留许可证。
2. 审查上游差异、Pi 协议、child-session factory 接口和数据库结构；只在 OhMyBuddy 适配层调整。
3. 更新接入清单、锁定依赖与 bundle 校验值，验证干净安装、旧声明过滤、资源重载、前后台子任务、记忆读写／检索／隔离及数据恢复。
4. 完成 Node、语法、文档、生产依赖审计、打包和相关桌面／手机回归，从准确归档执行独立安装；目标平台范围单独记录。
5. 随 OhMyBuddy 发布，保留上一版本及数据备份。未来包可加入接入清单，但需明确采用原生包加载还是组件适配，不自动加载所有 vendor 内容。
