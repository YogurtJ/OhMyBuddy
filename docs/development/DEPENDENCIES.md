# 依赖与上游适配

## 版本来源

应用版本和默认 Pi 依赖取自 package.json，与 package-lock 根版本及锁定条目一致。Pi Coding Agent、pi-ai、pi-agent-core、pi-tui、pi-codemode、pi-mcp、pi-telemetry、pi-schema 成组使用精确版本；当前绑定不依赖已退役的 pi-server、pi-protocol 或 Chord。历史归档只按其明确声明的受限布局验证。不要在另一份通用文档长期重复一组“当前版本”；发布说明记录当时的版本，运行状态报告实际加载的版本。

历史受管 Pi 更新可能与发布包原配不同；当前绑定版拒绝独立切换 Pi，必须随应用与适配层验证。源码工作区、运行 release 和下载归档分别核对，不能通过一个版本字符串推断所有文件一致。普通安装使用锁定依赖；详细升级和失败语义见 [版本与更新](../UPDATES.md)。

当前源码候选绑定 Pi 1.12.0。该版本修复了 Shell 超时计时和 semver 版本范围解析问题，并在 Radius 设备码事件中增加可选的 `verificationUriComplete`。OhMyBuddy 复用了原生 Shell 修复和公开模型运行时，但仍由自己的设置服务负责登录句柄、同源链接筛选、生命周期占用和凭据写入等待。Pi 1.12 的模型目录变化不迁移历史选择，也不触发静默模型替换。

## 适配边界

依赖调整放在 OhMyBuddy 的 CLI/RPC/SDK 适配层，不修改 node_modules，也不维护 Pi 源码补丁。升级前阅读目标版本的原生文档和类型，核对实际公开 API；开发环境中导入成功不等于运行协议兼容。

| 边界 | 需要验证的行为 |
|---|---|
| 进程与 RPC | 启动就绪、严格 LF、响应关联、未知/迟到私有结果、正常退出 |
| 会话格式 | 原生 header、完整树/分支、system transcript、压缩、标签和导入导出 |
| 模型与认证 | ModelRuntime 生命周期、模型目录、思考等级、原生凭据保存与失败状态 |
| 设置与资源 | SettingsManager 持久化、ProjectTrustStore、资源发现与显式重载 |
| 扩展与工具 | 会话身份保护、受管命令、tool_call/result、agent_settled、工具与确认语义 |
| 平台组件 | 描述符后端、二进制与 manifest、实际目标系统 |

第三方 Pi Packages 有独立的适配范围。可选包不变成应用必需依赖，安装/更新也不自动启动子任务；扩大版本范围应有实际验证。插件配置投影不冒充插件运行时的完整能力发现。

## 原生安装安全依赖

较早 Pi npm 包含独立 shrinkwrap；1.0.2 已移除它。两种布局均不能只靠根 override 或外层 audit 证明真实运行解析已修复。根直接依赖与 lock 保留审查过的 brace-expansion／undici 固定版本，`install-bundled-capabilities.cjs` 在所有受管安装入口先核实这些声明和真实目录，只移除明确识别的旧嵌套副本，再定位实际 nested／hoisted consumer，按 Node 查找顺序核对解析并扫描已知漏洞残留；consumer 缺失或解析不符失败关闭。未知版本、符号链接或布局失败关闭，不修改上游实现字节。隔离记忆 recipe 调用同一入口并更新 lock hash。

OhMyBuddy 使用未打包的 Pi SDK／RPC 入口。1.16.0 的 Pi 1.7.0 从官方 npm 归档重新封装，保留官方未打包的 CLI、RPC、SDK 与许可证，并移除包含旧版 `cross-spawn` 的 `dist/bundle`。`node scripts/repack-pi.cjs INPUT.tgz OUTPUT.tgz` 校验官方输入完整性与重封装字节。主安装和隔离记忆安装都从锁文件安装随包归档，并固定修复后的 `cross-spawn`、`minimatch` 和 `ws`。锁定 Pi 升级时检查上游 bundle，再决定是否移除重封装步骤。

## 浏览器分发包

第三方预构建文件可能内嵌与根依赖不同的版本，根安装图审计不能证明这些字节已修复。Mermaid使用官方模块入口，经`scripts/mermaid-build/`完整锁和`build-mermaid.cjs`生成本地单文件；构建核对实际版本与唯一DOMPurify输入，保留许可证注释，不修改上游实现。构建图与主安装图分别审计，源文件、输出哈希、iframe引用和统一分发清单共同更新；方法与边界见[Mermaid指南](../MERMAID.md)。

## Pi 原生接入约束

