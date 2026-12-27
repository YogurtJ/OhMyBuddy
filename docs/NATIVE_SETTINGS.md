# Pi 原生配置与扩展接入

## 子 Agent 专属设置

设置 → **Agent 能力**管理随 OhMyBuddy 交付的子 Agent。统一安装与旧 CLI 声明兼容见[内置能力包](BUNDLED_CAPABILITIES.md)。

直接管理全局/项目 settings.json 的 `subagents.defaultModel/defaultThinking` 和 `subagents.agentOverrides.<name>.model/thinking`，只修改提交字段，null 删除本层覆盖，保留工具、提示词、服务商覆盖和未知字段。模型及思考选项来自可用模型目录。本层保存值不是最终运行映射，角色定义、服务商覆盖和单次运行参数仍参与插件优先级。

角色列表是已安装包的随附原生角色与已配置覆盖，可按名称添加自定义角色覆盖；这不创建角色定义，也不完整列举其他包、扫描目录或运行时注册的角色。外部 CLI 角色和完整运行映射应通过插件核对。

角色卡片保留原生角色 ID，翻译只影响显示。模型支持搜索和服务商筛选；选择进入范围草稿，保存才提交，“自动”删除覆盖。不可用的已保存选择仍保留；保存成功但回读失败时提示待核对，不报告已验证。

| 方法 | 路径 | 内容 |
|---|---|---|
| GET | `/api/pi/settings/subagents?cwd` | version/cwd/revision/trust、plugin 状态与版本、defaults、roles；仅返回模型和思考字段 |
| PUT | `/api/pi/settings/subagents` | `{cwd,scope,expectedRevision,changes}`；changes 为 defaultModel/defaultThinking 或 agentOverrides.角色.model/thinking 的扁平键 |
| POST | `/api/pi/settings/subagents/install` | 兼容旧客户端；校验确认与修订后返回 400，说明组件随 OhMyBuddy 管理，不另行安装 |
| POST | `/api/pi/settings/subagents/upgrade` | 同上，组件只能随 OhMyBuddy 更新 |

状态为 missing/disabled/unsupported/ready，ready 表示随当前 OhMyBuddy 交付的[内置版本](BUNDLED_CAPABILITIES.md)文件存在且配置启用，不代表当前 worker 已加载。`plugin.managedBy="pivane"`、`canInstall=false`、`upgradeFrom=null`。未就绪时写设置失败。写入复用 nativeSettingsBusy、身份/Origin、修订和配置互斥；设置保存使用原生 settings 锁、私有备份与原子写入，项目写入要求 trust。

保存不启动子任务或重启服务，空闲后重开运行实例核对加载。失败或结果不明时先刷新，不自动重放；草稿按项目／范围保留，浏览器刷新会丢失。

## 扩展中心

内置子 Agent 包返回 `managedBy:"pivane"`、`name` 和 `version`，界面不提供独立更新和移除；资源开关写入当前范围的 `pivaneBuiltins.subagents`，保留原 CLI Packages 声明。发现页通过服务端内置元数据识别该包，不猜测本地目录名称。档案记忆仍通过 `status.profileMemory` 核对。

