# API Reference

本文件描述当前源码的实际接口。基准地址是用户实例自己的 Host/端口；Pi 接口通常以 `/api/pi` 为前缀，访问验证与网络接口使用各节标明的完整路径。能力以运行实例返回值为准，源码文档不表示旧部署已经具备这些接口。

## 按任务查接口

| 任务 | 入口 |
|---|---|
| 认证、Origin、通用错误与文件身份 | [通用行为](#1-通用行为) · [访问验证](#工作台访问验证accesscontrol) · [网络](#网络设置) |
| 查询实际能力、配置与资源接口 | [GET /status](#get-status) · [能力与关联接口](#状态能力与关联接口) |
| 项目、会话、移动、导入与历史 | [Pi REST](#2-pi-rest-api) · [会话工作流](#会话工作流-rest) |
| 助手档案、记忆与后台学习 | [可选助手档案](#可选助手档案) · [记忆契约](PROFILE_MEMORY.md) |
| 任务线程、定时任务与渠道 | [任务线程](#agent-任务线程) · [定时任务](#定时任务) · [消息渠道](#消息渠道messagechannels) |
| Bot 列表、设置、窗口与换代 | [Bot 模式](#bot-模式) |
| 附件、文件交付与成果 | [原件上传](#办公文档附件documentuploads) · [清理](#附件用量与清理documentstorage) · [成果中心](#成果中心artifacts) · [文件契约](FILE_VIEWER.md) |
| WebSocket 连接、命令与事件 | [Pi WebSocket](#3-pi-websocket) |
| 模型、音色与资源设置 | [Web 设置](#4-web-设置-api) |
| 聊天生成、实验室与兼容媒体接口 | [媒体实验室](#5-多媒体实验室与-media-agent) · [旧媒体 REST](#6-媒体和历史-rest-api) |
| 已移除的接口边界 | [已删除接口](#7-已删除接口) |

## 1. 通用行为

- JSON request body 上限由 Express 设置为 32 MB。
- 公开静态 JS/CSS 可按 `Accept-Encoding` 返回 Brotli/gzip，设置 `Vary: Accept-Encoding`、表示专属 ETag 和 `Cache-Control: public, max-age=0`；HEAD 与条件 GET 保留。范围／前置条件请求回到原生 identity 表示；客户端禁止 identity 而无可交付压缩表示（包括并发饱和）时返回 406，压缩读取检测到文件变化时返回 409。API、WebSocket、HTML 与媒体不通过此压缩缓存。项目／线程列表字段保持兼容，服务器只复用经文件身份及目录成员核实的可丢弃摘要。
- 私人 API 检查 Origin 与可选工作台身份；accessControl开启时使用HttpOnly Cookie或Bearer。相同Origin仅通过来源检查，不授予访问权。
- `PI_ALLOWED_ORIGINS` 是附加跨域白名单，不会取代上述同 Host 规则。
- `PI_WEB_TOKEN` 非空时，HTTP 使用 `Authorization: Bearer <token>`。
- WebSocket token 放在第一条 `open_session` 消息中，不放 URL。
- 错误通常返回 `{ "error": "..." }`。
- Agent session path 不接受浏览器直接指定，必须通过 `cwd + sessionId` 查找。

### 平台文件身份

平台路径：文件请求接受经过规范化校验的Windows盘符/分隔符路径，返回相对path使用网页斜杠表示；ADS、设备命名空间、保留设备名及盘符相对路径拒绝。fileViewer/sessionSearch/usageStats仍由实际后端可用性决定，Windows原生组件承担私密文件ACL与句柄检查，缺失时配置初始化也可能拒绝。没有增加任意句柄/路径写入REST或绕过已有身份/同源检查。范围见WINDOWS.md。

### 工具结果来源

新写入工具结果的可选 `details.pivaneToolProvenance` 包含 `{version:1,toolName,toolCallId,source?:{source,path,scope,origin},skill?:{name,path}}`，由受管 worker 的调用前元数据生成，随原生 toolResult 和原有 WS 工具结果传递。缺失即未知，不通过设置清单补填；前端核对名称与调用 ID，仅作来源显示。扩展助手包确认取消时提供 `details.pivanePackageOperation.status='cancelled'`。浏览器兼容历史 `pi5ToolProvenance` 与 `pi5PackageOperation`，不改写原生旧记录。不新增 REST 或改动原始正文、错误和用量，详见[执行来源](NATIVE_SETTINGS.md#执行记录中的技能与扩展来源)。

## 工作台访问验证（accessControl）

服务以 `/api/access/status.accessControl=true` 标记，公开接口仅返回 enabled/authenticated。设置/登录/退出/撤销与全部字段见 [ACCESS_CONTROL.md](ACCESS_CONTROL.md)。配置缺省免认证；开启后所有私人API、WebSocket和静态媒体均需要Cookie或Bearer，不能凭同源Origin或URL Token绕过。非空PI_WEB_TOKEN强制启用；网页配置可由用户修改且要求修订/确认。

`/api/access/{login,logout,revoke}` 为POST，`/settings` 为GET/PUT；写入要求JSON和X-Pi-Access:1。Cookie写请求保留同源/CSRF检查；Origin须匹配HTTP/HTTPS scheme与Host，HTTPS代理需配置PI_WEB_SECURE_COOKIE。直接图片/音频/视频、Range/HEAD和下载使用同一Cookie；后续文字中原Bearer/首消息Token方式仍兼容。新服务覆盖本文件第6节旧媒体API，旧业务协议不因鉴权而变成review票据接口。

## 网络设置

- `GET /api/network/settings`：已授权状态，包括 revision、saved.listen/proxy、current（实际 host/port/local/proxyMode/usesProxy/secureCookie）、listenSource/listenEditable、pendingListen/pendingProxy/restartRequired、authEnabled、代理来源存在标记和最多12个候选地址。不回显环境代理 URL 或凭据。
- `PUT /api/network/settings`：JSON `{expectedRevision,confirmed:true,section,value}`。section 为 `listen`（value=local/devices）、`proxy`（value={mode:environment/direct/custom,url?,noProxy?}）或 `discard`（value=null，恢复本次启动配置）。尊重部署 HOST；扩大范围必须启用认证。保存不改变运行网络，下次完整服务启动应用。
- `POST /api/network/test`：JSON `{target:github/npm,proxy:{mode,url?,noProxy?}}`；固定目标、8秒超时、一次并发、每实例每分钟6次，不保存、不生成。返回 reached/ok/durationMs，以及收到 HTTP 响应时的 status；失败不返回底层代理错误。

写入和测试必须已启用访问验证、有当前身份、同源/允许来源及 `X-Pi-Access: 1`。401未认证、403来源/环境锁/未开启认证、409修订冲突、429测试限流、503配置不可用。冲突或不确定写入不重放。网络 HTTP 操作参与现有维护请求占用。私有文件与生效说明见[网络与访问](ACCESS_CONTROL.md#网络设置)。

## 2. Pi REST API

所有路径前缀为 `/api/pi`。

### `GET /status`

`modelCatalog=true`启用主WS `refresh_models`（仅id/type/token，不接收其他参数）。只在当前worker空闲互斥区刷新本地模型/认证目录并返回`{models}`，广播`gateway_models`同步其他订阅者；不自动选模型、发消息或重载资源。5000项/1MiB安全字段、8秒原生signal/12秒等待，同worker合并，未知/超时关闭该预先空闲worker。普通消息原生缺认证的preflight失败以`errorCode=MODEL_AUTH_REQUIRED`和中文设置引导返回；其他错误保留原分类。完整契约见PROVIDER_SETTINGS.md。

`fileViewer`、`usageStats`、`sessionSearch`以安全描述符后端为前提：Linux/proc、macOS F_GETPATH或Windows HANDLE组件。缺失/哈希不一致不回退为请求路径，Windows组件也用于私密写入，损坏可能导致配置初始化失败。系统native realpath规范文件身份，同一文件别名共享唯一受管worker；实际平台范围见WINDOWS.md和MACOS.md。

`projectRoots` 返回实际规范根目录。未设置或留空 `PI_PROJECT_ROOTS` 时，Linux/macOS 默认 `/`，Windows 在服务启动时枚举 A:–Z: 中存在的盘符根目录；新盘符需重启发现，UNC 共享须显式配置。非空配置仍作为完整覆盖，POSIX 使用冒号、Windows 使用分号分隔；配置的根全部失效时返回空范围，不自动扩大。

`defaultProject` 返回允许根内可读/可进入的规范默认目录，优先运行用户主目录，其次服务cwd与可用根；没有可用目录时为null。只供首次目录浏览和未选项目的全局设置上下文，不创建或打开项目/会话。项目列表不再为零会话身份注入WebUI源码cwd。显式项目根 `/` 可包含子目录，根校验和系统权限继续生效。

返回 gateway 状态；`version` 读取服务加载时实际安装的 Pi package metadata，不写死。`mediaLab=true` 表示当前进程已挂载新实验室接口；更新静态文件不会自动启用旧进程缺少的 API。

```json
{
  "ok": true,
  "version": "1.0.2",
  "authRequired": false,
  "projectRoots": ["/workspace"]
}
```

设置 token 后，本接口本身也需要有效 Cookie 或 Bearer token；未登录页面只读取最小的 `/api/access/status`。

### 状态能力与关联接口

本节按能力键查找对应 REST、WebSocket 与工具契约。能力为 true 表示当前进程提供该接口，不证明资源已安装、worker 已加载或外部服务可用。

运行能力包括 liveRecovery/extensionDrafts/sessionSearch/runtimeConfiguration 标记。主连接 get_messages.webLive 为有界partial/tool展示快照；Pi 1.3 最终工具参数解析失败时保留 argumentsError，恢复预览最多8192字符并计入原有预算，最终原生记录保持完整。网页只按文本展示错误，原生 validation 拒绝执行损坏参数。广播增加webRuntimeId/webSequence；主WS新增 ack_extension_draft、get_runtime_configuration、restart_runtime（空闲持久线程，runtimeId/expectedRevision/confirmed）。GET /sessions/search?q&cwd?&offset?&searchId? 提供受保护、可取消、有界原生正文跨线程检索。完整字段、预算、实际信任、配置修订、重开互斥与接受ACK语义见 [NATIVE_COMPLETION.md](NATIVE_COMPLETION.md)。不添加裸导航/工具权限、不存持久聊天副本。

原生设置：GET `/api/pi/settings/native` schema 提供 `defaultTools`（type=tools、choices/defaults/platform、maxEntries=1024/maxNameLength=500）、`codemode.mode`（on/only）、`codemode.inlineBudget`（0–1000000）与 `defaultProjectTrust`（ask/always/never、globalOnly）。PUT 接受普通／自定义工具名和顺序 +/- 条目；普通名称替换，只有修饰符时修改继承选择，重复修饰符保留，重复普通名拒绝。null 删除本层覆盖，OhMyBuddy [] 不默认启用内置工具，扩展工具可能仍自动激活；受信项目修饰符叠加全局 [] 不恢复默认。信任策略仅全局写入，项目范围即使 null 也拒绝。保存返回 requiresRuntimeRestart=true，不改变现有实例或逐项目信任决定。Pi 1.7 起，快照的 environment 仅报告 offline 和 versionCheckDisabled，不再返回 telemetry，旧 enableInstallTelemetry 不在 schema 内，提交该字段返回 400。完整语义见 [NATIVE_SETTINGS.md](NATIVE_SETTINGS.md)。

`browserNotifications=true` 标记设备Web Push订阅与任务通知后端。`GET /notifications`、`POST /notifications/key`、`POST /notifications/status`、`PUT/DELETE /notifications/subscription`、`POST /notifications/test` 复用认证和Origin，响应no-store；只公开VAPID公钥，订阅绑定当前访问身份，关闭/撤销停止后续推送。参数、限额和HTTPS/手机要求见 [NOTIFICATIONS.md](NOTIFICATIONS.md)。

`/settings/subagents` 提供内置 pi-subagents 的状态与模型/思考配置，返回 `plugin.managedBy:"pivane"`、`canInstall:false`、`upgradeFrom:null`。旧 `/settings/subagents/install` 和 `/settings/subagents/upgrade` 保留确认和修订检查，但返回 400，提示组件随 OhMyBuddy 安装或更新。未安装、停用或版本不匹配时不能保存，ready 不代表已加载进当前 worker。原生资源清单的内置包增加 `managedBy/name/version`，内置资源开关保存到 `pivaneBuiltins.subagents`；内置包不允许通过通用包操作独立安装、移除或更新。字段、修订和范围见[子 Agent 专属设置](NATIVE_SETTINGS.md#子-agent-专属设置)。

当前绑定 Pi 的应用对 `POST /settings/updates/review {action:'update'}` 返回 409，需同时更新 OhMyBuddy 与已验证适配；备份、重启和应用票据保留原语义。

保存的线程模型／新线程默认不在当前可用目录或缺少认证时，受管启动保持可连接的原生 unknown 模型状态；`get_available_models` 仍返回真实目录，使用既有 `set_model` 明确恢复。不会写入替代默认／model_change 或自动发请求。本次显式 CLI／用户选择、合法扩展／虚拟模型与从未选择过的原生发现保持原生语义，详见 [模型选择](PROVIDER_SETTINGS.md#会话模型快速选择)。

原生资源清单包含 `builtin:mcp`、`builtin:codemode`、`builtin:tool-search`、`builtin:llama.cpp`，沿用 `path/enabled/override` 开关语义；它们不是可独立安装的 npm 包。新增或更新可识别的旧 `pi-mcp-adapter` 包返回 400 管理说明，移除旧声明仍可执行。原生 MCP/Codemode 不新增 OhMyBuddy MCP HTTP 网关；嵌套工具事件沿用原生 `parentToolCallId`，当前工具调用仍受权限钩子。旧配置的显式停机迁移见 [MCP.md](MCP.md)。

`GET /api/pi/settings/models` 的 `customProviders` 在自定义模型使用 `openrouter-images` 时返回 `checkOpenRouterImageEndpoint:true`，供设置页提示核对模型端点。

`nativeMcpManagement=true` 标记 MCP 网页接口：

- GET `/settings/mcp?cwd&scope=global|project` 返回 `{cwd,scope,revision,globalRevision,trust,autoEnableCodemode:{global,project,value},servers,inherited,capabilities}`，只读取配置。`servers` 仍仅含本层条目；项目范围的 `inherited` 仅列没有同名项目条目的有效全局服务器 `{name,enabled,exposure,transport}`，全局范围为空数组。`globalRevision` 用于跨项目核对全局配置，不能替代保存所需的 `revision`。服务器含 name/scope/valid/enabled/exposure/timeout/transport 与脱敏 config、secretFields；私密值为 null，`secretFields[字段路径]={present:true}`。四种 exposure 为 codemode/deferred/direct/hidden；输入兼容别名 codemode-deferred 在 DTO 中规范为 codemode。toolExposure 保持原始工具名／模式顺序。损坏 JSON 整体失败，无效服务器只返回安全状态。Pi 规范化命名冲突的后续条目返回 valid=false/error=MCP_NAMESPACE_CONFLICT；PUT 对新增的同范围或当前受信跨范围冲突返回同一错误码，保留完全同名的项目覆盖。
- 完整 MCP 配置的 `config.protocol` 接受 `auto` 或 `2026-07-28`，省略或移除时由原生客户端协商。项目部分覆盖继承连接协议。
- Pi 1.0.2 的已有项目部分覆盖返回 `override:true`，enabled/exposure/timeout/transport 描述合并后的值，config 只投影项目自身字段，不返回继承的全局连接／凭据。无 command/url/type 的项目 entry 仅可含 enabled/exposure/toolExposure，须有有效同名全局基础；null 移除本层键恢复继承，逐工具 map 整体替换。完整项目配置与全局配置保持原语义。
- PUT `/settings/mcp` 接受 `{cwd,scope,expectedRevision,confirmed:true,action:'upsert'|'patch'|'remove'|'preferences',name?,config?,patch?,autoEnableCodemode?}`。普通控制字段直接提交、null 移除；command/args/cwd/url 和 env/headers/OAuth 字符串用 `{op:'keep'|'replace'|'remove',value?}`，maps 按字段提交，oauth.callbackPort 为整数／null，oauth.clientRegistration 为普通枚举 auto/dcr/cimd（null 移除，GET 原值回显，不列入 secretFields）；新增 oauth.clientName 与 oauth.authServerMetadataUrl 沿用私密操作和 presence-only DTO。description 为普通文本（编辑上限 4096 JS 字符），null 移除。auth.provider 为非秘密字符串，按字段更新并保留未知 auth 成员，provider:null 移除该字段、auth:null 移除整个块；仅全局 HTTP、HTTPS／原生 loopback 地址可用。URL／OAuth 回调由原生 validator 校验。新增或改变 provider 时如仍有不区分大小写的 Authorization header，返回 MCP_AUTH_HEADER_CONFLICT；无关修改不删除既有凭据。省略保留现值与未知字段；不能直接把 GET 脱敏 config 回传。偏好 null 恢复默认／继承。项目写入须受信，成功 requiresRuntimeRestart=true，保存不连接或重载。
- GET `/sessions/:id/mcp?cwd&runtimeId` 或 POST 同路径 `{cwd,runtimeId,action:'snapshot'|'reconnect'|'login'|'logout',server?,confirmed:true}` 操作已有唯一持久 worker，不自动打开关闭的会话。非 snapshot 须明确 server／确认；旧 runtime、忙碌、后台工作或跨线程拒绝。返回 `{runtimeId,servers,tools,notices,outcome}`，outcome 为 completed/failed/cancelled/unknown；native handler 缺失时未知，不按工具注册推断健康。MCP 工具因参数名无法直接声明、且实际暴露为 codemode 时，快照中的该工具带 `directSchemaRejected:true`。运行 scope 不由当前磁盘追认。
- 网页原生 OAuth 沿用待确认输入；`gateway_mcp_authorization` 只在当前管理槽投影 `{authorization:{server,url,runtimeId}|null}`，重连快照 `mcpAuthorization` 可恢复正在处理的链接，完成立即清除。不写新凭据存储；URL 是待授权输入，不用于日志。迟到／未知私有 `pivaneMcp` 响应全部截获。操作参与 worker 生命周期，浏览器超时／断线不取消，也不自动重放。
- 配置及运行响应 no-store，错误只为 `MCP_*` 安全代码；修订覆盖两范围 MCP、设置、trust 与 cwd。已保存配置与实际加载独立核对，细节见[原生 MCP](MCP.md)。

`GET /settings/native/resources` 返回 `globalRevision`、`skillBatchLimit:50`。`PUT /settings/native/resources` 在原有 `cwd/scope/state/confirmed/expectedRevision` 下接受 `resourceId` 或 `resourceIds` 二选一；后者仅用于 1–50 个不同技能，同范围一次写入。跨项目分配不是跨文件事务，详见[分配项目](NATIVE_SETTINGS.md#技能与-mcp-分配项目)。

`nativeSettings`、`nativeResources`、`projectTrust`、`modelAdvanced` 标记原生配置增强。设置 `/settings/native`、`/settings/native/trust`、`/settings/native/resources`、`/settings/native/packages`、`/settings/native/skill` 和 `/settings/models/advanced` 的方法、修订、范围和限额见 [NATIVE_SETTINGS.md](NATIVE_SETTINGS.md)。`GET /settings/native/resources` 另返回 `featuredSkills: [{id:'ppt-master',scope:'user'|'project',enabled:boolean}]`（可能为空），另有 `featuredSkillNeedsReview:boolean` 指示候选技能声明无法核实；featuredSkills、packages 和技能资源可带展示用 `version`，packages 带 `updateMode`，显式检查更新后带 `updates`，检查接口 `POST /settings/native/packages/updates` 见 NATIVE_SETTINGS；资源快照的 `packageChangelogs:true` 启用 `POST /settings/native/packages/changelog {cwd,scope,source,expectedRevision,expectedVersion}`，只读已安装包的版本绑定日志，返回 status（ready/missing/disabled）、content、version 及有效时的包内 path/内容 revision，128 KiB 上限、两项并发；冲突409、超限413、并发429，完整读取与安全预览契约见 [原生设置](NATIVE_SETTINGS.md)。成功更新包的响应可带 previousVersion/version；只代表原生目录已发现且声明了匹配来源的本地技能，不证明依赖或运行会话已加载。主连接新增 `get_native_resources` 返回当前 worker 的实际 trust/资源来源，不返回系统提示正文或工具 schema；最多3000项/512KiB，不扩展裸 RPC 白名单。`/activity.nativeSettingsBusy` 供空闲部署检查。受管扩展原生换会话或直接导航被取消，网页入口保持。

`systemPrompts=true` 标记系统提示词管理：GET `/settings/system-prompts?cwd` 返回 global/project × append/base 原生文件正文、推导来源、整体 revision 和 64 KiB 单文件预算；PUT 接受 `{cwd,scope,kind,content,expectedRevision}`，content=null 恢复默认/继承，成功返回 `{ok:true,requiresReload:true}`。修订覆盖四文件内容/身份和原生配置/trust，冲突409不覆盖，保存不重载或中断 worker。主连接 `get_system_prompt` 通过当前 worker 私有资源管道读取正文、基础/追加输入、上下文文件、Skills、实际工具、时间与运行身份，1 MiB 超限整体失败；`configured` 为当前文件与实际信任推导来源，`matchesSavedFiles` 仅比较基础/追加与信任，无法核对为 null，不表示最终服务商请求一致。原 `get_native_resources` 继续不返回正文；读取不调用模型、不写历史、不广播私有结果。完整失败、草稿与生效语义见 [NATIVE_SETTINGS.md](NATIVE_SETTINGS.md#系统提示词查看与编辑)。

`sessionTransfer=true` 启用 `POST /sessions/:id/export` 和 `POST /sessions/import`。请求体、格式、预算和重试语义见[会话导入导出](SESSION_TRANSFER.md)。

`historyPresentation=true` 表示search_history结果和get_history_entry增加replyStage（assistant）及summaryType（摘要），与会话树共用完整原生记录的阶段判定；先判定再做关键词/类型/书签/分页过滤，当前尾段只有原生空闲且无pending messages才可判final。旧响应缺字段时保持通用AI回复，原查询参数与正文投影不变。界面角色/时间/阶段共用，焦点轮廓改为内侧显示，不增加写入、导航或模型调用。

`treePresentation=true` 表示会话树增加原生回复阶段投影；`get_session_tree.rows[].replyStage` 为 progress/final/pending/stopped/error/unknown，完整树判定后再分页/折叠，运行尾段需原生空闲后才能标final，跨摘要或旧记录信息不足为unknown。timestamp优先消息时间并保留合法0，前端按本地时间显示；没有新写接口或权限。缺少字段的旧响应保持通用AI回复展示。

`sessionTree=true` / `historyBody=true` 标记可读会话树、受控导航和正文优先搜索。主WS新增 get_session_tree（有界分页/折叠/定位）、navigate_history（entryId/expectedLeafId/revision/summarize/customInstructions?）与 cancel_history_navigation（navigationId）；当前持久worker/空闲互斥，原生可选分支摘要，预约暂停、草稿仅调用者返回，无文件回滚或自动发送。get_state.webNavigation / gateway_navigation为无正文修订状态，取消ACK不提前解锁，错误后重读位置，超时不重放。搜索新增conversation筛选、详情新增view=body|record，助手筛选不搜索工具参数，纯工具型助手归tool。完整预算、持久化与失败语义见 [HISTORY.md](HISTORY.md)。

`historyArchive=true` 标记主连接已开放只读的压缩前问答回看 `get_history_archive`（index/turns/process 三种视图），见 [3.11](#压缩前问答回看)。

`historySearch=true` 标记主连接已开放原生历史搜索、分页预览和原生 label 书签。新命令 search_history/get_history_entry/set_history_bookmark 只作用于当前已打开的持久 worker，侧聊和 no-session 拒绝；不增加裸 RPC 透传或独立聊天历史。完整参数、修订和限额见 [HISTORY.md](HISTORY.md)。

`composerTools=true` 标记原生模板 CRUD、内置命令 Web 映射目录、项目文件搜索和主 WS `reload_resources` 已启用。REST 包括 `GET /composer/catalog?cwd`、`GET/PUT/DELETE /composer/template` 与 `GET /composer/files?cwd&q`，复用 token/Origin，响应 no-store。模板写入使用 scope/name/content/expectedRevision，修订冲突 409；重载成功广播 `gateway_commands`。完整字段、限制、命令映射及未接入项见 [COMPOSER_TOOLS.md](COMPOSER_TOOLS.md)。

`fileBrowser=true` 标记项目浏览接口 `GET /files/list?cwd&path&hidden` 和 `GET /files/search?cwd&q&hidden`，可在没有会话 worker 时使用。只返回经项目／私密路径及描述符验证的文件和目录元数据，`entries` 含 `name/path/kind/link`，`partial` 明确扫描是否不完整；目录按需读取，文件名搜索覆盖未展开目录但跳过目录链接及常见依赖／构建目录。2 并发、3 秒扫描预算，目录最多返回 500 项、搜索最多返回 100 项；参数、范围与错误见 [FILE_VIEWER.md](FILE_VIEWER.md#目录与文件名搜索-api)。

`fileRoots=true` 标记独立于会话 cwd 的多目录浏览：`GET/POST /files/roots` 读取／修改按项目保存的关联目录（`expectedRevision`、最多16根）；`GET /files/directories?path` 安全选择服务器目录；`GET /files/resolve?cwd&path` 返回文件所属根与是否已关联，不读取正文或自动授权。关联根只是导航偏好，不更改会话、工具权限或交付分支。字段与错误见 [关联目录 API](FILE_VIEWER.md#关联目录-api)。

`filePreviews` 启用 `GET /files/preview`，`fileDownloads` 启用 `GET/HEAD /files/download` 与 `/deliverables/download`，`deliverables` 启用 `GET /deliverables`。运行实例通过 `fileLimits` 公布限额。参数、响应与分支可见性见[文件预览、下载与交付](FILE_VIEWER.md#类型化预览与交付-api)。

受管主会话的模型专用工具 `ask_user_question` 接受 `questions`（1–4 项，问题文字须唯一）和可选 `timeoutMs`（1000–1800000，默认 1800000，整组问题共用的作答时限）。每项含 `question`（1–1000 字符）、可选 `header`（最多 24 字符的短标签）、`options`（2–8 项 `{label, description?}`，label 1–120 字符且唯一，description 最多 240 字符）、`allowCustom`（有选项时默认 true）和 `placeholder`（最多 120 字符）。省略选项时为文字问题；回答最多 4000 字符。

直接发送第一题，不再预先发送 confirm。计时从第一题发出时开始，翻题和重连不重置。每题按顺序复用一个原生 `extension_ui_request` select/input 及 `extension_ui_response`：select 的 value 为选项 label、允许时为自写文字、空字符串表示跳过；通用对话框仍可选“其他 / Other”后再发 input。不增加 RPC 命令或第二份提问存储。同线程只允许一项此工具等待；刷新／重连使用现有 pendingUi 快照。结果在文本及 `details.pivaneQuestion` 返回 `{status,cancelled,answers}`，status 为 `answered|cancelled|timed_out|aborted|unavailable`；仅 answered 的 cancelled=false 且 answers 每项为 `{question,header?,answer,selectedIndex,custom,skipped}`，其他状态 answers 为空数组。selectedIndex 为零基选项索引或 null；skipped 的 answer 为 null。停止沿用原生工具 signal 和 worker 生命周期，不将超时或取消视为默认答案。

`fileViewer` 启用 `GET /files/content?cwd&path`。响应字段、项目范围、UTF-8 限制与错误码见[文件正文 API](FILE_VIEWER.md#只读-api)。

模型侧使用 [0.91 独立工具](BUNDLED_CAPABILITIES.md#安装与配置)。网页控制仍使用 `status`、`cost`、`steer`、`stop`、`interrupt` 和 `resume`。模型侧 `subagent_stop` 的 `ids` 数组不会改变网页控制的单个 `id` 契约。

`subagentRuntime=true` 标记 pi-subagents 运行适配：`webControls`/`gateway_controls` 增加 `subagents:{snapshot,background,foreground?}`。`foreground` 是当前 worker 最多 20 条前台运行展示记录，每项仅含 `id/kind/label/state/startedAt?/endedAt?`。相同 id 优先展示后台快照，前台记录只驱动展示。`snapshot` 为 null 或 `{version:1,generatedAt,runs:[{id,kind,label,state,startedAt?,updatedAt?,endedAt?,activity?,agent?,model?,thinking?,hostStep?,children?}],omitted:{runs,children}}`，由插件的状态快照规范化而来，不再出现在通用扩展 widget 中。`activity` 为 `{state?:'active_long_running'|'needs_attention',currentTool?,currentToolStartedAt?,lastActivityAt?,turnCount?,toolCount?}`；步骤节点的 `agent/model/thinking` 是插件报告的角色、模型与思考等级；`host-step` 节点的 `hostStep` 为 `{kind:'command'|'ci'|'gate',state?,verdict?,detail?,stale?}`，不含报告路径。未知取值丢弃。比较时忽略 `generatedAt`，内容不变不增加修订也不广播；原始 `subagent-async`/`subagent-inspect` widget 事件不转发给浏览器；`background` 为 null 或 `{supported,active,sources}`，active 表示会话因后台子 Agent 或待送达完成通知而保持。主 WS `subagent_control` 接收 `{method,params}`：`status`（可选 `id`，查看记录需 `id`+`view:'transcript'`+`lines≤500`）、`cost`、`steer`（`id`,`message≤8000`,`mode:'steer'|'follow_up'`，可选 `index`）、`stop`（`id`）、`interrupt`（`id`,可选 `index`）、`resume`（`id`,`message`,可选 `index`）；不开放 spawn、manage、目录或任意参数。响应只含 `text/state/isError/snapshot`、steer 的 `delivery:'delivered'|'queued'`（缺省表示插件未给出送达回执）、resume 的新运行 `runId`，或 `cost`（usage 不含子会话路径）。未收到确认的修改返回“结果不确定”，不自动重试。`/activity.runtimes[].backgroundWork` 与维护空闲检查同步。

`runtimeControls=true` 标记主 WS 已支持 stop_and_recover/take_queue/ack_recovery、get_state.webControls 与 gateway_controls；`durableQueueRecovery=true` 表示支持持久主线程排队意图日志和 `get_recovery_payload {recoveryId,runtimeId,revision}`。恢复载荷只在显式读取时返回，元数据快照不附带完整 base64；新客户端 ack_recovery 也携带 runtimeId/revision。日志保留原稿与可验证的变换结果，不自动重发，临时／旧运行实例仍按文字内存恢复。明确删除成功后才清理对应日志，附带失败返回 queueRecoveryWarning。`extensionStatus=true` 标记扩展文字状态的内存快照。完整契约见 [NATIVE_CONTROLS.md](NATIVE_CONTROLS.md)。

`manualUnread=true` 标记已启用持久线程的手动未读接口；`projectIdentity=true` 标记项目路径 resolve 和 recent 别名归一化契约。需新后端启用，旧后端前端隐藏未读操作并保留原路径行为。

<a id="browser-assistant"></a>

### 浏览器助手（browserAssistant）

`GET /api/pi/status.browserAssistant=true` 表示受管 Playwright MCP 入口可用，不代表已启用、浏览器已就绪或当前 worker 已注册。管理接口复用工作台身份、Origin/CSRF 和维护准入，响应 no-store。

- `GET /api/pi/browser` 返回 `{enabled,headless,revision,component:{version,playwrightVersion,available,source,installing,error},running,sessions,busy,host:"deployment",persistentLogin:true,engine:"playwright-mcp",server:"ohmybuddy_browser"}`。version 为 MCP 版本；sessions 为已调用浏览器且未确认关闭的受管任务数。状态保守保留不确定调用，不暴露资料路径、Cookie 或调试地址。
- `PUT /api/pi/browser` 接受 `{revision,enabled:boolean,headless:boolean}`，修订冲突409，未知设置保留。存在相关活动任务、未结束的原生调用或正在启动的 worker 时返回忙碌。保存后回收已加载旧配置的空闲 worker；其他既有 worker 在空闲重开后生效。
- `POST /api/pi/browser/install {}` 显式运行锁定版本的官方 Chromium 安装器，写入外部缓存。断线不释放实际安装任务，不自动重试或提权。
- `POST /api/pi/browser/close {}` 回收使用过浏览器的空闲 worker，由 Pi 关闭 MCP 与浏览器；保留原生会话和登录资料。相关任务未结束时返回409。
- 错误使用安全的 `BROWSER_*` 代码，包括 `BROWSER_BUSY/BROWSER_REVISION/BROWSER_SETTINGS/BROWSER_SETTINGS_INVALID/BROWSER_INSTALL_FAILED/BROWSER_UNAVAILABLE`，不返回输入值或网页异常正文。

自研 `omb_browser`、`/browser/tool` 和 `/browser/control` 已撤回。扩展使用公共 `pi.registerMcpServer` 注册官方 stdio 服务器；工具以 `mcp__ohmybuddy_browser__browser_*` 命名，schema、执行、codemode、状态与重连由 Pi 和官方 MCP 提供，worker 内部导航凭据不能调用浏览器管理接口。对话资料按原生会话 ID 隔离，默认输出在项目 `browser-output/<会话ID>/`。

`GET /activity` 保留 `browserBusy/browserRunning`：前者表示组件／设置管理操作，后者保守表示存在尚未确认关闭的浏览器任务。原生工具沿现有 worker 生命周期投影执行；停止后的 MCP 注销和连接清理完成前，仍按原生调用保持忙碌。浏览器运行时阻止维护，关闭后才能备份私密资料。使用和边界见[浏览器助手](BROWSER.md)。

### 消息渠道（messageChannels）

`GET /api/pi/status.messageChannels=true` 表示消息渠道接口可用，不表示微信组件已安装或账号已连接。以下接口沿用工作台身份、Origin/CSRF、维护准入与 no-store；worker 内部凭据不能管理渠道。

- `GET /api/pi/channels`：返回配置 `revision`、组件 installed/version/availableVersion/sources、脱敏 accounts、bindings、已允许 peers、最近 60 条 jobs（含 `sentChunks`、`sentMedia`、`waiting`、`kind`、`blocksFollowing`、`retryCount`、`nextAttemptAt`、`deliveryError`、经过筛选的整数 `platformCode`、有界 `deliveryIssues:[{name,reason}]`）、当前登录的二维码布尔矩阵/status/expiresAt 和 capabilities（`text`、`images`、`files`、`fileInput`、`voiceText`、`voiceAsr`、`quotes`、`deliveryModes`、`slashCommands`、`typing`、`proactive`、`threadResults`）。没有账号 token、微信 context token、登录验证码或消息正文。
- `POST /api/pi/channels/weixin/actions`：共同字段 `{action, confirmed:true, expectedRevision}`。操作在 await 前预占互斥；冲突 409，其他失败 400，结果不确定不自动重放。当前支持 `install`、`uninstall`、`login`、`cancel-login`、`verify-login`、`account`、`voice-asr`、`bind`、`delivery-mode`、`startup-notice`、`unbind`、`unbind-bot`、`stop`、`recover`、`acknowledge`。
- `cancel-login` 需要 loginId；`verify-login` 需要 loginId/code（1–12 位数字）；登录最多五分钟，通过 GET 查询进度，不由浏览器重复提交登录请求。
- `account` 需要 accountId/enabled/allowedUsers（最多 100 个 1–256 字符 ID）；启用必须有非空允许列表。`bind` 需要 accountId/peerId/cwd 和 sessionId，或显式 newSession=true；可带 `replyMode:'all'|'wechat'`（默认 all，旧绑定缺失同样为 all），分别接收全部线程最终结果或仅微信发起的回复，以及布尔 `startupNotice`（默认 true，未传时保留原绑定值或默认开启），控制服务启动连接就绪后是否向该聊天发送不进入线程上下文的微信上线提示（缺少或过期的微信回复上下文静默跳过，60 秒冷却）。`startup-notice` 需要 `bindingId` 和布尔 `startupNotice`，单独切换已绑定聊天的启动提示设置。绑定保存生效时间与最近已完成轮次边界，接收尚未结束的任务，不补发历史。`unbind` 需要 accountId/peerId。`bind` 改带 `botProfileId`（不带 cwd/sessionId）时把这个聊天连接到该 Bot 的主聊天：绑定记录多出 `bot:{profileId,windowId,main}`（当前 Bot 窗口）和 `bots`（连接过的 Bot，最多 20 个，含当前）；cwd/sessionId 跟随窗口的当前代，换代时改指向新代，每次运行前再核对一次。`unbind-bot` 需要 accountId/peerId/botProfileId，断开一个 Bot；断开的是当前 Bot 时转到下一个仍可用的已连接 Bot，没有则删除绑定。连接 Bot 的聊天里 `/切换`（`/bot`）、`/话题`（`/topic`）切换 Bot 和话题，绑定 ID 不变；Bot 的 `/new` 新建并进入话题，`/name` 只改话题标题，`/model`／`/thinking` 持久保存整个 Bot 的后续回复设置；`/resume`／`/reset` 不执行原生语义。`/help advanced`、`/status detail` 与其余命令范围见 [Bot 指令表](BOT_MODE.md#在微信里聊)。已连接 Bot 的定时结果和它主动发的消息（按 Bot 的安静时段与每日上限放行）也发到这个聊天，不是当前 Bot 窗口时前面带名字，渠道 jobs 的 `kind` 分别为 `cron`、`bot-push`。微信发起的 Bot 回合等待 Bot 确认时，渠道向发起的聊天发送短编号；该聊天回复「同意/拒绝 编号」生成 `kind:'approval'` 的 job，只回答那一个仍在等待的确认（一次性、仅内存保存、不经模型）。最多 10 个账号、200 条绑定、500 个已允许聊天；临时及管理助手线程不接受绑定。
- `accounts[].connection` 可为 `starting`、`connected`、`disabled`、`error`、`expired`；`diagnostics` 为当前进程的 `failures` 及可选的 `lastPollAt`、`lastSentAt`、`retryAt`（毫秒）、`loginExpired` 和 `startNoticeFailed`。最近接收时间见 `peers[].lastSeenAt`。`jobs[].inputIssue` 标识未提交模型的入站失败提示，投递状态指提示本身。
- `voice-asr` 需要 `accountId` 和 `modelId`。只有在展示转写目的地并确认后才提交当前 `/api/pi/composer/transcription` 的 `defaultModelId` 与 `catalogRevision`（取 `revision`），绑定扫码用户；`modelId:null` 关闭。`accounts[].voiceAsr` 返回选定 ID 或 null，不返回授权标识。备用转写是后续单条无微信文字的 WAV/MP3 语音上传授权，不适用于其他用户。提交中断记 `asr-interrupted`，不重放。
- `/media`、`/result` 和 `/confirm` 仅允许纯文字指令。前两者不启动生成；`/confirm` 匹配多张时只列出候选。纯数字仅按接收指令时已送达的最新同聊天列表（同绑定、同原生线程，最多 8 张，30 分钟）映射到固定 ID，实际执行前再核对。微信附件使用同一 `/uploads/read` 和工具授权，来源须同时有原生回合开始记录及当前分支对应消息末尾的规范附件标记；引用文字不授予文件访问权。
- `delivery-mode` 需要 `bindingId`、`deliveryMode:'full'|'smart'|'brief'`（默认 full）。`peers[]` 提供 `sentSinceInbound`、`lastSentAt`、`highUsage`、`restricted` 和 `waitingCount`，不表示官方配额。`jobs[]` 的 `summaryOnly` 和 `grouped` 表示节选和合并投递；仅 `delivered` 代表对应通知已确认，合并只在首项计一个文字段。`/ping` 刷新后有积压时状态为 `refreshed`，不另发气泡；`/full [编号]` 固定请求时的来源并重验，不启动新回合。
- `stop`、`recover`、`acknowledge` 需要 jobId。stop 仅请求中止所属微信运行；recover 仅在未开始微信发送且原生当前分支存在已完成结果时恢复发送；acknowledge 不重跑、不补发。

`jobs.status=partial` 表示文字或部分文件已送达，但有附件因 `size`、`limit`、`unreadable`、`unavailable`、`pending` 或 `failed` 未发送；不会自动补发。`typing` 返回最多 100 个脱敏运行诊断 `{accountId,peerId,status,failures,reason}`，不包含票据或上游错误正文。修改指令在提交前持久化为 `dispatching`；重启或未知结果转 `uncertain`，Slash Command 不提供 `recover` 自动补运行入口。

`GET /api/pi/cron` 新增 `channelNotifications:{pending,failed,lastError}`；任务的 `weixinNotification:'inherit'|'on'|'off'` 默认为跟随线程；旧任务的默认 false 跟随，原 true 保持推送，显式关闭使用 off。旧客户端提交的布尔 `notifyWeixin` 仍转换为 on/off。`lastError` 仅为 `channel-admission-pending`、`channel-capture-failed` 或 null。运行记录的 `channelNotify.status` 为 `pending`、`accepted` 或 `skipped`；accepted 仅表示渠道持久入队，实际微信送达以渠道 jobs 为准。

`blocksFollowing=true` 仅表示尚未确认的任务执行正在暂停后续普通输入，自 `uncertainAt` 起最多 5 分钟，之后自动继续；没有 `uncertainAt` 的旧记录不暂停。`status='ready'` 且 `reason` 为 `reply-context-missing` 或 `reply-context-expired`（微信 sendmessage `ret=-2`）表示结果等待下一条微信消息建立新上下文后自动发送，不阻塞聊天。保留旧原因标识，不将 -2 解释成确定的超时或次数阈值。收到上下文后转 `reply-resuming`，每条最多尝试 3 次，超过一天转为 `failed` 或 `partial` 不再补发。明确拒收文字中段后仅在分段指纹一致时继续，变化记为 `reply-changed`；发送失败、部分送达及已开始发送的 `uncertain` 不阻塞后续消息。`retryCount` 统计已确定未发送项的自动重试；`deliveryError` 仅保存内部原因标识，不包含服务商正文。`nextAttemptAt` 是原生回复读取／完成核对的最早重试时间。未建立回复上下文的线程／定时结果保持 `ready`，收到上下文后继续。`deliveryIssues` 还区分 `media-upload-failed`、`send-unconfirmed`、`wechat-rejected`、`wechat-rate-limited`、`connection-unavailable`。状态、队列预算、组件来源与存储见[消息渠道](MESSAGE_CHANNELS.md)。原生私有命令标记 `channels-v1` 不加入公开 RPC 命令白名单；`pivane-channel-message` 是唯一聊天正文，`pivane-channel-turn` 记录运行状态和回复条目 ID。`pi-native-input` 仅在原生祖先链、会话 ID、运行开始记录、渠道／消息 metadata、正文偏移及图片数匹配时，把该 custom message 只读投影为 user 并去掉投递说明；不改 JSONL，也不把其他 custom／定时／子任务消息归为用户。浏览器只按真实回执显示送达，不以模型输出结束推断微信收到。`pivane-thread-turn` 保存普通受管轮次起止、来源及最终回复 ID；`jobs.kind='thread'` 仅持久化原生轮次引用与固定接收绑定，恢复时重读当前原生分支。微信原发起者和定时任务分别沿用既有渠道／调度回执，避免重复投递。网页 `stop_and_recover` 对独占中的微信轮次直接中止，保留其原生结算互斥。

### 办公文档附件（documentUploads）

状态 `GET /api/pi/status` 返回 `documentUploads` 和 `documentUploadLimits:{fileBytes:20971520,files:5}`，以及 `attachmentUploads` 和 `attachmentUploadLimits:{fileBytes:104857600,batchBytes:209715200,files:8}`。原生描述符组件不可用时能力为 false，接口拒绝。格式、存储与解析预算见[办公附件](COMPOSER_TOOLS.md#上传办公文档与-pdf)及[通用原件](COMPOSER_TOOLS.md#通用原件附件)。

- `POST /api/pi/uploads?cwd&sessionId&requestId&name&purpose?`：持久线程原件上传，Content-Type 必须为 application/octet-stream。Office/PDF 非空原始字节最多 20 MiB，其余普通文件最多 100 MiB；可选 `purpose=image` 保存经核验的图片原件，网页图片入口仍限制 6 MiB。requestId 为 1–160 字符的字母/数字/点/短横线/下划线/冒号，首字符为字母或数字；name 为不含路径分隔符或控制字符的 1–240 字符文件名。返回 `{reference:{id,revision,name,format,size},marker,reused?}`，id/revision 是 64 位小写 hex。先预占两项操作额度再读取 HTTP body，不自动解压请求 body。重复同一规范 cwd/sessionId/requestId 只返回相同原件，参数或字节不同返回 DOCUMENT_CONFLICT，不覆盖。
- `GET /api/pi/uploads/status?cwd&sessionId&requestId`：仅查询同一上传标识的已保存原件，返回 reference/marker。404 只表示尚未找到已发布原件，不表示在途上传已取消，不能据此自动重传。
- `GET /api/pi/uploads/library?cwd`：我的上传列表，只返回允许项目内的原件元数据 `{items:[{id,revision,name,format,size,sessionId,createdAt}]}`。跳过已标记删除项，不读原件正文、不判断能否清理；下载或复用时另行校验。
- `POST /api/pi/uploads/reuse`：输入 `{cwd,sessionId,sourceCwd,items:[{id,revision,sessionId}]}`。外层为目标持久对话，内层为同一来源项目中各原上传对话。一次 1–8 个不同原件，核对来源下载资格、原件版本和内容、目标会话后按顺序返回 `{items:[reference]}`。任一失败整批拒绝；不写消息或授予模型访问权。只有用户发送后才按目标分支授权。
- `GET /api/pi/uploads?cwd&sessionId`：从当前完整原生分支返回 `{items:[reference]}`，最多 500 个引用，不启动关闭的 worker。
- 同接口加 `id`：核对引用、描述符及 SHA256 后返回原始字节，使用 attachment、application/octet-stream、nosniff、no-store、sandbox CSP 与同源资源策略。未发送原件可由原上传线程下载；移动后须用已提交 source/target 链、原始原生备份及目标前缀证明同一上传来源，并在读取后核对证明修订与当前 worker。缺失、变化或伪造 header 拒绝；新旧上传格式均支持已证明的移动。新建网页分叉可按服务器登记的来源证明下载其回填问题的精确文档引用，仍核对证明修订、原生文件前缀和线程身份。此例外仅用于下载，不扩展分支列表或 read_document 的资格。浏览器不使用公开静态目录或 URL Token。
- `POST /api/pi/uploads/read`：只允许当前活跃持久 worker 的受限内部凭据；普通工作台 Cookie/Bearer 不能调用。JSON 为 `{id,action?:inspect|read,start?,count?,sheet?,column?,columns?}`，默认 inspect/start=1/count=20/column=1/columns=20。Word start 为正文段落／表格行，Excel 为行，PPT/PDF 为页；全部从 1 开始。count 1–200，PPT/PDF 实际最多 10 页；column 1–16384、columns 1–50。sheet 为准确工作表名，省略取首张表。读取前后核对同一 worker 与当前分支；不存在于分支返回 DOCUMENT_SCOPE，变化返回 DOCUMENT_CONTEXT。原生 `read_document` 工具复用此接口，其结果存入原生 toolResult。

- 同一受限 `/uploads/read` 接口也接受 `{id,action:"materialize"}`，其余读取范围字段不允许；由原生 `get_attachment` 工具调用。服务在当前项目私有 `.ohmybuddy-attachments/<id>/<name>` 排他发布原件副本，返回 `{reference,path,copied:true,instruction}`。每次核对当前分支、原件与目标目录／文件身份、SHA256 和大小；已有相同副本可复用，修改后的副本拒绝覆盖，工作台普通凭据不能调用。原始文件不被执行或解压。操作沿用 document-read 生命周期和维护门禁。

原生用户消息使用规范 `<pivane_document ... />`（DOCX/XLSX/PPTX/PDF）或 `<pivane_attachment ... />`（`format=file|image`）标记保留原件引用，不存二进制或另一份会话。每条消息最多八个原件引用，其中办公/PDF 最多五个。仅用户消息中的有效引用参与分支授权；助手／工具输出不授予读取资格。继承或显式携带原引用的分支可以读取同一身份存储中的原件；单独导入到其他实例不会复制原件。分支属于授权输入，标记本身不是服务器文件路径。

错误为 `{error,code}`：400 DOCUMENT_INPUT/DOCUMENT_SHEET，401/403 访问/作用域，409 DOCUMENT_CONTEXT/DOCUMENT_CHANGED/DOCUMENT_CONFLICT/FORK_ACCESS_CHANGED，413 DOCUMENT_LIMIT/DOCUMENT_STORAGE/DOCUMENT_TIMEOUT，415 DOCUMENT_FORMAT，429 DOCUMENT_BUSY，503 服务关闭或描述符/进程不可用。读取结果提供 format、unit、warnings、范围、truncated、nextStart；Excel 同时提供工作表名、日期系统、单元格地址、原始值、公式与缓存值；公式未保存计算结果时 cachedValue 为 null，不将缺失结果当作零。临时上传目录不对外开放；已保存原件不自动清理。 `GET /activity.documentOperations` 和 worker 的 document-read 生命周期投影参与空闲与停机等待。

### 附件用量与清理（documentStorage）

`/api/pi/status.documentStorage=true` 表示提供以下受身份、Origin 和允许项目范围保护的接口；均为 no-store。不接受文件路径。`draftIds` 可省略或为最多 10000 个文档 ID，供当前页面额外保护未发送草稿，不授予读取权限。

| Method | Path（前缀 `/api/pi`） | 请求与结果 |
|---|---|---|
| POST | `/uploads/storage/usage` | `{cwd,draftIds?}`；返回实例 `totalBytes/count/limits`、当前项目 `items`、`complete/revision/warning`。item 包含 `id/name/size/sessionId/savedReference`；引用状态为 protected/not-found/unverified。有原归属证明的清理残留另带 `deletionPending:true`，只作待核对展示，不能再次清理。不完整时仍可显示用量，但不能清理 |
| POST | `/uploads/storage/preview` | `{cwd,id,draftIds?}`；全局空闲、全部受管运行实例实际退出且引用核验通过后返回 `{ticket,revision,item,expiresAt}`，票据五分钟有效 |
| POST | `/uploads/storage/cleanup` | `{cwd,ticket,revision,requestId,draftIds?,confirmed:true,externalWritersStopped:true}`；一次只清理票据指定原件，返回持久回执 `state:deleted|uncertain`。requestId 沿用上传标识字符集和 160 字符上限；同一编号不重放删除 |
| GET | `/uploads/storage/status?cwd&requestId` | 只查询原请求的已保存回执；404 不表示在途删除已取消，不能自动重提 |

预览和执行同步关闭新的 HTTP/WS 引用写入，暂停后台派发，核对已有 worker 的只读原生状态并要求所有运行实例实际退出，不能用 idle 快照排除扩展后台写入；停止中的 owner 继续阻止新 writer 与清理，失败不视作退出。独立门禁不能由维护 IPC 解锁。保留所有原生分支、受管嵌套会话、分叉凭据、预约、持久排队意图、定时任务与未确认运行的引用，并核对前后文件／目录身份。会话与凭据扫描上限 4 GiB／30000 项；定时 SQLite 经核验描述符复制到私有只读快照，并合并当前连接记录，上限 512 MiB 数据库、64 MiB 所需行、100 个任务和 10000 个未终结运行。未知自定义根、配置损坏、引用不完整或超限均拒绝清理，不追随正文中任意路径。其他浏览器草稿、外部副本和其他文件里的链接仍须由用户核对。

拒绝返回 `{error,code}`，包括 DOCUMENT_STORAGE_BUSY、DOCUMENT_STORAGE_CHANGED、DOCUMENT_SCAN_INCOMPLETE、DOCUMENT_PROTECTED、DOCUMENT_SCOPE、DOCUMENT_INPUT、DOCUMENT_CONFLICT；全局入口忙碌可能返回 503/errorCode。已进入删除发布阶段的 I/O 失败保留不确定凭据和删除标记，不自动恢复、重放或复活同一上传 ID。可验证残留不再被全局扫描当作普通可下载对象：新证据按原大小保守计费；仅有旧格式匹配标记/回执的可验证残留按每项100MiB计入实例及每个线程预算，隐藏未验证名称与归属并给出warning。未知、篡改、链接或替换残留仍拒绝，达到额度仍阻止新上传。没有存储守卫／完整引用提供者时只能列出用量。操作仍计入 documentOperations；详细用户边界见[附件用量与清理](COMPOSER_TOOLS.md#附件用量与清理)。

### 会话外置图片回收（sessionImageStorage）

`GET /api/pi/status.sessionImageStorage=true` 启用附件管理中的会话/Buddy图片入口。以下接口使用正常工作台鉴权与允许项目的 `cwd`，均为 no-store；管理对象为同一身份全局共享图片，不接受客户端路径。

| Method | Path（前缀 `/api/pi`） | 请求与结果 |
|---|---|---|
| POST | `/session-images/storage/usage` | `{cwd}`；返回主库 `totalBytes/count`、`quarantineBytes/quarantineCount`、`reclaimableBytes/reclaimableCount`、`purgeableBytes/purgeableCount`、`retentionDays:30`、`trash:[{id,name,createdAt,images,bytes}]`、`pendingRecords`、`complete/revision/warning`。不完整时不提供可清理候选 |
| POST | `/session-images/storage/preview` | `{cwd,action:"quarantine"|"purge"|"release",recordId?}`；release需要指定系统回收站图片保护记录。全局租约和全部writer退出后返回 `{ticket,revision,action,count,bytes,expiresAt,retentionDays,recordId?,name?}`，五分钟有效 |
| POST | `/session-images/storage/cleanup` | `{cwd,ticket,revision,requestId,confirmed:true,externalWritersStopped:true,externalRestoreReviewed:true}`；依票据隔离无引用图片、永久清理隔离至少30天且仍无引用的图片，或放弃指定已删除会话的图片恢复保护。返回持久回执 `{version,cwd,requestId,ticket,revision,action,ids,state:"completed"|"uncertain",createdAt}`；同编号仅回读结果，不重复执行 |
| GET | `/session-images/storage/status?cwd&requestId` | 仅查询原持久回执；404不表示在途操作取消，不能自动重提 |

`externalRestoreReviewed` 确认已检查系统回收站及外部裸会话副本中的额外引用。正常会话/分支/子会话/Buddy回收站/归档、已登记的系统回收站恢复记录和未确认删除意图继续保护图片；全局检查复用附件引用租约，相关读写计入 `documentOperations`。扫描不完整/超预算、身份变化或仍有原生运行实例时拒绝，不为清理停止worker。隔离不立即释放空间，30天到期也不自动删除；隔离图片仍可由恢复的原生记录读取。预览最多10000个对象，单个对象32MiB，图片库读取总预算4GiB；完整边界见[图片生命周期](development/SESSION_IMAGES.md#删除回收站与图片回收)。

拒绝使用 `IMAGE_STORAGE_INPUT`（400）、`IMAGE_STORAGE_CHANGED|IMAGE_STORAGE_PROTECTED|IMAGE_STORAGE_BUSY|IMAGE_STORAGE_INCOMPLETE`（409）以及复用的 `DOCUMENT_STORAGE_BUSY|DOCUMENT_SCAN_INCOMPLETE|DOCUMENT_STORAGE_CHANGED`；全局准入冲突可能为503。I/O失败保留`uncertain`意图，不确定图片不会再次列为可清理。普通会话删除与Buddy话题彻底删除可附带 `imageDeletionId`、`imageRetention:"trash-protected"|"pending-reference-check"` 或 `imageCleanupWarning`；原生删除成功后的图片附属失败不能冒充会话删除失败。

主连接 `messages.webLive` 在 `running` 且服务端观察到 `agent_start` 时可附带 `elapsedMs`（非负整数毫秒）。该值从本轮首次启动起按单调时钟计算，重复启动沿用，`agent_settled` 清空。缺失时客户端不推算开始时刻。

运行中的 `messages.webLive` 还可包含以下可选字段。

- `retry` 包含正整数 `attempt` 和非负整数 `remainingMs`。服务端根据 `auto_retry_start` 的等待时间和单调时钟计算快照时剩余的毫秒数。收到 `auto_retry_end`、`agent_start` 或 `agent_settled` 时清空。该字段不含服务商报错，倒计时不会触发浏览器提交。
- `failedToolId` 为本轮最近一次 `message_end` 中 `isError` 为真的顶层 `toolResult` 调用 ID，最长 1024 字符。收到 `agent_settled` 时清空。仅当原记录仍存在且显示失败时，浏览器提供定位入口。

网页主连接打开后，按 `webLive.runtimeId` 和 `sequence` 校验带运行实例标记的常规实时事件。仅处理同一运行实例中序号递增的事件。初始化期间的扩展错误和一次性通知仍单独展示。新连接重新从打开快照取值。RPC 响应和会话移除、移动、退出等生命周期控制消息沿用各自的处理路径。

### 任务进度（taskProgress）

`GET /api/pi/status` 的 `taskProgress:true` 表示服务支持内置进度卡。主 WS `open_session` / `open_ephemeral` 的 `messages.webProgress` 与 `get_messages.webProgress` 为 `null` 或 `{version:1,id,plan:[{step,status}],explanation}`；`id` 标识一次已保存的更新。空 `plan` 表示明确清除，不回退到更早计划。每次原生更新或分支恢复广播 `{type:'gateway_progress',progress}`，沿用 `webRuntimeId/webSequence`，初始化按 `messages.webLive` 的边界过滤已包含事件；前端收到进度事件递增运行修订，拒绝较早的异步快照覆盖。

工具 `update_plan({plan,explanation?})` 每次替换完整计划，最多 20 步、每步 1–200 字符，状态为 `pending|in_progress|completed`，至多一项 `in_progress`；说明最多 1000 字符。空白步骤或非法状态拒绝保存。`details.pivaneProgress` 提供该次结果。受管扩展通过 `pi.appendEntry('pivane-task-progress', data)` 保存原生状态，Supervisor 只缓存有界展示投影；不新增独立数据库或计划写入 REST。

恢复读取完整当前 branch 的最新 custom entry，不依赖压缩后的消息列表。最新计划的工具结果离开模型上下文时，扩展通过原生 `context_with_system` hook 在开头的系统消息之后、对话之前补入当前计划数据；不启动额外模型请求。正式线程持久，临时线程随运行销毁，侧聊不注册此工具。停止和 `agent_settled` 不改步骤。用户操作见[任务进度卡](USER_GUIDE.md#任务进度卡)。

### 成果中心（artifacts）

`GET /api/pi/status.artifacts` 表示成果能力；`GET /api/pi/activity.artifactOperations` 为真实读写操作数量。`GET /api/pi/artifacts` 仍返回有界、来源重验的待保存目录；新增 `/artifacts/library` 独立库分页、`POST /artifacts/batch` 逐文件／批量保存、星标、合集、重命名、项目标签、导出、回收站和永久删除（purge 可从任意视图永久删除已保存的库条目，要求 confirmed=true、精确 library ID 及当前 revision；中断的删除在回收站显示为删除待核对／deletionPending），`GET /artifacts/operations/:requestId` 核对不确定写入。`/artifacts/:key/preview|cover|origin|location` 按来源 key 或稳定 library ID 读取。已独立保存的文件不依赖来源会话；删除会话与删除成果副本分开。原交付链接语义不变，source key 仍不是授权。完整字段、确认／修订、预算和错误见 [成果中心](ARTIFACTS.md#预算资格与接口)。

### 定时任务

`GET /status.scheduledTasks=true` 表示服务支持周期与单次任务，`GET /activity.cronBusy` 表示正在保存／调度／核对。`GET /cron` 读取任务、主线程、预算与状态，`GET /cron` 任务同时提供 `lastRun`（最新记录）和 `activeRun`（尚未结束的运行，无则 null），后续的跳过记录不会遮住正在运行或待核对的项。`PUT /cron/jobs` 使用稳定 UUID 和修订保存任务，`POST /cron/jobs/:id/actions` 提供暂停、启用、运行、停止与核对操作。创建主线程使用 `PUT /cron/homes/:profileId`，沿用原生线程身份和工作目录验证。完整字段、去重、时区与费用边界见[定时任务契约](SCHEDULED_TASKS.md#数据与接口)。新任务 `policyVersion:3` 将模型调用次数、累计 Token 与每日配额改为可选（null 不限），工作和文字均默认最长 21600 秒，新建界面默认工作模式；可调整单次费用、停滞和重复错误保护。`PATCH /cron/jobs/:id/policy` 带 revision 和 execution/budget，仅更新策略，保留原时间、目标、启停和历史，也适用于过期单次任务；有未结束运行时拒绝。`GET/PUT /cron/limits` 以同一 revision 原子管理 `limits` 与 `settings:{maxConcurrent:1..10}`。`GET /cron` 提供 defaults/settings，运行返回结构化 feedback 和分类用量；旧策略和终态记录不自动迁移或重放。

### 可选助手档案

`GET /status.agentProfiles=true` 表示可选助手档案接口可用。`GET /profiles?cwd` 返回 `profiles`（不含回收站身份）、按移入时间从新到旧的 `trash:[{id,name,description,avatar,trashedAt}]`、注册表修订、`profileRevisions`（含回收站的所有档案ID到自身修订的映射）和所选项目默认身份；`PUT /profiles` 接受 `{expectedRevision,profile}` 创建或更新档案，回收站身份拒绝更新（409），须先恢复；`PUT /profiles/default` 接受 `{cwd,profileId,expectedRevision}`，`profileId:null` 清除项目默认身份，仅接受已启用且不在回收站的身份。现有 `POST /sessions` 的可选 `profileId` 省略时使用项目默认，显式 null 创建无档案线程。

`profile.avatar` 是头像选择的唯一持久化字段，可省略（更新时保留原值）、为 null、`{kind:'emoji',value}`、`{kind:'image',version}`、`{kind:'preset',id}` 或下述组合配置。预设新选择只接受 `public/pi-avatar-presets.js` 共享目录中的二十四个 ID：旧 `pivane-pebble|pivane-bean|pivane-tile`，以及 `ohmybuddy-drop|ohmybuddy-puff|ohmybuddy-candy|ohmybuddy-sprout|ohmybuddy-mint|ohmybuddy-oat|ohmybuddy-jelly|ohmybuddy-signal|ohmybuddy-peach|ohmybuddy-sunny|ohmybuddy-mochi|ohmybuddy-kuma|ohmybuddy-bunny|ohmybuddy-boo|ohmybuddy-beat|ohmybuddy-sage|ohmybuddy-coral|ohmybuddy-onigiri|ohmybuddy-angel|ohmybuddy-prince|ohmybuddy-lime`。预设对象只能含 `kind`、`id`，不接受路径、SVG 正文或混合字段。读取容忍符合 `^(?:pivane|ohmybuddy)-[a-z0-9]+(?:-[a-z0-9]+)*$` 且至多 80 字符的未知 ID，资源暂缺时仍保留引用；保存同一档案的未变未知引用或仅修改其他字段也保留，但不能新选未知 ID。图片仍只接受本档案已上传的当前 PNG 版本。列表、回收站、恢复和伙伴使用同一字段，既有头像不自动替换。旧版服务不认识新类型时，回退须使用对应版本备份和现有恢复规程，不批量重写头像或历史数据。

组合头像的持久化契约不变，仍严格为 `{kind:'composed',version:1,shape,palette,eyes,mouth,decoration}`，七个字段必填且不接受额外字段。`shape` 为 `pebble|bean|tile|drop|puff|capsule|egg|ghost|onigiri|mochi`；`palette` 为 `graphite|moss|apricot|blue|peach|lilac|oat|mint|butter|tangerine|coral|bubblegum|grape|sky|teal|lime|cocoa|snow|ink`，并保留 `legacy-pebble|legacy-bean|legacy-tile` 原版配色；`eyes` 为 `dot|oval|capsule|display|sparkle|wide|joy|sleepy`；`mouth` 为 `none|smile|grin|open|cat|tiny`；`decoration` 为 `none|sprout|antenna|blush|cat|bear|bunny|bow|flower|crown|halo|headphones|glasses`。小芽支持 `pebble|bean|tile|puff|egg|ghost|onigiri|mochi`，天线支持 `pebble|tile|capsule|egg|ghost|mochi`；猫耳、熊耳、兔耳、蝴蝶结、小花、小皇冠支持除 `drop` 外的轮廓；耳机还排除 `onigiri`；其余装饰支持所有轮廓。新写入须通过共享目录的版本、部件和兼容校验，否则返回 400 `Invalid avatar`。读取允许版本为 1–999 整数、部件为不超过 64 字符的 `^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$` ID；合法但未知的旧配置显示回退形象，原配置保留，仅能原样保存或修改其他字段，不能新选未知部件。版本 1 的已有部件 ID、轮廓与基础配色保留；随机搭配只产生候选，未锁定的嘴部不选 `none`，保存完整部件选择，渲染不再随机。

- `POST /profiles/:id/trash`：`{expectedRevision}`，原子保存 `trashedAt`（ISO）、`trashedEnabled`（原启用状态）和 `enabled:false`，同时清除所有指向该身份的项目默认值；返回 `{ok:true,profile,revision}`。
- `POST /profiles/:id/restore`：`{expectedRevision}`，移除回收站元数据并恢复原启用状态，原本停用的身份仍停用，不重设项目默认值；返回 `{ok:true,profile,revision}`。

两接口沿用档案保存的访问／Origin校验、`Cache-Control: no-store`、注册表 CAS、设置互斥与维护／停机拒绝；未知身份404，修订冲突、重复移入或恢复未移入的身份409。回收站身份仍计入50个上限。没有永久删除，身份数据、头像、学习状态、会话和逻辑助手项目均保留；已有会话保留身份名称并显示 `available:false`，新建／重新加载与后台学习按停用身份处理。

会话序列化字段 `agentProfile` 是保存的身份投影，不能据此推断 worker 已加载。`get_runtime_configuration.agentProfile` 分别返回 saved、savedProfileRevision、loadedProfileId、loadedProfileRevision、loadedConfirmed 与 matchesSavedProfile。旧会话不因新增项目默认身份而追认归属，网页分叉显式继承源身份，导入不会仅因复制旧会话标记而获得绑定。字段限制、保存与重开语义见[助手档案](AGENT_PROFILES.md)。

`GET /status.profileMemory` 返回 `{installed,autoLearn}`，核对私有配置指向的适配 bundle 与本机 SQLite；旧的三轮复盘已停用，`autoLearn` 固定为 false。配置失效时 `installed` 为 false，不隐式切换聊天模型或全局安装插件。`GET /profiles/:id/memory?kind=memories|skills&query=&offset=` 保留为旧版只读兼容接口，分页每次最多50条；其 ready 是数据可读状态，与当前会话是否加载分开。

`GET /status.profileLearning=true` 表示逐项知识管理与后台学习接口已装配（同一 `ProfileKnowledgeService` 实例供路由、后台学习和原生工具共用）。

- `GET /profiles/:id/knowledge?kind=memory|skill&query=&offset=&sessionId=&state=present|deleted|draft|all&target=user|memory|project&category=fact|preference|correction|failure|procedure`：state 可选，省略与 all 均保留全部状态；present 排除已删除条目。状态、target 与 category 过滤均在分页前进行，不改变写入 revision。target/category 均需明确 `kind=memory`，非法值返回 400；project 按项目 scope 选择，user/memory 仅选 profile scope，memory 包含只读旧 failure 条目且不改变其 target。ready 快照增加 `counts:{memory:{total,user,memory,project,deleted},skill:{total,active,draft,disabled,deleted}}`，统计所有未镜像条目，不受 kind/query/offset/state/target/category 影响；total 与子组排除已删除项，deleted 单列，记忆分组与 target 过滤一致。每页最多 50 条（记忆预览 512 字符）、30 条近期回执、不透明 revision，以及 `capabilities`（`operations`、`memory`/`skill` 可写性、`projectWrites:false`、`skillNameMaxLength`、`skillDescriptionMaxLength`（1024，与 Pi 技能描述上限一致）、`maxContentLength`、`journal` 计数与上限）。记忆可用时另有 `usage:{memory:{chars,limit},user:{chars,limit},failure?:{chars,readOnly:true}}`，字数与写入时的上限判断一致。回执带 `origin`（`manual|agent|learning`，由服务端决定）、`learningReason`（仅 learning）、`preview`（记忆正文或技能名与描述，最多约 160 字符）、记忆的 `category`；关于你／长期记忆的回执另带 `target:'user'|'memory'`，分别对应 `USER.md`／`MEMORY.md`，项目记忆回执不带此字段；同一条目之后又有回执时标 `superseded:true`。归档摘要不含 preview。`status` 为 `ready|pending|missing|disabled|unsupported|error`；pending 时 revision 为 null，禁止写入。
- `GET /profiles/:id/knowledge/injection?sessionId=`：只读的下一轮注入预览，用与注入相同的上游格式渲染：`{status,block,truncated?,chars,entries,profile:{chars,entries},project,lastRead}`；带 sessionId 时核实会话归属并加入该目录的项目块，`lastRead` 取会话最近一次 `pivane-profile-memory-read`（含 `chars`/`entries`）。block 最多 64 KiB。
- `GET /profiles/:id/knowledge/items/:itemId`：受限正文（最多 65,536 字符）、条目 revision、`readOnly`/`truncated` 与服务端来源 `{sessionId,entryId}`。
- 档案工具 `session_search` 的 `details.coverage` 保留 `initialSweepComplete` 和 `limited`。首次扫描未结束或受限时，检索结果另带 `details.partialCoverage=true` 与文字提醒。未验证来源不返回正文。
- 未删除的记忆条目被 `memory_search` 实际返回过时，快照列表与单条读取另带 `recall:{hits,lastHitAt}`（次数与 `YYYY-MM-DD`）；从未被检索到、已删除、技能或数据库尚无计数列时省略。它是只读参考数据，不进入 revision，计数变化不会使编辑 409，读取失败时省略而不影响页面；条目内容改动后对应计数从 0 开始。
- `POST /profiles/:id/knowledge/mutations`：`{requestId,expectedRevision,operation,kind,...}`，operation 为 `create|update|delete|restore|enable|disable|undo|consolidate`；`consolidate` 只限手动：`{target:'memory'|'user',items:[{itemId,itemRevision}] (2–20),content,category}`，任一条目变化则整批 409，回执带 `consolidated` 原条目 ID，撤销一次恢复全部原条目（撤销回执本身不可再撤销）。项目记忆可带 `scope:'project',sessionId` 写入（create/update/delete/undo）：服务端按会话文件头的 ID 找到会话并核实归属与目录，客户端 `projectKey` 一律拒绝，`capabilities.projectWritesBySession` 表示可用；项目技能可按同样的 `scope:'project',sessionId` 核验执行 delete/undo（kind 为 skill），由 `capabilities.projectSkillDeletesBySession` 表示可用，不能借此创建或改写技能；记忆需 category `fact|preference|correction|failure|procedure`，undo 只带 `receiptId`。拒绝客户端提交的 `source`、`projectKey` 与草稿状态。确定拒绝为 4xx（409 版本冲突/身份不唯一，413 超出来源证明预算；写满为 409 `{error,code:'memory-full',details:{target,chars,limit,needed}}`），发布结果不确定为 503 并保持 pending，只能用同一 requestId 与同一输入修复。客户端 requestId 7 天内重放返回原回执，过期后拒绝且不重跑。
- 知识服务对 `create/update/consolidate` 在原互斥内执行保守的精确查重，同一身份 USER/MEMORY 跨目标比较、项目目录保持隔离。重复返回 409 `{code:"knowledge-duplicate",details:{itemId,itemRevision,kind,scope,target?,name?,readOnly}}`；不隐式改写旧条目。原生工具将此确定拒绝表示为 `unchanged:true`，没有保存回执。记忆只归一 Unicode NFC、外部空白和原生尾部元数据，不折叠大小写、数值或标识符；技能实质流程比较详见[记忆适配](PROFILE_MEMORY.md#agent-write-time-comparison)。
- 原生身份工具 `memory_add` 和 `skill_manage(create)` 新增可选 `comparisonToken`：第一次调用返回 `comparisonRequired:true,saved:false,candidates,comparisonToken`，只读不保存；模型比较后仅独立新内容以原参数提交 token。token 绑定 worker、身份、真实会话／目录、完整创建参数与知识修订，10 分钟失效；不能当用户授权、跨会话使用或让创建隐式变成更新。HTTP 知识 mutation 不接受这个工具内部字段。
- 原生 memory replace/remove 按完整 old_text 唯一匹配：512 字符列表预览必须补读详情并核对身份、revision、scope/project、target 和可写完整状态，不能把预览前缀当删除／替换授权。详情候选最多12条，超过时409且不写入；保留整体 revision 和 itemRevision CAS。
- 知识写入（`create`、`update`、`consolidate`，以及档案文档保存新增的条目）若含疑似密钥或提示词注入内容，返回 400 `{code:'content-blocked', details:{rule, kind}}`，`kind` 为 `secret` 或 `injection`，错误信息不回显原文。
- `cancel` 对 queued/waiting-config 作业在同一journal更新中移出jobs并纳入最多64条recentRuns；已知旧终态和重启恢复uncertain同样归档，不继续占64个live jobs槽。requestId、预算、usage及未知费用事实保留，历史按原时间稳定合并，同时间保留已有历史优先；uncertain采用原开始／创建时间，缺失结束时间保持未知，恢复发现时间不提升旧来源。裁剪详细历史仍沿用dayCarry且不重复计费。全局2个／每档案1个active槽在异步预检前同步预占，直到实际运行及最终落盘结束才释放，预检也计入busy和dispose等待。
- `GET/PUT /profiles/:id/learning`：GET 返回 `{version:1,status,revision,settings,health,legacy,proposals,drafts,jobs,recentRuns,capabilities}`，revision 为整数；PUT `{expectedRevision,changes}` 只保存开关、额度和触发词，不启动作业；`maxRunsPerDay` 范围 1..500、默认 20，`maxTokensPerDay` 范围 6000..5000000、默认 200000，与 `capabilities.limits` 一致；`settings.triggerPhrases` 为 `{correction,preference,temporary,ignore}`，每组最多 50 个、每个不超过 80 字符的普通短语，限制见 `capabilities.limits.triggerPhrases`。学习写入被内容检查拒绝时，作业记为 `skipped`，`error:'content-blocked'`。`health` 为 `{state:'off'|'unavailable'|'needs-model'|'memory-full'|'quota-exhausted'|'failing'|'ok',missingModels,lastFailure,today:{runs,maxRuns,reservedTokens,maxTokens,exhaustedBy,resetsAt,usedTokens}}`，按此顺序取第一个成立的状态。`exhaustedBy` 为 `runs|tokens|null`（次数已满优先，否则剩余预留量不足一次 6000 Token 则为 tokens）；`resetsAt` 为下一个 UTC 午夜 ISO 时间，`usedTokens` 合计今天计入额度的运行中服务商报告的 totalTokens，无报告为 null。紧凑当日汇总保留 64 条详细历史之外的额度／实际用量，跨 UTC 日归零；预占和退款规则不变。`proposals` 为最多 3 个整理方案 `{id,target,createdAt,model,source?:{sessionId,entryId},groups:[{items:[{itemId,itemRevision,preview,category}],content,category}]}`；普通后台学习也可在原单次模型调用中提出同目标合并方案，保留原条目，source 指向经核实的原生用户消息；`drafts` 为 `{pending,capped?}` 待审草稿技能数。`legacy` 在身份原始配置 `memory.autoLearn=true` 且尚未迁移或忽略时为 `{autoLearn:true,reviewModel,reviewModelAvailable,purposes}`，否则为 null。作业 `error:'memory-full'`（status skipped）表示写满未保存。
- `POST /profiles/:id/learning/actions`：`{requestId,action,...}`，action 为 `review-now`、`cancel`（`jobId`）、`enable`（可选 `review`/`extraction` 布尔，只改开关不改模型）、`adopt-legacy`（可选 `model:{provider,modelId}`，只给未配置的学习用途补模型并开启纠错与复盘；模型不可用为 409 `legacy-model-unavailable`）、`dismiss-legacy`、`propose-consolidation`（`target`，只生成方案，不写知识，预留 `settings.consolidationInputChars`+6000 token）、`dismiss-proposal`（`proposalId`，可选 `groupIndex` 为当前数组位置）。按 `capabilities.actions` 调用，返回最新快照；同一 requestId 幂等，结果不确定时不自动重放。升级本身不开启任何学习。

`GET /activity` 另含 `learningBusy`、`learningRuns`；维护空闲判断包含后台学习。辅助模型用途新增 `memory-correction`、`memory-review`、`memory-extraction`，未配置时等待配置，不回退主模型。字段语义、写入日志容量、限额与验证状态见[记忆适配](PROFILE_MEMORY.md)和[辅助模型](AUXILIARY_MODELS.md)。

`GET /status.profileDocuments`、`profileAuthoring` 表示文档编辑及专用起草接口已装配。`GET/PUT /profiles/:id/documents` 使用 `target=user|memory` 和文档／档案双修订；结果区分 `documentSaved`、`indexSynced` 与 `indexStatus`（ready/pending/disabled/unsupported）。202 表示文档已保存但检索未启用；503 可表示保存后的索引部分失败或文件写入结果未知，不能据此自动重放修改。核对最新修订后，提交当前原文可同步待修复的派生索引。头像上传、单条技能正文以及 `/profiles/authoring-sessions` 的字段和限额见[档案接口契约](AGENT_PROFILES.md#接口契约)。起草结果只有在用户导入草稿并保存后才改变档案；`profileRevisions` 供网页核对目标档案，不需要在浏览器重新计算服务端摘要。

### 逻辑助手项目

旧逻辑助手项目分类已退役，`/status.assistantProjects=false`、`sessionClassification=false`。`/assistant-projects`、`/assistant-projects/:id`、`/assistant-projects/:id/sessions` 以及 `/sessions/:id/classification` 的所有方法在正常鉴权后返回 HTTP 410、`{code:"ASSISTANT_CATEGORIES_RETIRED",error}`，不读取或修改旧注册表／会话。`POST /sessions` 只要包含 `assistantProjectId`（包括 null）同样返回 410，不静默退回普通新建。

会话列表、定点读取与 `get_runtime_configuration` 不再投影 assistantProject。历史 JSONL 的分类条目和注册表原件保持原字节，运行时不解析它们、不注入分类指令；分叉保留历史，但不向新会话追加分类归属。伙伴话题和工作台身份线程使用各自现有契约。

### Bot 模式

`/status.buddyTopicForks=true` 表示伙伴分叉话题已启用。会话行新增 `botWindow`（匹配当前原生会话 ID 的窗口标记或 null）及展示用 `buddyForkCandidate`；不能仅据展示候选推断归属。主聊天／话题经 `POST /sessions/:id/fork` 分叉后返回的新 `session.botWindow` 指向同一伙伴的新话题；可选 `topicTitle`（非空、80 字符内、无控制字符）参与创建请求去重指纹。窗口行可含 `forkOrigin {windowId,sessionId,entryId:null|string,title}`，换代后窗口继续保留来源。

`GET /sessions/:id/buddy-topic?cwd=...` 返回旧分叉收录预览 `{existing:false,profileId,name,title,expectedLeafId,windowsRevision,origin}`；已登记则返回 `{existing:true,profileId,name,window}`。`POST /sessions/:id/buddy-topic` 接收 `{cwd,profileId,expectedLeafId,windowsRevision,title}`，在原生来源核验、话题 CAS、档案及空闲会话编辑预占内收录并返回已登记形状。只接受可证明来自同一伙伴、同一工作目录的原生分叉；普通身份项目线程不能据身份标签收录。冲突、忙碌或无法证明来源为 409，回收站／归档及停用沿用伙伴错误；`BOT_FORK_UNCERTAIN` 表示预备分叉缺少完整原生证明，拒绝新建空聊天或自动重放。

界面中显示为“伙伴”（英文 Buddy），接口、字段和错误信息保留 `bot` 命名。

`GET /status.bots=true` 表示 Bot 接口已装配，用户行为见 [Bot 模式](BOT_MODE.md)。Bot 是带 `bot` 段的助手档案；档案写入沿用注册表 CAS（`expectedRevision` 为 `GET /bots` 的 `revision`），窗口元数据写入使用该 Bot 的 `windowsRevision`，修订冲突返回 409，所有响应 `Cache-Control: no-store`，失败不自动重试。

- `GET /bots` → `{version:1,revision,bots:[{id,name,description,avatar,enabled,profileRevision,bot,chosen,windowsRevision,groups,trashCount,windows}]}`，按 `bot.order` 排序，不含回收站档案。`chosen:{name,avatar}` 表示名字、头像是否已由用户定下：在设置卡或 Bot 设置中保存过即记下（服务端字段 `bot.chosen`，重新访谈后保留）；较早的记录和身份页修改按名字／头像各自的访谈步骤（或旧版合并的身份步骤）是否完成、是否与初始占位值不同推断。旧默认表情仍按 `✨` 判断；新建记录带 `onboarding.defaultAvatar:'pivane-pebble'`，只有这类记录的未确认默认“小石”不算已选，老记录中已使用的小石继续算已选。设置卡据此默认保留。`bot` 为 `{version,enabled,order,job,model:null|{provider,id,thinking?},thinking:null|string,permissions:{preset:'free'|'balanced'|'ask',rules:<数量>},notify,onboarding,createdAt}`；`onboarding` 为 `{version:1,phase:'greeting'|'interview'|'done'|'skipped',firstBot,steps,startedAt,completedAt,flowVersion?,firstTaskChoice?,defaultAvatar?}`，`steps` 值为 `done|skipped`，分别记录 `name`、`avatar`、`job`、`personality`、`work`（`workStyle`）、`about`（`aboutUser`）；头像不再是必问的访谈项，主动修改仍可记录。`known` 记录是否已处理其他 Bot 的“关于你”，兼容旧版 `identity:'done'` 同时完成名字和头像步骤。窗口为 `{id,kind:'main'|'topic',title,emoji,focus,instructions,groupId,trashedAt,deleting,createdAt,updatedAt,archivedAt,generation,sessionId,generations}`，不暴露文件路径；`instructions` 是话题指令，主聊天和较早没有该字段的记录为空字符串。
- `GET /bots/readiness` → `{models:<可用聊天模型数>|null,error?}`；null 表示无法确定，不等于没有模型。
- `POST /bots` `{expectedRevision,language?}` 创建 Bot、工作目录 `<WORKSPACES_DIR>/bots/bot-<完整ID>/` 与主聊天，返回 `{ok,revision,bot,window}`。新建头像为 `{kind:'preset',id:'pivane-pebble'}`，同时记录上述默认标记，不改已有 Bot。最多 50 个 Bot，且计入档案 50 个上限。
- `GET /bots/:id/settings` → `{revision,bot:{id,name,avatar,soul,bot},models:null|{defaults,effectiveDefault:null|{provider,modelId},models:[{provider,id,name,thinkingLevels}]},modelsError?}`；模型目录按该 Bot 工作目录读取，失败时 `models:null`；这里的 `bot.bot.permissions.rules` 是完整规则数组，列表接口仍是规则数量。`models.defaults` 保留原目录默认值，`effectiveDefault` 是按实际可用模型和锁定 SDK 解析的有效默认；未保存全局默认时可返回 SDK 自动选择，不落盘，无法核实或已配置默认不可用时为 null。UI 优先使用该字段，只有旧服务缺少字段时兼容 `defaults`，不猜目录第一项。
- `PATCH /bots/:id` `{expectedRevision,changes:{name?,description?,soul?,avatar?,bot?}}`；`avatar` 沿用上述 `profile.avatar` 契约；`bot` 只接受 `job`、`model`（null 为跟随默认）、`thinking`（null 为跟随原生默认思考等级，字符串为独立偏好）、`permissions:{preset?,rules?}`、`notify`、`order`。图片头像需先经头像接口上传。仅在访谈阶段为 `greeting|interview` 时，将实际改动的名字、头像、职责、性格和做事方式对应步骤记为 `done`（旧版 `identity:'done'` 已完成名字和头像）；上传图片后再通过 PATCH 保存该图片头像，即使版本未变，也计为已选头像，并在 `greeting|interview` 阶段完成头像步骤。

  模型与思考偏好分别保存；顶层 `thinking`（包括显式 null）优先，缺省时兼容旧 `model.thinking`，两处均缺省则保留已保存的偏好。只改 model 或将其置 null 不清掉独立 thinking。新选择按 runtime 目录和模型 `thinkingLevels` 验证，模型或组合不支持时 409 `BOT_MODEL_UNAVAILABLE`；保留旧不可用选择、清除覆盖或恢复默认仍可行。全局默认改变导致保留的思考偏好不支持时，偏好不丢失，运行使用 native clamp 后的等级并警告。打开窗口、下一轮和已准入的新微信 start 在图片能力检查前解析当前设置；进行中的回复及已准入、未结算／待核对的定时运行保持其计价选择。微信 `/model`、`/thinking` 与该 PATCH 共用设置及当前窗口检查，不对运行中的 worker 发送模型变更。
- `POST /bots/from-profile` `{profileId,expectedRevision,language?}` 把已启用、不在回收站、还没有 `bot` 段的助手身份变成 Bot：同一档案加上 `bot` 段（新工作目录、默认设置、`chosen:{name:true,avatar:true}`、`onboarding:{phase:'greeting',flowVersion:2,converted:true,steps:{name,avatar,known:'done',personality?:'done'}}`，有 SOUL 时性格记为已定），再创建主聊天，返回同 `POST /bots`。名字、描述、SOUL、头像、记忆和技能不变；已有会话的身份标记不变，不移动。404 `PROFILE_NOT_FOUND`，409 `PROFILE_ALREADY_BOT`、`PROFILE_DISABLED`、修订冲突或 Bot 数量上限。主聊天创建失败时 Bot 已保存，可用 `POST /bots/:id/main-window` 补建。
- `POST /bots/:id/trash` `{expectedRevision}` 将 Bot 可恢复地移入身份回收站，返回 `{ok,revision,trashed:true,bot:{id,name,trashedAt},stoppedSessions,recoverable:true,profile}`；历史、工作目录和记忆保留。共享档案预占与全部已知原生会话编辑预占，拒绝忙碌、排队、后台任务、未处理预约消息、学习及关联定时任务/已受理运行，核对修订并停止空闲 worker 后才写入档案；同步的最终依赖检查防止迟到工作。旧 `/profiles/:id/trash` 对 Bot 使用相同协调路径。失败保持未移走，不自动取消工作；可从身份恢复接口恢复。常见 409：`BOT_TRASH_STALE`、`BOT_WINDOW_STALE`、`BOT_WINDOW_ROTATING`、`SESSION_BUSY`、`SESSION_QUEUE_RECOVERY`、`BOT_HAS_SCHEDULES`、`BOT_HAS_DEFERRED`、`BOT_WORK_PENDING`。
- `GET /bots?includeTrash=false` 是网页普通列表使用的轻量投影：`windows` 不携带已移入回收站的话题，只返回 `trashCount`；不带参数的 `GET /bots` 保持既有窗口集合，供旧客户端兼容。两种列表都只读注册表元数据，不为列表打开原生聊天、记事本或 worker。
- `GET /bots/:id/topics/trash` 按需读取该伙伴的回收站摘要，返回 `{windowsRevision,groups,windows:[{id,kind,title,emoji,groupId,trashedAt,archivedAt,generations,deleting}]}`。不返回会话路径、正文、会话 ID、关注点或话题指令，不启动 worker。恢复／彻底删除使用这个响应的 `windowsRevision`；读取失败不能当作回收站为空。
- `POST /bots/:id/windows` `{expectedRevision:<windowsRevision>,title?,focus?,emoji?,instructions?,groupId?:null|UUID}` 创建新话题，返回 `{ok,window,windowsRevision}`；title 可省略（默认“新话题”，并在首轮问答自动生成标题与关注点后同步更新未手动改过的字段），传值时 1–80 字，focus 最多 500，emoji 最多 16，拒绝控制字符和未知字段。`instructions` 为话题指令（多行纯文本，省略为空，首尾空白去掉），最多 8192 UTF-8 字节，只允许换行（LF）和制表符两种控制字符；只存在窗口索引中，不写入原生标记的 metadata seed，索引从原生标记重建时不恢复。话题窗口的 worker 每次运行前重读索引，把非空指令放在 Bot 身份段的话题说明之后，修改从下一次运行生效，无需重开 worker。最多 100 个话题，包含归档；新话题是独立原生对话与记事本，共用 Bot 档案记忆，不复制主聊天。先 CAS 写 prepared 索引，再创建含 metadata seed 的原生标记，最后提交当前会话；中断时采用原标记，不重复创建。
- `GET /bots` 的每个 Bot 另含 `groups:[{id,name,createdAt,updatedAt}]`，数组顺序即显示顺序；旧记录没有分组时为 `[]`。窗口的 `groupId`、`trashedAt` 默认 null，`deleting` 默认为 false。分组与回收站状态及删除意图保存在窗口注册表，保持现有窗口／会话 ID 和原生标记，不注入模型上下文。该注册表必须与原生文件一起备份，不能通过删除索引、只重放创建标记来恢复这些用户元数据。正常话题上限 100（含归档，不含回收站），回收站上限另为 100。
- `POST /bots/:id/topic-groups` `{expectedRevision:<windowsRevision>,name,windowIds?:UUID[]}` 创建一级分组，可在同一 CAS 中将选中话题移入，返回 `{ok,group,groups,windowsRevision}`。每个 Bot 最多 50 个分组，名称首尾去空白后 1–60 字，不含控制字符；同一 Bot 内按 NFC 与大小写折叠去重。`PATCH /bots/:id/topic-groups/:groupId` `{expectedRevision,name?,beforeGroupId?:null|UUID}` 重命名或调整顺序（null 移到末尾）；`DELETE` 同一路径 `{expectedRevision}` 删除分组，将其中正常／归档／回收站话题原子地设为未分组，不删除聊天。404 `BOT_TOPIC_GROUP_NOT_FOUND`，409 `BOT_TOPIC_GROUP_EXISTS|BOT_TOPIC_GROUP_LIMIT`。
- `POST /bots/:id/topics/move` `{expectedRevision,windowIds,groupId:null|UUID}` 原子移动 1–100 个不同话题；拒绝主聊天、跨 Bot、回收站或无效目标，一项不成立则全部不写。`groupId:null` 为未分组。创建／修改话题时也可指定已有分组；worker 提议工具不接受分组字段。
- `POST /bots/:id/windows/:windowId/trash` `{expectedRevision}` 将整个话题及所有代际／记事本可恢复地移入话题回收站，返回 `{ok,trashed:true,recoverable:true,windowsRevision}`。使用档案与 cron 预占、全部代际的 Supervisor 编辑预占、原生归属核对及最终同步依赖检查；停止空闲 worker 后才 CAS，历史字节不改写。拒绝主聊天、换代、忙碌、队列、待发消息、侧聊、关联任务／已受理运行、学习及未决媒体（`BOT_MAIN_WINDOW_FIXED|BOT_WINDOW_ROTATING|BOT_WINDOW_BUSY|BOT_TOPIC_SCHEDULED|BOT_TOPIC_LEARNING|BOT_TOPIC_MEDIA`）；检查不可用时 503。未开始的伙伴跟进被取消，已存在的定时任务不自动改目标。
- `POST /bots/:id/windows/:windowId/restore` `{expectedRevision}` 恢复话题，返回 `{ok,restored:true,archived:boolean,windowsRevision}`。保留原归档／分组状态，原分组已删时为未分组；正常额度已满为 409 `BOT_TOPIC_LIMIT`，已开始彻底删除为 409 `BOT_TOPIC_DELETING`。
- `DELETE /bots/:id/windows/:windowId` `{expectedRevision,confirmed:true}` 仅允许对回收站话题彻底删除，返回 `{ok,deleted:true,recoverable:false,generations,windowsRevision}`。逐代核对原生窗口归属及描述符路径、完整内核身份、高精度变更指纹后删除原生文件；伙伴共享记事本中的事项和已保存引文保留，旧事项须在首次不可逆删除前接入共享原生日志；独立文件／成果／记忆／技能／媒体保留。先保存持久删除状态、文件指纹和跨代媒体任务 ID，中断不回滚成可恢复聊天，也不自动重试；调用方重读最新 revision 后再次明确确认才能继续。删除后保留仅含窗口 ID 的 tombstone，防止旧原生标记或重复工具调用复活话题（上限 10000）。缺少确认为 400 `BOT_TOPIC_DELETE_CONFIRMATION`；非回收站话题为 409 `BOT_TOPIC_NOT_TRASHED`。回收站普通运行／历史／记事本入口返回 409 `BOT_TOPIC_TRASHED`，永久删除后窗口入口返回 410 `BOT_TOPIC_DELETED`；网页据此结束重连并回到主聊天。
- `bot.notify` 为 `{version:2,proactive,quietHours:null|{start,end},dailyProactiveLimit:null|0..200,timeZone?}`，`start/end` 为 `HH:mm` 且不能相同，`dailyProactiveLimit:null` 表示不限，`timeZone` 为 IANA 时区。version 2 之前保存的上限读作默认 20。`PATCH` 的 `notify` 与已保存值合并。
- `GET /bots/:id/follow-ups` → `{items:[{id,kind:'due'|'checkin',windowId,at,title,state:'pending',noteId?,due?}]}`，按时间排序；`DELETE /bots/:id/follow-ups/:itemId` → `{cancelled}`，已开始发送的 409，不存在的 404。关闭主动消息后排队未开始的运行记为 `skipped`（`proactive-off`）；话题归档、Bot 移到回收站时其未开始的运行记为 `cancelled`（`dropped`）。到期跟进取消后不会因同一条承诺再次加回。状态存于 `<agentDir>/ohmybuddy-bots/<profileId>/proactive.json`（私有文件）。
- `PATCH /bots/:id/windows/:windowId` `{expectedRevision:<windowsRevision>,title?,focus?,emoji?,instructions?,groupId?:null|UUID,archived?:boolean}` 修改话题或归档/恢复，返回同创建；只改所传字段，`instructions:''` 清除话题指令，校验同创建。主聊天不可修改；归档保留所有代，恢复沿用当前会话。归档拒绝忙碌/队列/待确认/草稿/后台/预约/侧聊/换代及关联定时工作，返回 409 `BOT_WINDOW_BUSY|BOT_WINDOW_ROTATING|BOT_TOPIC_SCHEDULED`。归档后新消息、原生会话入口和定时/延迟派发拒绝，409 `BOT_WINDOW_ARCHIVED`；只读历史仍可读取归档的当前代，不启动 worker。
- `GET /bots/:id/topics/open-items` → `{v:1,topics:[{windowId,title,state:'ready',items:[{title,kind,due?}],omitted}],omittedTopics:0,windowsRevision}`；从伙伴共享记事本取 active open/commitment，按原始出处关联到正常话题，每题显示至多 3 个标题、每标题 120 字，`omitted` 保留其余条目的准确数量。覆盖全部正常话题，无 20 话题扫描上限；失败返回错误，不把未知当空，不启动 worker 或调用模型。
- `POST /bots/:id/main-window` 幂等补建或采用已有原生标记的主聊天。
- `GET /bots/:id/windows/:windowId/session` 解析窗口当前一代并返回 `{window,session}`（会话行同 `/sessions`）；网页据此打开原生会话。窗口有中断的换代记录时先在档案预占和旧会话编辑预占内按原生证据完成恢复，再返回；只有采用新一代时才停止旧会话的运行实例，并先向已连接页面发送 `gateway_reconnect`；放弃时旧会话保持运行。暂时无法完成恢复（例如另一换代正在进行）时返回 409 `code:'BOT_WINDOW_ROTATING'`。
- `GET /bots/:id/windows/:windowId/generations` → `{window,generations:[{generation,startedAt,endedAt,reason,current}]}`。
- `GET /bots/:id/windows/:windowId/history?generation=N&view=index|turns&…` 只读分页较早一代，参数与返回同历史归档接口；服务端核对该代的原生窗口标记，不启动 worker。
- `POST /bots/:id/windows/:windowId/rotate` `{expectedGeneration}` 维护入口：手动换代。`expectedGeneration` 必填（非负整数，缺失或无效返回 400），与当前代数不符返回 409，重复的旧请求不会再次换代。服务端在会话编辑预占内停止空闲 worker、写入新一代（初始条目：模型、思考程度、隐藏交接消息 `pivane-bot-handoff`（`details` 含 `sections`、原话 `tail:[{role,text,entryId,sessionId,at?,channel?,peerId?,messageId?}]`（原会话、条目、时间及已核实渠道来源；删除核对按原时间），自动换代另有 `reconciled:true`）、窗口标记 `pivane-bot-window`），再提交窗口索引；代数不符 409。中断后按原生标记的 `predecessor{sessionId,lastEntryId}` 恢复或放弃。打开中的连接收到 `gateway_window_rotated {profileId,windowId,generation}` 后以 4007 关闭，网页重新解析窗口。
- `GET /bots/:id/notebook` → `{scope:'buddy',version,items,total,omitted:0}`：当前伙伴的完整记事本（最多 10000 条未删除记录）。条目为 `{id,kind,text,status,due,subject?,by,supersedes,createdAt,updatedAt,source,lastSource?,legacy?}`；编号为伙伴内唯一的 `b1` 等。`kind` 为 `decision|commitment|open|preference|ref`，`status` 为 `active|done|cancelled|superseded`。`subject` 是相关事情（最多 80 字），不以来源聊天决定生效范围。`source/lastSource` 为 null 或 `{sessionId,entryId,windowId,title,available,archived,role,text}`，保存原始及最近一次更新的出处；聊天删除后事项与引文保留。`legacy:{windowId,id}` 仅用于旧记录和已有到期提醒的身份衔接。
- `POST /bots/:id/notebook` `{expectedVersion,ops}`：伙伴级 CAS 修改，1–20 条全部成立才保存；接受 `{op:'add',kind,text,subject?,due?}`、`{op:'update',id,text?,kind?,subject?,due?}`、`{op:'status',id,status:'active'|'done'|'cancelled'}`、`{op:'delete',id}`，返回同 GET 并含 `ids`。截止日期为 `YYYY-MM-DD`、ISO 时间或 null。聊天正在回复时也可修改；版本冲突为 409 `NOTEBOOK_CHANGED`，无效条目为 400 `LEDGER_INVALID`；受理队列上限 128，满时为 429 `NOTEBOOK_BUSY`，停机拒绝新请求为 503 `NOTEBOOK_STOPPING`。队列活动并入 `/activity.profilesBusy`，已受理保存等待实际结束。不自动重试。删除保留最近 1000 条墓碑防止摘要复活。原生日志上限 32 MiB，容量不足保留原数据。
- 旧 `GET /bots/:id/windows/:windowId/notebook` 继续提供历史窗口账本快照；旧 POST 仅在尚未接入共享记事本时兼容。接入后写入拒绝为 409 `NOTEBOOK_MOVED`，调用方改用伙伴级入口，避免维护两份状态。首次接入完整核对各窗口当前代、原生分支与文件身份，保留旧事项状态、日期、来源和引文；只新建伙伴原生日志，不改写原聊天。任一来源损坏或超预算不保存部分结果（每文件 16 MiB、总 256 MiB）。
- `POST /bots/:id/onboarding` `{expectedRevision,action:'start'|'skip'|'restart'|'model-choice'|'first-task',model?,thinking?,choice?}`；restart 清空访谈步骤并回到 `interview`，保留已选名字/头像，升级 `flowVersion:2`。新建、开始问候或本次确认结束的访谈使用本地收尾，已完成的旧 Bot 不自动重开。`model-choice` 输入为 `{action:'model-choice',model:null|{provider,id},thinking:null|string,expectedRevision}`，记录 `steps.model='done'`；thinking 的优先级、旧嵌套字段兼容、两者缺省保留与模型验证同 PATCH。新模型或等级组合不可用返回409 `BOT_MODEL_UNAVAILABLE`，不静默修改另一选择。`first-task` 必须提供 `choice:study|plan|write|chat|own|later`，仅 flowVersion2 且 phase done；记录 `firstTaskChoice` 与 `steps['first-task']`（later为skipped，其余done），尚未回答model时记为skipped但不改变模型。这些接口不发送聊天或执行任务；状态不符返回409 `BOT_ONBOARDING_LEGACY|BOT_INTERVIEW_PENDING`。
- `POST /bots/:id/setup` `{expectedRevision,windowId,toolCallId,changes?,picture?,later?,workStyleShown?}` 回答模型 `bot_setup_propose` 提出的设置卡：该调用必须仍在窗口当前一代中等待回答。`changes` 省略时采用提议，只能包含卡上提出的 `name|avatar|job|personality|workStyle|aboutUser|finish` 字段，可编辑值；null 或清空后的字段不保存，空白的“关于你”条目忽略。提议本身的空值也视为未提出。`workStyle:'free'|'balanced'|'ask'` 对应 `permissions.preset`，按此顺序越来越谨慎；卡片只能保持当前方式或变得更谨慎，更自由的值返回 409 `code:'BOT_WORK_STYLE_FREER'`，需在 Bot 设置中修改。

  设置提议和确认的 `avatar` 可为旧版 emoji 字符串，或 `{kind:'preset',id}`（只接受共享目录中的二十四个已知 ID，拒绝额外字段）；确认时可在两种形式之间切换。emoji 字符串保存为 `profile.avatar:{kind:'emoji',value}`，预设对象直接保存为 `profile.avatar`。已选预设视为已定头像，重新访谈及仅修改名字／性格时保留。

  `picture` 为刚经头像接口上传的图片版本（64 位小写十六进制，即头像接口返回的 `profile.avatar.version`），表示卡上的头像改用这张图片：卡上必须提出过头像；档案头像必须仍是这张图片，否则 409 `code:'BOT_PICTURE_CHANGED'`。保存名字或头像时分别记为已选。`later` 只接受 `true`，不能与 `changes` 或 `picture` 同传；不保存卡片提出的值，只将其中尚未处理的访谈步骤记为 `skipped`；已完成或跳过的步骤保持原状。正常保存时，提出且保存的字段对应步骤记为 `done`；未选中或清空的项，若尚未处理则记为 `skipped`。名字、表情／预设头像、职责、性格的提议值与当前值相同也记为 `done`（包括该字段未包含在编辑结果中时）；只要卡上提出了访谈字段，接受空的编辑结果 `changes:{}`。`finish:true` 可结束访谈。

  未变的 `workStyle` 只在尚未回答的独立做事方式卡中确认（可同时带 `finish`），此时保持当前值也完成 `work` 步骤。夹带在其他设置项中的未变方式，以及步骤已完成或跳过后的相同提议，不保存，也不确认或跳过 `work`；空白、null 和空的“关于你”不算其他提议项。真实提出或明确编辑成不同的方式仍按上述谨慎程度校验，旧客户端在混合卡中明确选得更谨慎也仍可保存。

  网页保存或稍后决定时携带严格布尔值 `workStyleShown`，表示这份卡片草稿实际是否展示了做事方式选择。false 时不保存该方式，也不推进或跳过 `work`；即使冲突刷新后当前方式已改变，也不把隐藏字段当成回答。true 必须对应提议中的 `workStyle`，并继续校验只能保持或变得更谨慎。旧客户端省略时按上一段推断。该字段不写入档案，不授予额外权限。

  返回 `{ok,revision,bot,saved,later?,user?:{added,documentSaved,error?},progressReverted?}`，`saved` 是本次确认的字段，`saved.picture` 表示采用了图片；稍后决定的响应带 `later:true`。“关于你”条目经档案文档服务去重追加到 `USER.md`，是否保存以 `user.documentSaved` 为准。写入失败时，已保存的身份改动保留，服务端再做一次修订写入，将 `about` 步骤及本次结束访谈的转换恢复到提交前；若这次进度修正也失败，响应带 `progressReverted:false`。

  模型工具回执与 HTTP 响应分开：确认后为 `{status:'saved'|'not_saved',saved,kept?,current,note?}`；`saved` 报告实际变化、新增的“关于你”和本次完成访谈的标记，`kept` 列出提出但值未变的字段，`current` 为 `{name,avatar,job,personality,workStyle,interview}`（`interview` 为 `greeting|interview|done|skipped`）。`current.avatar` 对 emoji 仍为字符串，对图片仍为 `(picture <版本前8位>)`，无头像为 null；预设返回 `{kind:'preset',id}`，组合返回完整 `composed` 配置；按结构比较，未变的预设记入 `kept` 而不误报已改变。访谈中首次确认当前做事方式时，即使值未变，也以 `saved.workStyle` 报告。拒绝回执为 `{status:'declined',later?:[字段名]}`，`later` 仅列出本次新记为跳过的提议字段（如 `workStyle`、`aboutUser`，不是步骤键）；只有 `declined` 不代表进度已记为跳过。无回答、中止或没有界面时分别返回 `no_answer|aborted|unavailable`。
- `GET /bots/:id/about-sources` → `{sources:[{profileId,name,avatar,entries}]}`，列出其他 Bot 的“关于你”条目。
- `POST /bots/:id/about` `{expectedRevision,action:'copy'|'decline',fromProfileId?,entries?}`；copy 的条目必须仍存在于来源（否则 409），去重追加到本 Bot，记录 `onboarding.steps.known`。

新增的长期规则为 `{v:1,id,tool:'bash'|'powershell'|'write'|'edit',value,cwd}`；id 为 1–64 个字母、数字、下划线或短横线（首字符字母或数字），最多 200 条、每条序列化最多 2048 字节。cwd 必须是存在的目录并规范为绝对真实路径；命令按完整字节匹配，文件按规范绝对路径匹配，不允许通配符或目录授权。只接受能理解的非危险操作，运行时仍先检查敏感路径和危险性。已有无法识别的规则对象按原值保留、不生效；新的无效或未知规则拒绝。PATCH 可以只改变 rules，未提供的 preset 和未知设置字段保持。

Worker 工具 `bot_topic_propose {title,focus?,emoji?}` 在任何档位都需要原生 Boolean 确认。确认后私有 `POST /api/pi/bot-topics/create {toolCallId,title,focus?,emoji?}`（不接受 `instructions`，话题指令只由用户设置） 只接受存活、当前代 Bot worker 的导航 Bearer Token，身份从 `worker.loadedBot` 取；以 session/toolCallId 派生 UUID，同一调用不重复建话题，参数冲突拒绝。成功结果 `details.pivaneBotTopic={v:1,action:'created',profileId,window}`，不自动切换页面；无人值守、拒绝、中止和非 true 回答均不创建。私有 `POST /api/pi/bot-topics/open-items {}` 仅当前主聊天 worker 可用，返回相同标题索引；工作台 Cookie/管理 Token 不代替 worker Token，worker Token 也不能访问 owner 索引接口。

WebSocket `open_session` 可带 `botWindow:{profileId,windowId}`（Bot 页面打开和重连时都带）：服务端在启动 worker 前和订阅后各核对一次，只接受该窗口当前一代；否则返回失败响应 `errorCode:'BOT_WINDOW_STALE'`（已换代）或 `'BOT_WINDOW_ROTATING'`（正在换代），网页重新解析窗口。不带 `botWindow` 时按普通原生会话打开（Pi Agent 页面），但归档话题仍拒绝创建可运行 worker，返回 `BOT_WINDOW_ARCHIVED`。另有 `gateway_bot_notice {notice:'model_unavailable',provider,id}`：Bot 指定的模型不可用，本轮继续使用当前模型。

Bot 任意档位中需要确认的工具调用在执行前发出 `extension_ui_request` `method:'confirm'`，`title` 固定为 `允许这一步吗？ / Allow this step?`，`message` 为 `<kind> #<token>\n\n<detail>`，可记住的非危险操作为 `<kind> #<token>\nrule <JSON规则>\n\n<detail>`。`token` 为 16 位十六进制；`kind` 为 `command|delegate|outside|write|memory|action|schedule|topic`；detail 为命令、路径、记忆内容、定时任务标题时间、话题名字关注点或工具名，最多约 2000 字符。按普通确认回复 `{type:'extension_ui_response',id,confirmed:true|false}`，只有严格 true 允许；拒绝、取消、无界面、定时运行或 30 分钟无回答时不执行。需要长期允许时，owner 先核对最新设置并通过 CAS 保存精确规则，再仅对仍有效的原请求确认；失败或冲突不自动重试。受保护或无法可靠判断的操作没有 rule 候选，规则不能绕过始终拦截与危险检查。请求在 worker 内结束后，仍挂起的同一请求由服务端撤回并广播 `gateway_ui_resolved`。

Bot 窗口中，可能写入的顶层工具还会比较执行前后的档案文件；发现直接修改时，结果保留原 `details` 并附加 `details.pivaneBotChanges:{v:1,changes:[{area,action,count?,names?,previews?,refs?}]}`。`area` 为 `user`（USER.md）、`memory`（MEMORY.md、项目记忆及 failures.md）、`skill` 或 `settings`，`action` 为 `added/updated/removed`；记忆按去掉尾部创建元数据后的条目集合计算增删，替换会同时报告新增和移除，`count` 为条目数，新增 `previews` 最多 3 条、每条 160 字符。新回执另带按预览一一对应的 `refs`，由实际记忆分区、项目范围和去元数据的完整正文生成。`bot_setup_propose` 保存关于你的条目也附加这种回执。`GET /profiles/:id/knowledge/items/:itemId` 可用 `mem-` 加 64 位小写十六进制的只读引用查询，在当前身份中恰好匹配一个 Markdown 条目时返回 `ready`、`receiptRef` 和含正式 ID 的 `item`，缺失或重名返回 `missing`。写入仍使用正式条目 ID。技能 `names` 最多 10 个，设置 `names` 仅含 `name/avatar/job/personality/workStyle/model/thinking/notify` 字段名，不含值。已有结构化回执的工具、明确只读工具与嵌套调用跳过，包装工具统一报告；非普通对象形状的 `details` 或已有同名字段保持原样。读取失败或超过扫描、快照预算时不附加回执；文件身份、大小与纳秒修改/变更时间指纹完全相同的原地改写无法识别。检测仅覆盖该 Bot 档案目录及 profiles.json 中本 Bot 的上述设置；同一时间另一聊天或后台学习写入同一档案，可能被归入当前工具。

Bot worker 的 `window_note` 保留原工具名，现保存这个 Buddy 的共享事项（add/update/done/cancel/reopen；可给 `subject`，update 的 `due:"none"` 清除截止时间）。`buddy_notes {query?,status?:'all'|'active'|'closed',limit?:1..100,offset?:0..10000}` 检索所有聊天的事项，返回 `{scope,version,items,total,omitted,offset,nextOffset}`；精确 b-id 查询只返回该条。每轮提供最多 40 条候选，模型可分页检索其余事项。`window_recall` / `window_read` 保留只读工具，新增可选 `windowId` 只读回看同一 Buddy 的来源聊天（含归档，拒绝回收站／已删或换代中的来源），继续核对描述符、路径、完整身份、原生标记及总字节／代数／时间预算，不启动其他 worker。

私有 `POST /api/pi/bot-notebook/read|edit|snapshot` 仅存活的当前代 Buddy worker 导航 Bearer 可用，不接受管理 Token/Cookie 代替。read 参数同 `buddy_notes`；snapshot 返回 `{state,version}` 用于摘要核对；edit 带 `{toolCallId,ops,expectedVersion?}`，修改现有条目必须给版本，新建可省略；最多 64 条，只允许模型新增和更新，禁止删除。session/toolCallId 的请求身份和参数摘要保存在原生日志，同一请求返回已有结果，改参数为 409 `NOTEBOOK_REQUEST_CONFLICT`，不确定请求不换 ID 重放。结果 `details.pivaneNoteSaved:{v:1,scope:'buddy',ids}`；普通会话只保留保存回执，事项以伙伴日志为准。

Bot 压缩仍写结构化摘要。共享记事本的候选变化先核对原话，再以读取时的版本写回伙伴日志；并发冲突或失败回退 Pi 原生摘要，不覆盖更新内容。`details.pivaneBot` 含 `sections`、`notebook:{scope:'buddy'}`、被拒的变更，到期摘要另含 `includedKept:true`，不把共享账本快照复制进每个聊天。旧的 `ledger:{ops,snapshot}` 摘要继续兼容读取。换代仍要求最新摘要已读入保留部分、其后无新消息，并在会话编辑预占内复核。规则见 [Bot 模式](BOT_MODE.md#长期聊天的维护)。

Bot 窗口会话不能移动或按原生线程绑定消息渠道；微信通过 Bot 窗口身份连接并跟随当前代。以 Bot 档案为目标的定时任务默认进入主聊天当前一代；目标带 `windowId` 时进入该 Bot 指定窗口的当前一代，运行期间使用任务准入和计价时选定的模型；`GET /cron` 的 `homes` 中 Bot 的主线程按主聊天当前一代派生（`bot:true`），`PUT /cron/homes/:profileId` 对 Bot 返回 409，不保存也不创建会话。

只读输入适配器也用于 Bot 的 `window_recall`／`window_read`、摘要引文核对、`window_note` 出处、S1 最近用户轮次计数、交接、历史和后台学习。原生分支和最后的 context_edit 保持有效；内部账本来源可携带 `{sessionId,entryId,role,quote,channel:'weixin',peerId,messageId,origin?:{sessionId,entryId,at}}`，origin 记录交接引文的原始出处。重复换代保持原来源与年龄，不把种子作为新学习输入，删除墓碑也核对 carried origin；交接原话最多 64000 字符／400 条，`window_read` 每条最多 6000、合计最多 16000 字符，超出明确截断。

#### 最近活动投影

`GET /bots/:id/activity` 返回以下有界只读投影。该接口沿用工作台鉴权、Origin/CSRF 与 `Cache-Control: no-store`；不创建会话、启动 worker、调用模型或写入新的执行日志。

```ts
{
  version: 1, profileId: string, generatedAt: number, // epoch ms
  sources: { proactive: 'available'|'unavailable', scheduler: 'available'|'unavailable', channels: 'available'|'unavailable' },
  limits: { items: 30, schedulerRuns: 100, channelJobs: 60, jobs: 100, generationsPerWindow: 100 },
  truncated: boolean,
  items: Array<{
    id: string, // owner record ID 派生的 24 位 hex
    kind: 'scheduled'|'follow-up'|'channel', windowId: string, at: number|null,
    execution: 'pending'|'running'|'completed'|'silent'|'skipped'|'stopped'|'failed'|'uncertain'|'unknown',
    delivery: 'unknown'|'none'|'held'|'pending'|'sending'|'delivered'|'partial'|'failed'|'uncertain'|'skipped'|'reviewed',
    reason: string|null, // 固定原因白名单，其他非空值为 other；不返回原始错误
    jobId?: string // 仅有效定时任务 UUID，供现有任务导航
  }>,
  quota: {
    proactivePushes: null|{ day: string, timeZone: string, used: number|null, limit: number|null, held: number },
    scheduledTasks: null|{
      day: string, timeZone: 'UTC', scope: 'all-user-scheduled-tasks',
      runs: number|null, maxRuns: number|null, tokens: number|null, maxTokens: number|null,
      estimatedCost: number|null, maxCost: number|null
    }
  }
}
```

读取现有 proactive 文档、全局最近 100 次 CronStore 运行、最多 100 个配置任务及渠道最后 60 条 job；不是每个 Bot 各读 100／60 条，也不宣称完整历史。历史执行须匹配窗口最近 100 代索引中的唯一 `(cwd,sessionId)` 和保存的 Bot／窗口声明；任务当前可变目标只用于未来任务或 waiting 快照，不用于归属已完成运行。优先展示运行／执行异常和失败／不确定／部分投递，最多 30 项，更多匹配项设 truncated。执行完成与 channelNotify accepted 不构成投递成功证明；渠道记录也不推断原生执行完成。

响应不含标题、提示词、正文、账号／peer ID、路径、原生会话 ID、凭据或原始错误。无效 Bot ID 为400，缺失／回收站 Bot 为404；档案或窗口索引失败、未装配 activity 依赖为503 `BOT_ACTIVITY_UNAVAILABLE`，错误消息固定，不回传底层错误。各读取来源失败则标为 unavailable，对应额度为 null，不能当作成功空列表。主动推送 limit:null 表示不限；费用未知时为 null。定时任务额度按 UTC 归所有用户任务共用，不含 Bot 主动跟进与后台学习；不提供整个 Bot 的统一总费用或总额度。

网页活动链接打开该窗口当前代；点击前重读 Bot 列表，已归档／删除／不可用时保留设置和修改并提供现有聊天列表入口，仍经过脏草稿离开保护。`GET/DELETE …/follow-ups` 的现有列出／取消契约独立不变。

#### 聊天定时任务工具

Bot 窗口另有 `bot_schedule` 工具，动作是 `create/list/cancel`。内部 `POST /api/pi/bot-schedule/:action` **只接受存活 worker 的导航 Bearer Token**；工作台 Cookie／管理 Token 不能代替。worker 必须加载 Bot 身份，且仍是该窗口当前一代；`profileId/windowId` 仅从 worker 取，不接受请求体指定。查询与取消只涉及以本 Bot 为 profile 目标的任务（包含它的全部窗口）。

- `create` 带 `proactive:true` 时是 Bot 自己约的“回来看看”，不是定时任务：只能 `once`、不能 `needsTools:true`、`message` 最多 2000 字；任何做事方式都不弹确认（受“主动找你”开关、安静时段和推送上限约束，可在设置里取消）。结果为 `{v:1,action:'created',proactive:true,profileId,followUp:{id,kind:'checkin',windowId,at,title,state,local}}`；关闭主动消息时 409 `BOT_PROACTIVE_OFF`，待发过多时 409 `BOT_CHECKIN_LIMIT`。`list` 在有待发跟进时另带 `followUps`；`cancel` 接受 24 位十六进制跟进 ID，返回 `{v:1,action:'cancelled',proactive:true,profileId,followUp}`；取消自己的回来看看不确认，取消到期提醒（`kind:'due'`）在“稳妥”“每次都问”中走确认卡，详情为 `Cancel reminder: <title>\n<本地时间>`。
- `create`：`{toolCallId,title,message,once?,repeat?,timeZone?,needsTools?}`。`title` 最多 120 字，`message` 最多 40000 字；`once` 为本地墙上时间 `YYYY-MM-DD HH:mm`，与五段 cron `repeat` 必须二选一。`timeZone` 为 IANA 时区，默认服务端时区；拒绝过去时间、无效日期和夏令时缺失的本地时刻，重复时刻选首次。`needsTools:false`（默认）保存为文字模式，true 为工作模式；默认启用，其余执行限制和预算沿用调度器。主聊天使用 `{kind:'profile',profileId}`，话题使用 `{kind:'profile',profileId,windowId}`。以窗口当前会话 ID 和 `toolCallId` 派生稳定 UUID，同一调用重试不重复创建；已有同一调用不接受更改内容。定时运行未结束或仍待核对时拒绝创建。
- `list`：`{timeZone?}`，返回本 Bot 未删除任务和该时区的当前本地时间 `now`（`YYYY-MM-DD HH:mm`）。查看不需要确认。
- `cancel`：`{id,expectedRevision?}`，删除对应任务但保留历史；按调度器现有规则，正在运行或待核对的任务不能删除。`expectedRevision` 由 worker 审批流程内部保存和发送，不向模型暴露；修订已改变则返回 409，提示任务在批准后有变，请重新列出，不取消任何任务。“放手”无审批时取消当前修订。

“稳妥”和“每次都问”的创建／取消走现有确认卡，`kind:'schedule'`。创建详情固定为 `Create: <title>\n<YYYY-MM-DD HH:mm 或规范化 cron> (<timeZone>)`；取消详情为 `Cancel: <title>\n<单次本地时间或 cron> (<timeZone>)`。创建时先固定时区与时间参数，确认和执行复用；取消先只读查询本 Bot 任务，确认时保留该任务修订。不存在或不属于本 Bot 的 ID 不发确认，执行返回 404。拒绝、取消或无人值守沿用原有阻止规则。

HTTP 成功响应也是工具结果 `details.pivaneBotSchedule` 的值（工具 `content` 为同值的短 JSON）：

```ts
{
  v: 1,
  action: 'created' | 'cancelled' | 'listed',
  job?: JobView,       // created/cancelled
  jobs?: JobView[],    // listed
  now?: string        // listed；请求时区的 YYYY-MM-DD HH:mm
}
// JobView
{
  id: string,
  title: string,
  message: string,    // 最多 500 字符的任务说明
  schedule: { kind: 'once', at: number, timeZone: string }
          | { kind: 'cron', expression: string, timeZone: string },
  nextAt: number | null,  // 毫秒时间戳
  enabled: boolean,
  revision: number,
  windowId: string | null, // null 表示 profile 的主聊天
  local: string | null    // nextAt 在任务时区的 YYYY-MM-DD HH:mm；无下次时为 null
}
```

### Agent 任务线程

`GET /status.agentThreads=true` 标记任务线程后端，`agentTaskResults=true` 标记来源线程结果回执。受管持久 Agent 的 `agent_thread` 工具通过私有 POST `/agent-threads/create|status|models|result` 创建任务、查询状态/模型或分页只读原生结果。身份绑定存活源 worker；工作台 Cookie/Token 不能代替。目录未完成时返回202及 `TASK_INDEXING`/coverage，不把未核实记录当作不存在。`/activity.agentThreadLaunches`、`agentTaskIndexing`、`agentTaskReturns` 分别报告创建、目录读取和交付工作，均进入维护空闲与停机等待。

工作台身份使用 `GET /agent-threads/results?cwd=...&sourceSessionId=...` 读取来源线程的任务与最近100份结果，返回 `status`、`tasks`、`results`、`coverage`、`total`、`truncated`。结果含 deliveryId、requestId、sourceSessionId、session、status、resultId、entryId、completedAt、preview、truncated、delivered、read。`POST /agent-threads/read` 接受 cwd/sourceSessionId/deliveryId，由当前已打开的来源 worker 保存已读（来源运行中仅保存已读标记，正文回执仍待空闲交付）；来源未打开、不满足写入条件或归属错误返回409。

来源忙碌或关闭不丢结果，重开后从原生任务状态和回执恢复；回传不触发新的模型轮次。任务参数、预算、旧任务兼容和失败语义见[Agent 任务线程](AGENT_THREADS.md)。

`GET /status.agentMessages=true` 标记线程间消息。受管持久 Agent 的 `agent_message` 工具通过私有 POST `/agent-messages/threads|send|status` 列出同项目线程、发送或查询投递，身份绑定存活源 worker。send 使用两阶段：`phase:'prepare'` 仅返回 prepared/record；发送方唯一 worker 同步追加并回读 `pivane-agent-message-out` custom entry 后，以 `{phase:'publish',messageId}` 提交，服务器从原生目录验证意图后才排队。省略 phase 的旧调用只准备。接收方空闲时经其私有命令保存 `pivane-agent-message` custom message（details 含 messageId、from、conversationId、hop、replyTo、wake、wakeSuppressed、sentAt、bodyOffset），需要唤醒时再追加不显示的 `pivane-agent-message-wake` 并触发一轮。提交后的取消／响应丢失依原生 outbox 恢复，不换标识重发。已送达路由身份不占每来源2000条未完成意图额度；超限返回 `TASK_OUTBOX_LIMIT` 并保持目录不完整，不静默漏项。不新增工作台身份的写接口。`/activity.agentMessages` 报告投递、补投和唤醒启动。完整握手、预算与兼容见[线程间消息](AGENT_THREADS.md#线程间消息)。

### 版本检查与 Pi 受管维护

`/status` 的 `appVersion` 表示 OhMyBuddy，原 `version` 继续表示实际 Pi 包版本。`GET /settings/updates?channel=stable或preview`只读当前版本与内存缓存；`POST /settings/updates/check`接受 JSON `{channel?}`，显式查询发行源并缓存 5 分钟，查询本身不安装。源码安装使用 GitHub/npm；完整平台包使用 `config/distribution.json` 中固定的 HTTPS 源、渠道和 Ed25519 公钥，签名清单须在有效期内，错误不回退。响应增加 `distributionUrl`；`installMode` 为 `managed-bundle` 时可使用设置内更新，其他安装仍为 `manual`。只读检查省略 channel 时源码安装默认包含预发布版；stable 参数供旧客户端兼容，当前设置页不显示渠道切换。维护 review 省略 channel 时仍按本地版本选择原默认渠道，以保留旧客户端执行语义。`POST /settings/updates/automatic`仅接受空 JSON `{}`，按持久 24 小时成功期限检查 Pi 正式版，失败按 1–24 小时指数退避；并发共享请求，不安装。`GET /settings/updates/notifications`返回 enabled、available、eligible、idle、currentVersion、version、lastSuccessAt/nextCheckAt（Unix 毫秒或 null）。`POST`同路径接受 `{enabled:boolean}` 或 `{action:"claim"或"snooze"或"ignore",version}`；claim 仅当前可提醒版本且空闲时返回 claimed:true，同版本仅一次，snooze 延后 3 天，ignore 仅忽略该版。过期版本动作 409、错误字段 400、存储/服务不可用 503。身份与 Origin 校验、no-store 沿用工作台；偏好保留无关字段，查询与提醒不会产生维护票据或执行请求。

维护接口供完整平台包的设置内更新、既有集成及受控恢复使用。源码安装的设置页继续只读展示。`GET /settings/updates/maintenance`返回启动器能力、generation、busy、idle（全局工作和请求均已空闲）、版本指针和最近维护结果；`POST /settings/updates/review`只接受 `{action:"update"或"application"或"backup"或"restart",channel?}`（channel 仅 application 接受），返回绑定服务端目标版本和进程代次的 10 分钟票据。`POST /settings/updates/execute`只接受 `{ticket,confirmed:true,draftsSaved:true,externalWritersStopped:true}`，再次检查空闲并暂停预约，接受返回 202。票据一次有效，不接受命令、URL、路径或版本覆盖；忙碌/过期/重复为 409，格式错误 400，不支持或交接失败 503。交接不确定不自动解锁或重试。

`maintenance.retention` 是只读摘要：`releases`、`backups` 为配置的保留数，`null` 表示对应类型关闭（包含已排队回收区）。`last` 初始为 `null`，随后含 `at` 和 `phase`：`running`、`disabled`、`skipped`、`succeeded`、`failed` 或 `cancelled`。成功含 `quarantinedReleases`、`quarantinedBackups`（移入隔离的数量）、`purged`（实际删除的槽位数）、`keptReleases`、`keptBackups`、`incomplete`、`unverified`（本轮预算内未核验、因此未动的较旧备份数）；跳过含 `reason`（不支持自动删除的平台为 `unsupported-platform`），失败／取消含 `error:"cleanup-incomplete"`，不把部分删除计为成功。数值上限不覆盖恢复保护。自动删除仅支持 Linux 描述符边界，权限、原生完整性或能力不足时保留。`busy` 包含启动／清理的完整生命周期；维护任务的 `retaining` 是非终态，清理结束且已就绪子进程仍存在后才记主要任务成功。主要维护与随后保留清理各自记录结果，清理失败不自动回退已启动的服务。安全范围、预算和不确定删除保留规则见[版本与更新](UPDATES.md)。

所有接口复用身份/Origin、响应 no-store。`maintenance.job`增加脱敏 `output`、`outputTruncated`、`exitCode`、`fromVersion`与`installedVersion`；输出按行回传并保留有界尾部，只有实际退出后才返回退出码，成功后刷新版本卡片。普通`node server.js`与`npm start`自动支持，无需改服务启动命令；`--direct`为不含自动维护的开发入口。维护期间拒绝普通 API/WS 新工作；关闭页面不取消已接受操作。Pi 精确依赖在独立快照中安装并验证，然后停机备份和启动；OhMyBuddy 应用更新使用 `action:"application"`、可选 `channel` 复用 review/execute，票据绑定服务器选择的版本和 SHA256；完整包另绑定目标平台、架构和压缩字节数，不接受浏览器覆盖。完整包按签名清单的固定同源路径下载，不执行 npm；包内普通文件与可执行模式按有界清单逐一验证，拒绝链接、穿越、控制文件及平台不匹配。完整平台包支持已验收的 macOS、glibc Linux x64/ARM64 与 Windows x64 目标；Windows 使用包内 node.exe、Bash/Git 和隐藏服务宿主，平台支持集合由签名清单和安装包共同匹配。运行时来自包内固定 Node，并验证安装证明中的二进制摘要。能力以 `maintenance.appUpdateSupported` 为准。兼容字段 `installMode:"manual"`不表示受管维护不可用。字段、文件权限、预算、失败处理及恢复边界见[版本与更新](UPDATES.md)。

### `GET /projects`

从 `SessionManager.listAll()` 聚合允许根目录内的项目。可选 `recent` 为 JSON 编码的路径数组，最多 64 项、每项最多 4096 字符；服务端对每项执行 realpath/项目根检查，额外返回 `projectAliases: [{ input, cwd }]`，无效或越界项的 cwd 为 null。不创建目录、启动 runtime 或保存最近项目。

项目行增加 `standalone:boolean`。独立会话的目录行还带 `sessions:[session object]`（同次原生元数据扫描的摘要投影），供网页集中展示，无需按自动目录逐个请求历史；普通项目仍按需读取会话列表。此投影不成为额外聊天记录。

只读 `GET /projects/resolve?cwd=<absolute-path>` 返回规范 `{ cwd }`，无效路径 HTTP 400；复用 token/Origin/根校验。

```json
{
  "projects": [
    {
      "cwd": "/workspace/demo",
      "name": "demo",
      "sessionCount": 1,
      "modified": "2026-08-27T08:00:00.000Z"
    }
  ],
  "roots": ["/workspace"]
}
```

### `GET /activity`

返回本服务管理的持久 runtime 内存摘要和有效项目置顶列表；复用 token/Origin 校验，`Cache-Control: no-store`。不启动 worker、不扫描 session 文件，不返回消息、工具参数、工具输出或原始错误。

```json
{
  "runtimes": [{ "cwd": "/workspace/demo", "sessionId": "01...", "phase": "running", "busy": true }],
  "taskWorkspacesBusy": false,
  "pinnedProjects": ["/workspace/demo"],
  "replyNotices": [{ "cwd": "/workspace/demo", "sessionId": "01...", "completionId": "uuid", "completedAt": "ISO timestamp" }]
}
```

`replyNotices` 项带 `quiet:true` 时是 Bot 主动发的消息在安静时段或超出推送上限时的回复：照常标为未读，但页面不弹提醒、不推送。

`phase` 为 `running`、`tool`、`compacting`、`retrying`、`waiting`、`idle`、`error` 或 `stopped`。`busy` 包含压缩/重试/工具执行及等待确认。`agent_end` 不代表完整任务结束，必须等 `agent_settled`。失败/停止标记只在 worker 生命周期内保留，不是持久任务记录。临时 runtime 和外部终端运行实例不在摘要中；不存在某 ID 不代表外部终端空闲。

`taskWorkspacesBusy` 表示服务内目录准入、引用检查或清理仍在进行，计入维护空闲检查。它不是回收结果凭据；异常结束的持久结果从 `/workspace-cleanups/:requestId` 核对，不能因 `false` 推断回收成功。

页面可见时每 3 秒读取；失败显示未知。临时会话使用当前 WebSocket 本地状态。

页面分组与阅读状态仅影响展示，不改变活动、执行或未读契约；操作见[用户指南](USER_GUIDE.md#工作区导航)。

### 项目与线程归档

`/status.archives=true` 表示归档接口已启用，旧后端不显示归档/恢复和包含归档搜索入口。

- `PATCH /projects/archive`：JSON `{cwd, archived:boolean}`，cwd经系统native realpath与项目根检查，可以归档非空或运行中的项目。
- `PATCH /sessions/:id/archive`：JSON `{cwd, archived:boolean}`，先解析真实持久会话；临时、不存在、越界会话或非boolean参数返回400。
- 两接口复用认证/Origin；成功返回规范`cwd`和`archives`，线程接口另返回`sessionId`。只写工作台归档偏好，不启动或停止worker，不改目录、Pi JSONL、未读、置顶或hiddenProjects。

`archives`结构为`{revision,projects:[cwd],sessions:[{cwd,sessionId}]}`，随GET `/projects`、`/activity`和归档响应返回；仅返回仍在允许范围内的规范路径。修订随写入递增并持久化，浏览器丢弃旧修订响应。恢复项目不逐条恢复线程，恢复线程不改变项目归档。后端偏好原子写入，保留其他未知字段，前端不乐观删除列表项，不自动重放失败/不确定请求。

归档不是删除或访问限制。GET `/projects`仍列出归档项目（含空项目），GET `/sessions`仍列出归档线程，直接打开/导出沿用原生接口。界面默认折叠归档区、允许直接查看；运行/未读/失败/待确认继续进入工作中且标注归档，最近会话排除归档。搜索默认排除，显式包含见下段。

跨线程正文搜索GET `/sessions/search`新增`includeArchived=true|false`（默认false），结果中的归档项含`archived:true`。后台在读到原生会话头后应用归档筛选，原文件身份/类型/预算/前后变化检查保持；缓存键包含归档修订和包含选项，搜索期间归档变化或旧分页请求返回409并要求重新搜索。归档条目不改变hiddenProjects的排除规则。

### `PATCH /projects/visibility`

Body: `{ "cwd": "/srv/example", "hidden": true }`。`hidden` 必须是 boolean，cwd 经过 realpath/项目根检查。移除时重新通过 SessionManager 确认无会话，并检查无持久或临时 runtime；否则返回 409。成功只写工作台偏好 hiddenProjects，并取消该项目置顶与项目归档，不删除目录、文件、未读标记或 session。

`hidden: false` 恢复侧栏可见。返回 `{ "cwd": "<canonical cwd>", "hiddenProjects": [...], "pinnedProjects": [...] }`。GET `/projects` 和 `/activity` 同步返回有效 hiddenProjects；`/projects` 的项目目录仍包含这些空项目，仅供顶部项目选择器勾选“显示已移出”后恢复，默认侧栏及各功能区的项目选择器（会话移动／导入、消息渠道绑定、成果中心项目标签、定时任务默认目录等）均过滤。显式置顶、POST `/sessions` 成功新建会话、导入会话或将会话移动到该项目时也自动恢复项目可见。移除不会自动删除不存在路径的旧偏好。

### `PATCH /sessions/:id/read`

Body: `{ "cwd": "/workspace/demo", "completionId": "uuid" }`。经过 token/Origin 和项目 realpath 白名单检查；只清除匹配线程及 completionId 的未读标记，返回 `{ "ok": true }`。旧 ID 不会清除新回复。不会启动 runtime 或修改 Pi JSONL。

`replyNotices` 是每线程最多一条的待阅 metadata，保存于工作台偏好，不含消息正文。成功最终回复自动记录，显式手动未读额外含 `manual: true`；不自动回填旧历史、不记录临时会话。跨浏览器共享已读状态，显式删除线程时移除对应标记。

### `PATCH /sessions/:id/unread`

Body: `{ "cwd": "/workspace/demo" }`。先经过 token/Origin/realpath 根检查并查找真实持久 session；不存在或临时 ID HTTP 400。服务器生成新的 completionId 和 completedAt，并以 manual=true 覆盖该线程的旧提醒，返回 `{ "notice": { "cwd", "sessionId", "completionId", "completedAt", "manual": true } }`。不复制消息正文、不启动 worker、不改 JSONL。旧 read completionId 无法清除这个标记；再次打开线程的原生快照捕获此标记后仍可经 read 接口清除。

### `PATCH /projects/pin`

```json
{ "cwd": "/workspace/demo", "pinned": true }
```

`pinned` 必须是 boolean；`false` 取消置顶。cwd 经过 realpath/项目根白名单检查。原子写入 0600 `ohmybuddy-workspace.json` 的 `pinnedProjects`（既有 `pi5-workspace.json` 自动沿用），保留其他配置；返回 `{ "pinnedProjects": [...] }`，最近置顶排在前面。不同浏览器通过 activity 轮询自动同步。不改 Pi JSONL。

`GET /projects` 也返回 `pinnedProjects`，并包含没有 session 的有效置顶项目；不存在或不再允许的路径不会返回，也不会因此删除原偏好。

### `GET /directories?path=<absolute-path>&q=<name>`

列举项目目录。省略 `path` 时返回允许根目录。`q` 为不超过200字符的名称子串筛选（不区分大小写）；先筛选、排序再截取最多300项，以 `truncated` 标记省略。子目录及目录链接仍核对可访问性和允许根。返回 `breadcrumbs:[{name,path}]`（仅允许根内的层级）、`parent` 和 `directories`。兼容保留 `locations:[{name,path}]`，网页不再展示该快捷位置栏。隐藏目录不出现在子目录浏览列表中，但已存在的隐藏项目 session 仍可能出现在 recent projects。

```json
{
  "current": "/workspace",
  "parent": null,
  "directories": [{ "name": "demo", "path": "/workspace/demo" }]
}
```

### 系统文件夹选择

`GET /status.nativeDirectoryPicker` 和 `GET /directories/picker` 返回 `{available,platform,host}`。`POST /directories/picker` 接受 `{path?:string}`，在运行服务的电脑打开系统选窗，返回 `{cancelled:true}` 或 `{cancelled:false,cwd}`；返回路径重新通过普通项目范围验证，不创建会话。认证、Origin 和维护门禁保持生效；实际 socket、Host 与 Origin 均须为 loopback，远程浏览器使用 `/directories`。

macOS 使用 AppleScript 系统选窗，Windows 使用交互用户会话的系统文件夹选择器，Linux 桌面需有 Zenity/KDialog。无可用桌面选窗返回503；同时仅允许一个选择（409），10分钟超时，断开请求取消本次进程。取消／超时后仍等实际进程退出再释放占用；`GET /activity.directoryPickerBusy` 与维护空闲检查同步，正常停机取消并等待该进程。子进程仅继承 GUI／系统所需环境，不传服务商与工作台凭据。

### 本机文件定位

`GET /status` 的 `nativeReveal` 为 `win32`、`darwin`、`linux` 或 `null`。`POST /directories/reveal` 接受 JSON `{cwd:string,file?:string}`，`cwd` 为受允许的规范绝对目录，`file` 为目录内普通文件的相对路径。不提供 `file` 时打开目录，提供时 Windows 和 macOS 尝试选中文件，Linux 使用 `xdg-open` 打开父目录。仅限本机回环访问，沿用工作台认证、Origin、维护准入和文件浏览的私有路径、描述符及类型检查。并发启动返回 409。`{launched:true}` 仅表示已启动系统命令，不保证窗口已显示。

### `GET /sessions?cwd=<absolute-path>`

返回该 cwd 的 Pi sessions，按修改时间倒序：

```json
{
  "sessions": [
    {
      "id": "01...",
      "path": "/home/example/.pi/agent/sessions/...jsonl",
      "cwd": "/workspace/demo",
      "name": "",
      "firstMessage": "...",
      "messageCount": 12,
      "created": "...",
      "modified": "..."
    }
  ]
}
```

启用助手档案／项目功能时，列表项可附带 `stats: {messages, context, compactions, contextTokens, model}`，供线程行悬停提示使用；未启用相关功能或统计失败时省略此字段：

- `messages`：当前原生分支中的 message 条目数，不是整棵会话树的消息数。
- `context`：有压缩时由 `buildContextEntries()` 得到的 message 条目数，否则等于 `messages`。
- `compactions`：当前分支中的压缩条目数。
- `contextTokens`：最近一次压缩之后，最近有效 assistant 用量中的 input、cacheRead、cacheWrite 与 output 之和；错误／中止回复不参与，缺少有效统计时为 `null`，不是实时估算。
- `model`：最近 assistant 消息或 model_change 条目的 `{provider,id}`；不可用时为 `null`。

`sessionStats(manager)` 复用列表读取档案／项目绑定时已解析的 SessionManager，不为统计额外读取文件；这些字段不替代原有 `messageCount`，客户端须兼容缺失值。

`path` 供当前可信单用户 UI 展示和 gateway 内部使用。不要把该接口暴露给不可信多用户。

### 扩展助手会话

`/status.extensionAssistant=true` 时，`POST /extension-assistant/sessions` 接受 `{cwd?,profileId?,scope,language,returnSessionId?,returnCwd?}`，创建独立原生会话并返回 `assistant` 元数据，不提交模型消息。`profileId` 指向 Buddy 时由服务器确定其 workspace，辅助会话保持无身份；元数据包含 `ownerProfileId`。跨目录返回原线程使用经验证的 `returnCwd`；原线程为 Buddy 窗口时，服务端依据原生窗口绑定生成 `returnBotWindow:{profileId,windowId}`，网页按窗口返回当前聊天代际。没有目录和归属时创建任务工作目录。`POST /extension-assistant/inventory` 和 `/extension-assistant/package` 为已打开的助手提供固定安装范围的配置读取与包操作，分别接受 `{cwd,sessionId}` 和附加的 `{action,source,expectedRevision,confirmed:true}`。包操作复用原生配置互斥、trust 和修订检查；独立进程凭据只授权这两个管理端点，不能用于其他 API，媒体规划凭据不能用于扩展管理。请求/响应、确认、取消、身份恢复和限制见[扩展助手契约](NATIVE_SETTINGS.md#扩展助手接口与持久化)。

旧会话分类读写接口已退役，统一返回 HTTP 410，见[逻辑助手项目](#逻辑助手项目)。不再发送 gateway_session_classified 事件或执行分类重连。

### 会话移动

`GET /status.sessionMoves=true` 启用跨物理项目目录的线程移动，`GET /activity.sessionMoves` 是运行中的移动数，计入维护空闲／停机等待。均沿用工作台访问身份、Origin、允许根与原生会话发现，不接受任意 sessionPath。

| Method | Path | 请求／响应 |
|---|---|---|
| GET | `/sessions/:id/move?cwd=...&targetCwd=...&onlyEmpty=true` | 只读预览，返回 `{source:{cwd,id,name},targetCwd,revision,canMove,blockers}`。revision 是来源完整字节的 SHA256，不启动 worker。`onlyEmpty` 可省略，提供时只接受 `true`。 |
| POST | `/sessions/:id/move` | `{cwd,targetCwd,expectedRevision,requestId,onlyEmpty?:boolean}`，拒绝未知字段；requestId 为 16–80 位字母／数字／连字符，expectedRevision 为预览的 64 位小写 SHA256。成功 200 `{session,requestId,moved:true}`，session.standalone 由目标规范目录重新派生。 |
| GET | `/sessions/:id/resolve?cwd=...` | 返回 `{session,moved,sourceCwd?}`。先找该项目的当前原生 ID，缺失时才使用同 ID 的已提交移动链；校验目标原生历史前缀、路径与访问范围。 |

待移动会话最多 64 MiB，完整 v3、同身份和同文件系统，完整树／时间／ID 保留。其他历史会话的关联检查分块投影元数据，最多 10000 文件／1 GiB 原始扫描／256 MiB 投影元数据，单条所需元数据 1 MiB、嵌套 256 层；不把待移动文件上限套到其他历史，超限／变化分别返回 `SESSION_MOVE_SCAN_BUDGET`／`SESSION_MOVE_SCAN_CHANGED`，无效 JSON 返回 `SESSION_MOVE_SCAN_INVALID`。来源与目标文件路径在首次 await 前进入 Supervisor 移动互斥；来源只在空闲独占区停止，后台子 Agent、相关业务引用及目录预算未核实均拒绝。移动期间来源和目标的会话写入／重连被阻止；任务线程创建、线程间消息派发与定时派发临时暂停。用量服务在整个发布／归属变更期间串行保留入账槽，旧事实与日报归属在 SQLite FULL 事务中转移，缓存游标失效。完整支持范围见[会话工作流](SESSION_WORKFLOWS.md#移动线程到其他项目)。

`GET /status.composerProjectChoice=true` 标记输入区开始对话前的项目选择。该流程在预览和提交都传 `onlyEmpty:true`，服务端在完整原生树中拒绝任何 `message` 记录，且提交时重新检查；空白当前分支不能绕过其他分支已经开始的会话。该条件纳入 requestId 参数一致性核对，缺省为 false，不改变普通显式移动；修订变化／已有消息均拒绝，不重试。前端只对无特殊绑定的普通空白会话展示入口，保留同一ID与本地草稿／附件，工作文件不自动搬移。

成功请求持久去重，同一 requestId 换参数拒绝；进入发布阶段后的失败、回滚和未知结果不重跑。未完成日志使两边的会话访问返回 409 `SESSION_MOVE_RECOVERY`，不会在启动时自动迁移或恢复。普通冲突 409 `SESSION_MOVE_CONFLICT`，运行冲突使用 `SESSION_BUSY`，路径／原生读取等错误 400；响应均 no-store。旧地址解析不开放 ID 全局搜索，来源仍须在允许根内，目标必须存在且可访问。

存活来源连接收到 `gateway_session_moving` 后禁用提交；成功收到 `{type:'gateway_session_moved',sourceCwd,session}`，随后关闭码 4005。页面按线程／连接代次迁移本页草稿与已读取附件，并连接目标；已切走的页面仅刷新列表。停止 worker 后的失败关闭码 1012，页面重新核对来源；若日志需要恢复，访问保持拒绝。

### `POST /sessions`

Body：

```json
{ "cwd": "/workspace/demo", "name": "optional", "profileId": "optional identity ID or null" }
```

`GET /status.standaloneSessions=true` 时也可提交 `{ "standalone": true, "name": "optional", "profileId": null }`，不传 cwd。服务在统一外部工作根（默认 `~/OhMyBuddy Workspaces`，由 `OHMYBUDDY_WORKSPACES_DIR` 覆盖）下的 `tasks/<UUID>/` 创建独立工作目录，再按相同原生路径创建 session；每次提交都创建不同目录，不自动重放不确定请求。`standalone` 必须为 boolean，true 与非空 cwd 同传返回 400。真实路径解析后拒绝工作目录跳转到程序、仓库、受管版本或内部私有数据，仍受系统权限与项目范围限制；读取状态或项目列表不创建工作目录。会话对象增加 `standalone:boolean`，从规范 cwd 位置派生，不新增聊天存储或更改原生格式。删除任务会话时的空目录清理与可选回收站处理见下方删除接口。旧 `OhMyBuddy/Tasks` cwd 继续识别；工作根必须在项目允许范围内，并拒绝源码、Git checkout、安装／受管版本和内部私有数据重叠，不再回退到第一个项目根。布局与兼容范围见[存储布局](STORAGE_LAYOUT.md)。

创建立即可见的原生空 Pi session，返回单个 session object。HTTP 201。`profileId` 为已启用身份（含 Bot）的 ID 时新会话使用该身份（普通线程，不是 Bot 窗口）；为 null 时无身份；省略时沿用项目默认身份（旧客户端兼容）。

### `PATCH /sessions/:id`

Body：

```json
{ "cwd": "/workspace/demo", "name": "New name" }
```

改名先同步取得 Supervisor metadata editing 占用，等待已有 starting/retiring 后重选唯一 worker。活跃 session 经槽内 scoped RPC `set_session_name` 写入，允许当前回合继续；确无 worker 才经 `withSessionRead` 重验原生文件并同步追加 session_info。占用参与维护、移动、删除与停机等待。已经提交的命名 RPC 超时返回 `SESSION_NAME_UNCERTAIN`，后续命名/标题及相关变更保持阻挡，显式退出并重开后核对；不因超时离线追加或重发。确定拒绝与提交前 readiness 超时不建立这个未知状态。

### 辅助模型

`/status.auxiliaryModels=true` 表示已启用按用途管理的辅助模型设置。GET `/settings/auxiliary-models` 返回 `{version:1,revision,purposes}`；GET `/settings/models` 同时返回此快照，保留旧 preferences 字段。当前用途为 `session-title`（标题）、`media-planner`（媒体方案及接入规划），以及后台学习的 `memory-correction`、`memory-review`、`memory-extraction`；学习用途双空表示待配置，不使用主模型。每项含显示标签、自动规则、说明和当前 settings。

PUT `/settings/auxiliary-models` 接受 `{expectedRevision,changes}`，changes 按用途 ID 提交成对的 provider/modelId，双空字符串恢复自动；标题额外支持 enabled。只允许已实现用途/字段，不接受任意插件名。一次校验并原子保存所有改动，修订冲突 409；旧标题/媒体设置变化同样会使修订失效。已选专用模型失效不自动回退，标题“自动”与媒体“自动”的规则不同。保存不执行模型任务，校验纳入 nativeSettingsBusy/停机边界。完整参数、存储、兼容与后续接入要求见[辅助模型](AUXILIARY_MODELS.md)。

### 会话标题

`/status.sessionTitles=true` 标记自动标题与建议接口；`sessionTitleModels=true` 标记独立标题模型选择。GET `/settings/session-titles` 与模型设置快照的 `preferences.sessionTitles` 返回 `{enabled,provider,modelId,revision}`，默认 `true,"","",0`。PUT 支持 `enabled` 和／或成对的 `provider,modelId`，双空字符串恢复跟随线程，可带 `expectedRevision` 防止并发覆盖；过期返回 409。旧客户端只更新 enabled 时保留模型引用；服务在异步核对专用模型/认证后再次检查版本。保存不执行生成。开启后 POST `/sessions` 新建的未命名持久线程可在首轮有效问答完成后自动命名；已有历史不自动迁移。

POST `/sessions/:id/title` 接受 `{cwd}`，使用请求开始时冻结的标题模型选择生成建议；未指定专用模型时跟随当前线程，指定模型失效不回退。返回 `{name,nameRevision,contextRevision,model,usage}`，其中 model 为实际使用的 `{provider,id,name}`，usage 仅含非负安全整数或 null 的 input/output/cacheRead/cacheWrite/totalTokens，无有效数据时为 null。此临时请求不修改名称或主上下文。PUT 同路径接受 `{cwd,name,nameRevision,contextRevision}`，显式保存；名称或分支版本变化返回 409。生成失败 400，不回显服务商原文。两接口复用身份/Origin、项目规范路径与原生 session ID 查找，仅通过 Supervisor 的唯一 worker 获取上下文/写原生名称。

`/activity` 另返回 `titleGenerations`（全服务未结束请求数）、`titleRevision`（进程代次与变更计数），`runtimes[].titleGenerating` 表示标题请求。标题生成不表示主任务 busy，但部署与回收必须考虑此活动。成功保存广播 `gateway_session_named {cwd,sessionId,name}`；其他页面据全局修订刷新线程列表。摘录、预算、延迟/失败、手动保护与持久化详见[会话工作流](SESSION_WORKFLOWS.md#自动标题与重新生成)。

### `GET /sessions/:id/workspace-cleanup?cwd=<absolute-path>`

只读检查指定原生会话的独立任务工作目录，沿用会话查找、鉴权与项目范围校验，响应 `Cache-Control: no-store`。普通项目返回 `{standalone:false}`；任务返回 `{standalone:true,shared:boolean,fileCount:number,workspaceRevision:string,canTrash:boolean,unavailable?:true}`。`shared=true` 表示目录或子目录仍被其他原生会话／运行实例使用，此时保留目录且 `fileCount` 为 0；否则 `fileCount` 为目录直接子项数（包括子目录与隐藏项，不是递归文件数）。`workspaceRevision` 绑定实际目录及父目录的内核身份与目录修订，勾选回收站时必须原样提交。无法完整扫描、出现变化或超出预算时不提供回收站资格；运行平台缺少安全目录回收能力时 `canTrash=false`。失败返回 HTTP 400／409。

### `DELETE /sessions/:id?cwd=<absolute-path>`

先预占 Supervisor 的会话删除互斥，等待此文件已有启动流程，在 worker 的独占区内取消预约、释放侧聊、停止 worker，完成用量保留检查后删除。未打开的会话不为删除启动 worker；删除期间禁止重连或其他请求创建新 worker。重复删除请求返回错误，不重复执行。服务全局停机会等待删除结束。成功：

```json
{ "id": "01...", "trashed": true }
```

`trashed=false` 表示 `gio trash` 失败后永久删除会话记录文件。可选 query `trashWorkspace=true|1|false|0`，省略表示保留非空任务工作目录；其他值返回 HTTP 400。网页无论是否勾选回收站，均附已有预览的 `workspaceRevision`；只要提供版本就必须匹配。勾选回收站必须有版本；缺少必需版本或目录被替换时在停止 worker／删除会话前返回 HTTP 409。未提供版本的普通删除请求从执行入口即绑定当前目录身份。任务删除可附 `workspaceRequestId`（16–80 位字母、数字、`_`、`-`），服务器持久保存独占意图和各阶段；已使用的编号不会再次执行。

任务目录清理与该目录及子目录中的新建、分叉、导入、移动、worker 启动协调；已有发布操作先于删除时保留目录，清理先进入时拒绝新的发布／启动。会话删除后核对整个当前 Pi 身份默认会话索引的原生会话和已登记运行实例，存在子目录引用、后台文件操作或不能证明扫描完整时保留。无引用的空目录先移入同文件系统私有暂存位置，再仅用 `rmdir` 移除；非空目录默认保留，只有明确勾选且身份复核成功才暂存后调用一次系统回收站。macOS 使用 NSFileManager，Linux 使用 `gio trash`；Windows 等没有已接入安全目录回收能力的平台保留非空文件夹。普通项目不参与目录清理。

删除响应可附 `workspaceDisposition:"shared"|"removed-empty"|"retained"|"trashed"|"recovery"|"uncertain"`、`workspaceRequestId`、`workspaceRemoved` 和 `workspaceCleanupWarning`。`retained` 仅在核对原对象仍位于原路径时使用；`recovery` 表示已核对工作文件仍在 `workspaceRecoveryPath`，需从此位置恢复；`uncertain` 用于目录身份变化或命令超时／被信号终止等未知结果，即使暂存目录仍存在也不宣称操作已结束；可附 `workspaceStagingPath` 供核对，它不是已确认的文件保留位置。目录异常不递归硬删、不自动恢复到可能已被重新占用的旧路径，也不重放回收站请求。目录清理失败不冒充会话删除失败。会话删除失败返回 HTTP 400／409；失败前已经停止的 worker 或已取消的预约不会自动恢复，请核对实际状态。

`GET /workspace-cleanups/:requestId?cwd=<original-absolute-path>` 受同一鉴权和项目范围约束，响应 `Cache-Control: no-store`。返回 `{id,state,sessionDeleted,result}`；`state` 为 `pending|checking|prepared|staged|trashing` 或上述目录结果，`result` 为目录处理结果或 `null`。原工作路径已移除仍可查询。非终态／缺失记录不证明操作未发生；仅作核对，不自动恢复、重试或执行清理。网页遇到删除响应丢失时只查询此记录，显示已确认结果或提示核对。操作元数据位于 Pi 身份目录的 `ohmybuddy-task-workspaces/<requestId>.json`（私有权限），包含原工作目录、对象身份、阶段和暂存路径，不复制会话正文。异常或重启后保留此记录及 `tasks/.ohmybuddy-cleanup-*/<任务 ID>`，人工核对身份与实际位置后，先复制所需文件到普通工作目录，不自动重放。暂存／恢复命名空间在执行中、异常结束及服务重启后均拒绝新建、分叉、导入、移动和运行启动，避免未确认的系统回收影响新会话。互斥在同一原生身份的 store 实例间共享，服务停机计入目录操作，只有完整停止后才解除运行登记。

已订阅的浏览器先收到 `gateway_session_removing`，仅表示删除进行中；只有文件操作成功才发送 `gateway_session_deleted {cwd,sessionId,trashed,workspaceDisposition?}` 并以 close code `4004` 关闭连接。失败用 `1012` 关闭，客户端可重连。删除成功不得当作 runtime 重启反复重连。旧后端缺少 `trashed` 时，界面只报告“已删除”，不推断是否进入回收站。

### 会话工作流 REST

主连接的 `open_session` 响应中，`messages.webWorkflow` 和后续 `get_messages` 响应中的 `webWorkflow` 是可选的按钮提示，格式为 `{sessionId,runtimeId,indices}`。其中 `runtimeId` 与同一受管实例的 `webShell.runtimeId` 对应。`indices` 是本次响应中 `messages` 数组的零基下标，按消息角色表示可编辑重试的用户问题或可分叉的回复候选。空数组表示没有候选。网页仍按回合筛选最终回复。提示缺失、身份不符或下标越界时，网页回退到 `GET /sessions/:id/workflow`。下标仅供显示，不能作为分叉、重试或恢复请求的目标。

`/status.sessionWorkflows=true` 表示后端已启用一次性延迟消息、SessionManager 分叉/复制、最近一轮编辑重试和旧版本恢复。新接口位于 `/sessions/:id/{workflow,prompt/:entryId,fork,retry,restore,deferred}` 与 `/sessions/:id/deferred/:jobId`，完整请求、状态和限制见 [SESSION_WORKFLOWS.md](SESSION_WORKFLOWS.md#rest-契约)。所有接口仍复用 token/Origin/项目根与 session ID 校验。

`/status.replyFork=true` 标记已支持回复后分叉：`GET /sessions/:id/workflow` 增加 replies（entryId、timestamp、文本预览）；`POST /sessions/:id/fork` 新增可选 `position=at`，必须同时提供一个已完成且无工具调用的文本 assistant entryId，返回 draft=null。省略 position 仍从用户问题之前分叉，省略 entryId 仍复制当前活动分支。任意其他 position、错误角色、未完成/toolCall 消息会被拒绝，不退化为 clone。

`/status.sessionForkRequests=true` 标记复制请求去重：`POST /sessions/:id/fork` 可带 `requestId`（16–80 位字母、数字、连字符），绑定来源原生身份和 expectedLeafId/entryId/position。相同参数的并发调用只创建一次，已完成调用返回原 session/draft/requestId；不同参数返回 409 `FORK_REQUEST_CONFLICT`。`GET /sessions/:id/forks/:requestId?cwd=...` 返回 `status`：not_found、pending、completed（含 result）、failed、uncertain 或 unavailable；查询不启动 worker。中断或不确定请求不再次执行，已删除结果不重建；回执只存元数据，草稿从原生来源问题重读。未传 requestId 的旧调用保持原行为，完整持久化与恢复限制见[创建契约](SESSION_WORKFLOWS.md#rest-契约)。

`/activity.deferred` 含不透明队列 `revision`、各线程 cwd/sessionId/count/attention 和可选通用存储错误，不含待发送正文。`GET /sessions/:id/deferred` 返回 `{revision,jobs}`；队列修订在进程启动或成功保存变更时更新，仅供判断详情是否变化，不代替各 job 的修改 revision。无修订字段时客户端继续普通刷新；同线程和连接代次的已读修订未变化时可跳过自动详情查询，主动查看与操作后仍重新读取。普通 `get_state` 另含 `webOperation` 布尔值。回退后向全部当前订阅者广播 `gateway_context_changed`，浏览器重读原生消息/状态。原生 fork/clone/navigate 命令没有直接加入透传白名单。

## 3. Pi WebSocket

路径：`/api/pi/ws`。

每条浏览器命令包含 request ID。第一条消息必须是 `open_session`、`open_ephemeral`，或持有已准备票据的独立侧聊 `open_side_chat`；认证失败使用 WebSocket close code `4401`。同一socket在首次await前预占open，获取、完整快照和临时实例清理期间的并发open及其他命令返回 `success:false,errorCode:'SESSION_OPEN_PENDING'`，不改变已准入连接的身份；完成后可顺序切换。快照只读取该次打开的局部worker，失败/断线释放其临时实例并等待真实退出；持久worker继续由Supervisor持有。主聊和侧聊仍要求独立连接。

出站发送按每个连接的总 `bufferedAmount` 检查积压，新帧计 UTF-8 字节并预留 14 字节帧开销。普通发送余量为 8 MiB，`gateway_shell` 为 1 MiB；允许一个更大的合法单帧及有界额外积压，大快照保持完整，因此该数值不是单帧长度上限。超过预算时关闭当前连接（1013），本策略发起的关闭在 1 秒后仍未完成则强制终止；关闭帧无法送达时客户端可能观察到 1006。发送时身份失效优先 4401；删除 4004、移动 4005 和主动结束侧聊 1000 保留原含义。

压力关闭不会取消已接受的操作或停止共享持久 worker，也不重发失败／结果未知的请求。持久线程客户端可重新 `open_session`，从原生快照及其 `webLive` 序号边界恢复；其他连接独立处理。临时线程和侧聊仍遵循各自原有断线清理规则。

### 3.1 打开持久 session

```json
{
  "id": "browser-1",
  "type": "open_session",
  "token": "optional",
  "cwd": "/workspace/demo",
  "sessionId": "01..."
}
```

成功 response：

```json
{
  "type": "response",
  "id": "browser-1",
  "command": "open_session",
  "success": true,
  "data": {
    "session": {},
    "state": {},
    "messages": { "messages": [] },
    "stats": {},
    "models": { "models": [] },
    "thinkingLevels": { "levels": [] },
    "commands": { "commands": [] }
  }
}
```

成功 response 的 snapshot 额外包含 `completion`（读取消息前捕获的当前未读标记或 null）和 `pendingUi`（此 runtime 尚未响应/超时的 extension 对话请求，含 `expiresAt` 或 null）。`get_messages` 成功 data 同样携带读取前捕获的 `completion`。Web 只确认已经渲染的对应标记，不将较新的标记误报已读。

### 3.2 打开临时 no-session runtime

```json
{
  "id": "browser-temp",
  "type": "open_ephemeral",
  "token": "optional",
  "cwd": "/workspace/demo"
}
```

服务端使用官方 `pi --mode rpc --no-session`。snapshot 与持久 session 结构相同，但：

- `session.ephemeral` 为 `true`。
- `session.path` 为 `null`。
- `state.sessionFile` 缺失。
- 不创建 session JSONL。
- WebSocket 断开时 worker 立即结束。

### 3.3 退出 runtime

```json
{ "id": "browser-quit", "type": "quit_session" }
```

这是 gateway 本地命令，不转发给 Pi prompt。持久 session 的 worker 被停止但 JSONL 保留；临时 worker 被销毁。成功返回：

```json
{ "quit": true }
```

### 3.4 允许转发的 Pi RPC 命令

gateway 当前白名单：

| 分类 | 命令 |
|---|---|
| 提示 | `prompt`, `steer`, `follow_up`, `abort` |
| 状态 | `get_state`, `get_messages`, `get_session_stats` |
| 模型 | `get_available_models`, `set_model`, `cycle_model` |
| 思考 | `get_available_thinking_levels`, `set_thinking_level`, `cycle_thinking_level` |
| 压缩/重试 | `compact`, `set_auto_compaction`, `set_auto_retry`, `abort_retry` |
| Session 只读/命名 | `get_entries`, `get_tree`, `get_fork_messages`, `set_session_name` |
| 资源命令 | `get_commands` |

主连接图片快照使用 `{type:"image",mimeType,pivaneImageUrl}`，URL 为 `GET /api/pi/sessions/:id/images/:sha256?cwd=...`。该接口沿用工作台鉴权，校验指定项目的实际原生会话持有此图片，读取字节后核验哈希、文件身份与格式；返回私有 `no-store` 图片响应，错误为 404。哈希不单独授予访问权。实时消息可含 A2 `text` 引用或运行时 image 投影的 `pivaneImage:{version:1,sha256,bytes,image}`；客户端仅使用受限同源图片路由，不能把空 data 投影当作图片正文。详情见[图片存储](development/SESSION_IMAGES.md)。

主连接 `get_messages`（包括打开会话的 messages 快照）返回原生压缩范围内的原始聊天记录，过滤 system 消息；Pi 0.87 的上下文编辑不替换或隐藏这些原文。内部通过同一 worker 的 `get_entries` 和公开 SDK 同步投影，`webLive` / `webProgress` / controls 的事件边界保持一致。受管 worker 的结果另带 `webAnchors: [[entryId, role, timestamp, toolCallId], ...]`，只含当前上下文中的原生消息条目，供网页把知识回执的来源条目对应到已渲染的消息。原生 Pi RPC 的 `get_messages` 是模型上下文投影，与此网页展示接口不同；完整上下文侧聊使用编辑后投影。`get_entries` 继续保留 `context_edit`、`usage` 和所有分支记录。另从当前 leaf 的原生祖先分支投影 `pivane-media-plan` 为隐藏来源消息，用于恢复生成卡片，包含压缩前来源；不改变既有正文的压缩范围或模型上下文，不读取其他分支。实时来源复用 `entry_appended` 的 runtime/sequence 边界，卡片按 plan.id 去重并优先原生来源。

`get_tree` 保留原生只读透传；新会话树 UI 使用独立有界 `get_session_tree`，导航只走受控 `navigate_history`。原生 `clear_queue` 仍未作为裸命令开放；主会话改由 `stop_and_recover` 先取回再 abort，`take_queue` 仅取回，`ack_recovery` 按组 ID 移除结果。队列文字、恢复摘要、停止状态与扩展文字状态以 controls 快照/修订事件同步；持久恢复的完整文字／图片／文档引用按 `get_recovery_payload` 显式读取，详见 [NATIVE_CONTROLS.md](NATIVE_CONTROLS.md)。Pi 0.85.0 abort 允许取消压缩，runtimeControls 启用后压缩期间显示该入口。

浏览器本地分派内置 slash command 到对应 Web 操作，包括 `/model`、`/thinking`、`/settings`、`/session`、`/name`、`/new`、`/resume`、`/fork`、`/clone`、`/compact`、`/copy`、`/quit`、`/reload` 等。`/templates` 打开设置中的 Skills/提示词模板入口；命令/Skill/模板与项目文件直接通过输入框 `/`、`@` 联想，不另开资源面板。加号只协调既有附件选择与延迟发送窗口，不新增业务请求。未接入的分享命令明确标注，不转发给模型；`/tree` 在 sessionTree 启用后打开历史页会话树，只接收无参数入口，不直接导航或调用模型。新后端 `/trust` 打开当前项目的独立信任窗口，`/scoped-models` 打开 Pi 配置并展开常用模型所属分类。项目菜单可直接管理该项目的信任，不切换线程；会话详情按需读取 `get_native_resources`。Skills 页的可恢复启停复用 `/settings/native/resources`，不删除文件。模型高级 JSON 和手写 Skill 编辑器已从网页移除，相关 REST 继续兼容。导入/导出通过项目/线程菜单的 REST 实现；本地 `/import`、`/export` 同样打开对应窗口，不接收参数，不透传终端命令或文件路径。

这些 Web 操作命令不会作为普通用户 prompt 发送；`reload_resources` 只在空闲互斥区通过私有内部扩展调用公开 ctx.reload。模板和 Skill 的原始命令交给 Pi 展开，运行中仍用 steer/follow_up；扩展命令用 prompt 进入原生命令分派。完整映射见命令文档。

通用成功 response：

```json
{
  "type": "response",
  "id": "browser-2",
  "command": "get_state",
  "success": true,
  "data": {}
}
```

通用失败 response：

```json
{
  "type": "response",
  "id": "browser-2",
  "command": "get_state",
  "success": false,
  "error": "..."
}
```

### 3.5 Prompt

```json
{
  "id": "browser-3",
  "type": "prompt",
  "message": "Inspect this file",
  "images": [
    { "type": "image", "mimeType": "image/png", "data": "base64..." }
  ]
}
```

运行中消息使用 `steer` 或 `follow_up`，payload 相同。网页在可停止的工作期间按草稿切换主操作：空白文字且没有引用／附件／读取中附件时显示停止，有内容时显示发送。投递模式收在加号菜单；压缩/停止处理中或断线时禁发。原生消息 stopReason=aborted 的 errorMessage（例如 Request aborted）表示回复取消的原因，网页展示为“回复已停止”并保留可展开的原始原因；不能据此把失败的停止 RPC response 转为成功。

限制：

- `message` 最长 400000 字符。
- 图片最多 6 张。
- MIME 仅 PNG/JPEG/WebP/GIF。
- 图片 base64 字符串总长度最多 24 MB。
- 入站 WebSocket `maxPayload` 32 MB；出站积压与大快照策略见本节开头。

浏览器附件入口：加号中的“添加附件”/粘贴真实文件/拖放共用客户端校验，主框最多 8 个附件，最多 6 张单张 6 MiB 的 PNG/JPEG/WebP/GIF，文本附件单个 1 MiB 且必须 UTF-8。添加与发送前检查上述 message/images 总量，不再等 gateway 拒绝后丢失草稿。文本文件名 XML 转义后包入 `<attached_file>` 并并入 message；图片仍是既有 base64 block。上述 gateway 的 `message/images` 限额保持。

提供 `documentUploads`／`attachmentUploads` 的后端另支持持久线程原件上传、原生引用和受限读取；格式、容量及降级行为见[办公文档附件](#办公文档附件documentuploads)和[通用原件](COMPOSER_TOOLS.md#通用原件附件)。可上传不等于可解析、解压或执行；文件夹不作为单个附件上传。

发送成功确认才清除匹配主稿；错误保留，超时/断线结果不明时重发/预约前要求确认。该保护仅页面内存，不构成服务端幂等或刷新后草稿恢复。纯文件名剪贴板内容仍为普通文本，HTTP 下不调用主动 Clipboard API。

### 录音文件转写 REST

`/api/pi/status.audioTranscription` 表示后端支持音频附件转写。路由复用工作台的身份、Origin、项目与原生会话分支校验。录音最大 100 MiB，状态为 `ready`、`submitting`、`processing`、`done`、`failed` 或 `uncertain`。原件 ID 和内容修订相同的任务跨页面复用，服务已接单的标识跨进程保存。

- `GET /api/pi/uploads/transcription` 参数为 `cwd,sessionId,id,action?`。`status` 返回状态，`prepare` 返回确认用服务与配置修订，`read` 在完成后返回 `text` 和可选分段 `segments:[{start,end,text,speaker}]`，时间单位为毫秒。
- `POST /api/pi/uploads/transcription` 接受 `{cwd,sessionId,id,confirmed:true,backend,destination,configurationRevision,language?}`。语言可选 `auto`、`zh`、`en`。服务配置变化时须重新确认。
- `GET/HEAD /api/pi/uploads/transcription/audio` 参数为 `cwd,sessionId,id`。仅对经过签名和文件身份校验的兼容音频提供同源播放及单段 `Range`。
- 受管当前线程工具 `transcribe_audio` 使用独立的 worker 身份，支持开始、查状态和有界分页读取。网页身份不能直接调用 `/uploads/transcription/agent`。涉及转写供应商的活动请求计入 `transcriptionActive`。

### 输入区语音转录 REST

`/api/pi/status.transcription=true` 启用主输入区麦克风。接口复用 `/api/pi` 的身份／Origin 检查，响应 `Cache-Control: no-store`，不启动 worker，不写媒体历史或会话正文。

- `GET /api/pi/composer/transcription` 返回 `{revision,models:[{id,provider,modelId,name,protocol,baseUrl,source,managedModelId?,configurationRevision?}],defaultModelId,savedDefaultModelId,preferenceRevision,preferencesSupported,maximumBytes:7500000,maximumSeconds:120}`。合并已有原生目录（已过滤用户隐藏项）与独立接入的可用转录模型；协议为 `mimo`（音频消息 JSON）、`openai`（multipart 音频转录）或 `qwen-asr`（DashScope 原生 JSON、音频 Data URI、`parameters.format/language_hints`、`output.text`）。托管模型选择 ID 为 `asr:<providerId>:<modelId>`。
- `GET /api/pi/composer/transcription/settings` 返回 `{revision,providers,transcriptionModels,transcriptionProtocols,availableModels,nativeModels,defaultModelId,preferences,preferencesSupported}`。服务和凭据状态复用媒体连接快照；不回显 Key。`transcriptionModels` 为 `{id,providerId,name,remoteModel,protocol}`，`nativeModels` 列出全部自动发现模型及其 `disabled` 状态，协议选项从服务端返回。
- `PUT /api/pi/composer/transcription/preferences` 接受 `{expectedRevision,defaultModelId?,disabledNativeModels?}`，以修订冲突保护（409）原子保存服务端默认转录模型与隐藏的自动发现原生模型列表；隐藏不会影响聊天模型，保存计入 `transcriptionActive`。
- `POST /api/pi/composer/transcription/models` 接受 `{confirmed:true,expectedRevision,model,provider?,apiKey?}`。现有服务只引用 `model.providerId`；新服务在同一互斥中创建已验证的 `provider` 与模型，并通过公开 ModelRuntime 保存凭据。新服务认证为 `none` 时省略 Key，其余认证必须提供 Key；复用服务的地址与 Key 在共享服务管理中修改。返回新的连接快照及 `modelId`。模型 ID 可填写该协议下服务端实际 ID，无须添加聊天模型。
- `DELETE /api/pi/composer/transcription/models/:id` 接受 `{confirmed:true,expectedRevision}`，只删除转录定义，保留共享服务与凭据。最多 60 个转录定义；接入和删除受媒体服务修订与占用互斥保护。
- `POST /api/pi/composer/transcription` 接受 `{cwd,requestId,modelId,revision,language:'auto'|'zh'|'en',audio:{format:'wav'|'mp3',data:<base64>},confirmed:true}`。`modelId` 是目录返回的选择 ID，`requestId` 为 16–80 个字母／数字／连字符；配置修订、项目范围、音频签名及最大 7.5MB 在上传前校验。返回 `{text,model:{provider,id}}`，文字最大 65536 字符。
- 最多两项并发；同一进程保留最多 32 项请求，已结束记录 15 分钟后可回收。相同标识／音频／选择共享同一结果或失败，标识对应不同请求返回 409；没有自动重试。配置变化返回 409，繁忙返回 429，远端失败或超时返回 502，认证不可用返回 503。请求超时不证明远端取消，收起浏览器面板不取消已上传音频。
- `/api/pi/activity.transcriptionActive` 计入正在读取目录／配置或处理转录的数量；维护空闲判定和异步关闭等待正在处理的转录。托管转录在读取 Key 前占用共享服务，配置变更或来源重新绑定会在上传前拒绝。页面按线程及连接代次核对结果，最新草稿保留；迟到或超限结果留在面板由用户检查。完整行为见[语音转录](COMPOSER_TOOLS.md#语音转录)。

### 实时语音 REST 与 WebSocket

`/api/pi/status.realtimeVoice=true` 启用输入区实时通话入口。沿用工作区身份、Origin 和项目范围检查；独立通话只处理实时音频。绑定主线程的通话复用已打开的 Pi worker，将接纳的文字送入原生会话。

- `GET /api/pi/composer/realtime-voice` 返回 `{revision,models,maximumSeconds:7200,inputSampleRate:16000,outputSampleRate:24000,nativeCatalogUnavailable}`。托管选择 ID 为 `realtime:<providerId>:<modelId>`；目录同时识别已认证官方 Qwen 服务地址，托管配置优先。
- `GET /api/pi/composer/realtime-voice/settings` 返回媒体服务修订、`providers`、`realtimeProtocols`、`realtimeModels` 与 `availableModels`，不含 Key。
- `POST /api/pi/composer/realtime-voice/models` 接受 `{confirmed:true,expectedRevision,model,provider?,apiKey?}`。模型字段为 `{id,providerId,name,remoteModel,protocol,voice?,turnDetection?,instructions?,speechRate?,enableSearch?}`。千问 `qwen-realtime` 支持 `smart_turn_v2`（默认）、`smart_turn`、`server_vad`、`push_to_talk`、`hold_to_talk`，语速 0.5–2。`openai-realtime` 使用 Realtime GA WebSocket，支持 `semantic_vad`（默认）、`server_vad`、`push_to_talk`、`hold_to_talk`，语速 0.5–1.5，默认音色 `marin`；目录返回 `agentCompatible:true` 与 `turnModes`。网关把输入 PCM 从 16kHz 转到 24kHz，使用 `gpt-4o-mini-transcribe` 转写。Agent 通话关闭自动回复和上游工具，最终转写通过现有线程绑定提交。Agent 的已确认文字使用独立 `response.create` 播报，网关校验请求归属和朗读转写后发送音频。指令最多 4000 字符。新服务、现有服务与凭据生命周期和 ASR 相同，最多 60 个实时定义。
- `DELETE /api/pi/composer/realtime-voice/models/:id` 接受 `{confirmed:true,expectedRevision}`，保留共享服务和凭据。

`realtimeVoiceAgent=true` 时，持久主会话可先发送 `{id,type:"prepare_realtime_agent_voice"}`，返回 `{ticket,sessionId,runtimeId}`，其中 `runtimeId` 来自该 worker 的 controls。票据限时 30 秒，一次领取，绑定主连接、工作区身份及原线程。同一线程限一通。将 `agentTicket:ticket` 加入独立语音连接的打开消息即可启用 Agent 通话。主连接释放、导航、worker 更换会撤销绑定。

在**独立** `/api/pi/ws` 连接中，第一条发送 `{id,type:'open_realtime_voice',token?,cwd?,confirmed:true,modelId,revision,session?:{voice,turnDetection,instructions,speechRate,enableSearch,reviewTranscript}}`。先验证身份、配置修订和并发容量，再读取凭据、连接上游；收到 `session.updated` 后返回标准 `{type:'response',id,command,success,data}`，data 含模型、最终请求配置、采样率及本次时长上限。不得在主会话／侧聊连接上打开实时通话，实时连接不能打开 Pi 会话或执行其命令。

后续命令：

| type | 输入与行为 |
|---|---|
| `realtime_voice_hold_begin` | `{sequence}`，正安全整数且大于本通话上次序号，预留一份缓冲并在按下时绑定线程目标。 |
| `realtime_voice_hold_release` / `realtime_voice_hold_cancel` | `{sequence}`，只消费对应的在途发言一次。松手早于按下回执时，release 可附 `tail`，包含按住期间采集的末尾 PCM 帧，base64 合计最多 128 KiB。release 把完整缓冲送往语音服务并提交，cancel 或空缓冲直接丢弃。 |
| `realtime_voice_review` | `{turnId,reviewId,decision:'confirm' / 'discard',text?}`。仅用于启用 `reviewTranscript:true` 的 Agent 通话。confirm 消费一次性校对标识并沿原话轮投递编辑后的文本，最长 8000 单元。 |
| `realtime_voice_played` | `{answerRevision,passageId}`，限协商了连续播报的 Agent 通话。客户端在整段正常播完后只发送一次。服务端核对已交付的段落、版本和当前位置，推进一段。过期、重复及末段回执返回 `{accepted:false}`。 |
| `realtime_voice_next` | `{answerRevision,expectedIndex,operationId}`，只对当前答案及段序推进一次。摘要序号为 0。重复操作返回当前位置。 |
| `realtime_voice_audio` | `{audio:<base64 PCM>,sequence?,playoutId?,nearVoice?}`；16kHz 16-bit 单声道，单帧 base64 最多 131072 字符；可不带 id，此时不发送逐帧成功回包 |
| `realtime_voice_commit` | 手动模式提交缓冲并触发 `response.create`，自动模式显式请求回复 |
| `realtime_voice_pause_input` | 暂停本次通话的语音输入并放弃尚未派发的音频轮次，保留已接纳任务的回传。上行超限时服务器也会发送非致命 `input_paused` 提示。 |
| `realtime_voice_clear` | 手动模式清除未提交音频 |
| `realtime_voice_interrupt` | 独立聊天取消当前回复。Agent 通话清除播报和待播队列。浏览器停止本地播放。 |
| `realtime_voice_text` | `{text,respond?:true}`，非空且最多 8000 字符，插入上游用户文本并可触发回复 |
| `close_realtime_voice` | 结束上游连接后关闭实时 WebSocket |

服务器以 `{type:'gateway_realtime_voice',event}` 投影语音起止、独立聊天的输入转录 delta/completed、回复音频／字幕增量及 `response.done`。字段使用 `itemId/responseId`，音频 delta 为 24kHz PCM base64。错误为 `gateway_realtime_voice_error`（含 `fatal` 与去敏消息），结束为 `gateway_realtime_voice_closed`。不投影凭据、函数执行权限或完整上游会话配置。

目录与打开通话回包的 `controlsVersion:2` 表示支持按住发言、Agent 文本校对和结果卡读段。`hold_to_talk` 使用服务端手动收句，音频帧须带对应 `sequence`。每次按住最多缓存 75 秒 PCM、6000 帧。`reviewTranscript:true` 仅用于绑定的 Agent 通话。`agent.review` 事件包含 `turnId`、`reviewId`、`stage:ready/closed`，ready 带完整 `text`，closed 带关闭原因。三分钟超时、手动放弃及断线会释放校对。结果事件附 `cursor:{index,total}`，口令和按钮改变位置后通过 `gateway_realtime_agent_voice` 的 `reading` 事件刷新。`agent.boundary` 关联 `turnId` 供观测时序。

目录的 `agentContinuousReading:true` 表示客户端可以在 `open_realtime_voice` 顶层带 `continuousReading:true`，绑定通话在打开回包的 `agentContinuousReading:true` 后启用。当前段播放期间，服务端最多预合成其后一段。预合成音频留在通话内存，收到前一段的播完回执后才推进游标并交付。`response.done` 表示本段音频已交付客户端，客户端另以 `realtime_voice_played` 确认播放结束。有待判定的发言时暂存回执，明确打断、手动换段、新结果及挂断使旧回执失效。连续模式的 `reading` 事件附当前 `text`。手动模式沿用原有游标契约。

绑定模式的 `response.audio.delta` 来自已经核对的朗读段。网关按响应、输出项和音频转写核对正文，核对期间每段最多缓存 75 秒 24kHz PCM、4096 帧。输入模型自行生成的输出无法直接进入播放器。新客户端可收到 `agent.local_narration`，含 `answerRevision`、`passageId` 及已批准的 `text`，只用匹配的设备本地音色朗读。只有自然播完才发送同一类回执。

Agent 通话打开成功的 `data.agentEchoGuard=true` 表示支持播放回声识别。持续采集的 `realtime_voice_audio` 可带采集时的 `playoutId`，正整数为实际排播的 `passageId`（含尾音），0 表示采集时没有播报。重叠帧的 `nearVoice:true` 表示麦克风检测到独立人声的声能证据。这些字段只用于本次通话的裁决。旧客户端省略字段时，服务端根据已确认音频的 PCM 时长估计播报窗口。`agent.echo` 带 `turnId` 和 `outcome`，`ignored` 表示回声已丢弃，`unclear` 表示来源不清的重叠发言已略过，下一句话可直接输入。启用 `reviewTranscript:true` 时，`review` 表示候选文字进入校对，相应 `agent.review` 的 `ready` 事件带 `reason:'overlap'`。

Agent 通话打开成功的 `data.agentInputPreview=true` 表示支持已配对的输入预览。`gateway_realtime_voice` 中的 `event:{type:'agent.input',turnId,stage,text?}` 按照同一通话的顺序发出。`partial` 是可能修订的文字，`waiting` 等待最终转录，`final` 已获得最终文字，`pending` 表示正在处理完整发言，`clear` 撤下该话轮的临时预览。`text` 是替换快照，最多 480 个 UTF-16 单元，省略号计入预算。`turnId` 与后续 `receipt.operation.turnId` 相同，手动提交使用网关分配的目标 ID。收到 `clear` 后保留已接纳的回执。普通进度、结果与无操作信息的提醒作为独立线程动态显示。独立聊天沿用原来的转录事件。可验证归属的结果音频在 `response.created` 中另带 `answerRevision` 和 `passageId`，供浏览器将本地播放阶段对应到结果卡。旧服务端缺少这些可选字段时，客户端仍显示正式回执及已有播报诊断。

实例最多两路实时连接；容量和共享服务占用在 await 前预留。取消、断线、握手失败及关闭清理均不重试；上游实际关闭后释放服务占用。准备及活动会话计入 `/api/pi/activity.realtimeVoiceActive` 和维护空闲判断，停机等待进行中的准备与关闭。前端页面隐藏、切线程或主连接变化会挂断，客户端保序缓冲音频，播放超限时截短当前播报，上行超限时暂停输入。独立聊天的字幕保留在页内，可手动加入草稿。绑定模式下，网关用 `{type:"gateway_realtime_agent_voice",event:{type:"receipt"|"progress"|"attention"|"result",text}}` 通知当前通话。可关联原话的 `receipt` 另含 `operation:{turnId,action,route,inputText,status}`。`inputText` 是本次请求的完整原文。`route` 为实际尝试的 `prompt`、`steer`、`follow_up`、`stop` 或本地 `status`，投递前拦截时为 `null`。`status` 表示接纳、排队、扩展处理、查询、停止或未能确认等结果。明细只发往已绑定的通话页面。Agent 通话按关联输入项的最终转录和结束标记派发原话。默认自动轮次允许普通发言跨越开口时那一轮的正常结束，在同一绑定线程中提交一次。原生接纳时仍在执行则按 `steer` 回执，已结束则按 `prompt` 回执。按住发言、显式校对和任务控制沿用原目标。状态查询从绑定的 worker 读取，已确认的结果、状态、接纳回执用于单独发起语音播报。“重听结果”和“读下一段”读取通话内最近的已确认回复，更新阅读位置并发起播报。朗读位置指最近请求的段落。更换结果时使用说话开始时的结果版本检查。`result.answerRevision` 标识当前通话的结果版本；`realtime_voice_replay` 携带相同 `answerRevision` 读取当前段落，过期版本被拒绝。`gateway_realtime_voice` 中的 `agent.playout` 按 `answerRevision`、`passageId` 和 `stage` 报告服务端进度，`agent.floor` 的 `duck`、`resume`、`interrupt` 控制浏览器播放音量和让出话轮。浏览器单独记录播放节点结束。强模型和权限沿用原线程。停止操作沿用 `stop_and_recover`，打断播报和挂断只处理音频通话。完整用法见[实时语音对话](COMPOSER_TOOLS.md#实时语音对话)。

### 3.6 模型和思考

```json
{
  "id": "browser-4",
  "type": "set_model",
  "provider": "provider-id",
  "modelId": "model-id"
}
```

```json
{
  "id": "browser-5",
  "type": "set_thinking_level",
  "level": "medium"
}
```

可用思考等级必须先取 runtime 结果，不要假设所有模型支持完整等级。

### 3.7 Extension UI response

Pi extension 的 `extension_ui_request` 是事件。浏览器回复：

```json
{
  "type": "extension_ui_response",
  "id": "extension-request-id",
  "value": "selected value"
}
```

也可以使用 `confirmed` 或 `cancelled`。该消息单向写入 Pi stdin，不产生普通 correlated response。Gateway 只转发仍有效的待处理 ID，首次响应后移除；重复或已过期响应不会再次送入 Pi。

Gateway 在响应或 timeout 时向订阅者发送 `{ "type": "gateway_ui_resolved", "id": "extension-request-id" }`，关闭各浏览器中过期面板。待确认内容只在当前 runtime 内存/snapshot/订阅事件中出现，不进入全局 activity 或工作台偏好；runtime 销毁后不恢复。运行中发出的请求也在 `agent_settled` 时清理。当前 RPC UI 子协议不单独通知 extension 自定义 AbortSignal 撤销；独立于 Agent 运行的交互应提供 timeout，避免没有生命周期结束信号的悬挂请求。0.84.4 新增的 `ui_prompt_start/end` 是 extension 生命周期事件，不应当作已收到的 RPC UI 失效通知。

### 3.8 压缩状态与限制

受管主连接 `get_state.webDiagnostics` 和初始 `state.webDiagnostics` 为运行诊断数组 `[{type:"error"|"warning"|"info",message}]`，同时通过 `webNotices:{reasoningDrops:boolean}` 投影当前实例生效的原生提示开关；新增诊断或提示开关变化时广播 `{type:"gateway_runtime_diagnostics",diagnostics,notices}`，带原有webRuntimeId/webSequence。打开快照在get_messages响应边界捕获诊断与提示开关，避免启动事件遗漏。每worker最多50条、单条2000字符、JSON合计32KiB，经脱敏后只在内存保存；换线程／运行实例清除展示，不新增JSONL条目。原生`ohmybuddy_runtime_diagnostics`私有帧要求当前worker token与会话身份，未知／迟到帧一律截获。

原生assistant消息的`diagnostics`保持原字段；当 `webNotices.reasoningDrops` 开启时，网页只读`openai_input_transformations`／`anthropic_input_transformations`的有界transformations以展示未沿用思考及原因，并与上一条已完成的assistant响应去重（数量未增且未出现新ID或新原因时不重复展示，新增时同时标明新增与累计数量；无诊断的error/aborted/pending不重置基线，compactionSummary/branchSummary重置基线），默认跟随Pi的 `notices.reasoningDrops=false` 关闭展示，不把提示写回模型上下文。read的可选`details.imageUnsupportedByModel`表示读取当时未输入图片的模型ID，工具原文与图片继续由Pi拥有。

`get_state` 及初始 snapshot 的 `state` 额外包含 `webCompaction`（null 或 object）：

```json
{
  "status": "success",
  "reason": "manual",
  "startedAt": 1788740000000,
  "finishedAt": 1788740005000,
  "tokensBefore": 60000,
  "estimatedTokensAfter": 4500,
  "willRetry": false
}
```

- status：`running`、`retrying`、`success`、`cancelled`、`unchanged`、`error`。`unchanged` 对应原生 Already compacted/Nothing to compact，RPC 本身仍返回原始失败 response。
- retrying 可含 `attempt`、`maxAttempts`、`delayMs`；error 可含 `errorMessage`。字段来自 RPC 事件，缺失时不推断。
- 只保留当前 worker 最新结果，不含摘要/消息正文，不写 preferences，不出现在全局 activity。worker 重建后返回 null。
- 手动压缩请求必须在 worker 空闲时执行；同时提交的压缩只转发第一条，其他返回失败。压缩期间拒绝 prompt/steer/follow_up 和模型/思考切换，避免中断或重入。
- `customInstructions` 可选，必须为最多 10000 字符的 string。`set_auto_compaction`、`set_auto_retry` 的 enabled 必须是 boolean。
- gateway compact 等待 10 分钟；超时不是取消，仍保留 runtime busy。浏览器等待 11 分钟并在错误后同步状态，不自动重发 compact。
- 原生 `abort` 可取消手动压缩并等待空闲；runtimeControls 后端通过 stop_and_recover 对应网页取消入口。`quit_session` 终止整个 runtime，不能描述为只取消摘要。
- `get_session_stats.contextUsage.tokens/percent=null` 表示压缩后尚无新 usage，必须显示未知，不是零；`estimatedTokensAfter` 只是摘要结果中的消息估计，不能冒充 provider 统计。
- 受管主会话 `get_session_stats` 和打开快照的 `stats` 可含 `webCompactionReserveTokens`，非负安全整数。取自当前 `SettingsManager.getCompactionReserveTokens(session.model)`，含模型覆盖。没有模型、上下文或有效配置时省略。只有 `state.autoCompactionEnabled=true` 且上下文已知时才展示到常规阈值的估算距离；超过窗口减预留量才算超过阈值，实际检查和溢出恢复由 Pi 决定。

### 3.9 事件

服务端透传 Pi RPC 事件，并提供 `gateway_` 开头的网关事件。当前前端处理：

- `agent_start`, `agent_settled`
- `message_start`, `message_update`, `message_end`
- `tool_execution_start`, `tool_execution_update`, `tool_execution_end`
- `queue_update`
- `compaction_start`, `compaction_end`
- `auto_retry_start`, `auto_retry_end`
- `summarization_retry_scheduled`, `summarization_retry_attempt_start`, `summarization_retry_finished`
- `extension_ui_request`（另将 setStatus/setWidget/setTitle 当前文字状态保留于 controls，重连恢复；TUI 自定义组件仍不支持）
- `gateway_commands`（显式重载后同步当前可用命令，去除内部导航命令）
- `extension_error`（保留原生扩展错误，不冒充普通回复或执行成功）
- `gateway_controls`（主会话运行队列、取回列表和扩展状态的有修订内存快照）
- `gateway_error`
- `gateway_runtime_ended`：`{type:'gateway_runtime_ended',reason:'quit',cwd,sessionId,webRuntimeId,webSequence}`。显式退出在Shell与RPC实际结束后，通知该持久线程其余仍在订阅的连接，并以4006（Session runtime ended）关闭；客户端清除运行展示、保留本页草稿/附件且不因该终态自动重连。主动退出的连接仍接收`quit_session`成功响应。其他重启、移动、删除及断线恢复沿用其原有关闭协议，停机未完成或失败不发送此确认。

新增 Pi event 支持时，优先保持透传，在 `pi-chat.js` 增加渲染分支。

Web 的“简洁 / 正文 / 完整记录”是纯本地展示模式，不新增 REST/RPC，不影响模型输入或 Pi session。未保存偏好时默认简洁（每轮只显示最终回复，其余收进轮次摘要）；正文保留所有普通文字，连续 thinking/tool/bash 收为执行记录；工具结果按 toolCallId 填回调用详情，孤立结果仍可查看。失败工具不强制展开，最终失败/停止提示及待确认请求仍显示。`localStorage.pi.web.transcriptMode` 仅保存模式（`compact`/`reading`/`full`，其他页签修改后同步），展开状态不持久化。

受管主会话的 assistant 消息可含 `pivaneRequestStats: { version: 1, outputTokens, requestMs, requests, excludedRequests }`，随 `message_end`、原生 JSONL 与 `get_messages` 透传。字段为当前回复段截至该消息的累计快照；`outputTokens` 是有效主模型请求的输出量（含已上报思考，不重复加 reasoning），`requestMs` 为 `before_provider_request` 至对应 `message_end` 的单调时钟耗时之和，`requests` 为有效请求数。仅纳入 stop/length/toolUse、有有效计时及非全零用量的请求；失败、停止、deferred、用量／钩子缺失计入 `excludedRequests`。同一消息内部传输重试保留最初计时，模型请求之间的自动重试等待不计入。新的原生 user 消息重置回复段，agent_settled／会话切换／树导航清空临时累计；自动恢复的 agent_start 不重置。压缩期间暂停计时，摘要请求及用量不进入统计，压缩完成或失败后沿用既有累计。

`pivaneRequestStats` v1 的有效 `stop` / `length` 消息可带 `timing: { elapsedMs, toolMs, tools }`。`elapsedMs` 覆盖本回复段首次 `before_provider_request` 到最终 `message_end`，含中途等待、重试与压缩。`toolMs` 是顶层工具执行区间并集的毫秒数，`tools` 是顶层调用次数。带 `parentToolCallId` 的事件不另计。计时无效、工具边界冲突或有未结束的调用时省略 `timing`，原有 `requestMs` 口径保持不变。

`pivaneRequestStats` v1 可额外包含 `usage: { input, cacheRead, cacheWrite, reportedUsd, estimatedUsd, reportedRequests, estimatedRequests, unpricedRequests }`。只累计同一组有效请求，输出复用 `outputTokens`。分项 Token 不完整时省略 `usage`，不影响已有计时。三类费用请求数之和为 `requests`：实报含零；非实报且金额为正、无未知速度倍率时沿用既有估算；其他价格未知。快照已累计，不跨消息再相加。与账本统计范围和补价规则的区别见[用量](USAGE.md)。

前端在当前上下文最近完成的回复详情中展示上述分项，速度为 `outputTokens * 1000 / requestMs`，不做实时 TPS 更新。`localStorage['pivane.reply.requestStats']` 仅控制最终回复操作区的速度，只有字符串 `true` 开启，默认关闭；开关不控制服务端轻量记录。无有效输出或非法计时不显示，有排除请求时标明部分统计。无新增 HTTP/RPC 命令、独立账本或历史补算；侧聊及子调用不聚合进该值。

“本轮文件”的操作记录派生自 get_messages/打开快照：按原生 user 分段，关联成功 edit 的 toolCallId/path 与 details.patch/diff，以及成功 write 的 path/content；实时尾段在 agent_settled 后重读快照才显示。bash、失败或孤立工具结果不计入，原执行记录仍保留。各次编辑行数为累计而非净变化；写入不能无基线标为新建。刷新从仍可用的快照重建，不创建持久文件审计。用户选择“当前文件”时另调用受控 GET `/files/content`，与历史工具内容分开标注；详见 [FILE_VIEWER.md](FILE_VIEWER.md) 和 [NATIVE_CONTROLS.md](NATIVE_CONTROLS.md#本轮编辑记录)。

### 3.10 BTW 临时侧聊

`GET /status.sideChat=true` 表示 Web 侧聊已启用，`sideChatContext=true` 表示新增的有效上下文快照路径。主连接成功打开后调用 `prepare_side_chat`：默认 mode=context，读取主原生上下文和系统提示；另有 quote/blank。旧客户端明确提交 recent、count=6/12 时保留旧摘录语义；新页面在新能力启用后隐藏这两个选项。

返回 60 秒一次性的 ticket、reference 与 limits。完整 reference 只有 source、capturedAt、messageCount、toolCalls/toolResults、summaryCount、systemIncluded、images/omittedImages/omittedThinking、estimatedTokens/tokenBudget/outputReserve、frozen 和 toolFormat metadata；preview 为空，不返回系统提示、工具正文或初始化 entries。

完整背景按模型窗口预留回答空间，取消固定 8192-token 限制；超限报错，不截断或单独生成摘要。单份 32MiB、待领取合计 64MiB，超过内存额度拒绝。当前 Pi 的 context/before_provider_request 临时 hook 改写不保证继承。

另开 `/api/pi/ws`，首条发送 `open_side_chat`（ticket、token、request id）。`sideChatRetention` 标记跨线程保留能力，`sideChatAttachments` 标记临时附件能力。侧连接的 prompt 参数、上传路由、切换与释放规则见[侧聊协议](SIDE_CHAT.md)。

`/status.sideChatLifecycle=true` 表示新页面采用首次发送创建。主 WS 的 `get_side_model_options` 返回认证可用模型的精简 provider/id/name/levels 及默认 model/thinkingLevel，不创建侧 worker、票据或捕获背景。`prepare_side_chat` 可带 `model:{provider,id}` 与 `thinkingLevel`；在真实目录及原生支持等级校验后，按目标模型预算构建背景，省略仍继承主聊。

侧 WS `close_side_segment` 在原生空闲互斥内返回最终 `{state,messages,stats}` 后销毁 worker；忙碌或待确认拒绝。服务器在回复 settled 后闲置12小时检查空闲并发出 `{type:'gateway_side_expired',messages,stats,state,idleHours:12}`，随后关闭连接和释放名额。该事件不包含继承背景。新段不接受旧段历史作为 seed；浏览器仅作本页分段展示，清空/刷新/退出释放展示状态，无恢复或自动重发API。

`/status.sideChatModels=true` 表示侧连接支持 `get_side_models`（返回精简 models 与当前模型 levels）、`set_side_model {provider,modelId}` 和 `set_side_thinking {thinkingLevel}`。两个写命令仅在侧 worker 空闲且无 pendingUi 时接受，返回 `{state,levels,limits}`；不修改主会话/全局模型，不重建侧会话。切换模型先校验可用认证模型目录、有效消息+系统+工具预算与图片能力；失败保留原记录、不截断或自动重试。原始 set_model/set_thinking_level 不透传。配置 RPC 超时终止该侧连接，防止未知配置继续发送。

`/status.sideChatTools=true` 表示支持 `prepare_side_chat.toolMode='assist'|'none'`。新页面默认 assist；省略字段保持旧客户端 none。assist 下 context/quote/blank 均通过 SDK 内存会话运行，模型可见 read/grep/find/ls/edit/write 和平台命令工具。修改/命令的本次回复授权通过原生 `tool_call` + `ctx.ui.confirm` 发起，读取不额外确认。

`state` 增加 toolMode、toolAccess（none/read/write）和 pendingUi（本侧有效确认）；权限更新事件 `{type:'gateway_side_tool_access', access:'read'|'write'}`。回答确认发送 `{type:'answer_side_confirmation', requestId, confirmed:boolean}`，只接受本段 worker pendingUi 中未过期的确认，返回 accepted:true 只表示交付确认，不能视为工具成功。过期/重复/伪造 ID 拒绝，不能回答主会话或其他侧聊的确认。原生 gateway_ui_resolved/agent_settled 清除界面状态，五分钟未处理按拒绝，不重放。每段独立渲染确认和工具结果；后台确认不会借用当前其他线程弹窗。

Web `/btw [问题]` 打开侧聊，主网关拦截误传。侧连接的 `get_messages` 只返回冻结背景之后的消息，统计扣除继承部分。内部 `get_entries`、快照控制命令及 compaction retainedTail 不向侧浏览器开放。选文操作见[输入工具](COMPOSER_TOOLS.md)，快照和旧客户端兼容见[侧聊](SIDE_CHAT.md)。

### 3.11 历史搜索与书签

- `search_history`：`{q?,scope?:'branch'|'all',filter?:'all'|'conversation'|'user'|'assistant'|'tool'|'summary',bookmarked?:boolean,offset?:number,revision?:string}`；返回 revision/leafId/results/total/offset/hasMore/pageSize=30。翻页需要原快照 revision，追加记录或标签变化后旧分页拒绝。
- `get_history_entry`：`{entryId,offset?:number,view?:'body'|'record'}`；返回文字分页与图片数量、分支归属、书签和修订，不返回图片原件或隐藏思考/签名。
- `set_history_bookmark`：`{entryId,label,expectedBookmarkRevision}`；label 最多80字，空字符串移除；返回 entryId/label/bookmarkRevision/leafId。首次没有标签的修订为 `none`，随后为最新原生 label entry ID。冲突保留原标签，不自动覆盖。
- `gateway_history_changed`：仅 `{entryId}` 的书签更新通知，不是助手回复，不创建未读完成标记。正文响应只返回请求者；内部 pi5History notify 不透传。

原生 setLabel 追加 metadata，因此 leaf ID 会推进，但原活动路径的消息顺序不变。预览不导航，标签不回滚文件。写超时不重试，查询仍可用于核对；运行中任务不被自动中断。预算与第一条 assistant 保存前的限制见完整历史文档。

#### 压缩前问答回看

`/api/pi/status.historyArchive=true` 时主连接开放只读的 `get_history_archive`，按 Pi `buildContextEntries` 的相同规则投影当前分支上最后一次压缩之前、不再进入模型上下文的 entries（保留原生 JSONL，不改压缩机制、不写入、不缓存）。与其他历史查询共用当前持久 worker、2 个并发名额、256 KiB 私有响应、50000 条与 1.5 秒预算；侧聊和 no-session 拒绝。

- `{view:'index',offset?,revision?}`：每页 100 个回合，≤160 KiB。返回 `revision,total,offset,hasMore,pageSize,continues,compactionId,turns[]`；每项 `index,kind:'user'|'agent'|'summary',entryId,timestamp,title(≤160),images,tools,continues?,customType?,summaryType?,tokensBefore?,reply:{entryId,excerpt(≤600),stopReason?,failed?}|null`。
- `{view:'turns',start,end,revision}`：`end-start≤24`，从末尾向前装入且 ≤192 KiB（实际返回的 `start` 可能大于请求，客户端按返回范围继续读取）。每项含 `text(≤12000),textTruncated`、`reply:{entryId,timestamp,model,stopReason,errorMessage,text(≤20000),truncated}|null` 和 `process:{steps,tools,errors,startedAt,endedAt}`；单个回合超出预算时依次截短回复、问题和错误文字并标记截断。
- `{view:'process',index,offset?,revision}`：每页 100 步，≤160 KiB；`steps[]` 为 `{entryId,kind:'tool'|'text'|'bash',name?,label(≤200),isError,timestamp,resultEntryId?}`，不返回思考或工具结果原文。

`revision` 绑定会话、压缩 entry 与切分位置，追加新消息时不变；新的压缩或导航后旧 revision 返回 `HISTORY_STALE`。参数错误为 `HISTORY_INVALID`，超出预算为 `HISTORY_LIMIT`。被压缩切开的回合标 `continues:true` 且 `reply:null`。旧 worker 需重新打开线程以加载 `history-archive-v1` 扩展 marker，未加载时拒绝。界面行为见 [HISTORY.md](HISTORY.md#压缩前问答回看2026-10-11)。

### 3.12 手动 Shell 与队列投递模式

`userShell=true`启用主连接的受控`bash`/`abort_bash`，`queueModes=true`启用`set_steering_mode`/`set_follow_up_mode`。这些命令不加入裸RPC白名单；只在已打开且已认证的主会话处理，侧聊拒绝。

- bash接受`{command,excludeFromContext?:boolean}`，非空且最多32768字符，未知字段/NUL拒绝。成功data为服务器接收时的Shell快照，原生执行结果之后通过gateway_shell/原生历史同步；不是完成响应。
- abort_bash接受`{executionId}`，必须匹配当前running命令；停止ACK不解除占用。get_state增加webShell，gateway_shell含shell快照；runtimeId/revision、busy、当前job和有限输出尾部见完整文档。
- set_steering_mode/set_follow_up_mode接受`{mode:'all'|'one-at-a-time',runtimeId,revision}`。成功返回webQueueModes形状并广播gateway_queue_modes.modes，原生setter同步当前实例并保存全局默认，项目覆盖仍有效，其他已启动实例不自动更新。

Shell仅空闲单项执行，期间消息/压缩/导航/重载及预约投递互斥；activity.busy与回收同样计入。内部原生执行请求无普通30秒等待超时，断线/超时不重放，完整输出路径不授予下载权。字段、预算、扩展与临时生命周期见 [WEB_SHELL.md](WEB_SHELL.md)。

## 4. Web 设置 API

所有路径前缀为 `/api/pi/settings`，复用 `/api/pi` 的 Origin 和可选 token 校验。任何 response 都不会包含 API Key、OAuth token、credential 内容、models.json headers 或 inline key。

### 会话常用模型

`GET /model-favorites` 返回 `{version:1,revision,favorites:[{provider,modelId}]}`，保存在实例偏好 `modelFavorites`，跨设备共享；GET 不启动 worker、不读取模型凭据、不写用户会话。接口沿用身份、Origin 与 `no-store`，旧后端不支持时前端保留本地收藏并明确提示同步不可用。

`POST /model-favorites` 接受两种严格请求：

- `{action:"set",model:{provider,modelId},favorite:boolean}`：仅修改一个模型，按服务器处理顺序生效；不同模型的并发操作相互保留，重加已有收藏保持顺序。
- `{action:"import",migrationId,models:[{provider,modelId}]}`：将旧浏览器收藏一次性合并。migrationId 为 16–80 位字母、数字或连字符；相同回执不重复写入。持久取消标记阻止迟到旧浏览器恢复已取消的模型，用户明确加星仍可重新添加。

模型标识保持原值，服务商最长 300、模型 ID 最长 500 字符，拒绝控制字符和未知字段；收藏、取消标记分别最多 5000 项，导入最多 5000 项、迁移回执最多 1024 个。格式或容量超限返回 400，整次失败不改偏好。写入在同步读改写区使用既有私密原子保存，保留未知及其他偏好字段。revision 递增供前端拒绝迟到快照；POST 返回与 GET 相同的已保存快照，不返回内部迁移标记。不限制模型必须当前可用，暂不可用的收藏保留至目录恢复。最近使用仍为浏览器本地显示偏好。

### 持久会话用量

原生 `type:"usage"` 也计入统计；`kind:"cache_warm"` 按其 provider/model 归属。各汇总附带 `cacheWarmingCost/cacheWarmingRecords`，这两项已包含在总量，不再重复相加。账本 v3 事务追加保温汇总列；旧扫描游标重新核对现存文件以补录遗漏，原事实指纹和累计金额保留，原生 JSONL 不改写。

`/api/pi/status.usageStats=true` 启用 `GET /api/pi/settings/usage?from=YYYY-MM-DD&to=YYYY-MM-DD&timeZone=Asia%2FShanghai`。日期包含两端，最多366天，时区缺省UTC；非法或未知参数400、其他筛选扫描中429、线程失败503，复用Origin/Bearer与no-store。返回 total/daily/weekly/monthly/providers/models/projects/sessions、generatedAt、coverage及partial，不含聊天正文。`usageLedger=true` 标记持久账本能力，响应带 `ledger:true`、`scope:'persistent-sessions-and-side-chats'`；各汇总增加 recordedCost/estimatedRecords/unpricedRecords，以及 providerReportedCost/providerReportedRecords（服务商实报金额／笔数，含零费用）；原生 cost.totalFromProvider 缺省或 false 按估算，实报零值不补算，cost 减去实报金额为估算部分。v1 账本事务追加来源列，保留旧事实与总额；coverage 增加 cachedFiles/syncedAt/appendedFiles/parsedBytes/verifiedBytes/cachedVerifiedBytes，区分已核实完整内容的文件、追加解析、前缀校验及缓存字节校验开销；所有读取共用原有预算，受限批次按持久扫描位置继续推进。新建 BTW 侧聊在内存原生边界之后的新用量单独入账，不继承主历史；此前已结束的侧聊及普通临时会话不补录。后台每 5 分钟同步，打开统计及删除前另行触发。事务保存精简用量事实与日汇总，删除会话前须确认入账。去重、官方目录价补算、周期与时区、15秒缓存及读取预算见 [USAGE.md](USAGE.md)。不创建RPC worker、不读客户端指定路径。

### Provider 和模型

`GET /api/pi/settings/native` 的 schema 增加仅全局的 `cacheWarming: "off"|"streaming"|"idle"`；未保存时 OhMyBuddy 返回有效值 `streaming`，显式保存使用原生调度。项目提交（含 null）拒绝。`get_native_resources` 和 `get_runtime_configuration` 可带 `cacheWarming:{mode,state,reason?,nextWarmAt?,extensionOverride?}`；state 为 `inactive|scheduled|refreshing`，没有受管 SDK 绑定时为 null。状态按需读取，不包含请求正文或凭据，不触发保温。设置的修订、保存与运行实例生效规则见[原生配置](NATIVE_SETTINGS.md#原生设置)。

| Method | Path | 用途 |
|---|---|---|
| GET | `/models` | Provider auth 状态、脱敏模型目录、默认值、自定义配置摘要 |
| POST | `/providers/:id/api-key` | 通过 `ModelRuntime.login(..., "api_key")` 持久保存新 Key |
| DELETE | `/providers/:id/credential` | 通过 `ModelRuntime.logout()` 删除 stored credential |
| POST | `/models/refresh` | 通过原生 ModelRuntime 显式刷新已配置动态 Provider catalog；与凭据／配置写入互斥，不切换会话模型 |
| POST | `/models/preferences` | 设置完整 Pi Agent 的全局默认 Provider/模型和可选 enabledModels |
| PATCH | `/media-agent` | 设置模块 Agent 的 Provider/模型；下一次 plan 立即生效 |
| POST | `/models/test` | 发起真实最小模型请求，返回 latency/text/usage |

保存 Key body：

```json
{ "apiKey": "new-secret-value" }
```

Key 只作为 request body 进入服务端，现有值永不回显。此单字段 API 兼容保留；新网页使用下列 Pi 原生多步骤登录入口，API Key 输入按 Pi config-value 字面量转义。

新增 API（由 `/status.providerLogin`、`modelThinking` 标记）：

| Method | Path | 用途 |
|---|---|---|
| POST | `/providers/:id/login` | `{method:"api_key"或"oauth"}` 启动原生 AuthInteraction，返回私有登录状态 |
| GET | `/login/:id` | 轮询状态/交互，含 revision 和有效 prompt ID，无已提交回答或 credential |
| POST | `/login/:id/answer` | `{promptId,value}` 回应一个有效步骤；旧步骤/重复提交 409 |
| DELETE | `/login/:id` | 取消未完成登录，返回真实状态；取消可能与原生凭据提交相遇 |
| PUT | `/models/thinking` | `{provider,modelId,expectedRevision,defaultThinkingLevel?,thinkingLevelMap?}` |
| PUT | `/models/speed` | `{provider,modelId,expectedRevision,speed:null或{defaultLevel,modes}}`；Fast/Ultrafast 参数与费用倍率声明 |

一次最多一个登录、10 分钟过期；私有随机句柄仅保留在发起页面内存。支持 secret/text/select/manual_code、授权 URL、设备码、info 链接和进度；单回答最多 32768 字符，选择必须匹配官方选项。未知句柄 404，流程占用/修订冲突 409，非法字段 400。原生逐 prompt AbortSignal 撤销已被 callback 完成的手动输入，旧回答不转发。初始 200 不代表凭据已保存；终态包括 success/committed/cancelled/expired/error，committed 表示凭据已提交但模型同步失败，禁止自动重放。所有 settings 响应 no-store。

`GET /models` 新增 providerLogin/modelThinking、revision、thinkingMapKeys；模型含官方实际 thinkingLevels/thinkingLevelMap，preferences 含全局 defaultThinkingLevel 与逐模型 modelThinkingLevels。Thinking 默认 null 删除逐模型覆盖；map null 删除本地 map 恢复 Pi 原始能力，object 使用字符串映射/null 禁用，省略键沿用 Pi 定义。能力通过官方 getSupportedThinkingLevels 校验；不能禁用全部等级或留下失效的逐模型默认。保存内置模型到 modelOverrides、自定义模型到 models，保留未知字段、费用、兼容配置及 0600 backup；默认写原生 SettingsManager。完整协议、失败及远程 OAuth 限制见 [PROVIDER_SETTINGS.md](PROVIDER_SETTINGS.md)。

`/status.modelSpeed=true` 与 `GET /settings/models.modelSpeed=true` 标记速度配置能力；模型含 `speed:{levels,modes,defaultLevel}` 与 `speedSupported`（允许配置的 API）。`levels=[]` 时会话隐藏速度选择器。覆盖保存到 models.json 的模型/override `pivaneSpeed`，speed:null 删除本地覆盖。modes 仅允许 fast/ultrafast，Fast serviceTier 为 fast 或 priority，Ultrafast 为 ultrafast；costMultiplier 为 1–100 的有限数。defaultLevel 为 auto/standard/已声明加速档位。保存沿用配置互斥、修订与私密原子备份。

主 WS `set_model_speed` 接受 `{runtimeId,revision,provider,modelId,level}`，仅限空闲、模型切换已确认的唯一 worker；`get_state.webSpeed` 和初始 snapshot.state.webSpeed 返回 `{runtimeId,revision,provider,modelId,level,levels,modes,defaultLevel}`，成功及模型切换广播 `gateway_model_speed:{speed}`。原生 custom entry 按分支恢复；超时不自动重放，关闭受互斥保护的预先空闲 worker 后重连核对。侧连接 `set_side_speed` 接收同样字段，返回 `{state}`；state.speed 是独立侧聊选择。实际 assistant 消息的 `pivaneSpeed:{requested,serviceTier,costMultiplier,costBasis}` 记录请求/实际档位与估算依据，costBasis 为 reported-tier 或 requested-tier-estimate。完整能力、默认值和费用边界见[模型速度](PROVIDER_SETTINGS.md#模型速度fast--ultrafast)。

模块 Agent preference body：

```json
{ "provider": "my-provider", "modelId": "planner-model" }
```

服务端只接受 `ModelRuntime.getAvailable()` 中当前已认证的模型，并原子写入 0600 的 `~/.pi/agent/ohmybuddy-workspace.json`（已有旧 `pi5-workspace.json` 时沿用）。它不会修改 Pi Agent 默认模型，response 不包含 credential。

模型测试 body：

```json
{
  "provider": "provider-id",
  "modelId": "model-id",
  "prompt": "Reply with exactly: OK"
}
```

测试使用真实 Provider，会产生少量 token/费用；无工具，最大输出 64 token，90 秒超时。

### 回复朗读默认配置

`/status.replyTts=true` 启用最终回复 TTS 入口。`GET /api/pi/settings/reply-tts` 返回动态语音 models/textFields、defaults、revision、hasSavedDefaults 和失效提示 warning。`PUT` 只接受 `{modelId, textParameter, parameters, expectedRevision}`，parameters 禁止包含正文对应字段；动态模型/参数验证后写入工作台 replyTts 偏好，0600 原子保存，不产生媒体或更改聊天模型。非法参数 400，缺失／过期修订或并发覆盖 409；沿用 Origin/token，响应不缓存、不含凭据。完整字段见 [REPLY_TTS.md](REPLY_TTS.md)。

朗读按用户喇叭点击授权当前回复和默认参数，前端自动调用 `/api/pi/media/lab/review` 和 `/execute`，仍只传服务器票据，不增加直连 TTS 执行接口；其他实验室生成继续保留清单确认。正常朗读无需再次弹窗，生成中可继续聊天，完成后尝试自动播放；浏览器拦截时手动播放已有音频。生成音频进入原语音历史，不写 Pi session。

### Pi 图片与决策目录

`GET /api/pi/settings/models` 的 `typedModels:true` 表示支持 Pi 原生分类目录。网页只在媒体模型的高级区域展示原生图片声明，保留决策目录接口。聊天目录不混入非聊天模型。以下接口沿用设置访问控制、`no-store`、保存互斥和原子备份，不承担认证写入或媒体执行。

- `GET /api/pi/settings/models/typed?type=image` 或 `type=classifier` → `{type,revision,apis,addProviders,models}`。`apis` 是该类型可写协议白名单，`addProviders` 是允许新增声明的已有服务商 ID。每个模型含 `{provider,id,name,api,input,custom,duplicate,nameOverride,editable}` 和 `output`（图片）或 `contextWindow`（决策）。只读本地 Pi 目录，未检测凭据；不返回地址、认证、headers、原始配置或 SDK 对象。
- `PUT /api/pi/settings/models/typed` 请求共同字段 `{type,provider,modelId,operation,expectedRevision}`。`expectedRevision` 取自上述同一 `models.json` 文件快照的 `revision`，不是聊天页设置修订。成功返回 `{ok:true,requiresRuntimeRestart:true}`。无效参数拒绝，修订缺失或冲突、并发保存和 ID 占用等返回 409。不要自动重放未确认的请求。
- `create` / `edit` 另需 `{name,api,imageInput}`，图片加布尔 `textOutput`，决策加正整数 `contextWindow`。`create` 可另带 `newProviderUrl` 新建不带聊天协议的服务商，地址只允许 HTTP(S)，禁用 URL 凭据、查询和片段；拒绝复用当前已存在的服务商 ID 或已存凭据。已有服务商沿用其配置地址。`POST /custom-providers` 编辑原本无聊天协议、无聊天声明且有地址的服务商时可传 `api:""` 保持未设置。
- `remove` 仅移除同类型自定义声明，不清空 `imageModelOverrides`、`classifierModelOverrides`。`rename` 另带 `name`，`resetName` 不带额外字段，仅适用于原生模型，按类型设置或移除名称覆盖，不动其余字段。重复声明、未知字段和协议错配不作为正常编辑接受。

### 自定义 models.json

`customProviders[].legacyImageDeclaration:true` 表示聊天条目使用或继承了 Pi 图片协议，需核对旧配置；不含凭据。

Pi 1.11：`GET /api/pi/settings/models` 返回的 `customProviders[].models` 和 `modelCount` 只反映聊天条目（无 `type` 或 `type: "chat"`）。聊天模型增删改和发现结果的 `added` 按此范围匹配 ID，不操作同 ID 的 `image`、`classifier`、`imageModelOverrides` 或 `classifierModelOverrides`。服务商删除仍以整个服务商为单位。

| Method | Path | 用途 |
|---|---|---|
| POST | `/models/metadata` | `{modelIds:[...]}`，只读查询本地目录／系列参考参数与价格，1–200 个 ID，不访问服务商或写配置 |
| POST | `/custom-providers` | 新增/更新自定义服务商（可选 `name`） |
| POST | `/custom-providers/setup` | 一次创建服务商、首批模型与 API Key |
| POST | `/custom-providers/discover-models` | 用尚未保存的地址/Key 只读获取模型列表 |
| POST | `/custom-providers/:providerId/discover-models` | 用已保存配置和 Key 只读获取模型列表 |
| POST | `/custom-providers/:providerId/models/batch` | 向已有服务商批量添加模型 |
| DELETE | `/custom-providers/:providerId` | 删除服务商及其模型配置 |
| POST | `/custom-providers/:providerId/models` | 新增/更新模型 |
| DELETE | `/custom-providers/:providerId/models/:modelId` | 删除模型 |

服务商 body：

```json
{
  "id": "my-provider",
  "name": "我的中转站",
  "baseUrl": "https://api.example.com/v1",
  "api": "openai-completions",
  "authHeader": true
}
```

`setup` body 为 `{name, baseUrl, api, apiKey?, authHeader?, id?, models:[{id,name?,contextWindow,maxTokens,imageInput,reasoning,thinkingLevelMap?,cost?}]}`，models 必须有 1–200 项且 ID 不重复。`id` 省略时按名称（无拉丁字母时用域名）生成，避开 Pi 内置服务商与已有 ID；显式 ID 冲突返回 409。先原子写入 models.json，再通过原生 `ModelRuntime.login` 保存 Key；响应 `{ok, providerId, modelCount, credential:"saved"|"none"|"failed", credentialError?}`。`failed` 表示配置已保存但 Key 未保存，错误中的 Key 原文已替换为 `***`，不自动重试。`models/batch` body 为 `{models:[...]}`，同样 1–200 项，只添加或替换所列模型，保留其他模型、价格与未知字段。

`models/metadata` 返回 `{models:[...]}`，每项与发现接口的元数据相同，可含精确目录／同系列参考的 `thinkingLevelMap`，读取不解析服务商 Key、不请求模型、不保存。创建新模型时，如未显式提交映射且已启用推理，会保留此参考映射；当自定义模型与参考条目同为 `openai-responses` 或 `anthropic-messages` 且未显式提交 `compat` 时，同时按该协议公开 compat schema 继承原生兼容参数（不跨协议复制，也不复制非公开路由字段）；显式配置优先，现有模型普通编辑不自动重置或重新注入已清除的 `compat`。批量和单个模型均校验等级键及映射值，拒绝禁用全部可用等级。`cost` 是可选的 `{input?,output?,cacheRead?,cacheWrite?}`，统一 USD/百万 tokens，值必须是有限数字且位于 0–100000。省略字段保留原单价，0 为显式免费；写入时保留阶梯及未知字段，并同步已有 `modelOverrides.cost` 中用户提交的基础单价；不重新计价历史。

`discover-models` 只发送 GET，不保存任何配置。草稿形式 body 为 `{api, baseUrl, apiKey?, authHeader?}`，Key 仅发送到该地址；已保存形式不需要 body，Key 由服务端经原生 `getAuth` 解析，不返回浏览器。OpenAI 兼容协议请求 `<baseUrl>/models`；Anthropic 请求 `<baseUrl>/v1/models` 并使用 `x-api-key`；Gemini 请求 `<baseUrl>/models` 并使用 `x-goog-api-key`，Key 不放进 URL。不跟随重定向，单页 8 MiB、单次 15 秒、总计 40 秒，最多 5 页、3000 个模型。成功返回 `{ok:true, endpoint, truncated, models, providerId, keyUsed}`，每项含 `id`、`name`、`kind`（chat/image/classifier/video/tts/asr/embedding/rerank/moderation/realtime）和 `kindSource`（service/catalog/name/default）；chat 另含 `contextWindow`、`maxTokens`、`imageInput`、`reasoning` 与 `metadata`（service/catalog/family/default），另有逐项 `metadataSources`、系列参考 `referenceModel?` 与 `cost?`（不含单价时不返回）。模型能力未确认时，来源为 unknown，界面不将默认 false 当作已确认不支持。已保存服务商中已有的模型带 `added:true`。类型与元数据先看服务返回字段，再按 Pi 内置目录精确匹配 ID（或最后一段）。GPT-6 同档位的新小版本缺少精确元数据时，可参考不晚于目标小版本的官方同系列条目，标记 family 并返回引用 ID；不跨主版本／档位，不复制系列价格或上下文窗口；无精确上下文规格时采用 500000，输出限制未知时采用 128000，来源 default。服务返回和精确目录的较小限制保留，已有配置不自动迁移。通用 128k/16k、能力均 false 的第三方占位条目同样可使用系列参考。服务端明确值（包括 false）优先。服务 `cost` 采用 USD/百万 tokens；OpenRouter `pricing.prompt/completion/input_cache_read/input_cache_write` 的 USD/token 转成相同单位。失败返回 HTTP 200 与 `{ok:false, reason, httpStatus, detail, endpoint}`，reason 为 auth/not_found/redirect/timeout/network/too_large/invalid/http，detail 中的 Key 和请求头值已替换为 `***`。

`POST /models/test` 固定最多 64 个输出 token；优先选择当前模型支持的 `low`，否则选择其他受支持的非 off 等级，只有不支持推理等级时使用 `off`。不修改默认模型、思考等级或 models.json，不自动换等级重试失败请求。

聊天设置支持的 models.json API：`openai-completions`、`openai-responses`、`anthropic-messages`、`google-generative-ai`。

模型 body 支持 `id`、`name`、`reasoning`、`imageInput`、`contextWindow`、`maxTokens`、可选 `api` 和 `thinkingLevelMap`。基本编辑字段 `name`、`reasoning`、转换后的 `input`、`contextWindow`、`maxTokens` 同时写入该模型的基础 `models` 定义与 `modelOverrides`，以 Pi 原生用户覆盖优先级在扩展定义之后生效；其余字段不复制到覆盖层。`customProviders.models` 读取这五项已有覆盖，避免编辑器显示基础旧值。删除模型同时清除这五项覆盖，保留该模型及其他模型的剩余覆盖。旧配置不自动迁移，重新保存建立覆盖。响应沿用 `requiresRuntimeRestart:true`；已选择模型通过空闲 reload 或重新打开运行实例加载。Model ID 最多 500 字符，允许 `/`、`:`、`@` 等服务商标识但拒绝空白/控制字符；作为模型标识，不是路径。Provider base URL 只允许 HTTP(S)，拒绝 userinfo/query/fragment。写入保留未知字段，建立 0600 backup 后原子替换。配置读取时绑定同一已验证原字节与完整文件身份；七个整文件保存入口在目录／价格／认证等待、备份、替换及 Windows 重试期间沿用该基线。外部修改、替换或存在状态变化返回409，保留外部文件，不能在写入入口重新定义基线。删除内置服务商的本地覆盖仅删配置，保留其原生凭据。

### Packages 和 Skills

| Method | Path | 用途 |
|---|---|---|
| GET | `/resources?cwd=<path>` | Packages、resolved resources、Skills 和 diagnostics |
| POST | `/packages/action` | 全局 install/remove/update |
| POST | `/skills` | 创建 `~/.pi/agent/skills/<name>/SKILL.md` |
| DELETE | `/skills/:name` | 删除 Web 可管理的用户 Skill |
| PATCH | `/skill-commands` | 开关全局 `/skill:name` command |

Package action body：

```json
{
  "action": "install",
  "source": "npm:@scope/package@1.0.0",
  "cwd": "/workspace/demo"
}
```

`action` 仅允许 `install`、`remove`、`update`。该兼容端点管理global scope；项目scope使用原生设置API，见NATIVE_SETTINGS.md。Package安装可能运行任意代码，UI必须确认。

Skill 创建 body：

```json
{
  "name": "my-skill",
  "description": "What it does and when to use it.",
  "body": "# Instructions"
}
```

设置写入通常只对新 runtime 生效，API 返回 `requiresRuntimeRestart=true`。服务端不会因此自动终止正在运行的 Agent。

## 5. 多媒体实验室与 Media Agent

媒体协议：GET `/api/pi/media/lab/connections` 新增 `providerTemplates`，协议模板含可选 `recommended/help`。HTTP response.type 增加仅图像可用的 `image-json`，path 指向含 `b64_json/url` 的对象；JSON 路径 `*` 查找数组内第一份匹配结果，不批量执行。GET lab 省略所有旧 zimage/flux2/minimax-video 项（包括configured=true），前端也过滤旧进程返回的这些项，内部兼容定义仍可被旧 API 使用。CRUD、Key、修订和票据确认契约保持；详见 [MEDIA_CONNECTIONS.md](MEDIA_CONNECTIONS.md)。

### 实验室 API

以下完整路径均复用 Pi Origin/可选 token 校验，响应不缓存；POST 需要 JSON 对象。

| Method | Path | 用途 |
|---|---|---|
| GET | `/api/pi/media/lab` | 动态模型目录、参数和要求，不含连接/凭据 |
| POST | `/api/pi/media/lab/models` | `{model, confirmed:true}` 添加本地 manual/HTTP JSON 模型，不覆盖已有 ID |
| GET | `/api/pi/media/lab/docs` | 接入协议 Markdown，仍需 token |
| POST | `/api/pi/media/lab/plan` | `{kind, selectedModelId, instruction, parameters, cwd?}`，受限 Pi 单项规划。与 review 共用附件校验，按 schema 接受 data URL、本站 `/images/<文件名>`、`/videos/<文件名>` 和 `mediaref:<sha256>`，多选保持顺序。图库素材先固定为私有引用，返回方案可带该引用。规划不产生执行票据 |
| POST | `/api/pi/media/lab/review` | `{modelId, parameters, source?:{imageData?,imageUrl?}}`，返回规范参数、warnings、source 和 10 分钟 ticket；`image`/`video` 参数接受 PNG/JPEG/WebP/MP4 data URL；`multiple:true` 接受有序非空数组，`maxItems` 默认8、最多16；全部附件最多20个、合计20MiB，source 仍仅为旧 MiniMax 首帧兼容 |
| POST | `/api/pi/media/lab/execute` | 只接受 `{ticket, confirmed:true}`，执行该服务器票据 |
| GET | `/api/pi/media/lab/history?kind=image\|video\|tts` | 只读旧、新媒体记录，不自动导入或改写 |
| DELETE | `/api/pi/media/lab/history/:kind/:id` | 明确删除选中的本地文件和记录 |
| GET | `/api/pi/media/chat/requests?keys=plan-…,…` | 至多 100 张聊天生成卡片的 `{requests:{[key]:{key,attempts}}}`；attempt 含 status（queued/running/done/failed/uncertain/cancelled）、模型、时间、asset `{url,kind,id,mimeType}`、error、运行中 progress、排队 position、taskId、canResume；不含票据或私有查询地址 |
| POST | `/api/pi/media/chat/requests` | `{key, modelId, parameters, confirmed:true, again?}`：服务端 review；规范参数与提交不同返回 `{status:"changed",parameters}` 不执行，否则后台执行并返回 `{status:"running",parameters,state}`（卡片上传素材转为私有引用）；执行名额已满或已有排队时返回 `{status:"queued",state}`，有名额后按确认顺序重新 review 再执行，排队超过 20 项返回 429。已有尝试未带 again、提交中或运行中返回 409（附 state）；记录不可读返回 503。详见 [MEDIA_AGENT.md](MEDIA_AGENT.md#聊天生成卡片) |
| POST | `/api/pi/media/chat/requests/resume` | `{key,confirmed:true}`：仅恢复该卡片最后一次 uncertain 且可恢复的原异步任务；不接受模型、参数或查询地址覆盖，不再次 POST 生成。返回 `{status:"running",state}`；无可恢复任务/并发冲突 409、名额满 429。按当前连接契约校验私有任务记录，查询中仍计入媒体执行/维护空闲 |
| POST | `/api/pi/media/chat/requests/cancel` | `{key}`：取消该卡片排队中的请求（从未发送），返回 `{status:"cancelled",state}`；已开始或不在排队返回 409（附 state） |

plan 不生成、不取得 ticket；review 不生成。两者都验证实时模型定义和参数类型/范围/固定值。浏览器可修改清单，修改后原生成按钮失效，需要重新 review。execute 不接受参数覆盖，不能通过重复同一票据再次生成；运行中 409，完成后返回原结果，失败/不确定 409，缺票据 404，未配置执行器 503，并发/容量满 429。远程服务合计最多4项执行（视频最多2项），本地后端1项、最多100条票据，保留 payload 总计 64MiB；票据不落盘，重启失效。

HTTP JSON adapter 返回值与原执行器一起置于 `{ok, kind, modelId, result}`，result 含 asset、image、video 或 historyItem。history API 增加统一 kind/url，不重写原记录。后端超时/断线不代表远端任务取消，不自动重新提交。完整字段、模型接入限制和错误语义见 [MEDIA_LAB.md](MEDIA_LAB.md)。

`mediaConnections=true` 表示已启用媒体 Provider/模型/Key 管理、HTTP 输出/轮询与文档接入草稿；`GET /api/pi/media/lab` 同样提供该标志供旧前端降级。完整 CRUD、probe、connection-plan 和 execution 状态契约见 [MEDIA_CONNECTIONS.md](MEDIA_CONNECTIONS.md)。

`GET /api/pi/media/lab/activity` 只返回 `{running, preparing, queued, connectionMutation, connectionOperations}` 内存计数，供部署空闲检查；不包含参数、Key 或媒体历史。配置操作需要 expectedRevision 与 confirmed=true，冲突或执行期间改配置返回 409。Key 不回显，域名变化需重新绑定；新托管模型编译为 `media:<providerId>:<modelId>`。

### 旧受保护 planner API（兼容）

路径使用 `/api/pi/media` 前缀，继承 Pi Origin/Token 校验。

| Method | Path | 用途 |
|---|---|---|
| GET | `/capabilities/:kind` | 返回 `image`、`video` 或 `tts` 当前 capability |
| POST | `/plan` | 启动受限 no-session Pi planner，返回 canonical MediaPlan |

Plan request：

```json
{
  "kind": "image",
  "instruction": "生成两张雨夜电影感肖像",
  "cwd": "/workspace/demo",
  "current": {
    "model": "z-image-turbo",
    "width": 480,
    "height": 832
  }
}
```

可选 `provider`/`modelId` 显式指定已认证 planner，优先于已保存的媒体规划辅助模型。显式或已保存的专用模型不可用/失败时不换模型。两者均未指定时，按 `PI_MEDIA_PLANNER_MODEL`、Pi default 和可用模型采用原有自动候选规则；没有内置个人 Provider。

成功 response：

```json
{
  "ok": true,
  "plan": {
    "version": 1,
    "id": "plan-uuid",
    "kind": "image",
    "summary": "...",
    "jobs": [{}],
    "execution": { "mode": "manual", "count": 2, "concurrency": 1 },
    "warnings": [],
    "createdAt": "..."
  },
  "plannerModel": { "provider": "my-provider", "modelId": "planner-model", "name": "Planner Model" },
  "fallbackUsed": false,
  "failedAttempts": []
}
```

`failedAttempts` 只包含 provider、modelId 和截断错误，不包含 credential。所有 planner worker 在成功、失败或 timeout 后 dispose。

### Pi Package 只读/校验 API

新accessControl后端同样保护本组接口；“只读/校验”描述副作用，不表示匿名开放。内部进程凭据仅允许指定规划端点，独立CLI配置自己的工作台Token，见访问控制文档。

| Method | Path | 用途 |
|---|---|---|
| GET | `/api/media-agent/capabilities/:kind` | Pi extension 读取当前 capability |
| POST | `/api/media-agent/validate` | 无 stage 或 `stage:'prepare'` 只规范方案；image/video 可传 `mediaref:<sha256>`，图库图片固定成私有引用。受管持久 worker 保存原生来源后以 `stage:'execute'` 消费一次性准备授权，按自动生成偏好进入既有卡片执行流程，详见下文 |
| POST | `/api/media-agent/references` | `{data: dataURL}`：规划凭据或登录用户保存 PNG/JPEG/WebP/MP4 参考素材，返回 `{ref,mimeType,bytes}`；单项 20 MiB，实例 5000 项／4 GiB，超限 507；无生成调用 |
| POST | `/api/media-agent/chat-results` | `{keys:[planId,…]}` 至多500项：返回 `{requests:[{key,attempts}]}` 的有界状态/完成媒体元数据，含图片和视频固定引用 `media-result:<plan-id>/<attempt-id>`；不含私有查询地址，不产生远端请求。受管 `media_results` 只从当前原生分支选择卡片并分页，详见 [MEDIA_AGENT.md](MEDIA_AGENT.md#聊天视频与分阶段创作) |
| POST | `/api/media-agent/chat-images` | `{keys:[planId,…]}` 至多 500 项：按完成时间返回 `{images:[{key,url,finishedAt}]}`，只包含已完成图像；供受管工具按当前原生分支选择继续编辑 |
| GET | `/api/pi/media/references/:sha256` | 登录用户读取私有参考素材；校验内容哈希、文件身份与预算，内部规划凭据无权使用该读取路由 |

Validate body：

```json
{ "kind": "video", "plan": {}, "current": {} }
```

无 stage 的 validate 根据 plan.modelId 分派实验室或旧 MediaPlan 校验，不签发执行票据；即使旧调用带 autoExecute 也只规划。capabilities、references 和结果查询均不生成或删除媒体。旧工具的多项 jobs 不表示已支持批量执行。

受管持久 worker 的 `stage:'prepare'` body 为 `{stage:'prepare',toolCallId,plan,autoExecute?}`，返回固定 `{plan,executionToken}`，不 review 或执行；最多100项、10分钟、方案合计8MiB。worker 同步保存并回读原生 `pivane-media-plan` `{version:1,toolCallId,plan}` 后，才提交 `{stage:'execute',executionToken,planId,toolCallId}`。服务器校验关联并在 await 前消费 token，再按当前自动生成偏好经原 review、持久尝试记录与 execute 派发；重复 token 仅返回同一 plan 的状态，失败也不恢复执行资格。token 不进入原生记录、模型结果或持久日志。来源已存但未提交时保留待确认卡片；取消／未知响应只查询原 plan，过期或重启不自动重交。

完整 MediaPlan 和字段范围见 `docs/MEDIA_AGENT.md`。

## 6. 媒体和历史 REST API

这些接口保留历史业务格式；新accessControl后端已将它们与静态媒体统一纳入访问验证和Origin检查。旧进程在重载前仍没有该保护。

### 图像和 prompts

| Method | Path | 用途 |
|---|---|---|
| GET | `/api/history` | 图像历史，最新在前 |
| DELETE | `/api/history/:id` | 删除图像历史及本地文件 |
| GET | `/api/runpod/config` | Z-Image/Flux 2 Dev 模型 profile、默认值和 Flux base URL |
| GET | `/api/runpod/health?model=<id>&baseUrl=<url>` | Z-Image worker 或 Flux ComfyUI nodes/weights 状态 |
| GET | `/api/runpod/models` | `z-image-turbo`、无 LoRA 变体和 `flux-2-dev` |
| GET | `/api/runpod/loras` | Z-Image LoRA 列表；Flux 不使用该列表 |
| POST | `/api/runpod/generate` | 按 model 分派 Z-Image worker 或 Flux 2 Dev ComfyUI workflow |
| POST | `/api/sd` | 旧 shell SD 路径，HTTP 410 |
| GET | `/api/models/sd` | 空兼容列表 |
| GET | `/api/models/lora` | 空兼容列表 |
| GET | `/api/prompts` | 已保存提示词 |
| POST | `/api/prompts` | 保存提示词 |
| DELETE | `/api/prompts/:id` | 删除提示词 |

### 视频

| Method | Path | 用途 |
|---|---|---|
| GET | `/api/video/config` | MiniMax H3/H3 Max、分辨率、时长、画幅和脱敏 configured 状态 |
| GET | `/api/video/health` | MiniMax credential 可用状态，不回传 Key |
| GET | `/api/video/history` | 新旧统一视频历史 |
| POST | `/api/video/generate` | 创建 H3 V2 任务、轮询、下载并记录本地历史 |

生成 body：

```json
{
  "model": "MiniMax-H3",
  "prompt": "A slow cinematic push in",
  "resolution": "768P",
  "duration": 8,
  "ratio": "9:16",
  "imageData": "data:image/png;base64,...",
  "imageUrl": "/images/existing.png"
}
```

`imageData`/`imageUrl` 均可省略，此时是文本生成视频。首帧存在时 ratio 强制规范为 `adaptive`。上传限 PNG/JPG/WEBP、20MB；本地 URL 只允许 `/images/`。成功后返回本地 `/videos/...mp4`。

旧 `/api/runpod/video/config`、`health`、`generate` 返回 HTTP 410；旧 history 路径 307 到 `/api/video/history`。旧 Wan/LTXV 文件和历史不删除。完整协议见 `docs/MINIMAX_H3.md`。

### TTS

| Method | Path | 用途 |
|---|---|---|
| GET | `/api/tts/config` | 动态 Provider、模型、音色、语言、限制和控件；adapter settings/凭据不返回 |
| GET | `/api/voices?provider=<id>&model=<id>` | 兼容音色查询，按 Provider/模型返回 |
| GET | `/api/tts/providers/:providerId/docs` | 返回该 Provider 的 Markdown 说明文档 |
| POST | `/api/tts` | 使用指定 Provider/模型生成并保存音频 |
| GET | `/api/tts/history` | 音频历史；`limit` 为 1-300 |
| DELETE | `/api/tts/history/:id` | 删除历史和音频文件 |

生成 body 示例（需在本地 registry 配置对应模型与音色）：

```json
{
  "text": "需要朗读的内容",
  "provider": "breeze-gpu",
  "model": "BreezeBlue/breeze-tts-2",
  "voice": "my-voice",
  "language": "chinese",
  "speed": 1,
  "options": {
    "instruction": "使用清晰、自然的标准普通话。",
    "cfgScale": 4,
    "seed": 17
  }
}
```

server 根据 config allowlist 校验 provider/model/voice/language/options。动态控件支持单行文本、多行文本和数值类型，数值由服务端检查范围及整数约束，浏览器不能提交任意远端参数。

Breeze 当前只接入 Voice Design：支持中文/英文、1200 字符、最长 150 字符 instruction、`0.5–6` CFG 和非负 32-bit seed。adapter 通过 stdin 发送 multipart，接收裸 24 kHz PCM 并封装 WAV；数值语速转换为自然语言 instruction。Voice Clone 的参考音频上传尚未实现。

当前 fast warmup profile 的 text encoder/backbone prefill 只声明到 batch 2/token bucket 512。`/api/tts` 会将长文本优先按标点拆成最多 120 Unicode 字符的段，逐段保持同一 recipe 生成，段间插入 160ms 静音并返回一个 WAV。成功分段时 `warning` 会说明段数，`extraInfo` 增加 `chunkCount`、`maximumChunkCharacters`、`chunkPauseMs` 和每段字符数。直接绕过 Pi 调用原生 8240 不具有这层保护。

Qwen3 继续限制 1200 字符并返回 WAV。旧 MiniMax TTS adapter 已移除：本地 registry 中该 adapter 的条目不进入目录，显式选择返回未知 Provider；其音色与文档入口也不再提供。旧 registry 文件、音频文件和历史记录保留，MiniMax 视频与聊天模型不受此移除影响。成功响应和历史包含 `provider`、`providerName`、`model`、`voice`、`voiceName`、`language`、`languageName`、`mimeType` 和 `audioUrl`。Breeze 的 `extraInfo` 还包含实际 instruction、CFG、seed、sample rate、生成耗时、音频时长、RTF、实时倍数及 fast 状态。

媒体 payload 由实时实验室目录和各 adapter 定义。`public/media-lab.js` 只收集字段；Z-Image/Flux 执行在 `server.js`，H3 在 `server/minimax-video-service.js`，TTS 在 `server/tts-provider-service.js`，确认执行控制在 `server/media-lab-service.js`。旧 API 保留兼容，不获得新的 ticket 保护。

## 7. 已删除接口

以下旧聊天接口必须保持不存在，避免形成第二套 Agent 数据：

- `/api/chat`
- `/api/llm/*`
- `/api/models/ollama`
- `/api/chat-sessions*`
- `/api/system-prompts*`

恢复这些路径属于架构回退，除非用户明确要求新的兼容层且不复制 session 状态。