版本审查包含 `agent_settled.aborted`、原生耗时字段、工具模式/默认修饰语、`disabledBuiltinExtensions`、MCP 取消与关停，以及 Codemode 的 `getPromptGuidelines()`、图片结构化输出/私有临时文件和模型注册表隔离。自定义流必须返回原生 `AssistantMessageEventStream`，不伪造已移除导出；原生 provider 与自定义扩展分别核对。Azure provider 标识改为 `azure`，API 标识 `azure-openai-responses` 与环境变量保持；真实旧配置须另行有界迁移审查，不改写会话正文或凭据，也不凭全局无引用推断全部项目/历史兼容。

Pi 1.3 审查新增：默认工具从 transcript 恢复与显式选择的优先级、Kimi Coding Chat Completions 及官方地址 `/v1`、最终工具参数 `argumentsError`、Responses 的 `providerThinkingLevel` 和模型范围歧义诊断。原生 JSONL 管理格式不迁移；字段往返、跨模型上下文和工具权限通过 SDK/RPC 验证。`pi-reviewed-host.js` 保存显式审查版本，主题门禁与独立记忆 recipe 复用它，并核对 package/lock。更改该常量仍须审查适配边界，不自动兼容任意版本。

Pi 1.4 审查新增：Codemode FIFO 准入、按调用读取的容量覆盖、等待期限和迟到启动保护；恢复尝试与工具结果成对省略并保留原生 JSONL；压缩的分段自定义重点、先前 checkpoint 和模型输出预算；原生扩展默认工具与显式选择优先级。MCP 迁移只在解析时去除首个 UTF-8 BOM，私有备份保持原始字节。双向会话读取须在独立 fixture 上核对完整树、custom entries 和原文件不变，不通过正文替换实现兼容。

Pi 1.5 审查新增：`before_agent_start` 的显式 `systemPromptOptions.selectedTools` 优先于活动工具；定时工具清理须同时更新两者，以便与后续扩展组合，同时保持其余工具选择与原生检查点。工具参数统一使用原生 pi-schema 校验与转换；TypeBox 和普通 MCP JSON Schema 均保留，权限钩子与执行接收同一份规范化参数，原生 toolCall 参数不被修改。TypeBox 的 Refine、codec 与自定义 Format 不参与工具参数验证，不在适配层另造校验器。主锁、独立记忆锁和安装校验包含 pi-schema；pi-subagents 与记忆包保持各自原版本。

图片兼容包装后的 stream 通过 `pi-runtime-stream.mjs` 重新登记同一 ModelRuntime 的身份，使压缩与分支摘要继续由 runtime 解析 OAuth，不将存储的订阅令牌作为显式 API key 传回。所用 `dist/core/agent-session.js` 的 markRuntimeStreamFunction 是内部导出，不是根 SDK 公共接口；入口核对包身份、审查版本和函数存在性，升级须复核。合成 OAuth 回归同时覆盖图片包装后的压缩和分支摘要。费用保留 `cost.totalFromProvider`，实报总额含零值不重算／重复乘倍率；MCP 注册方式由原生验证器决定，接口字段见 [API](../API.md)。

模型高级 compat 控件直接投影 `@earendil-works/pi-ai/providers/compat-schema` 公开的 `CompatSchemasByApi[api]`，只开放布尔和字面量选项；复杂对象保留在原生配置，删除覆盖保留未知或其他 API 字段。

Pi 1.5.2 审查新增：MCP 命名 `createMcpToolName`／`mcpNamespace` 改从 `@earendil-works/pi-mcp` 公共入口读取，配置仍用 Coding Agent 的完整验证器以保留 exposure、provider auth 和项目覆盖约束。主锁直接声明所用 pi-mcp，独立记忆锁及 recipe 哈希一起更新。主／侧／子 SDK 会话未保存 `cacheWarming` 时继续采用 `streaming`，显式全局 `off`／`idle` 沿用原生调度、经济性判断、取消及 `usage/cache_warm` 记录；没有第二套缓存计时器。状态通过当前 SessionManager 弱绑定按需读取，不把等待保温计时当成整轮忙碌。Pi 的 Anthropic message threads 与上下文变化／过期后的完整请求回退保持原生，保温请求不续接线程。新 compat 布尔／枚举字段仍从公开 schema 投影。BigInt／Undefined 改由原生 schema 转换，非有限 number 拒绝；权限与执行仍接收同一份规范化参数。