扩展中心包含“发现”“已安装”“MCP”“消息渠道”和[“浏览器”](BROWSER.md)。消息渠道使用独立的可选组件安装与连接管理服务，扫码、账号和线程绑定见[微信与消息渠道](MESSAGE_CHANNELS.md)，不通过 Pi Package 工厂加载。已安装按资源类型筛选，行内启停，菜单更新／移除／恢复继承；安装核对来源、范围、信任、修订及代码执行确认。确认后固定当时的项目与来源，提交期间锁定控件，迟到响应不能改变范围或重复提交。旧 `#/extensions?tab=packages|skills` 归一化到 `#/extensions?tab=installed&type=…`。已学习技能在助手身份页管理，具体操作见[用户指南](USER_GUIDE.md#扩展精选与已安装资源)。

发现目录使用随包双语元数据，不自动抓取外部内容。只读核对原生资源清单，通过 npm 包身份或已知 GitHub 来源精确匹配，不用显示名或目录名猜测。发现页不再重复展示 Pi 原生 MCP：`builtin:mcp` 的资源配置、连接和授权状态统一在 **MCP** 页签核对，见[MCP](MCP.md)。

清单包含已安装、已登记但文件未就绪、在所选可见范围未安装，以及无法确认的状态。PPT Master 属独立技能而非 npm 包：服务端只对原生资源目录中已发现的全局／可信项目 `SKILL.md` 作有界读取，校验 frontmatter 的 `name: ppt-master` 与 `metadata.official_repository` 精确对应精选来源后，在 `featuredSkills` 返回范围与启用状态；同名候选无法核实时用 `featuredSkillNeedsReview` 标记，不将不确定读数冒充未安装。前端据此显示“已发现技能”或“已发现 · 已停用”，未发现显示“未发现技能”。未信任项目中的缺失项、旧服务没有 `featuredSkills` 时保持未知；无法验证声明的本地复制不按名称推断为 PPT Master。声明自述只能用于目录显示，不证明上游代码完整性、依赖可用或当前会话已加载，必要时仍由助手核对。读取失败不保留旧安装标签，刷新不重放写操作。请求序号、当前项目及页面生命周期共同拒绝迟到响应；关闭页面和访问锁定使旧请求失效。状态只在内存展示，不持久化第二套资源库存，也不表示会话已加载或插件已验证。来源链接仅打开原项目；“了解与配置”和“添加自定义”复用扩展助手需求 dialog，并带入所选范围。旧服务没有 extensionAssistant 能力时禁用配置按钮并提示；无法读取原生清单时显示状态待核对。

“了解与配置”、自定义需求和扩展助手示例只填写待发送草稿，不自动安装或调用模型。更新检查先核对来源、版本与兼容性，无法确定的版本明确标注，按用户授权执行。

扩展页沿用现有 REST/WS 与配置互斥，不另存资源库存。保存配置和当前会话实际加载分别核对。

## 扩展助手

输入框加号 → **添加能力…**，或**扩展 → 已安装 → 让助手帮我配置**，可以打开独立的扩展助手会话。包或技能卡片的问号提供“了解这个包 / 技能”和“排查问题”，将准确名称、来源、资源所属范围及当前管理范围带入需求草稿。了解入口要求先只读说明用途、场景、示例和依赖，不安装或执行脚本；这是模型请求约束，不是工具沙箱。选择所有项目或当前项目，填写需求或 GitHub/npm 链接；未选项目时使用默认项目上下文，仅提供所有项目范围。

入口以需求输入为中心，示例为轻量标签；安装范围位于下方，“安装位置与项目”按需展开。底部突出“进入助手”按钮，短屏幕时正文内部滚动，按钮保留在底栏。点击后只创建原生会话，需求放入输入框后由用户发送，不自动调用模型或安装。助手使用正常会话的模型选择与工具权限；已有会话的草稿和附件保留在当前页面内存。“返回原会话”恢复原对话；刷新页面会丢失未发送草稿，但可以从会话列表重新打开扩展助手并继续。返回、关闭或停止不会撤销已经发生的安装。

安装发生在运行 OhMyBuddy 的机器上，不是访问网页的电脑或手机。助手先检查已有资源，再检索和比较来源、许可、依赖、平台兼容性。官方来源不等于已适配或获得使用授权；公开下载不自动授予修改或分发权。助手只应在许可允许时适配技能，无法访问来源或验证失败时说明限制。

Pi 包操作使用 `extensions_inventory` 和 `extensions_package`：读取真实配置与修订，展示来源、范围和计划供用户确认，复用设置页的原生安装/更新/移除服务。项目安装仍要求信任；配置冲突或结果不确定时应先刷新核对，不自动重放。独立技能文件和系统依赖由已启用的常规工具在用户授权后配置，未提供统一依赖事务或一键回滚。许可检查、来源审查和这些常规工具操作由 Agent 指引约束，不是工具沙箱。

安装文件、依赖就绪和任务验证分别报告。设置页刷新可查看配置清单；当前已打开的会话需在空闲后显式重新加载资源，不能只凭安装成功认定已加载。凭据通过对应配置/授权入口录入，不发送到聊天里。自动搜索和配置效果取决于所选模型、已启用工具及网络，不保证任意第三方包都能自动安装。

### 扩展助手接口与持久化

`GET /api/pi/status` 的 `extensionAssistant=true` 启用入口；旧后端隐藏按钮。

| 方法 | 路径 | 内容 |
|---|---|---|
| POST | `/api/pi/extension-assistant/sessions` | `{cwd?,profileId?,scope:'global'或'project',language:'zh-CN'或'en',returnSessionId?:string或null,returnCwd?:string}`；拒绝未知字段，验证项目和返回会话，201 返回原生 session 与 assistant 元数据，不调用模型。指定 Buddy 的 profileId 时使用其 workspace 并记录 ownerProfileId，辅助线程仍无身份；没有工作目录／归属时创建任务，跨目录返回原会话使用 returnCwd；原生窗口绑定经验证时另返回 returnBotWindow，以便回到对应 Buddy 当前聊天代际 |
| POST | `/api/pi/extension-assistant/inventory` | `{cwd,sessionId}`；只服务已打开的扩展助手，返回其固定范围的原生资源快照与 revision |
| POST | `/api/pi/extension-assistant/package` | `{cwd,sessionId,action,source,expectedRevision,confirmed:true}`；范围取自原生助手身份，不由调用方覆盖；复用原生包服务的预算、锁、信任与冲突检查 |

原生 `pivane-extension-assistant` custom entry（兼容旧 `pi5-extension-assistant`） 保存版本、当前 sessionId、安装范围、界面语言和可选返回会话 ID，不保存第二份对话。身份绑定 sessionId，分叉或导入新身份不会因复制旧 marker 自动成为助手。Web 打开会话快照的 `session.assistant` 返回身份元数据；恢复、压缩或资源重载后，扩展按该身份重新加载工具，并在每轮开始追加助手指引，不改全局 SYSTEM/APPEND_SYSTEM 文件。

管理工具使用独立的进程凭据，只授权 inventory/package 两个 POST 端点，禁止重定向；媒体规划凭据的范围不变。REST 仍检查 Origin、实例访问验证及实际会话/worker，返回 no-store。该凭据不进入模型提示、工具结果或 JSONL。它不隔离同一系统用户下的恶意扩展。包确认通过原有 RPC UI；取消不提交，请求中断不表示服务端取消。包写入计入 `nativeSettingsBusy`，不另开同会话 worker。

## 执行记录中的技能与扩展来源

实际工具调用沿用原执行记录，不为设置页读取或启动加载额外生成聊天条目。`read` 请求 `SKILL.md` 时显示“读取技能文件”；这是文件名提示，不证明技能已加载。内置 read 的请求路径若精确匹配本轮 `before_agent_start.systemPromptOptions.skills` 清单，工具结果携带技能名称和路径，显示“读取技能 · 名称”。读取失败仍显示失败，不声称已读完或已遵循技能。

工具调用前从公开 `pi.getAllTools().sourceInfo` 获取注册来源，工具完成时以可选 `details.pivaneToolProvenance` 保存到原生 toolResult（浏览器兼容历史 `pi5ToolProvenance`），绑定 toolName/toolCallId。包来源显示为轻量“来自…”标记，独立扩展显示“扩展工具”；展开查看完整来源路径和原始工具名。不复制提示正文、工具参数 schema、凭据或完整资源清单。旧记录不通过当前安装状态补造历史来源，未知来源保持原工具名称。元数据是来源说明，不是防篡改审计凭证。

新增 `pi-tool-provenance.js` 在受管 RPC worker 注册只读事件钩子：暂存最多512个调用；来源/path/name有长度预算；结束或关闭时清理。不读取文件、不改变工具参数、正文、错误或用量；特殊 details 类型及同名字段冲突时跳过，不改变第三方结果结构。skills 仅按内置 read 的已加载路径精确匹配，别名路径或自定义 read 不推定归属。工具结果 details 由 Pi 持久化，元数据不进入模型正文，不建第二套历史。

扩展助手的 `extensions_inventory` 与 `extensions_package` 分别显示“检查扩展清单”和安装/更新/移除操作；取消确认时结果提供 `details.pi5PackageOperation.status='cancelled'`，执行记录显示“已取消”。其他状态仍来自真实工具生命周期。正文视图保持原折叠规则，完整视图可逐条核对。

前端刷新后可改善原有工具名称；调用来源采集需要会话 worker 加载新扩展，新建运行实例或空闲时重新加载资源后生效。不会改写以前的 JSONL。

## 系统提示词查看与编辑

当前源码以 `/api/pi/status.systemPrompts=true` 启用此功能。设置 → **系统提示词** 使用“范围卡片 → 我的要求 → 更新当前对话”三步布局，默认直接编辑追加指令，不必先选择内容来源；项目未覆盖时显示已保存的全局内容，第一次修改才形成项目草稿。常用示例只追加草稿、同一行不重复插入，不保存或发送。支持 Markdown 编辑、清理后的阅读预览、修改区域差异、撤销本次修改及恢复默认/继承；基础替换和文件位置折叠展示。非空、NUL 和 UTF-8 64 KiB 校验在浏览器提示，服务端仍权威校验。未选项目时使用合法默认上下文，仅提供全局范围。草稿在本页内存中按项目与范围保留，切换设置分类不丢弃；刷新页面前会提示未保存修改，不保存到浏览器存储。手机设置分类沿用其他设置页的多行网格布局，保留 16px 输入。

文件沿用 Pi 原生位置：全局为实际 Agent 配置目录的 `APPEND_SYSTEM.md`/`SYSTEM.md`（默认 `~/.pi/agent`，可由 `PI_CODING_AGENT_DIR` 指定），项目为 `<cwd>/.pi/` 下同名文件。项目文件仅在有效信任下参与加载，项目追加文件优先于全局追加文件，二者不自动叠加。替换基础提示仍可能追加项目上下文和 Skills，工具权限由独立工具配置控制。没有新增会话提示词数据库或线程级覆盖。

每次保存一个文件，文本非空、合法 UTF-8、无 NUL、最多 64 KiB。恢复按钮先形成可检查的移除草稿，点击保存后移除本层文件，原文保留在同目录 `.web-backups/*.txt` 私有备份中。读取已有空文件会保留其原生语义；保存新内容不能使用空白冒充恢复继承。写入使用私有临时文件、原子替换及 POSIX fsync/Windows 写透替换，备份不参与 Pi 资源发现。固定服务器路径经过项目 realpath/范围、普通文件、内核描述符路径、完整身份、预算和前后变化检查，拒绝链接目录/最终链接及无效编码；不会回传其他配置文件正文。

GET 快照含 `cwd/revision/maxBytes/trust/files/selected`；`files` 为 global/project × append/base 的 `{path,content,revision}`，不存在时 content/revision 为 null。`selected` 仅为配置与信任推导，不代表某个运行实例已加载。整体 revision 覆盖四个文件的内容与身份，以及原生配置/trust/启动信任覆盖；保存需此 revision，409 保留草稿、不覆盖外部修改，并阻止直接再次提交。显式“刷新并核对草稿”读取最新磁盘内容作为差异基线并保留编辑内容，检查后可再次保存。成功后读取失败或结果不确定时，需先刷新核对，不能直接重放保存。

保存不会中断当前任务或自动重载。**更新当前对话** 只在当前项目有已连接、空闲的主会话时可用，复用原生资源 reload，更新该会话的全部原生资源后重新读取提示快照；其他已打开会话需分别加载。新建运行实例会按当时文件和信任加载。信任状态仍可能需要重新打开运行实例应用，刷新网页不保证获得新 worker。重载完成但快照读取失败时明确区分两步结果，提示只刷新核对。

设置页顶部 **查看当前对话** 与会话详情中直接可见的 **查看系统提示词** 打开同一个阅读窗口，默认展示完整正文、搜索与复制；“组成与来源”提供实际信任、基础/追加文本、加载时的上下文文件正文与 Skills/工具清单，读取时间始终显示。“修改我的要求”及基础/追加编辑入口跳到对应范围设置；合成正文只读，不整体写回。资源清单原接口继续只返回元数据，正文仅在显式 `get_system_prompt` 时通过当前唯一 worker 的私有资源管道获取，单份快照最多 1 MiB，超限整体失败而非截断。查看不调用模型、不写 JSONL、不另开 worker；迟到/未知私有结果不会广播，切线程/断线清空快照。

正文来自公开 `ctx.getSystemPrompt()`，基础组成来自 `ctx.getSystemPromptOptions()`。原生接口没有在该快照中给出 SYSTEM/APPEND 文件的确定来源，因此路径明确标为按当前文件与实际信任推导；内容比较不能识别相同文本的 CLI/扩展来源。`matchesSavedFiles` 仅比较基础与追加文本及配置推导信任，无法读取时为 null，不声称所有上下文文件、工具或最终请求都一致。扩展可逐轮改变提示，`before_provider_request` 的服务商 payload 改写不包含在视图中。

| 方法 | 路径/命令 | 内容 |
|---|---|---|
| GET | `/api/pi/settings/system-prompts?cwd` | 原生提示文件、推导来源、整体修订、预算 |
| PUT | `/api/pi/settings/system-prompts` | `{cwd,scope:'global'或'project',kind:'append'或'base',content:string或null,expectedRevision}`，拒绝未知字段；返回 `{ok:true,requiresReload:true}` |
| WS | `get_system_prompt` | 当前主连接的提示正文、组成、来源核对、runtimeId/sessionId/capturedAt |

REST 复用工作台身份、Pi token、Origin 和 no-store，以及配置/登录互斥；写入计入 `nativeSettingsBusy`。WS 使用同一主连接鉴权，正文不会进入通知广播、自动补全、持久历史或普通配置保存事件。旧后端隐藏编辑入口，旧 worker 缺少扩展 marker 时明确要求空闲后退出重开。

未选项目时可管理全局配置和资源；使用 `status.defaultProject` 的合法上下文，不发送空 cwd、不自动选项目或启动线程。选择项目后按 trust 和范围覆盖规则处理。

实际配置、空闲重开及保存与加载的区别见[运行恢复与配置生效](NATIVE_COMPLETION.md)。

入口按 `/api/pi/status` 的 `nativeSettings`、`nativeResources`、`projectTrust` 和 `modelAdvanced` 能力开放。

## 运行提示与服务商诊断

受管主会话在消息区上方显示可展开的“运行提示”，列出启动或会话替换时 Pi 报告的扩展加载、模型范围、模型选择及无效 `models.json` 问题。同一运行实例中的相同诊断只记录一次，重连可恢复查看；退出运行实例后不保留第二套日志，不把诊断写入聊天上下文。提示不表示问题已自动修复。

回复下方的服务商提示来自原生消息诊断：受原生设置 `notices.reasoningDrops` 控制，默认跟随 Pi 关闭；开启后，OpenAI／Anthropic 若报告本次请求未沿用历史思考，可展开核对数量和原因，例如较早上下文改变对应的 `prefix_mismatch`。因上下文压缩等历史前缀变化被后续请求持续重放的同一批旧思考只在首次出现、新增丢弃、原因变化或新压缩／分支摘要后提示一次，新增时同时标明本轮新增段数与累计段数，不在连续工具调用与后续回复中重复刷屏，也不拆散简洁／阅读视图的执行记录折叠或冒充最终回复。原始记录始终保留；没有服务商诊断时不推测丢弃情况或缓存命中。图片 read 结果另可标明“图片未输入”，说明读取当时的模型只收到占位提示，不把该状态写成会影响以后切换模型的正文。

## 网页入口

模型选择器支持完整 `provider/modelId`、名称和服务商标签。服务商配置中有模型使用 `openrouter-images` 时，网页会提示核对 `models.json`。该 API 对应 `/images`，使用 `/chat/completions` 生图的旧模型应改为 `openrouter-chat-images`。

- **设置 → Pi 配置**：按服务器 schema 编辑全局／项目配置，只保存改动。
- 设置中的 **管理项目信任**或 `/trust`：绑定所选项目，不自动切换会话或授予信任。
- **会话详情 → 当前加载的资源**：读取当前连接快照，空闲时显式重载；迟到结果不得串线程。
- **扩展 → 已安装**：管理 Packages、技能、扩展模块、模板和主题，支持范围、启停和继承；开关使用 resourceId，不使用展示名。读取失败时禁止用旧快照修改。
- 模型高级 JSON 与 Skill 全文网页编辑器已移除，受保护 API 保留兼容。`/scoped-models` 进入常用模型配置。

所有保存保持当前任务和会话。资源过滤或 Skill 保存可在空闲时显式重新加载；trust、运行偏好、模型高级参数提示退出并重新打开线程后生效。关闭或换页不自动重试写请求。

## 受管会话保护

每个持久 worker 仍只对应一个 session 文件。项目自带 CLI 扩展 `server/pi-web-session-extension.ts` 使用原生 `session_before_switch` 和 `session_before_fork` 取消扩展触发的 switch/new/fork/clone；通过 `session_before_tree` 取消没有经过本项目私有导航入口的树导航，并发回明确提示。

网页新建/打开/分叉继续由 Store/Supervisor 协调；网页历史重试/恢复使用互斥区和私有 token 调原生 navigateTree，保留原生扩展取消语义。不能在普通扩展里直接替换受管 session。网页 SessionManager 分叉不触发源 runtime 的 fork hooks，这一限制不冒充终端原生分叉。

新 worker 在启动完成前核对保护扩展 marker 及原生 sessionFile/sessionId；不符合绑定身份拒绝启动。后续 get_state 发现持久会话身份偏离，或临时 runtime 出现持久文件，会关闭异常 worker，不把另一个会话的数据继续作为原线程状态。它不是恶意扩展沙箱；第三方扩展仍以当前系统用户运行。

## 项目信任与实际加载

信任保存调用 Pi 公开 `ProjectTrustStore.set()`，当前目录必须经过 realpath/PI_PROJECT_ROOTS。支持当前项目允许/拒绝/清除本层决定，展示最近父目录继承来源。网页不会隐式信任整个父目录。

配置推导顺序为 `PI_WEB_APPROVE_PROJECTS` 显式覆盖、原生最近 trust 决定、全局 defaultProjectTrust。该推导不执行用户 `project_trust` hooks，因此与已运行线程的有效状态分别展示。主 runtime 的实际 trusted 状态来自 `ctx.isProjectTrusted()`，保存信任不会中断或替换现有 worker。

不信任项目会阻止项目设置和受信资源的加载，但不等于禁止 AGENTS.md/CLAUDE.md 等上下文文件，也不是工具权限隔离。

设置资源目录使用带有效 trust 的公开 SettingsManager/DefaultPackageManager，Skill 只从解析出的启用路径加载，不再通过 includeDefaults 绕过项目 trust。该目录表示配置解析结果，不冒充当前线程快照。

主 WS `get_native_resources` 经已有内部扩展读取：

- ctx.getSystemPromptOptions 的上下文路径、自定义/追加提示存在标志及 Skill 名称/路径；不返回正文。
- pi.getCommands 的命令名、类型与官方 sourceInfo。
- pi.getAllTools/getActiveTools 的工具名、来源和启用状态；不返回工具参数 schema。
- 当前 cwd、sessionId 和实际 projectTrusted。

不启动新的 runtime、不重新执行资源发现、不写 JSONL。仅注册 hooks 而没有命令或工具的扩展不在来源清单中，网页明确说明此范围，不能称为完整扩展加载清单。系统提示的临时 provider payload 改写也不包含在来源快照中。

清单总计最多 3000 项、私有正文 512 KiB；同 worker 一次读取。Supervisor 截获所有 pi5Resources 响应，包括迟到/未知响应，不向其他订阅者广播私有结果。读取参与回收保护和活动计数；刷新结果检查 socket generation，不串线程。

## 原生设置

GET 快照只投影允许字段，分别返回 global、project、配置有效值和来源。生效值与默认值由原生 SettingsManager getters 读取，不提供任意 JSON 文件编辑器。

支持 defaultTools、codemode.mode/inlineBudget、仅全局的 defaultProjectTrust/cacheWarming，以及 steeringMode/followUpMode、transport、compaction.enabled/reserveTokens/keepRecentTokens、notices.reasoningDrops、retry.enabled/maxRetries/baseDelayMs/provider.timeoutMs/provider.maxRetryDelayMs、HTTP 流空闲超时、WebSocket 连接超时、图片自动缩放/阻止图片和 enabledModels。

压缩触发余量 `compaction.reserveTokens` 只用于自动压缩的触发阈值：当估算上下文超过“模型上下文窗口减去此余量”时触发。Pi 1.4 的摘要请求按模型的输出与上下文限制生成，不再用该余量限制摘要输出。已有保存值保留；`compaction.keepRecentTokens` 仍控制保留的近期内容。

保存只提交修改的字段。null 移除当前范围覆盖；项目保存要求明确配置为可信。未知字段、非法枚举和范围拒绝。网页数值预算由响应 schema 提供：压缩触发余量/近期保留各 1024–1000000、Agent 重试 0–20、基础等待 100–600000ms、Provider 请求超时 1000–3600000ms、最大等待/HTTP idle 0–3600000ms、WS connect 0–600000ms。enabledModels 最多 200 项、每项 500 字符。除下述缓存保温默认策略外，其余字段沿用 Pi 默认值。

`cacheWarming` 提供 `off`（关闭）、`streaming`（仅运行中）、`idle`（运行中与空闲，最长 30 分钟），仅允许全局保存。OhMyBuddy 在未配置时沿用升级前的 `streaming`；恢复默认删除本层字段，不写入其他配置。主聊天、侧聊与子 Agent 使用相同默认规则，保留已明确保存的选择。保温由 Pi 原生执行，仅在预期节省费用时发送额外计费请求；保存本身不调用模型。新运行实例生效，当前会话详情“核对配置”显示该实例当时的模式和保温状态；状态是按需快照。费用与次数计入[用量统计](USAGE.md)，空闲保温不是持续占用聊天回合的任务。

配置修订涵盖 cwd、全局/项目 settings、trust 文件及启动 trust 覆盖。写入前比较，409 不自动覆盖。普通设置写入与原生 settings.json.lock 目录锁协作，保留未知 JSON，0600 备份和原子 rename；只管理原生位置，拒绝符号链接/非普通文件/损坏 JSON，单文件 1 MiB。文件内容不进入 API 错误或模型提示。

运行偏好保存不改变已创建 runtime 的配置快照。页面显示 Web 会话已关闭版本检查和当前是否启用离线启动。Pi 1.7 移除了安装与更新遥测设置，旧字段随原始设置文件保留。服务商仍可收到 Pi 客户端归因头。

## 默认工具与全局信任策略（2026-09-10）

设置 → Pi 配置 → 工具使用 `defaultTools`，候选内置名由公开 Pi 工具工厂构造，加上 codemode/tool_search，返回 schema.choices/defaults/platform/maxEntries/maxNameLength；不会启动 runtime、发现扩展或执行工具。PowerShell 需要相应运行环境，Codemode 与 Tool Search 需要对应扩展加载。未设置使用 Pi 标准默认；恢复“Pi 默认”／“继承全局”提交 null 删除本层字段。替换模式保留普通名称，包括自定义名称；原生条目编辑器支持按顺序 `+名称`／`-名称`。只有修饰符时修改继承列表，含普通名称时先替换再应用修饰符。最多 1024 条、每条 500 字符，不接受空名称、空白／控制字符或重复普通名称；重复修饰符保留顺序。未知名称不被删除，但不代表实际工具存在或已获授权。

Pi 1.3 恢复已有会话时，默认工具选择会采用当前原生 transcript 记录的激活集合，再应用本次 CLI 的 `+/-` 修饰符。显式工具列表、`--no-tools`、`--no-builtin-tools` 和排除项仍优先，隐藏或撤销的工具不会因历史记录取得授权；不新增网页工具状态副本。

显式 `defaultTools=[]` 表示无默认内置工具，不当作未配置；受信项目修饰符叠加全局空列表不会恢复 Pi 默认。它不是完整 allowlist：已启用扩展仍可能注册并激活默认工具，Codemode 间接调用另受权限规则约束。此设置不放宽子任务 gate，也不控制手动 Shell；实际工具从当前会话资源清单核对。

主题发现使用已初始化的原生 schema validator；无效元数据、未知颜色键或未定义颜色变量产生原生 warning 并排除主题，不自动修复 authored JSON。此行为在首次加载和资源重载时一致。

同组提供 codemode.mode=on|only（默认 on）和 codemode.inlineBudget=0–1000000 安全整数（默认 0）：控制工具呈现与估算内联声明 Token，不控制脚本执行超时。仅提交改变字段，保留未知原生设置及工具条目顺序；保存与实际线程加载分开。MCP autoEnableCodemode 属于 mcp.json，网页入口和 DTO 见[原生 MCP](MCP.md)。

设置 → Pi 配置 → 项目信任提供 defaultProjectTrust=ask/always/never，globalOnly；项目范围提交该字段（包括 null）拒绝。null 恢复 Pi 默认 ask。策略仅作兜底，不覆盖已有项目或父目录的允许/拒绝；启动覆盖和 project_trust hooks 仍由原生 runtime 处理。RPC 的 ask 不弹启动询问，未决项目受信资源暂不加载，用户可从设置或 /trust 授权。项目独立信任窗口展示默认策略并链接到全局设置，入口不切换所选项目或启动会话。

配置推导与当前 runtime 实际信任分开说明；不信任不隔离工具权限，也不阻止所有上下文文件。两项保存均复用原接口/修订/锁/0600备份与原子写入，不改写 trust.json 的已有逐项目决定。设置和信任保存均提示新运行实例生效；仅切线程或刷新页面可能复用旧 worker，需要任务结束后 /quit 再重新打开。保存不自动停止/重载资源。写入期间锁定设置表单和范围；写入成功但重读失败只允许刷新核对，避免重放已成功的保存。

新入口由 GET /settings/native 的 schema.defaultTools/defaultProjectTrust 是否存在决定，旧后端继续显示原有分类。本轮代码完成后仍需服务空闲重载；刷新静态页面不使旧后端自动支持字段。

## Package 与 Skill

Package 的安装/移除使用公开 installAndPersist/removeAndPersist，local 与网页范围相符；更新使用 update。原生 update(source) 可能匹配多个范围，同一来源存在多个安装范围时网页拒绝模糊更新，要求在终端处理，不静默更新另一个实例。

资源选择由服务端重新解析后的 ID 决定，不接受浏览器提供任意文件/模式。单项启用/停用/恢复默认写原生 +path/-path 与 package object filters。项目对全局 package 使用 autoload:false delta；恢复继承移除对应 delta，不覆盖其他资源/类型。[] 停用整类后只启用一项时，保留其他项目停用。资源写入使用公开 SettingsManager setters 和 flush，错误要求核对；保留原配置备份。

资源清单的 `packageChangelogs:true` 表示支持上述日志接口；更新操作成功响应可带 `previousVersion/version`，仅为已安装包的前后版本，不证明当前会话已重载。日志修订／版本冲突 409、读取超限 413、并发超限 429，其他无效或无法安全读取的请求 400，沿用 Origin/token 和 no-store。

资源清单为每个 Package 返回 `updateMode`（`check`、`pinned`、`local` 或 `managed`），能读取安装目录 `package.json` 时返回 `version`；技能读取 SKILL.md frontmatter 的 `version` 或 `metadata.version`（最多 500 个技能、64 KiB/文件，按文件身份缓存）。版本只作展示，只接受 40 字符内的字母、数字和 `.+_-`，其他值省略。

检查更新是显式只读操作：`POST /settings/native/packages/updates {cwd, scope}` 调用公开的 `checkForAvailableUpdates()`，全局范围从身份目录执行，不读取未受信项目的 npm 配置；项目范围要求受信。固定版本、本地路径和 OhMyBuddy 内置组件不检查；`PI_OFFLINE` 时不联网并返回 `offline:true`。上游把单个包的查询失败视为没有更新，因此“未发现更新”不等于确认已是最新。结果只保存在服务内存，同一范围的并发请求共享一次检查；资源清单在配置修订未变且 24 小时内通过 `updates:{checkedAt,offline,available:[{source,scope,type}]}` 返回，任何包操作后清除。检查不安装、不写配置；更新仍走需确认的 `action:update`。

已安装 Package 的“⋯ → 更新说明”按需读取安装目录中的日志，显示安装版本及包内相对位置；更新成功后同时显示前后版本。默认读取 `CHANGELOG.md`，遵循 `pi.changelogPath` 的包内 `.md` 路径和空字符串关闭设置，不联网拉取未安装版本，也不写 Pi 的已读版本或另存包历史。项目包要求受信；从项目页查看继承的全局包时仍绑定其全局来源。日志内容只作为说明展示，不视为执行授权。

读取绑定来源、范围、配置修订和安装版本；拒绝浏览器指定路径、包外路径、符号链接、非 Markdown、非 UTF-8 和超过 128 KiB 的日志，最多两个并发读取。读取前后核对文件完整身份、包清单及配置；变化时要求刷新，不返回截断正文。不存在或作者关闭日志时明确提示。网页经 marked + DOMPurify 清理，预览不加载图片／媒体，只允许 HTTP(S) 外链；关闭、换范围或换页后迟到响应失效。读取不安装、不启动 worker、不调用模型。

新 Package 和资源写入要求 expectedRevision/confirmed:true。与原设置写入和登录流程互斥；不在后台静默安装、不调用模型。旧 Package API 保留兼容，界面在新后端使用新范围接口。

Skills 页复用上述 GET/PUT 资源接口，不新增禁用配置或改写 SKILL.md。配置清单包含已停用项；名称/说明优先使用现有 Skill 元数据，未加载时以文件或目录名显示，来源路径可展开核对。停用会保存到所选范围并持续至再次启用，不声称仅作用于当前一轮或立即清除当前会话中的已有指令。其作用是资源发现与加载过滤，不是文件访问沙箱。单项写入期间禁止重复操作，409 保留原状态、提示刷新，不自动重试；当前项目范围可恢复继承而不覆盖全局设置。

### 技能与 MCP 分配项目

“所有项目”设置默认值，“当前项目”显示本项目的配置结果。技能可筛选启停状态、跨搜索多选；单项和多选都可在全局列表中进入“分配项目”。操作说明见[用户指南](USER_GUIDE.md#公司技能或-mcp-只给部分项目用)。多选也可只改全局默认。未选项目的单独覆盖不变，不保证所有项目都跟随默认。

打开分配窗口只读取工作台项目清单和已解析的最近项目路径。“查看现有设置”按搜索结果每次最多核对 20 个项目，结果只在窗口内展示；预览时重新读取目标范围的原生清单，不另建资源数据库。全局来源按技能文件路径精确对应到项目清单中的唯一资源 ID（项目覆盖可能改变 ID），不按显示名匹配。新旧全局配置 `globalRevision` 必须一致；其作用是跨项目比对，不替代单次写入的 `expectedRevision`。未受信、无法唯一定位或读取失败时不能确认。每次最多选择 20 个项目；浏览器按确认的清单串行提交，项目在前、全局最后。若已写当前项目导致综合修订变化，须重新读取全局快照且全局修订和待写资源一致。无改动跳过；保存失败或结果未知立即停止，不回滚其他文件、不自动重放。关闭页面不会取消在途请求。

技能批量 PUT 仅接受同一范围、同一操作的 1–50 个不同技能 ID，不能混用单项 `resourceId`。在原生互斥和 `settings.json.lock` 下检查修订，按同一份草稿依次更新独立技能、包过滤和内置覆盖，检查 1 MiB 预算与修订后备份、原子替换该文件。原有单项普通资源仍使用 SettingsManager setters；不批量改写技能正文。

以下 Skill 编辑契约保留为兼容 API，网页不再提供编辑器。Skill 仅管理 `<agentDir>/skills/<name>/SKILL.md` 或 `<cwd>/.pi/skills/<name>/SKILL.md`。名称小写字母数字和短横线、最多 64 字符；完整文本 64 KiB，frontmatter.name 必须匹配、description 非空且最多 1024。读取后以内容哈希比较修订，原子 0600 保存，备份在该 Skill 的隐藏 `.web-backups/*.txt`，不会被发现为另一个 Skill。拒绝符号链接，Package 内文件应在包来源维护。保存不自动运行脚本或授予项目 trust。

## 模型高级参数（兼容 API，无网页编辑器）

独立 GET/PUT 使用原 models.json/settings.json 修订，不回传 apiKey、headers 或其他凭据。已声明的 custom model 修改对应项；内置或继承模型写 modelOverrides，保留未知字段和其他模型。

- compat：按模型有效 API 从 Pi 公开 schema 投影布尔和字面量选项，包含 `requiresToolsWithToolHistory`、`requiresNonNullAssistantContent`、`promptCacheKeyMode` 和 Anthropic `supportsMessageThreads`。官方 Anthropic 地址默认使用 message threads；第三方网关只有在能完整转发 thread 字段时才应开启。返回原生说明和 choices，包括 Responses 的 supportsMidConvoEffort、additional tools 等能力；不接受当前 API 不支持的键，不开放嵌套 routing 或任意请求对象。thinkingFormat 等枚举以返回的 choices 为准。单项 null 删除覆盖；整个 compat=null 只清除当前 API 已投影的键，保留未知键和其他 API 字段。它仍是兼容 API，未提供网页编辑器。
- samplingParams：仅 temperature/top_p/top_k/min_p/presence_penalty/frequency_penalty/repetition_penalty/seed 的有界数字，不允许 messages/tools 等请求覆盖。仅原生支持的 OpenAI compatible APIs 开放；以模型实际 api 判断。
- cost：input/output/cacheRead/cacheWrite 的每百万 token 美元费率，0–100000 的有限数。部分更新保留其他费率与既有 tiers；cost=null 明确恢复原生价格。阶梯价格本轮只保留和显示，未实现编辑。

价格更新不追溯改写会话历史费用。零费率可能代表未配置，不代表免费。自定义服务商的高级 JSON 不是任意协议自动兼容保证；凭据继续走 ModelRuntime.login/logout。

## API

全部复用 Pi token/Origin 和 no-store。

| 方法 | 路径 | 内容 |
|---|---|---|
| GET | `/api/pi/settings/native?cwd` | trust、schema、允许设置的范围/来源、revision |
| PUT | `/api/pi/settings/native` | cwd/scope=global或project/values/expectedRevision |
| PUT | `/api/pi/settings/native/trust` | cwd/decision=true或false或null/confirmed/expectedRevision |
| GET | `/api/pi/settings/native/resources?cwd&scope` | 配置包/资源清单、revision、globalRevision、skillBatchLimit（50） |
| PUT | `/api/pi/settings/native/resources` | cwd/scope/单项 resourceId 或技能批量 resourceIds 数组/state=on或off或inherit/confirmed/expectedRevision |
| POST | `/api/pi/settings/native/packages` | cwd/scope/source/action=install或remove或update/confirmed/expectedRevision |
| POST | `/api/pi/settings/native/packages/updates` | cwd/scope；只读检查更新，返回 checkedAt/offline/available |
| POST | `/api/pi/settings/native/packages/changelog` | cwd/scope/source/expectedRevision/expectedVersion；只读已安装日志，返回 source/scope/version/status/content 及 ready 时的 path/revision/maxBytes；status 为 ready/missing/disabled |
| GET | `/api/pi/settings/native/skill?cwd&scope&name` | 完整 content 与内容 revision，不存在返回空草稿和 null revision |
| PUT | `/api/pi/settings/native/skill` | cwd/scope/name/content/confirmed/expectedRevision |
| GET | `/api/pi/settings/models/advanced?provider&modelId` | 允许参数 schema、本地覆盖及有效价格 |
| PUT | `/api/pi/settings/models/advanced` | provider/modelId/expectedRevision/compat?/samplingParams?/cost? |
| WS | `get_native_resources` | 只读当前主连接 worker 的原生资源来源 |

`GET /api/pi/activity.nativeSettingsBusy` 表示原生配置或原模型设置写入正在进行，不包含配置内容。部署空闲检查应同时要求该值为 false。

## 验证与部署

测试入口见[模块导航](development/MODULES.md)，范围按[验证矩阵](development/WORKFLOW.md#验证矩阵)。原生配置专项使用独立身份，浏览器用合成 REST/WS；真实平台范围见[平台验证](RELEASE_INSTALL_VALIDATION.md)。运行功能以服务能力和当前 worker 加载情况核对。