受管 RPC 关闭优先发送 stdin EOF，最多等待 60 秒；强制终止只在实际退出后以 `RPC_SHUTDOWN_FORCED` 拒绝，不报告清理成功。运行宿主与侧聊 await 原生 runtime.dispose；子会话关闭及主服务设置 ModelRuntime 等待公开 `settleCredentialWrites()`。设置服务用弱引用跟踪 runtime，并在停机前拒绝新的创建、等待已受理创建及凭据写入，不保留第二份凭据。合成用例覆盖旋转 OAuth、EOF 清理、强制退出、threads 回退、缓存取消和费用补录；不代表真实服务商或其他系统实机验收。

Pi 1.6 审查新增：恢复工具的 pending 集合只在撤销原恢复集合中的工具时清除；扩展只撤销自身默认工具不得清掉尚在连接的 MCP 工具。SDK 的空 `bindExtensions({})` 同样在 reload 后重新发出 session_start；RPC 新建／切换／分叉只绑定一次，并在绑定前订阅，保留启动追加条目的事件。取消工具批次为每个尚未开始的调用记录错误结果，跳过后续权限钩子和执行，不由宿主补写结果。现有子 Agent 授权和 reload 选择 wrapper 继续保留。

受管启动通过公开 `takeUnreportedDiagnostics()` 一次性取得诊断，并在原生替换读取时投影；移除每次工厂创建时的重复 stderr 输出。诊断经脱敏、有界私有帧交给所属 worker，当前运行实例仅保留可丢弃展示快照，未知／迟到私有帧不广播。网页只读原消息中的服务商 input transformations，不新增上下文或改写历史。

Codex 的 leading developer 前缀、configuration_update 思考切换及 max_output_tokens 由原生 provider 处理，图片流包装继续保留 runtime 认证身份。GPT-6.2 的上下文和 Thinking 按 provider/model/API 读取，不用自定义模型的 500k 缺省值替换精确目录。高级 compat 继续自动投影公开 schema，包括 Mistral supportsStrictMode。官方 OpenAI GPT-6.2 Ultrafast 的 3倍促销截至2027-02-28太平洋时间，2027-03-01 00:00 PST起6倍；请求开始时捕获能力，完成和历史费用不因跨期而改价。

TUI render 返回值按只读缓存处理；find 含路径的 glob 相对搜索目录锚定，任意深度使用 `**/src/*.ts`。undici 的主锁、隔离记忆锁和真实依赖解析一同固定8.12.4，安装检查覆盖旧8.12.2／8.12.3副本。未改变会话格式或迁移原生JSONL。

Pi 1.7 审查包含 1.6.1 的变更。原生设置移除安装遥测字段和环境投影，保留旧文件未知字段；`pi-telemetry` 仍由 pi-ai 使用，随八包和独立记忆锁成组验证。Pi 的提供方归因头和新缓存策略由原生运行时处理。SDK 的无效 models.json 警告随现有有界诊断帧投影。已知退役型号的推荐限定在原服务商且按当前目录核验，只给出提示，模型选择与任务执行沿用原生及 OMB 准入。复核主题、stream 身份、HTTP dispatcher 与私有 stdout 的内部入口，Codemode 第三个生图参数继续经过媒体权限。`--agent-dir` 与 OSC 7577 属于终端入口，受管 Web worker 的身份仍由 Supervisor 和启动环境确定。

按 Pi 1.9.1 审查模型目录的 `rank`、`label`、Codemode `api()` 和无状态 MCP 配置；主安装和独立记忆安装均固定 `cross-spawn` 7.1.2。保留未打包入口以便受管 CLI、RPC 与 SDK 共享模块身份。OpenRouter 聊天生图的自定义 `models.json` 条目使用 `openrouter-chat-images`，`openrouter-images` 表示 `POST /images`。

Pi 1.10 的 Codemode `reachesTools` 返回空数组，普通脚本由原生命名空间机制等待工具。pi-subagents 0.90 的 `pi-subagents:mcp-startup` 探针只在子会话 MCP 钩子内以已选工具名声明范围，原生负责等待，子会话继续核对实际注册和授权。升级子 Agent 包时复核是否仍需该适配。GPT-6.3 Astra 不支持关闭思考，等级按连接读取。

Pi 1.11 使用 `(provider, type, id)` 区分模型。`pi-settings-service.js` 的聊天编辑与 `pi-model-speed.js` 的连接配置只读取聊天项；Codemode 继续限制原生图片调用。主会话与侧聊交由原生 `AgentSessionRuntime` 管理替换时的退役和凭据写入；设置服务关闭时对其拥有的运行时调用 `dispose()`。子 Agent 可能复用 pi-subagents 的 `sharedRuntime`，不能按单个子任务销毁。主安装和独立记忆配方覆盖 `semver` 为 7.8.6（GHSA-rfgr-cjwv-66j6），`minimatch` 跟随上游 11.0.13。

## Pi 内部模块的升级检查

先对照目标版本的 SDK 公共导出和类型。主会话、侧聊、Bot、网络和 MCP 需要用到的内部模块路径集中在 [pi-host-internals.mjs](../../server/pi-host-internals.mjs)。加载器核对本地包名、[已审查版本](../../server/pi-reviewed-host.js)和 SDK 入口的实际路径，按需导入相应模块并检查所需导出。这样能保持主会话与侧聊复用 Pi 的原生输出接口，也能让设置页单独校验 MCP 配置。会话生命周期、模型选择策略、工具权限和设置读写仍由各自的调用方负责。

升级时按以下顺序复核。

1. 对照加载器列出的每项内部导出。上游提供等价的公开 API 后，迁移调用方并移除对应的内部路径。涉及运行时身份、调用顺序或授权时，另验实际行为。
2. 更新已审查版本及应用声明、两份依赖锁和归档。重封装脚本从已审查版本读取版本号，官方归档与重封装归档的完整性值仍分别核对。
3. 运行 `npm run check:pi`。[依赖测试](../../test/pi-dependency-runtime.test.js)检查当前安装的导出、内置扩展列表及加载失败路径，并扫描服务端源码中直接写出的内部路径。路径扫描只覆盖字面量。主会话压缩、侧聊、主题、Bot、网络或设置页有变动时，按[验证矩阵](WORKFLOW.md#验证矩阵)补相应测试。

## 原生 Codemode 与 SDK 启动适配

Codemode 输出直接使用官方 executor／sandbox，已移除旧的输出合并子类与精确 import 重定向。原生沙箱拥有 16 Mi 字符／100000 条输出限制、取消及 store；官方 executor 拥有目录／嵌套权限、用量、截断与私有完整输出文件。Pi 1.4 的结果、finished 或 close 完成只表示已请求 VM 停止，真实退出可更晚；官方工厂默认两个存活 VM 额度按单 Pi 进程共享，`PI_CODEMODE_MAX_WORKERS` 可设为正整数并按调用读取。容量耗尽时 FIFO 等待，最多 60 秒或更短的调用期限，等待计入执行期限；取消后仍占额度至实际退出。OhMyBuddy 不把它描述为整个工作台的并发上限。Node 专项通过公开 acquireWorker/onWorkerStarted 观测实际退出，并覆盖官方工厂间 FIFO、取消、等待超时与迟到启动保护；RPC 进程退出、已派发工具和维护生命周期继续由各自所有者核实。OhMyBuddy 工厂继续约束模型注册表与媒体确认权限。验证覆盖 100001 条压力、文本／console／返回值及图片顺序、完整输出文件、失败 store、取消与不重放。

受管主会话在资源发现前初始化原生主题 schema validator；这一内部模块导出路径绑定已审查的 Pi 版本，不复制 schema。模型选择预检在保存的模型或新线程默认不可用时保留原生未选模型状态，完整目录和显式 set_model 仍可恢复；仅在 SDK 初始选择期间隐藏可用候选，真实目录与认证不变。

公开 prompt/sendCustomMessage 适配在原生调用前保留带 UUID、会话身份与导航 nonce 的启动所有权，通过原生串行 stdout 发送私有开始／完成帧。真实 Promise 完成或进程退出释放；原生 settled、读取快照及超时不能提前释放。命名 prompt section 保留普通用户／custom wake 的组合顺序和更早的 forceSystemPrompt。Pi 升级须重新验证这些公开方法的完成语义及内部 transport／theme seam。

pi-subagents 使用官方 child factory 与原生包解析；0.82.1 的选定 MCP／Codemode wrapper 负责就绪等待，OhMyBuddy 经 SDK seam 注入受过滤的 factory，不另设轮询。主扩展 wrapper 通过公开注册、事件和工具 API 保持 Pi 原生工具选择：惰性委派工具不因注册取得默认激活，已有分支在绑定／导航前的原生当前选择优先于上游的卸载猜测；明确启用工具的执行保留独立异步调用范围，待答请求不取得恢复委派的权限。不持久化额外的工具选择状态或迁移 JSONL。真正的 eager 工厂保留原定义默认注册，让 Pi 1.4 按原生 new-tools 规则启用从未提及的默认委派；已有 active 保持，明确 removed 不因配置转换恢复，未选中的监督回复工具也不因转换新增。

Pi 的 reload 会重新激活扩展默认工具。wrapper 只在公开 `session_shutdown(reason=reload)` 保存一次原生当前选择，以 SessionManager 弱身份、session ID 与 leaf ID 校验，在下一次启动消费并清除；结合公开 `getCurrentTools()` 和原生 mentioned 信息阻止默认重加覆盖撤销，不实现另一套会话回放。冷 loader 转 eager 可增加从未提及的默认工具；其余 live reload 保留已经完成的选择。已在 reload 前完成的公开选择、已持久化重新启用、reload 后的 `setActiveTools`／`subagents_enable` 与新进程 `--tools` 继续有效。自定义 SDK 宿主若在同次 `beforeSessionStart` 中新增工具，且该集合与自动默认重加无法区分，wrapper 保守保持撤销；应在 reload 完成后明确选择，或在 reload 前选择并持久化。OhMyBuddy 生产服务不通过该回调重选工具。

销毁代次检查使启动期间已排队的创建失效；精确 MCP selector、工具 gate、授权与媒体限制仍由 OhMyBuddy 保留。单一精确 import 重定向仅用于直接工具 selector 解析，不扩大为通用 alias。官方 calendar 模块需要根锁定的 Temporal polyfill；不安装 vendor 的开发依赖。记忆绑定 0.9.10：上游把 pi-tui 改为 peer，根依赖与独立 recipe 均直接提供宿主 TUI；数据库追加列、搜索只读与技能描述上限见[记忆适配](../PROFILE_MEMORY.md#upstream-0910-adaptation)。

0.90.0 的工厂通过 `disposeForParent` 释放指定父会话的启动与运行。受管 loader 在精确的上游配置入口合并 `session-sharing` 禁用项。前台 lifecycle 事件在所属扩展实例上投影成有界展示行，后台工作仍由 liveness 登记。记忆 0.11.0 的主安装和独立安装使用同一构建入口，见[记忆适配](../PROFILE_MEMORY.md#upstream-0110-adaptation)。

## 验证与交付

锁定安装后运行 `npm run check:pi`。该命令通过现有 `npm test` 入口串行运行定向用例，覆盖官方归档、主锁和独立记忆配方哈希、实际依赖解析、模型切换后的扩展与请求、历史会话、受管 RPC、MCP 延迟注册和取消、子任务授权与 Codemode 媒体边界。可用 `npm run check:pi -- --list` 查看选中的文件。升级改变行为时同步更新选择和断言。

这组检查不切换运行实例，不替代原生文档与类型差异审查、独立记忆完整安装、依赖审计或浏览器验收。Windows 目录别名拒绝用例先尝试符号链接，普通权限遇到 EPERM 时使用经过身份验证的目录联接；文件符号链接专项仍需相应权限。

pi-subagents 升级复核覆盖包声明的扩展入口、模块单例、资源过滤、child factory 字段、MCP selector seam、自动续跑与后台保持、消息类型、模型上下文和依赖清单。0.82.1 的 `pi.extensions` 指向 `bundle/index.js`；受管 loader 在执行前按包声明映射至 OhMyBuddy wrapper，wrapper 与前台子会话、后台 runner 共用未打包的 child-session 模块，避免 bundle 的独立状态绕过授权 seam。旧 `+index.js`／`-index.js` 在内存资源投影中转换为新入口的精确规则，兼容已有保存配置；显式切换资源时才保存当前路径。上游原字节及逐文件哈希保持。

0.82.1 恢复时在 `session_start` 重新登记 liveness，后台 workflow 续跑由原执行器登记；Supervisor 继续用同一 `backgroundWork` 阻止回收、退出、移动和 MCP 重载。机器 boot ID 与 PID namespace 共同判定旧进程；不能把不同 namespace 的 PID 当作本机证据。自动续跑条件及前台旧记录限制见[用户指南](../USER_GUIDE.md#使用子-agent)。版本自检会拒绝旧进程热加载新文件，启用升级须切换不可变运行快照并重启全部受管 worker，不能仅用 `/reload` 替换模块。

1. 在隔离身份和目录中安装目标精确版本，保留依赖、锁文件、原生组件和恢复材料。
2. 先执行 SDK/RPC/原生会话探针，再运行受影响测试与完整交付检查；真实服务商另行验证，不继承开发者认证。
3. 原始会话、凭据和媒体不替换为测试数据。失败或响应不确定不自动重放用户请求。
4. 候选、安装、启动、数据恢复分别记录状态。验证结果绑定具体提交/归档及平台、Node/Pi 版本。
5. 发布或启用按已有授权和维护边界执行，不停止承载当前操作的服务。

常规代码重构沿用已验证的锁定依赖；升级 Pi、第三方包或系统 Node 是独立变更。记录已知不兼容点和验证依据，避免把阶段性限制写成永久禁止。
