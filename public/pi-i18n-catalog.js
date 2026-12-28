/* Application UI messages: [Simplified Chinese source, English]. Numeric order also identifies static HTML bindings. Append new entries; do not reorder. */
(() => {
    const rows = [
    [
        "保存“{0}”的接入配置到“{1}”？这一步不会生成媒体。",
        "Save the connection for “{0}” to “{1}”? This does not generate media."
    ],
    [
        "保存并使用模型",
        "Save and use model"
    ],
    [
        "生成方案时，Agent 会读取这些要求。",
        "The Agent reads these requirements when planning."
    ],
    [
        "模型使用要求",
        "Model requirements"
    ],
    [
        "{$param:\"字段\"} 引用参数；{$model:true} 引用模型 ID；{$params:true} 引用全部参数。",
        "{$param:\"字段\"} references a parameter; {$model:true} references the model ID; {$params:true} references all parameters."
    ],
    [
        "请求体模板 JSON",
        "Request body template JSON"
    ],
    [
        "参数定义 JSON",
        "Parameter definitions JSON"
    ],
    [
        "高级：参数定义与请求映射",
        "Advanced: parameter definitions and request mapping"
    ],
    [
        "超时不代表远端任务已取消；不会自动重新提交。",
        "A timeout does not cancel the remote task. Requests are not resubmitted automatically."
    ],
    [
        "本次请求最长等待（秒）",
        "Maximum request wait (seconds)"
    ],
    [
        "多个字符串用英文逗号分隔；布尔值或数字用 JSON 数组，如 [true] 或 [false,null]。",
        "Separate strings with commas. For booleans or numbers, use a JSON array such as [true] or [false,null]."
    ],
    [
        "失败状态",
        "Failure states"
    ],
    [
        "成功状态",
        "Success states"
    ],
    [
        "处理中状态",
        "Pending states"
    ],
    [
        "查询间隔（秒）",
        "Polling interval (seconds)"
    ],
    [
        "任务状态字段",
        "Task status field"
    ],
    [
        "查询 URL 字段",
        "Polling URL field"
    ],
    [
        "使用 {id} 插入任务 ID；查询始终位于当前服务来源。",
        "Use {id} for the task ID. Polling stays on this service's origin."
    ],
    [
        "查询路径（GET）",
        "Polling path (GET)"
    ],
    [
        "提交响应中的 URL",
        "URL in submission response"
    ],
    [
        "路径模板",
        "Path template"
    ],
    [
        "查询地址来源",
        "Polling URL source"
    ],
    [
        "任务 ID 字段",
        "Task ID field"
    ],
    [
        "异步任务：提交后查询状态",
        "Asynchronous task: poll after submission"
    ],
    [
        "用点分隔字段和数组序号，也可填写 JSON 路径数组。",
        "Separate fields and array indexes with dots, or enter a JSON path array."
    ],
    [
        "结果字段路径",
        "Result field path"
    ],
    [
        "文件格式",
        "File format"
    ],
    [
        "直接返回媒体文件",
        "Direct media response"
    ],
    [
        "JSON 中的下载 URL",
        "Download URL in JSON"
    ],
    [
        "JSON 中的 base64",
        "Base64 in JSON"
    ],
    [
        "标准图像响应（自动识别）",
        "Standard image response (auto-detect)"
    ],
    [
        "结果形式",
        "Response format"
    ],
    [
        "追加到 {0} 后，不重复其 /v1 前缀。可用 {model} 或 {param:voice} 插入模型/参数。",
        "Appended to {0}; do not repeat its /v1 prefix. Use {model} or {param:voice} for the model or a parameter."
    ],
    [
        "生成接口路径（POST）",
        "Generation path (POST)"
    ],
    [
        "高级：接口、输出与轮询",
        "Advanced: endpoint, output and polling"
    ],
    [
        "文档必须是 UTF-8 文本。",
        "Documentation must be UTF-8 text."
    ],
    [
        "文档文件请控制在 64KB 以内。",
        "Keep documentation files within 64KB."
    ],
    [
        " 尚未保存，可继续修改。",
        " Not saved yet. You can keep editing."
    ],
    [
        "（备用模型）",
        " (fallback model)"
    ],
    [
        "编辑内容已变化，未覆盖当前草稿。",
        "Your edits changed. The current draft was preserved."
    ],
    [
        "生成接入草稿",
        "Draft connection"
    ],
    [
        "选择 API 文档文件",
        "Choose API documentation file"
    ],
    [
        "选择文档文件",
        "Choose documentation file"
    ],
    [
        "粘贴或选择文档文件，不要包含 Key。Agent 只生成配置草稿，保存和生成由你确认。",
        "Paste or choose documentation without keys. The Agent drafts configuration; you confirm saving and generation."
    ],
    [
        "API 文档或请求/响应示例",
        "API documentation or request/response examples"
    ],
    [
        "让 Agent 根据 API 文档生成接入草稿",
        "Draft a connection from API documentation with the Agent"
    ],
    [
        "模板已填入，可根据所选模型的要求调整。",
        "Template filled in. Adjust it to the selected model's requirements."
    ],
    [
        "已切换媒体类型，请核对模型 ID。",
        "Media type changed. Check the model ID."
    ],
    [
        "常用协议已填好。填写服务端模型 ID 后即可保存，特殊参数可交给 Agent 配置。",
        "Protocol defaults are ready. Enter the service's model ID to save; the Agent can configure special parameters."
    ],
    [
        "协议模板",
        "Protocol template"
    ],
    [
        "自定义 / 保留当前配置",
        "Custom / keep current configuration"
    ],
    [
        "媒体类型",
        "Media type"
    ],
    [
        "模型 ID（服务端）",
        "Model ID (on service)"
    ],
    [
        "可留空，使用模型 ID",
        "Optional; defaults to the model ID"
    ],
    [
        "显示名称",
        "Display name"
    ],
    [
        "添加媒体模型",
        "Add media model"
    ],
    [
        "编辑媒体模型",
        "Edit media model"
    ],
    [
        "删除“{0}”、其接入模型和 Key？生成记录及媒体文件会保留。",
        "Delete “{0}”, its model connections and key? Generation history and media files will be kept."
    ],
    [
        "删除服务",
        "Delete service"
    ],
    [
        "移除这个媒体服务保存的 Key？",
        "Remove the key saved for this media service?"
    ],
    [
        "移除 Key",
        "Remove key"
    ],
    [
        "服务已保存；Key 状态需要核对。",
        "Service saved. Check the key status."
    ],
    [
        "保存媒体服务“{0}”（{1}）？确认生成时，参数将发送到此服务。",
        "Save media service “{0}” ({1})? When you confirm generation, parameters will be sent to this service."
    ],
    [
        "保存服务",
        "Save service"
    ],
    [
        "每行一个完整来源，例如 https://cdn.example.com。服务本身的来源已允许；Key 不会发送到其他来源。",
        "One complete origin per line, e.g. https://cdn.example.com. The service's own origin is already allowed. Keys are never sent to other origins."
    ],
    [
        "额外下载域名",
        "Additional download origins"
    ],
    [
        "模型列表路径（GET，可留空）",
        "Model list path (GET, optional)"
    ],
    [
        "连接测试路径（GET）",
        "Connection test path (GET)"
    ],
    [
        "高级连接设置",
        "Advanced connection settings"
    ],
    [
        "例如 Token 后加一个空格",
        "For example, Token followed by a space"
    ],
    [
        "Key 前缀（可留空）",
        "Key prefix (optional)"
    ],
    [
        "Key Header 名称",
        "Key header name"
    ],
    [
        "Key 仅保存到此实例，不会回显。",
        "The key is saved only on this instance and is never displayed again."
    ],
    [
        "；留空保留已保存的 Key。",
        "; leave blank to keep the saved key."
    ],
    [
        "无需 Key",
        "No key required"
    ],
    [
        "自定义 Key Header",
        "Custom key header"
    ],
    [
        "认证方式",
        "Authentication"
    ],
    [
        "服务 ID",
        "Service ID"
    ],
    [
        "服务名称",
        "Service name"
    ],
    [
        "选好服务后填入 Key；地址可改为自己的代理或区域地址。",
        "Choose a service and enter its key. You can use your own proxy or regional URL."
    ],
    [
        "自定义 / 兼容 API",
        "Custom / compatible API"
    ],
    [
        "常用服务",
        "Common services"
    ],
    [
        "新增媒体服务",
        "Add media service"
    ],
    [
        "编辑媒体服务",
        "Edit media service"
    ],
    [
        "添加模型",
        "Add model"
    ],
    [
        "还没有配置可生成的媒体模型。可以手动填写模型 ID，或读取服务提供的模型列表。",
        "No executable media models yet. Enter a model ID manually or fetch the service's model list."
    ],
    [
        "编辑模型",
        "Edit model"
    ],
    [
        "使用",
        "Use"
    ],
    [
        "删除“{0}”的接入配置？生成记录和媒体文件会保留。",
        "Delete the connection for “{0}”? Generation history and media files will be kept."
    ],
    [
        "删除模型",
        "Delete model"
    ],
    [
        "编辑服务 / Key",
        "Edit service / key"
    ],
    [
        "读取模型列表",
        "Fetch model list"
    ],
    [
        "连接测试",
        "Test connection"
    ],
    [
        "新增服务",
        "Add service"
    ],
    [
        "刷新列表",
        "Refresh list"
    ],
    [
        "编辑服务",
        "Edit service"
    ],
    [
        "管理模型（{0}）",
        "Manage models ({0})"
    ],
    [
        "还没有媒体服务。从常用服务开始，或接入自己的兼容 API。",
        "No media services yet. Start with a common service or connect your own compatible API."
    ],
    [
        "选择服务，添加自己的图像、视频或语音模型。",
        "Choose a service and add your own image, video or speech models."
    ],
    [
        "媒体服务与模型",
        "Media services and models"
    ],
    [
        "尚未配置 Key",
        "No key configured"
    ],
    [
        "Key 已保存",
        "Key saved"
    ],
    [
        "地址已更换 · 需要重新保存 Key",
        "URL changed · save the key again"
    ],
    [
        "重试",
        "Retry"
    ],
    [
        "正在读取服务",
        "Loading services"
    ],
    [
        "上一次接入操作仍在进行，请稍候。",
        "The previous connection operation is still running. Please wait."
    ],
    [
        "连接中断；请刷新服务列表核对是否已保存。",
        "Connection interrupted. Refresh the service list to check whether it was saved."
    ],
    [
        "语音",
        "Speech"
    ],
    [
        "视频",
        "Video"
    ],
    [
        "图像",
        "Image"
    ],
    [
        "{0}：JSON 格式无效。",
        "{0}: invalid JSON."
    ],
    [
        "{0}：最多 {1} 字符，请缩短文本。",
        "{0}: maximum {1} characters. Shorten the text."
    ],
    [
        "请核对标记的参数。",
        "Check the highlighted parameters."
    ],
    [
        "{0}：尚未指定，请在创作要求中补充并重新生成方案。",
        "{0}: not specified. Add it to your instructions and plan again."
    ],
    [
        "参数已修改 · 提交前需重新校验。",
        "Parameters changed · recheck before submitting."
    ],
    [
        "专属参数只读。想调整时，在创作要求中说明参数和值，再生成方案。",
        "Special parameters are read-only. To change them, specify the parameter and value in your instructions and plan again."
    ],
    [
        "参数明细，可滚动",
        "Parameter details, scrollable"
    ],
    [
        "当前参数草稿 · 提交前会由服务端校验。",
        "Parameter draft · the server validates it before submission."
    ],
    [
        "服务端已校验；确认后按此清单提交。",
        "Validated by the server. Confirmation submits this checklist."
    ],
    [
        "本次生成参数",
        "Parameters for this generation"
    ],
    [
        "否（false）",
        "No (false)"
    ],
    [
        "是（true）",
        "Yes (true)"
    ],
    [
        "空文本",
        "Empty text"
    ],
    [
        "未指定 · 由服务决定",
        "Not specified · service default"
    ],
    [
        "未指定 · 请让 Agent 补充",
        "Not specified · ask the Agent to fill in"
    ],
    [
        "接入协议",
        "Connection protocols"
    ],
    [
        "正在读取",
        "Loading"
    ],
    [
        "将模型要求保存到此实例的本地配置？HTTP 适配器会向所配置的服务发送参数，只应接入可信服务。",
        "Save model requirements to this instance? The HTTP adapter sends parameters to the configured service. Only connect trusted services."
    ],
    [
        "保存模型",
        "Save model"
    ],
    [
        "HTTP JSON 服务",
        "HTTP JSON service"
    ],
    [
        "仅规划与导出",
        "Planning and export only"
    ],
    [
        "接入模板",
        "Connection template"
    ],
    [
        "模型接入定义 JSON",
        "Model connection definition JSON"
    ],
    [
        "接入模型",
        "Connect model"
    ],
    [
        "模型文档",
        "Model documentation"
    ],
    [
        "暂无图片记录",
        "No image history yet"
    ],
    [
        "选择首帧",
        "Choose first frame"
    ],
    [
        "读取首帧失败",
        "Could not read first frame"
    ],
    [
        "首帧须为 20MB 以内的 PNG、JPEG 或 WebP。",
        "The first frame must be a PNG, JPEG or WebP within 20MB."
    ],
    [
        "要求已修改，点击生成方案后才会应用到参数。",
        "Instructions changed. Plan again to apply them to the parameters."
    ],
    [
        "参数已修改 · 等待重新校验",
        "Parameters changed · awaiting revalidation"
    ],
    [
        " · 任务 ",
        " · task "
    ],
    [
        "{0} · 已完成",
        "{0} · completed"
    ],
    [
        "正在生成",
        "Generating"
    ],
    [
        "正在下载结果",
        "Downloading results"
    ],
    [
        "正在查询任务",
        "Polling task"
    ],
    [
        "正在提交",
        "Submitting"
    ],
    [
        "{0} · 正在生成",
        "{0} · generating"
    ],
    [
        "上一次提交结果尚未核对。请先查看历史或服务方任务。确定要创建新的提交清单？",
        "The previous submission is not yet verified. Check history or the service's tasks first. Create a new submission checklist?"
    ],
    [
        "本次请求首帧",
        "First frame for this request"
    ],
    [
        "仅规划 · 无可用执行后端",
        "Planning only · no execution backend"
    ],
    [
        "已校验 · 1 项",
        "Validated · 1 item"
    ],
    [
        "规划失败",
        "Planning failed"
    ],
    [
        "方案模型与所选模型不一致。",
        "The plan's model does not match the selected model."
    ],
    [
        "参数已变化，未覆盖当前草稿",
        "Parameters changed. The current draft was preserved."
    ],
    [
        "Agent 正在规划",
        "Agent is planning"
    ],
    [
        "关闭预览",
        "Close preview"
    ],
    [
        "删除这条生成记录及本地文件？此操作不能撤销。",
        "Delete this generation record and its local file? This cannot be undone."
    ],
    [
        "删除这条记录及文件",
        "Delete this record and file"
    ],
    [
        "当前没有支持首帧的模型。",
        "No model currently supports a first frame."
    ],
    [
        "用作首帧",
        "Use as first frame"
    ],
    [
        "新标签查看原文件",
        "Open original file in a new tab"
    ],
    [
        "下载",
        "Download"
    ],
    [
        "复用参数",
        "Reuse parameters"
    ],
    [
        "该历史模型未接入；原文件仍可查看和下载。",
        "This historical model is no longer connected. You can still view and download the original file."
    ],
    [
        "更多记录",
        "More records"
    ],
    [
        "暂无{0}记录",
        "No {0} history yet"
    ],
    [
        "没有匹配的记录",
        "No matching records"
    ],
    [
        "生成图像",
        "Generated image"
    ],
    [
        "打开现有媒体界面",
        "Open existing media interface"
    ],
    [
        "实验室更新尚未启用，请在服务空闲时完成切换。",
        "The lab update is not enabled yet. Complete the switch when the service is idle."
    ],
    [
        "尚未接入模型",
        "No model connected"
    ],
    [
        "预设",
        "Preset"
    ],
    [
        "后端未配置",
        "Backend not configured"
    ],
    [
        "已配置 · 提交前确认",
        "Configured · confirm before submitting"
    ],
    [
        "仅规划",
        "Planning only"
    ],
    [
        "选择常用协议，填写服务地址、Key 和模型 ID。",
        "Choose a protocol and enter the service URL, key and model ID."
    ],
    [
        "添加你的{0}模型",
        "Add your {0} model"
    ],
    [
        "连接中断；提交结果可能尚未返回，请先核对生成记录。",
        "Connection interrupted. The submission may still be pending. Check generation history first."
    ],
    [
        "浏览器未提供文件内容，请拖入文件或点击回形针选择",
        "The browser did not provide file contents. Drop files or use the paperclip button."
    ],
    [
        "暂不支持文件夹，请选择其中的文件",
        "Folders are not supported. Select files inside the folder."
    ],
    [
        "\n另有 {0} 个附件未添加",
        "\n{0} more attachments were not added"
    ],
    [
        "文件包含二进制内容，不能作为文本附件",
        "The file contains binary data and cannot be a text attachment"
    ],
    [
        "文本编码不是 UTF-8，请转换编码后添加",
        "The text is not UTF-8. Convert its encoding before attaching it."
    ],
    [
        "PDF、Office 或压缩包不能作为文本附件",
        "PDF, Office files and archives cannot be text attachments"
    ],
    [
        "单个文本附件不能超过 1MB",
        "Each text attachment must be within 1MB"
    ],
    [
        "单张图片不能超过 6MB",
        "Each image must be within 6MB"
    ],
    [
        "文件为空",
        "The file is empty"
    ],
    [
        "图片内容与支持的格式不符，文件可能损坏",
        "Image contents do not match a supported format. The file may be damaged."
    ],
    [
        "不支持此文件格式，请添加图片或 UTF-8 文本/代码文件",
        "Unsupported file format. Add an image or a UTF-8 text/code file."
    ],
    [
        "暂不支持 PDF、Office 或压缩包，请转换为文本后添加",
        "PDF, Office files and archives are not supported. Convert them to text first."
    ],
    [
        "图片仅支持 PNG/JPEG/WebP/GIF，请先转换格式",
        "Only PNG/JPEG/WebP/GIF images are supported. Convert the image first."
    ],
    [
        "一次最多添加 8 个附件",
        "Up to 8 attachments at a time"
    ],
    [
        "图片编码后总量不能超过 24MB，请减少图片或缩小尺寸",
        "Encoded images must total at most 24MB. Use fewer or smaller images."
    ],
    [
        "图片仅支持 PNG/JPEG/WebP/GIF",
        "Only PNG/JPEG/WebP/GIF images are supported"
    ],
    [
        "一次最多添加 6 张图片",
        "Up to 6 images at a time"
    ],
    [
        "正文与文本附件合计不能超过 400000 字符",
        "Message text and text attachments must total at most 400000 characters"
    ],
    [
        "请登录 OhMyBuddy",
        "Sign in to OhMyBuddy"
    ],
    [
        "线程已切换，请重新读取资源",
        "Thread changed. Load resources again."
    ],
    [
        "当前会话不支持资源查看",
        "Resource inspection is unavailable for this session"
    ],
    [
        "请将文件拖入消息输入区域",
        "Drop files into the message input area"
    ],
    [
        "从列表移除",
        "Remove from list"
    ],
    [
        "刷新线程",
        "Refresh threads"
    ],
    [
        "复制项目路径",
        "Copy project path"
    ],
    [
        "项目信任",
        "Project trust"
    ],
    [
        "置顶项目",
        "Pin project"
    ],
    [
        "取消置顶",
        "Unpin"
    ],
    [
        "新建线程",
        "New thread"
    ],
    [
        "导入 Pi 会话",
        "Import Pi session"
    ],
    [
        "删除线程",
        "Delete thread"
    ],
    [
        "会话 ID",
        "Session ID"
    ],
    [
        "线程名称",
        "Thread name"
    ],
    [
        "复制",
        "Copy"
    ],
    [
        "标记为未读",
        "Mark unread"
    ],
    [
        "待发送消息",
        "Pending messages"
    ],
    [
        "复制为新线程",
        "Copy to new thread"
    ],
    [
        "重命名",
        "Rename"
    ],
    [
        "导出记录",
        "Export records"
    ],
    [
        "搜索历史与书签",
        "Search history and bookmarks"
    ],
    [
        "会话树",
        "Session tree"
    ],
    [
        "历史操作",
        "History actions"
    ],
    [
        "恢复旧版本",
        "Restore older version"
    ],
    [
        "从历史问题分叉",
        "Fork from past question"
    ],
    [
        "没有子目录",
        "No subdirectories"
    ],
    [
        "返回可选位置",
        "Back to available locations"
    ],
    [
        "上级目录",
        "Parent directory"
    ],
    [
        "可选位置",
        "Available locations"
    ],
    [
        "可选范围：{0}。需要其他目录时，可调整服务器的项目范围（PI_PROJECT_ROOTS）。",
        "Allowed locations: {0}. To use other directories, adjust the server's project roots (PI_PROJECT_ROOTS)."
    ],
    [
        "选择服务器上当前用户有权限访问的目录；不是这台浏览器电脑的目录。",
        "Choose a directory accessible to the server's current user. This is not the browser device's filesystem."
    ],
    [
        "{0}当前用量待下一次回复更新",
        "{0}Current usage will update after the next reply"
    ],
    [
        "，压缩后约 {0}",
        ", approximately {0} after compaction"
    ],
    [
        "，压缩前 {0}",
        ", {0} before compaction"
    ],
    [
        "{0}完成",
        "{0} completed"
    ],
    [
        "未返回压缩结果",
        "No compaction result returned"
    ],
    [
        "{0}失败：{1}",
        "{0} failed: {1}"
    ],
    [
        "暂无新增内容需要压缩",
        "No new content to compact"
    ],
    [
        "{0}已取消",
        "{0} cancelled"
    ],
    [
        "{0}：{1} 秒后重试 {2}/{3}",
        "{0}: retry {2}/{3} in {1} seconds"
    ],
    [
        "{0}中",
        "{0} in progress"
    ],
    [
        "自动压缩",
        "Auto-compaction"
    ],
    [
        "溢出恢复压缩",
        "Overflow recovery compaction"
    ],
    [
        "手动压缩",
        "Manual compaction"
    ],
    [
        "压缩等待超时，正在重新同步运行状态；后台操作可能仍在继续",
        "Compaction wait timed out. Resynchronizing runtime state; the operation may still be running."
    ],
    [
        "请等待当前任务完成，或先停止任务再压缩",
        "Wait for the current task to finish, or stop it before compacting."
    ],
    [
        "思考等级：{0}",
        "Thinking level: {0}"
    ],
    [
        "已切换到 {0}",
        "Switched to {0}"
    ],
    [
        "图片",
        "Image"
    ],
    [
        "预览附件",
        "Preview attachment"
    ],
    [
        "预览 {0}",
        "Preview {0}"
    ],
    [
        "移除附件",
        "Remove attachment"
    ],
    [
        "请等待消息投递完成",
        "Wait for message delivery to finish"
    ],
    [
        "请先打开会话",
        "Open a session first"
    ],
    [
        "上次发送结果不确定，草稿已保留，请先核对会话",
        "The previous send result is uncertain. Your draft is kept; check the session first."
    ],
    [
        "正在提交消息…",
        "Submitting message…"
    ],
    [
        "正在读取附件…",
        "Reading attachments…"
    ],
    [
        "发送",
        "Send"
    ],
    [
        "发送引导消息",
        "Send steering message"
    ],
    [
        "发送后续消息",
        "Send follow-up message"
    ],
    [
        "执行 Shell 命令",
        "Run Shell command"
    ],
    [
        "，请先核对命令状态，勿直接重复执行",
        "; check the command state before running it again"
    ],
    [
        "{0}；草稿已保留{1}",
        "{0}; draft kept{1}"
    ],
    [
        "上次提交结果不确定。请先核对原生记录和命令状态；重复执行可能再次修改文件。仍要执行？",
        "The previous submission is uncertain. Check native records and command state first; repeating it may modify files again. Run anyway?"
    ],
    [
        "请输入非空命令，最多 32768 字符",
        "Enter a nonempty command, up to 32768 characters"
    ],
    [
        "Shell 命令不接收附件，请先移除或发送附件",
        "Shell commands do not accept attachments. Remove or send the attachments first."
    ],
    [
        "请等待当前会话空闲后执行 Shell",
        "Wait for the current session to become idle before running Shell"
    ],
    [
        "当前后端尚未启用 Shell，命令草稿已保留",
        "Shell is not enabled on this backend. Your command draft is kept."
    ],
    [
        "{0}；草稿已保留",
        "{0}; draft kept"
    ],
    [
        "发送结果不确定，草稿已保留；请先核对会话，勿直接重复发送",
        "The send result is uncertain. Your draft is kept; check the session before sending again."
    ],
    [
        "附件：{0}",
        "Attachments: {0}"
    ],
    [
        "当前模型不支持图片输入，请先切换多模态模型",
        "This model does not accept images. Select a multimodal model first."
    ],
    [
        "上次发送结果不确定。请先核对会话，重复发送可能重复执行任务。确认仍要发送此草稿？",
        "The previous send result is uncertain. Check the session first; sending again may repeat a task. Send this draft anyway?"
    ],
    [
        "上下文正在压缩，请等待完成",
        "Context is being compacted. Please wait."
    ],
    [
        "请先在供应商与模型设置中完成接入；草稿已保留",
        "Connect a provider in Providers and models first. Your draft is kept."
    ],
    [
        "请先选择已接入的模型；草稿已保留",
        "Select a connected model first. Your draft is kept."
    ],
    [
        "正在更新模型目录，请稍候；草稿已保留",
        "Updating the model catalog. Please wait; your draft is kept."
    ],
    [
        "扩展命令不接收上传附件，请先处理附件",
        "Extension commands do not accept uploaded attachments. Handle attachments first."
    ],
    [
        "{0}；命令草稿已保留",
        "{0}; command draft kept"
    ],
    [
        "此命令不接收上传附件，请先处理附件",
        "This command does not accept uploaded attachments. Handle attachments first."
    ],
    [
        "未找到此命令，请输入 / 查看可用命令；刚保存的模板需重新加载资源",
        "Command not found. Type / to see available commands. Reload resources to use newly saved templates."
    ],
    [
        "正在重新加载原生资源，请稍候",
        "Reloading native resources. Please wait."
    ],
    [
        "正在切换对话位置，请等待结果；可在历史页取消导航",
        "Navigating the conversation. Wait for the result; you can cancel in History."
    ],
    [
        "附件正在读取，请稍候",
        "Reading attachments. Please wait."
    ],
    [
        "正在停止或取回队列，请等待状态确认",
        "Stopping or retrieving the queue. Wait for confirmation."
    ],
    [
        "Shell 正在执行，请等待命令结束后发送；/quit 可退出运行实例",
        "Shell is running. Wait for it to finish before sending; /quit exits the runtime."
    ],
    [
        "此终端命令尚未接入网页，请使用对应终端功能",
        "This terminal command is unavailable in the web interface. Use it in the terminal."
    ],
    [
        "该模型不支持此思考等级，请从当前下拉框选择",
        "This model does not support that thinking level. Choose from the current list."
    ],
    [
        "请使用目录中的完整 provider/model，或不带参数打开选择器",
        "Use the full provider/model from the catalog, or omit arguments to open the picker."
    ],
    [
        "请先接入聊天模型；命令草稿已保留",
        "Connect a chat model first. Your command draft is kept."
    ],
    [
        "请等待会话空闲后切换模型或思考等级",
        "Wait until the session is idle before changing the model or thinking level."
    ],
    [
        "临时会话不保存名称",
        "Temporary sessions do not save names"
    ],
    [
        "会话名称",
        "Session name"
    ],
    [
        "当前后端尚未支持会话分叉",
        "Session forking is unavailable on this backend"
    ],
    [
        "输入 / 搜索命令、Skill 或模板，@ 搜索项目文件；↑↓ 选择，Tab/Enter 填入，Esc 关闭；加号内可添加附件、延迟发送或创建定时任务，Shift+Enter 换行。",
        "Type / for commands, Skills or templates, @ for project files. Use ↑↓ to select, Tab/Enter to insert, Esc to close. The + menu offers attachments, scheduled messages and scheduled tasks. Shift+Enter adds a line."
    ],
    [
        "请在项目信任窗口选择操作",
        "Choose an action in the project trust dialog"
    ],
    [
        "当前后端尚未启用项目信任设置",
        "Project trust settings are unavailable on this backend"
    ],
    [
        "已复制最近一条 Agent 回复",
        "Latest Agent reply copied"
    ],
    [
        "当前后端尚未启用会话树",
        "Session tree is unavailable on this backend"
    ],
    [
        "请输入 /tree 后在会话树中选择位置",
        "Enter /tree, then choose a position in the session tree"
    ],
    [
        "请先打开一个已保存的线程再导出",
        "Open a saved thread before exporting"
    ],
    [
        "网页 /{0} 不接收文件路径参数，请直接输入 /{1} 后在窗口中选择",
        "Web /{0} does not accept a file path. Enter /{1} and choose in the dialog."
    ],
    [
        "当前后端尚未启用会话导入与导出",
        "Session import and export are unavailable on this backend"
    ],
    [
        "原生资源已重新加载，命令目录已更新",
        "Native resources reloaded and command catalog updated"
    ],
    [
        "请等待当前任务与确认结束后重新加载资源",
        "Wait for the current task and confirmations to finish before reloading resources"
    ],
    [
        "Pi runtime 已退出，会话记录已保留",
        "Pi runtime exited. Session records are kept."
    ],
    [
        "临时会话已销毁",
        "Temporary session destroyed"
    ],
    [
        "重新打开会话可继续",
        "Reopen the session to continue"
    ],
    [
        "已退出",
        "Exited"
    ],
    [
        "Pi runtime 已退出",
        "Pi runtime exited"
    ],
    [
        "当前没有运行中的 Pi runtime",
        "No Pi runtime is running"
    ],
    [
        "浏览器拒绝复制",
        "The browser denied clipboard access"
    ],
    [
        "没有可复制的内容",
        "Nothing to copy"
    ],
    [
        "{0}；请核对运行状态和取回列表，未自动重试",
        "{0}; check runtime state and the retrieved list. No automatic retry was made."
    ],
    [
        "已取回队列文字，请核对后追加到草稿",
        "Queue text retrieved. Review it before appending to your draft."
    ],
    [
        "已停止；取回文字可在运行队列中查看",
        "Stopped. Retrieved text is available in the runtime queue."
    ],
    [
        "Agent 已就绪",
        "Agent is ready"
    ],
    [
        "Agent 运行中：引导在本轮工具后送达，后续在任务完成后送达",
        "Agent running: steering arrives after tools in this turn; follow-up arrives after the task finishes"
    ],
    [
        "上下文压缩中",
        "Compacting context"
    ],
    [
        "正在停止 / 取回，请等待确认",
        "Stopping / retrieving. Awaiting confirmation."
    ],
    [
        "正在重新加载原生资源",
        "Reloading native resources"
    ],
    [
        "正在切换对话位置，请在历史页查看进度或取消",
        "Navigating the conversation. View progress or cancel in History."
    ],
    [
        "Shell 正在执行，可继续编辑草稿；停止请使用命令卡片",
        "Shell is running. You can edit your draft; use the command card to stop Shell."
    ],
    [
        "未打开会话",
        "No session open"
    ],
    [
        "等待当前会话连接",
        "Waiting for this session to connect"
    ],
    [
        "停止当前任务",
        "Stop current task"
    ],
    [
        "停止并取回待发文字",
        "Stop and retrieve pending text"
    ],
    [
        "取消压缩并取回待发文字",
        "Cancel compaction and retrieve pending text"
    ],
    [
        "Shell 执行中",
        "Shell running"
    ],
    [
        "Shell 正在执行",
        "Shell is running"
    ],
    [
        "临时 runtime 不创建 session 文件",
        "Temporary runtime does not create a session file"
    ],
    [
        "不保存（pi --no-session）",
        "Not saved (pi --no-session)"
    ],
    [
        "上下文用量暂无统计",
        "Context usage is not available yet"
    ],
    [
        "压缩后用量待更新，等待下一次模型回复",
        "Usage after compaction will update after the next model reply"
    ],
    [
        "会话统计",
        "Session statistics"
    ],
    [
        "上下文",
        "Context"
    ],
    [
        "会话同步失败：{0}",
        "Session sync failed: {0}"
    ],
    [
        "输入内容",
        "Enter text"
    ],
    [
        "等待确认",
        "Awaiting confirmation"
    ],
    [
        "{0} 项等待确认",
        "{0} awaiting confirmation"
    ],
    [
        "完成",
        "Done"
    ],
    [
        "失败",
        "Failed"
    ],
    [
        "执行中",
        "Running"
    ],
    [
        "生成中",
        "Generating"
    ],
    [
        "Agent 发生错误",
        "Agent encountered an error"
    ],
    [
        "自动重试失败",
        "Automatic retry failed"
    ],
    [
        "自动重试成功",
        "Automatic retry succeeded"
    ],
    [
        "请求失败，{0} 秒后进行第 {1} 次重试",
        "Request failed. Retry {1} in {0} seconds."
    ],
    [
        "正在重试压缩摘要",
        "Retrying compaction summary"
    ],
    [
        "压缩摘要等待重试",
        "Compaction summary awaiting retry"
    ],
    [
        "压缩失败：{0}",
        "Compaction failed: {0}"
    ],
    [
        "空闲",
        "Idle"
    ],
    [
        "Agent 已连接",
        "Agent connected"
    ],
    [
        "Pi 正在执行",
        "Pi is running"
    ],
    [
        "压缩中",
        "Compacting"
    ],
    [
        "正在压缩上下文",
        "Compacting context"
    ],
    [
        "扩展命令执行失败",
        "Extension command failed"
    ],
    [
        "复制代码",
        "Copy code"
    ],
    [
        "等待会话",
        "Waiting for session"
    ],
    [
        "未连接",
        "Disconnected"
    ],
    [
        "关闭",
        "Close"
    ],
    [
        "选择项目会话后开始工作",
        "Choose a project session to start working"
    ],
    [
        "分支摘要",
        "Branch summary"
    ],
    [
        "上下文已压缩",
        "Context compacted"
    ],
    [
        "工具输出图片",
        "Tool output image"
    ],
    [
        "等待结果",
        "Awaiting result"
    ],
    [
        "思考过程",
        "Thinking"
    ],
    [
        "朗读回复（TTS）",
        "Read reply aloud (TTS)"
    ],
    [
        "回复操作",
        "Reply actions"
    ],
    [
        "回复失败",
        "Reply failed"
    ],
    [
        "本次回复已达到输出上限，可发送消息要求继续。",
        "This reply reached the output limit. Send a message to ask it to continue."
    ],
    [
        "停止详情",
        "Stop details"
    ],
    [
        "回复已停止",
        "Reply stopped"
    ],
    [
        "消息附件",
        "Message attachments"
    ],
    [
        "系统",
        "System"
    ],
    [
        "你",
        "You"
    ],
    [
        "此消息没有可复制的文本",
        "This message has no text to copy"
    ],
    [
        "复制回复",
        "Copy reply"
    ],
    [
        "复制问题",
        "Copy question"
    ],
    [
        "最大",
        "Maximum"
    ],
    [
        "极高",
        "Very high"
    ],
    [
        "高",
        "High"
    ],
    [
        "中",
        "Medium"
    ],
    [
        "低",
        "Low"
    ],
    [
        "极简",
        "Minimal"
    ],
    [
        "尚无可用模型",
        "No models available"
    ],
    [
        "请选择已接入的模型",
        "Select a connected model"
    ],
    [
        "尚无可用模型。请先完成供应商设置；旧后端需在空闲时退出并重开线程后读取新配置。",
        "No models available. Configure a provider first. On an older backend, exit and reopen the thread when idle to load new configuration."
    ],
    [
        "当前没有可用的聊天模型。请先在“供应商与模型”中登录并检查模型配置，再返回选择。",
        "No chat models are available. Sign in under Providers and models, check the configuration, then return to select one."
    ],
    [
        "请选择本会话使用的模型。设置中的默认模型不会自动替换已打开会话的模型。",
        "Choose a model for this session. Changing the default in settings does not replace the model of an open session."
    ],
    [
        "当前模型的认证不可用。请重新登录供应商，或选择其他已接入模型。",
        "The current model's authentication is unavailable. Sign in again or choose another connected model."
    ],
    [
        "正在更新当前会话的可用模型…",
        "Updating available models for this session…"
    ],
    [
        "正在切换本会话的模型…",
        "Switching this session's model…"
    ],
    [
        "运行现场超过恢复预览限额，部分内容未显示；最终消息以 Pi 完成记录为准。",
        "Live state exceeded the recovery preview limit; some content is omitted. Pi's completed records determine the final messages."
    ],
    [
        "初始化期间事件过多，请重新打开线程",
        "Too many events during initialization. Reopen the thread."
    ],
    [
        "请求",
        "Request"
    ],
    [
        "{0}失败",
        "{0} failed"
    ],
    [
        "{0} 请求超时",
        "{0} request timed out"
    ],
    [
        "Agent 尚未连接",
        "Agent is not connected"
    ],
    [
        "Agent 连接失败",
        "Agent connection failed"
    ],
    [
        "临时会话已结束",
        "Temporary session ended"
    ],
    [
        "连接中断，正在重连",
        "Connection interrupted. Reconnecting."
    ],
    [
        "访问验证已失效，请重新登录",
        "Access authentication expired. Sign in again."
    ],
    [
        "管理扩展",
        "Manage extensions"
    ],
    [
        "重试连接",
        "Retry connection"
    ],
    [
        "正在启动",
        "Starting"
    ],
    [
        "正在启动 Pi runtime",
        "Starting Pi runtime"
    ],
    [
        "正在加载 Pi session",
        "Loading Pi session"
    ],
    [
        "正在启动临时 Pi runtime",
        "Starting temporary Pi runtime"
    ],
    [
        "会话已删除",
        "Session deleted"
    ],
    [
        "会话已永久删除",
        "Session permanently deleted"
    ],
    [
        "会话已移入回收站",
        "Session moved to trash"
    ],
    [
        "删除会话“{0}”？\n会先尝试将会话文件移入回收站；回收站不可用时将永久删除。",
        "Delete session “{0}”?\nThe session file will be moved to trash if possible; otherwise it will be permanently deleted."
    ],
    [
        "会话已重命名",
        "Session renamed"
    ],
    [
        "临时会话",
        "Temporary session"
    ],
    [
        "搜索项目或线程",
        "Search projects or threads"
    ],
    [
        "退出搜索",
        "Exit search"
    ],
    [
        "未读标记未得到确认",
        "Unread marker was not confirmed"
    ],
    [
        "还没有 Pi 项目",
        "No Pi projects yet"
    ],
    [
        "没有匹配的项目或线程",
        "No matching projects or threads"
    ],
    [
        "{0} 个项目 · {1} 个当前线程",
        "{0} projects · {1} current threads"
    ],
    [
        "展开线程",
        "Expand threads"
    ],
    [
        "折叠线程",
        "Collapse threads"
    ],
    [
        "展开",
        "Expand"
    ],
    [
        "折叠",
        "Collapse"
    ],
    [
        "已置顶，点击取消",
        "Pinned; click to unpin"
    ],
    [
        "{0} {1} 的线程",
        "{0} threads for {1}"
    ],
    [
        "{0}（点击{1}线程，点击线程打开项目）",
        "{0} (click to {1} threads; click a thread to open the project)"
    ],
    [
        "项目操作",
        "Project actions"
    ],
    [
        "暂无线程",
        "No threads yet"
    ],
    [
        "正在读取线程",
        "Loading threads"
    ],
    [
        "不保存",
        "Not saved"
    ],
    [
        "空会话",
        "Empty session"
    ],
    [
        "退出或断开后立即销毁",
        "Destroyed immediately on exit or disconnect"
    ],
    [
        "{0} · {1} 条",
        "{0} · {1} messages"
    ],
    [
        "临时",
        "Temporary"
    ],
    [
        "新回复",
        "New reply"
    ],
    [
        "线程操作",
        "Thread actions"
    ],
    [
        "仅显示前 {0} 个线程",
        "Showing the first {0} threads only"
    ],
    [
        "展开该项目其余 {0} 个线程",
        "Expand the remaining {0} threads in this project"
    ],
    [
        "显示其余 {0} 个线程",
        "Show remaining {0} threads"
    ],
    [
        "{0} 个需关注",
        "{0} need attention"
    ],
    [
        "{0} 个处理中",
        "{0} in progress"
    ],
    [
        "未命名会话",
        "Untitled session"
    ],
    [
        "选择会话开始工作",
        "Choose a session to start working"
    ],
    [
        "正在读取项目会话",
        "Loading project sessions"
    ],
    [
        "无法确认项目路径",
        "Could not verify the project path"
    ],
    [
        "已移出",
        "Removed from list"
    ],
    [
        "暂无最近项目",
        "No recent projects"
    ],
    [
        "暂无需处理、处理中或最近会话",
        "No sessions needing attention, in progress or recent"
    ],
    [
        "没有匹配的工作会话",
        "No matching work sessions"
    ],
    [
        "正在读取会话",
        "Loading sessions"
    ],
    [
        "正在读取工作状态",
        "Loading work status"
    ],
    [
        "工作状态暂不可用，显示已加载会话",
        "Work status is temporarily unavailable. Showing loaded sessions."
    ],
    [
        "{0} 个失败",
        "{0} failed"
    ],
    [
        "{0} 个未读",
        "{0} unread"
    ],
    [
        "{0} 个待确认",
        "{0} awaiting confirmation"
    ],
    [
        "{0} 个延迟待确认",
        "{0} scheduled messages need confirmation"
    ],
    [
        "状态未知",
        "Status unknown"
    ],
    [
        " · 需确认",
        " · confirmation needed"
    ],
    [
        "{0} 条待发送{1}",
        "{0} pending messages{1}"
    ],
    [
        " 新回复",
        " New reply"
    ],
    [
        " 未读",
        " Unread"
    ],
    [
        "本实例没有此会话的运行实例；不代表外部终端状态",
        "This instance has no runtime for this session. This does not indicate its state in an external terminal."
    ],
    [
        "展开更多（{0} 条）",
        "Show more ({0} messages)"
    ],
    [
        "收起（显示 6 条）",
        "Collapse (show 6)"
    ],
    [
        "最近会话",
        "Recent sessions"
    ],
    [
        "状态待更新",
        "Awaiting status update"
    ],
    [
        "处理中",
        "In progress"
    ],
    [
        "需处理",
        "Needs attention"
    ],
    [
        "未运行",
        "Not running"
    ],
    [
        "已停止",
        "Stopped"
    ],
    [
        "重试中",
        "Retrying"
    ],
    [
        "工具执行",
        "Tool execution"
    ],
    [
        "项目已从列表移除，目录和文件保留",
        "Project removed from the list. Its directory and files are kept."
    ],
    [
        "服务端未确认项目已移出，请刷新后重试",
        "The server did not confirm removal. Refresh and try again."
    ],
    [
        "选择项目开始工作",
        "Choose a project to start working"
    ],
    [
        "选择项目",
        "Choose project"
    ],
    [
        "项目",
        "Project"
    ],
    [
        "正在连接 Agent",
        "Connecting to Agent"
    ],
    [
        "需要 Pi Web 访问令牌",
        "A Pi Web access token is required"
    ],
    [
        "当前后端尚未启用会话导入与导出，请启用后刷新页面",
        "Session import and export are unavailable on this backend. Enable them and refresh the page."
    ],
    [
        "打开搜索结果会结束当前临时会话，是否继续？",
        "Opening this search result will end the current temporary session. Continue?"
    ],
    [
        "线程已被移动或删除，请重新搜索",
        "Thread moved or deleted. Search again."
    ],
    [
        "原问题图片 {0}",
        "Original question image {0}"
    ],
    [
        "请等待连接、任务和附件读取完成后追加",
        "Wait for connection, tasks and attachment reading to finish before appending"
    ],
    [
        "请等待附件读取或消息提交结束",
        "Wait for attachment reading or message submission to finish"
    ],
    [
        "请等待连接、附件读取或消息投递完成",
        "Wait for connection, attachment reading or message delivery to finish"
    ],
    [
        "请先连接主会话并等待附件读取完成",
        "Connect the main session and wait for attachments to finish loading"
    ],
    [
        "图片 {0}",
        "Image {0}"
    ],
    [
        "已取消预约，草稿已保留",
        "Scheduling cancelled. Your draft is kept."
    ],
    [
        "上次发送结果不确定。请先核对会话，重复预约可能重复执行任务。确认仍要预约此草稿？",
        "The previous send result is uncertain. Check the session first; scheduling again may repeat a task. Schedule this draft anyway?"
    ],
    [
        "请等待附件读取或消息投递完成",
        "Wait for attachment reading or message delivery to finish"
    ],
    [
        "Shell 命令不支持延迟发送，请在当前会话空闲时直接执行",
        "Shell commands cannot be scheduled. Run them directly when the current session is idle."
    ],
    [
        "打开临时侧聊，可附加问题",
        "Open a temporary side chat, optionally with a question"
    ],
    [
        "退出当前 Pi runtime",
        "Exit the current Pi runtime"
    ],
    [
        "压缩上下文，可附加摘要要求",
        "Compact context, optionally with summary instructions"
    ],
    [
        "复制最近一条 Agent 回复",
        "Copy the latest Agent reply"
    ],
    [
        "打开设置中的提示词模板入口",
        "Open prompt templates in settings"
    ],
    [
        "打开 Pi 会话导入窗口，选择文件与目标项目",
        "Open Pi session import and choose a file and target project"
    ],
    [
        "打开当前线程的导出记录窗口",
        "Open exports for the current thread"
    ],
    [
        "管理当前项目的信任",
        "Manage trust for the current project"
    ],
    [
        "查看会话分支，选择从哪里继续",
        "View session branches and choose where to continue"
    ],
    [
        "模板已保存。空闲时重新加载当前会话资源后可使用。",
        "Template saved. Reload the current session's resources when idle to use it."
    ],
    [
        "$1、$2 为位置参数，$@ 表示全部参数，${1:-默认值} 为可选参数；由 Pi 原生展开。",
        "$1 and $2 are positional arguments, $@ means all arguments, and ${1:-默认值} is an optional argument. Pi expands them natively."
    ],
    [
        "保存模板",
        "Save template"
    ],
    [
        "---\ndescription: 简要说明此模板的用途\nargument-hint: \"[补充要求]\"\n---\n请完成以下任务：\n${1:-补充默认要求}\n",
        "---\ndescription: Briefly describe this template\nargument-hint: \"[additional instructions]\"\n---\nComplete the following task:\n${1:-additional default instructions}\n"
    ],
    [
        "原生 Markdown 模板",
        "Native Markdown template"
    ],
    [
        "当前项目 · 需 Pi 信任后加载",
        "Current project · requires Pi trust to load"
    ],
    [
        "全局 · 与所有项目共用",
        "Global · shared across projects"
    ],
    [
        "保存位置",
        "Save location"
    ],
    [
        "命令名（字母、数字、-、_；不含 / 和 .md）",
        "Command name (letters, digits, - and _; without / or .md)"
    ],
    [
        "新建模板",
        "New template"
    ],
    [
        "编辑模板",
        "Edit template"
    ],
    [
        "返回模板列表",
        "Back to templates"
    ],
    [
        "模板已删除；重新加载后从当前命令目录移除",
        "Template deleted. Reload to remove it from the current command catalog."
    ],
    [
        "删除 {0}/{1}？旧文件保留在模板备份中。",
        "Delete {0}/{1}? The old file is kept in template backups."
    ],
    [
        "删除",
        "Delete"
    ],
    [
        "尚未加载到当前会话；打开会话或重新加载后使用",
        "Not loaded in this session yet. Open a session or reload resources."
    ],
    [
        "已加载，在输入框输入 /{0}{1} 使用",
        "Loaded. Type /{0}{1} in the composer to use it."
    ],
    [
        "编辑",
        "Edit"
    ],
    [
        "当前项目",
        "Current project"
    ],
    [
        "全局",
        "Global"
    ],
    [
        "从常用任务开始",
        "Start with common tasks"
    ],
    [
        "与终端共用原生 prompts 目录。保存后，已打开的会话需空闲时重新加载；项目模板受 Pi trust 控制。覆盖与删除会留备份，同名模板被遮蔽时需改名。",
        "Shares native prompts directories with the terminal. After saving, reload open sessions when idle. Project templates require Pi trust. Overwrites and deletions create backups; rename shadowed templates."
    ],
    [
        "模板是按需调用的任务快捷方式：在聊天输入框输入 /名称 和参数才会展开，不会自动加入每轮对话。长期项目约定放在 AGENTS.md，README 用于项目说明。",
        "Templates are shortcuts invoked by typing /name and arguments in chat. They are not added to every turn. Put lasting project instructions in AGENTS.md and project information in README."
    ],
    [
        "重新加载当前会话资源",
        "Reload current session resources"
    ],
    [
        "模板管理暂不可用，请等待后台启用。",
        "Template management is not available yet. Wait for the backend to enable it."
    ],
    [
        "项目或会话已变化，请重新打开模板管理",
        "Project or session changed. Reopen template management."
    ],
    [
        "正在加载…",
        "Loading…"
    ],
    [
        "请先选择项目，再管理全局或项目模板",
        "Choose a project before managing global or project templates"
    ],
    [
        "命令",
        "Command"
    ],
    [
        "扩展",
        "Extension"
    ],
    [
        "模板",
        "Template"
    ],
    [
        "网页操作",
        "Web action"
    ],
    [
        "内置命令",
        "Built-in command"
    ],
    [
        "项目文件路径引用",
        "Project file path reference"
    ],
    [
        "没有匹配项",
        "No matches"
    ],
    [
        "模板管理等待后台启用",
        "Template management awaits backend support"
    ],
    [
        "管理 Pi 原生提示词模板",
        "Manage Pi native prompt templates"
    ],
    [
        "命令与文件补全",
        "Command and file completion"
    ],
    [
        "为${1:-当前任务}生成交接说明，包含目标、已完成改动、验证证据、仍待处理事项和关键文件路径；不要包含凭据。",
        "Write a handoff for ${1:-the current task}, including the goal, completed changes, validation evidence, remaining work and key file paths. Do not include credentials."
    ],
    [
        "生成交接说明",
        "Write a handoff"
    ],
    [
        "请读取并解释 $1，说明职责、关键流程、依赖与值得注意的边界。\n${2:-使用简洁中文，结合具体代码说明}",
        "Read and explain $1, including its purpose, main flow, dependencies and relevant boundaries.\n${2:-Use concise English and concrete code examples}"
    ],
    [
        "解释选中的文件",
        "Explain selected file"
    ],
    [
        "按当前项目的 AGENTS.md 和开发约定完成收尾：核对改动、运行相关验证、更新必要文档，并说明结果及尚未完成的事项。\n范围：${1:-本轮任务}",
        "Finish the work according to this project's AGENTS.md and development guidelines: review changes, run relevant checks, update necessary documentation, and report results and remaining work.\nScope: ${1:-this task}"
    ],
    [
        "按项目约定收尾",
        "Finish according to project guidelines"
    ],
    [
        "检查当前项目的改动，关注正确性、回归风险与测试缺口。先阅读项目约定；没有 Git 时根据当前文件与可用备份核对，不假设存在 Git。\n额外要求：${1:-优先指出需要修复的问题}",
        "Review changes in the current project for correctness, regression risks and missing tests. Read project guidelines first. If Git is unavailable, compare current files with available backups; do not assume Git exists.\nAdditional instructions: ${1:-prioritize issues that need fixing}"
    ],
    [
        "检查当前改动",
        "Review current changes"
    ],
    [
        "建议已处理，但确认失败；本页不会重复追加。",
        "Suggestion handled, but acknowledgement failed. This page will not append it again."
    ],
    [
        "替换当前未发送的文字？已有附件会保留。",
        "Replace the unsent text? Existing attachments will be kept."
    ],
    [
        "忽略",
        "Ignore"
    ],
    [
        "替换文字",
        "Replace text"
    ],
    [
        "追加到草稿",
        "Append to draft"
    ],
    [
        "部分扩展建议超过恢复限额，请处理已有建议后重新调用扩展。",
        "Some extension suggestions exceed the recovery limit. Handle existing suggestions and invoke the extension again."
    ],
    [
        "建议仅保留在当前运行实例中，退出实例后不恢复。",
        "Suggestions are kept only in the current runtime and are lost when it exits."
    ],
    [
        "扩展提供了 {0} 条草稿建议",
        "The extension provided {0} draft suggestions"
    ],
    [
        "建议已填入空草稿，但确认失败；可在建议中核对处理。",
        "Suggestion inserted into the empty draft, but acknowledgement failed. Check it in suggestions."
    ],
    [
        "大文件使用完整纯文本展示，暂不逐行高亮。",
        "Large files are shown as full plain text without line highlighting."
    ],
    [
        "空文件（0 字符）",
        "Empty file (0 characters)"
    ],
    [
        " · 读取于 {0}",
        " · read at {0}"
    ],
    [
        " · 文件修改于 {0}",
        " · file modified at {0}"
    ],
    [
        "当前文件快照{0}，点击刷新更新{1}",
        "Current file snapshot{0}; refresh to update{1}"
    ],
    [
        "会话连接已变化，请点击刷新重新读取",
        "Session connection changed. Refresh to read again."
    ],
    [
        "文件读取失败",
        "File read failed"
    ],
    [
        "文件响应无效或超过大小限制",
        "Invalid file response or size limit exceeded"
    ],
    [
        "正在读取当前文件…",
        "Reading current file…"
    ],
    [
        "当前后端尚未启用文件读取；写入记录仍可查看。",
        "File reading is unavailable on this backend. Write records can still be viewed."
    ],
    [
        "本次成功写入的内容 · 不随磁盘后续修改而更新",
        "Contents of this successful write · unaffected by later disk changes"
    ],
    [
        "写入内容超过 2 MiB，暂不支持全文展示",
        "Written content exceeds 2 MiB; full view is unavailable"
    ],
    [
        "此文件不提供网页预览",
        "Web preview is unavailable for this file"
    ],
    [
        "Markdown 排版预览",
        "Formatted Markdown preview"
    ],
    [
        "查看源码",
        "View source"
    ],
    [
        "预览",
        "Preview"
    ],
    [
        "无法读取文件",
        "Unable to read file"
    ],
    [
        "打开所在文件夹",
        "Open containing folder"
    ],
    [
        "源码",
        "Source"
    ],
    [
        "工具成功写入时的内容记录",
        "Content recorded when the tool successfully wrote the file"
    ],
    [
        "当前磁盘文件快照，点击刷新更新",
        "Current disk snapshot; refresh to update"
    ],
    [
        "当前文件",
        "Current file"
    ],
    [
        "写入记录 {0}",
        "Write record {0}"
    ],
    [
        "已复制全文",
        "Full text copied"
    ],
    [
        "其他操作更新了此书签，请重新读取后再修改；当前编辑已保留",
        "This bookmark was changed elsewhere. Reload before editing again; your edits are kept."
    ],
    [
        "对话或书签有更新，可刷新列表查看。",
        "Conversation or bookmarks changed. Refresh the list to view them."
    ],
    [
        "{0}。未自动重试；可重新读取记录核对。",
        "{0}. No automatic retry was made; reload the record to check."
    ],
    [
        "书签已保存",
        "Bookmark saved"
    ],
    [
        "书签已移除，原记录保留",
        "Bookmark removed. The original record is kept."
    ],
    [
        "正在保存书签…",
        "Saving bookmark…"
    ],
    [
        "书签名称最多 80 字",
        "Bookmark names must be within 80 characters"
    ],
    [
        "请输入书签名称；清除请使用“移除书签”",
        "Enter a bookmark name. Use Remove bookmark to clear it."
    ],
    [
        "书签保存在 Pi 原生会话中",
        "Bookmarks are saved in the native Pi session"
    ],
    [
        "已有标签较长；如需修改，请输入新的书签名",
        "The existing label is long. Enter a new name to change it."
    ],
    [
        "首条回复保存后可添加书签",
        "You can add bookmarks after the first reply is saved"
    ],
    [
        "复制正文",
        "Copy text"
    ],
    [
        "复制本页",
        "Copy this page"
    ],
    [
        "含 {0} 张图片",
        "Contains {0} images"
    ],
    [
        " · 图片 {0} 张",
        " · {0} images"
    ],
    [
        "{0}–{1} / {2} 字符{3}",
        "{0}–{1} / {2} characters{3}"
    ],
    [
        "查看工具参数",
        "View tool parameters"
    ],
    [
        "只看回复正文",
        "Reply text only"
    ],
    [
        "无文字正文",
        "No text content"
    ],
    [
        "本条含 {0} 张图片，历史预览仅显示文字。",
        "This entry has {0} images. History preview shows text only."
    ],
    [
        "其他分支",
        "Other branch"
    ],
    [
        "正在读取历史正文…",
        "Loading historical text…"
    ],
    [
        "放弃尚未保存的书签名称修改？",
        "Discard unsaved bookmark name changes?"
    ],
    [
        "无可搜索正文",
        "No searchable text"
    ],
    [
        "图片附件 {0} 张",
        "{0} image attachments"
    ],
    [
        "含工具调用",
        "Contains tool calls"
    ],
    [
        "找到 {0} 条 · 显示 {1}–{2}",
        "{0} found · showing {1}–{2}"
    ],
    [
        "正在检索原生历史…",
        "Searching native history…"
    ],
    [
        "请先连接持久线程再查看历史",
        "Connect a persistent thread to view history"
    ],
    [
        "连接当前线程后可查看历史",
        "Connect this thread to view history"
    ],
    [
        "临时会话不提供持久历史和书签",
        "Temporary sessions have no persistent history or bookmarks"
    ],
    [
        "已复制当前预览正文",
        "Current preview text copied"
    ],
    [
        "公式未能渲染，保留 LaTeX 原文",
        "Formula rendering failed. Original LaTeX is preserved."
    ],
    [
        "图表未能显示，可查看或复制源码。",
        "The diagram could not be displayed. View or copy its source."
    ],
    [
        "Mermaid 图表（文字说明见下方源码）",
        "Mermaid diagram (text description in the source below)"
    ],
    [
        "请展开源码手动复制",
        "Expand the source and copy it manually"
    ],
    [
        "已复制",
        "Copied"
    ],
    [
        "复制源码",
        "Copy source"
    ],
    [
        "Mermaid 源码",
        "Mermaid source"
    ],
    [
        "正在绘制图表…",
        "Drawing diagram…"
    ],
    [
        "资源已更新，刷新清单查看当前加载情况。",
        "Resources updated. Refresh the list to see what is loaded."
    ],
    [
        "；未自动重试。",
        "; no automatic retry was made."
    ],
    [
        "正在重新加载资源…",
        "Reloading resources…"
    ],
    [
        "Pi 默认",
        "Pi default"
    ],
    [
        "自定义",
        "Custom"
    ],
    [
        "，含追加指令",
        ", with appended instructions"
    ],
    [
        "系统提示：{0}{1}。",
        "System prompt: {0}{1}."
    ],
    [
        "这里显示当前会话实际加载的来源。配置修改后可能需要重新加载；只注册 hooks 的扩展不在清单中。",
        "These are the sources actually loaded in this session. Configuration changes may require reloading. Extensions that only register hooks are not listed."
    ],
    [
        "清单说明",
        "About this list"
    ],
    [
        "没有此类资源",
        "No resources of this type"
    ],
    [
        "（未启用）",
        " (disabled)"
    ],
    [
        "工具",
        "Tools"
    ],
    [
        "命令与模板",
        "Commands and templates"
    ],
    [
        "项目指令",
        "Project instructions"
    ],
    [
        "未信任",
        "Untrusted"
    ],
    [
        "已信任",
        "Trusted"
    ],
    [
        "当前会话的项目资源：{0}",
        "Project resources in this session: {0}"
    ],
    [
        "正在读取当前会话的资源…",
        "Loading this session's resources…"
    ],
    [
        "重新加载已保存的资源配置",
        "Reload saved resource configuration"
    ],
    [
        "当前任务结束后可重新加载",
        "Reload after the current task finishes"
    ],
    [
        "重新读取",
        "Reload"
    ],
    [
        "；这里保存的选择暂不会改变该结果。",
        "; choices saved here do not currently change that result."
    ],
    [
        "拒绝",
        "Deny"
    ],
    [
        "允许",
        "Allow"
    ],
    [
        "运行环境已将信任固定为",
        "The runtime environment fixes trust to"
    ],
    [
        "恢复继承",
        "Restore inheritance"
    ],
    [
        "默认策略仅在没有其他适用决定时使用，已有项目或父目录决定仍有效。保存不会重启当前会话，项目信任不等同于工具权限隔离。",
        "The default policy applies only when no other decision matches. Existing project and parent-directory decisions still apply. Saving does not restart this session. Project trust is not tool isolation."
    ],
    [
        "设置全局默认策略",
        "Set global default policy"
    ],
    [
        "未知",
        "Unknown"
    ],
    [
        "全局默认策略：",
        "Global default policy:"
    ],
    [
        "默认不信任",
        "Untrusted by default"
    ],
    [
        "默认信任",
        "Trusted by default"
    ],
    [
        "询问（Web 未决项目暂不加载受信资源）",
        "Ask (pending web projects do not load trusted resources)"
    ],
    [
        "未单独设置，使用默认策略。",
        "No individual setting; using the default policy."
    ],
    [
        "信任决定来自：",
        "Trust decision source:"
    ],
    [
        "继承与生效范围",
        "Inheritance and scope"
    ],
    [
        "不信任",
        "Do not trust"
    ],
    [
        "信任此项目",
        "Trust this project"
    ],
    [
        "已保存，但状态读取失败。请重新读取核对。",
        "Saved, but status could not be read. Reload to verify."
    ],
    [
        "已保存，新运行实例生效。已有线程请在任务结束后 /quit，再重新打开。",
        "Saved for new runtimes. For existing threads, use /quit when idle, then reopen."
    ],
    [
        "正在保存…",
        "Saving…"
    ],
    [
        "信任项目 {0}？允许加载其中的扩展和资源。",
        "Trust project {0}? Its extensions and resources will be allowed to load."
    ],
    [
        "信任后，Pi 可以加载这个项目的设置、Skills 和扩展。扩展可执行代码，请只信任熟悉的来源。",
        "Trust lets Pi load this project's settings, Skills and extensions. Extensions can execute code; trust only familiar sources."
    ],
    [
        "以上为按配置推导的状态；当前运行实例的实际信任请在会话详情查看。",
        "This state is derived from configuration. See session details for the running instance's actual trust."
    ],
    [
        "正在读取项目信任…",
        "Loading project trust…"
    ],
    [
        "配置状态暂时无法核对：",
        "Cannot check configuration state right now:"
    ],
    [
        "已保存的配置与当前实例不同。重新打开运行实例后应用；仅刷新网页不会生效。",
        "Saved configuration differs from this instance. Reopen the runtime to apply it; refreshing the webpage alone is not enough."
    ],
    [
        "配置文件与本实例启动时一致。资源文件内容修改后，可重新加载资源。",
        "Configuration matches this instance's startup state. Reload resources after editing resource files."
    ],
    [
        "无法核对本实例的启动配置；可在空闲时重新打开实例后核对。",
        "Cannot verify this instance's startup configuration. Reopen it when idle to check."
    ],
    [
        "暂不处理",
        "Later"
    ],
    [
        "查看项目信任",
        "View project trust"
    ],
    [
        "此项目的 Skills、扩展与项目设置尚未获准加载。",
        "This project's Skills, extensions and settings are not yet allowed to load."
    ],
    [
        "已接受，正在重新打开；请等待连接恢复后核对配置。",
        "Accepted and reopening. Wait for reconnection, then check configuration."
    ],
    [
        "重新打开此线程的运行实例以应用已保存的配置？对话与当前草稿保留，延迟发送将暂停。",
        "Reopen this thread's runtime to apply saved configuration? The conversation and draft are kept; scheduled messages will be paused."
    ],
    [
        "重新打开运行实例",
        "Reopen runtime"
    ],
    [
        "核对配置",
        "Check configuration"
    ],
    [
        "当前后端尚未启用 Pi 配置",
        "Pi settings are unavailable on this backend"
    ],
    [
        "服务器没有可用的项目目录，请检查项目范围设置（PI_PROJECT_ROOTS）。",
        "No project directories are available on the server. Check PI_PROJECT_ROOTS."
    ],
    [
        "没有匹配资源",
        "No matching resources"
    ],
    [
        "显示更多（剩余 {0} 项）",
        "Show more ({0} remaining)"
    ],
    [
        "已保存，空闲时重新加载资源。",
        "Saved. Reload resources when idle."
    ],
    [
        "将 {0} 在{1}设为{2}？",
        "Set {0} to {2} in {1}?"
    ],
    [
        "保存",
        "Save"
    ],
    [
        " 开关",
        " toggle"
    ],
    [
        "停用",
        "Disable"
    ],
    [
        "启用",
        "Enable"
    ],
    [
        "继承 / 默认",
        "Inherit / default"
    ],
    [
        "配置停用",
        "Configured disabled"
    ],
    [
        "配置启用",
        "Configured enabled"
    ],
    [
        "筛选资源",
        "Filter resources"
    ],
    [
        "筛选资源名称或来源",
        "Filter resource names or sources"
    ],
    [
        "移除",
        "Remove"
    ],
    [
        "更新",
        "Update"
    ],
    [
        "尚未安装",
        "Not installed"
    ],
    [
        "已安装",
        "Installed"
    ],
    [
        "操作完成；空闲时重新加载资源。",
        "Operation completed. Reload resources when idle."
    ],
    [
        "{0} {1}（{2}）？包操作可能执行代码；失败后请核对配置，不自动重试。",
        "{0} {1} ({2})? Package operations may execute code. Check configuration after a failure; no automatic retry is made."
    ],
    [
        "安装",
        "Install"
    ],
    [
        "Package 来源",
        "Package source"
    ],
    [
        "npm:package@version 或 git:https://…",
        "npm:package@version or git:https://…"
    ],
    [
        "当前项目未信任，项目写入已禁用；可切换所有项目或管理信任。",
        "This project is untrusted, so project writes are disabled. Switch to all projects or manage trust."
    ],
    [
        "管理范围",
        "Management scope"
    ],
    [
        "终端专用 custom 界面、编辑器、快捷键和组件式 widget 不会自动转换为网页；启动阶段的阻塞交互在当前上游 RPC 中受限。请优先使用声明支持 RPC 的扩展。",
        "Terminal-only custom interfaces, editors, shortcuts and component widgets do not automatically become web UI. Blocking startup interactions are limited by upstream RPC. Prefer extensions that explicitly support RPC."
    ],
    [
        "工具、命令、基础确认／选择／输入／编辑窗口，以及文字状态可通过 Pi RPC 使用。安装成功仅代表配置完成，不代表已验证网页兼容。",
        "Tools, commands, basic confirmation/selection/input/editor dialogs and text status are available through Pi RPC. Installation means configuration succeeded, not that web compatibility was verified."
    ],
    [
        "扩展在网页中的兼容范围",
        "Extension compatibility on the web"
    ],
    [
        "管理资源配置；当前实际加载情况可在会话详情查看。安装或启用的扩展可执行代码，请先审查来源。",
        "Manage resource configuration. See session details for actually loaded resources. Installed or enabled extensions can execute code; review their sources first."
    ],
    [
        "Packages 与资源",
        "Packages and resources"
    ],
    [
        "暂时无法读取配置，请刷新核对。",
        "Cannot read configuration right now. Refresh to check."
    ],
    [
        "重试读取",
        "Retry loading"
    ],
    [
        "此范围没有发现 Skill。可以让 Agent 帮你安装或整理。",
        "No Skills found in this scope. You can ask the Agent to install or organize them."
    ],
    [
        "没有匹配的 Skill",
        "No matching Skills"
    ],
    [
        "已保存，但列表读取失败。请刷新核对，不要重复提交。",
        "Saved, but the list could not be read. Refresh to verify; do not submit again."
    ],
    [
        "已保存。重新加载资源或下次打开会话后生效。",
        "Saved. Applies after reloading resources or opening the next session."
    ],
    [
        "启用 {0}？Skill 的指令和脚本会影响 Agent 行为。",
        "Enable {0}? Skill instructions and scripts affect Agent behavior."
    ],
    [
        "全局资源 · 查看来源",
        "Global resource · view source"
    ],
    [
        "来自项目 · 查看来源",
        "Project resource · view source"
    ],
    [
        "已停用",
        "Disabled"
    ],
    [
        "已启用",
        "Enabled"
    ],
    [
        "当前项目未信任，暂不能修改此范围。",
        "This project is untrusted. This scope cannot be changed yet."
    ],
    [
        "停用会保留文件。选择会保存到所选范围，重新加载资源或下次打开会话后生效。",
        "Disabling keeps the files. Choices are saved in the selected scope and apply after reloading resources or opening the next session."
    ],
    [
        "刷新",
        "Refresh"
    ],
    [
        "搜索 Skill",
        "Search Skills"
    ],
    [
        "Skill 应用范围",
        "Skill scope"
    ],
    [
        "应用范围",
        "Scope"
    ],
    [
        "信任此项目后可保存项目配置。",
        "Trust this project to save project configuration."
    ],
    [
        "作为所有项目的默认配置",
        "Default configuration for all projects"
    ],
    [
        "尚未选择项目，可先管理全局配置；选择项目后可设置项目覆盖。",
        "No project selected. You can manage global settings now and project overrides after selecting a project."
    ],
    [
        "通常无需修改。需要时展开对应分类即可。",
        "Usually no changes are needed. Expand a category when necessary."
    ],
    [
        "Pi 配置",
        "Pi settings"
    ],
    [
        "正在读取配置…",
        "Loading configuration…"
    ],
    [
        "已保存，但配置读取失败。请刷新核对。",
        "Saved, but configuration could not be read. Refresh to verify."
    ],
    [
        "已保存，但配置读取失败。请点击刷新核对，勿重复提交。",
        "Saved, but configuration could not be read. Click Refresh to verify; do not submit again."
    ],
    [
        "没有需要保存的修改",
        "No changes to save"
    ],
    [
        "请先打开线程，再查看运行实例。",
        "Open a thread before inspecting its runtime."
    ],
    [
        "查看当前实例的生效状态",
        "View the current runtime's effective state"
    ],
    [
        "修改后保存，新运行实例生效；已有线程请在任务结束后 /quit，再重新打开。",
        "Save changes for new runtimes. For existing threads, use /quit after the task finishes, then reopen."
    ],
    [
        "保存修改",
        "Save changes"
    ],
    [
        "当前启用离线启动。",
        "Offline startup is enabled."
    ],
    [
        "Web 会话已关闭版本检查。",
        "Version checks are disabled for web sessions."
    ],
    [
        "使用全局默认策略。",
        "Using the global default policy."
    ],
    [
        "运行环境已固定信任决定。",
        "The runtime environment fixes the trust decision."
    ],
    [
        "当前项目按配置推导：{0}。{1} 当前运行实例的实际状态在会话详情查看，扩展也可能参与信任决定。",
        "Project state derived from configuration: {0}. {1} See session details for the actual running state; extensions may also participate in trust decisions."
    ],
    [
        "仅作用于没有其他适用决定的项目，已有项目或父目录的允许／拒绝仍有效。Web 的 RPC 不弹出启动询问：选择“询问”时，未决项目的受信资源暂不加载，可从设置或 /trust 授权。",
        "Applies only when no other trust decision matches. Existing project or parent-directory allow/deny decisions still apply. Web RPC does not prompt during startup. With Ask, pending projects do not load trusted resources; authorize them through Settings or /trust."
    ],
    [
        "读取当前实例实际启用的工具，不应用配置",
        "Read the tools actually enabled in the current runtime without applying configuration"
    ],
    [
        "打开会话后可查看",
        "Available after opening a session"
    ],
    [
        "请先打开会话，再查看当前实例的工具。",
        "Open a session to inspect the current runtime's tools."
    ],
    [
        "查看当前实例的工具",
        "View current runtime tools"
    ],
    [
        "只选择模型初始可用的内置工具。扩展和自定义工具仍可启用；这不是只读或安全模式，也不控制手动 ! Shell。当前实际工具可在会话详情 → 当前加载的资源中查看。",
        "Select only the built-in tools initially available to the model. Extensions and custom tools may still be enabled. This is not a read-only or safety mode and does not control manual ! Shell. See Session details → Loaded resources for actual tools."
    ],
    [
        "当前配置：{0} · {1}",
        "Current configuration: {0} · {1}"
    ],
    [
        "默认",
        "Default"
    ],
    [
        "未限定",
        "Unrestricted"
    ],
    [
        "开启",
        "On"
    ],
    [
        "未启用任何内置工具",
        "No built-in tools enabled"
    ],
    [
        "询问",
        "Ask"
    ],
    [
        "使用默认值",
        "Use default"
    ],
    [
        "每行一个模型名称或匹配模式",
        "One model name or matching pattern per line"
    ],
    [
        "继承全局",
        "Inherit global"
    ],
    [
        "自动选择",
        "Automatic"
    ],
    [
        "逐条投递",
        "Deliver one at a time"
    ],
    [
        "全部投递",
        "Deliver all"
    ],
    [
        "询问（Pi 默认）",
        "Ask (Pi default)"
    ],
    [
        "{0} 项自定义",
        "{0} custom settings"
    ],
    [
        "Pi 默认：{0}",
        "Pi default: {0}"
    ],
    [
        "移除项目覆盖，使用全局配置或 Pi 默认。",
        "Remove the project override and use global configuration or Pi defaults."
    ],
    [
        "未启用任何内置工具；扩展和自定义工具仍可启用。",
        "No built-in tools enabled; extensions and custom tools may still be enabled."
    ],
    [
        "已选择 {0} 个内置工具",
        "{0} built-in tools selected"
    ],
    [
        "（需 PowerShell）",
        " (requires PowerShell)"
    ],
    [
        "（当前版本不支持）",
        " (unsupported in this version)"
    ],
    [
        "内置工具",
        "Built-in tools"
    ],
    [
        "工具选择方式",
        "Tool selection"
    ],
    [
        "管理项目信任",
        "Manage project trust"
    ],
    [
        "项目已切换，请重新打开设置",
        "Project changed. Reopen settings."
    ],
    [
        "其他原生设置",
        "Other native settings"
    ],
    [
        "其他选项",
        "Other options"
    ],
    [
        "连接方式、失败重试与超时",
        "Connection method, retries and timeouts"
    ],
    [
        "连接与重试",
        "Connection and retries"
    ],
    [
        "自动缩放与图片输入",
        "Automatic resizing and image input"
    ],
    [
        "自动压缩与保留内容",
        "Auto-compaction and retained content"
    ],
    [
        "未决项目的全局默认策略",
        "Global default policy for pending projects"
    ],
    [
        "默认启用的内置工具与项目继承",
        "Default built-in tools and project inheritance"
    ],
    [
        "消息投递方式、常用模型范围",
        "Message delivery and preferred model scope"
    ],
    [
        "消息与模型",
        "Messages and models"
    ],
    [
        "所有项目",
        "All projects"
    ],
    [
        "请先登录 OhMyBuddy，再启用通知。",
        "Sign in to OhMyBuddy before enabling notifications."
    ],
    [
        "测试已提交给浏览器推送服务。实际显示还取决于系统通知权限、网络与勿扰模式。",
        "Test submitted to the browser's push service. Display also depends on system permissions, network and Do Not Disturb settings."
    ],
    [
        "请先启用本设备通知",
        "Enable notifications on this device first"
    ],
    [
        "正在启用通知…",
        "Enabling notifications…"
    ],
    [
        "通知操作失败，请刷新状态核对。",
        "Notification operation failed. Refresh status to verify."
    ],
    [
        "本设备尚未启用。点击启用后，浏览器会请求通知权限。",
        "Not enabled on this device. Click Enable to request notification permission."
    ],
    [
        "本设备已启用：回复完成、任务失败和等待确认时接收通知。",
        "Enabled on this device: receive notifications when replies finish, tasks fail or confirmation is needed."
    ],
    [
        "通知服务启动超时，请刷新状态后核对。",
        "Notification service startup timed out. Refresh status to check."
    ],
    [
        "此地址已有其他 Service Worker，无法启用通知。",
        "Another Service Worker is registered at this address. Notifications cannot be enabled."
    ],
    [
        "通知权限已被拒绝。请在浏览器／系统的网站通知设置中允许，再刷新状态。",
        "Notification permission denied. Allow notifications in browser/system settings, then refresh status."
    ],
    [
        "此浏览器不支持 Web Push，请使用支持通知的新版浏览器。",
        "This browser does not support Web Push. Use a recent browser with notification support."
    ],
    [
        "iPhone / iPad 需要 iOS 16.4 或更新版本：在 Safari 中将此 HTTPS 网站添加到主屏幕，再从主屏幕打开并启用通知。",
        "iPhone / iPad requires iOS 16.4 or later: add this HTTPS site to the Home Screen in Safari, then open it from there and enable notifications."
    ],
    [
        "当前地址是 HTTP，浏览器不允许系统通知。请使用可信 HTTPS 地址（服务器本机 localhost 除外）。",
        "This address uses HTTP, which prevents system notifications. Use trusted HTTPS (except localhost on the server)."
    ],
    [
        "通知请求失败",
        "Notification request failed"
    ],
    [
        "通知后端尚未启用，请等待服务空闲更新后刷新。",
        "The notification backend is not enabled yet. Refresh after the service is updated when idle."
    ],
    [
        "新的回复已完成，点击查看。",
        "A new reply is ready. Click to view it."
    ],
    [
        "这是一条页面提醒，无需推送服务。",
        "This is a page notification; no push service is needed."
    ],
    [
        "声音尚未解锁，请点击测试提醒。",
        "Sound is not unlocked yet. Click Test notification."
    ],
    [
        "{0} 项任务有新的提醒，请查看 OhMyBuddy。",
        "{0} tasks have new notifications. Check OhMyBuddy."
    ],
    [
        "任务未成功完成，请打开 OhMyBuddy 查看。",
        "A task did not finish successfully. Open OhMyBuddy to review it."
    ],
    [
        "任务正在等待你的确认。",
        "A task is waiting for your confirmation."
    ],
    [
        "请先开启页面通知或提示音。",
        "Enable page notifications or sound first."
    ],
    [
        "测试提醒已触发，请检查系统通知或声音。",
        "Test triggered. Check system notifications or sound."
    ],
    [
        "通知显示失败，请检查浏览器权限。",
        "Could not display the notification. Check browser permissions."
    ],
    [
        "通知服务启动超时",
        "Notification service startup timed out"
    ],
    [
        "当前地址已有其他应用的通知服务。",
        "Another application's notification service is registered at this address."
    ],
    [
        "此浏览器不支持页面系统通知。",
        "This browser does not support page system notifications."
    ],
    [
        "请先允许浏览器系统通知。",
        "Allow browser system notifications first."
    ],
    [
        "浏览器暂停了声音，请点击测试提醒后重试。",
        "The browser paused sound. Click Test notification and try again."
    ],
    [
        "声音尚未解锁，请再次点击测试提醒。",
        "Sound is not unlocked yet. Click Test notification again."
    ],
    [
        "提示音需要解锁，请点击测试提醒。",
        "Sound needs to be unlocked. Click Test notification."
    ],
    [
        "本机 localhost 可直接开启；站内未读提醒始终保留。",
        "You can enable this on localhost. In-app unread markers remain available."
    ],
    [
        "页面打开时接收系统提醒；无需连接推送服务。",
        "Receive system notifications while the page is open, without a push service."
    ],
    [
        "后台推送已启用，页面不重复发送系统提醒。",
        "Background push is enabled; the page will not send duplicate system notifications."
    ],
    [
        "系统通知权限已拒绝，请在浏览器网站设置中恢复。",
        "System notification permission was denied. Restore it in browser site settings."
    ],
    [
        "iPhone / iPad 的系统通知需从主屏幕应用启用；这里仍可使用提示音。",
        "iPhone / iPad system notifications must be enabled from the Home Screen app. Sound is still available here."
    ],
    [
        "当前为局域网 HTTP：可使用站内提醒和提示音。本机使用请打开 localhost 地址。",
        "This is a LAN HTTP address. In-app notifications and sound are available. For local use, open localhost."
    ],
    [
        " 提交结果可能不确定，请先核对语音历史；不会自动重试。",
        " The submission result may be uncertain. Check speech history first; no automatic retry is made."
    ],
    [
        "语音已就绪，可播放",
        "Audio is ready to play"
    ],
    [
        "未收到有效音频，请核对语音历史。",
        "No valid audio received. Check speech history."
    ],
    [
        "{0} · 正在生成，可继续对话。",
        "{0} · generating; you can keep chatting."
    ],
    [
        "语音模型已变化，请检查默认配置。",
        "The speech model changed. Check default configuration."
    ],
    [
        "正文 {0} 字符，超过当前模型 {1} 字符限额。请换用支持更长文本的默认模型，或到语音实验室编辑文本。",
        "This reply has {0} characters, exceeding the model's {1}-character limit. Choose a default model supporting longer text or edit it in the speech lab."
    ],
    [
        "这条回复没有可朗读的正文。",
        "This reply has no text to read aloud."
    ],
    [
        "默认语音服务尚未配置，请到朗读设置中选择可用模型。",
        "No default speech service is configured. Choose an available model in Read aloud settings."
    ],
    [
        "请先保存默认语音模型和参数，再点击回复喇叭。",
        "Save a default speech model and parameters before clicking a reply's speaker button."
    ],
    [
        "正在准备语音，可继续输入下一条指令。",
        "Preparing audio. You can keep typing your next instruction."
    ],
    [
        "此前的语音提交结果不确定。请先核对语音历史或服务方任务，确认仍要发起新的生成？",
        "The previous speech submission is uncertain. Check speech history or service tasks first. Start a new generation anyway?"
    ],
    [
        "音频无法加载，请核对语音历史；不会重新生成。",
        "Audio could not load. Check speech history; it will not be regenerated."
    ],
    [
        "朗读结束，可再次播放",
        "Playback finished. You can play it again."
    ],
    [
        "播放已暂停",
        "Playback paused"
    ],
    [
        "{0} · 正在播放",
        "{0} · playing"
    ],
    [
        "语音已就绪，浏览器限制了自动播放，请点播放器播放。",
        "Audio is ready, but the browser blocked autoplay. Press Play in the player."
    ],
    [
        "播放或暂停已生成语音",
        "Play or pause generated audio"
    ],
    [
        "语音生成中，可继续对话",
        "Generating audio; you can keep chatting"
    ],
    [
        "默认配置已保存，下一次点击回复喇叭即使用。",
        "Defaults saved. They apply the next time you click a reply's speaker button."
    ],
    [
        "选择语音模型",
        "Choose speech model"
    ],
    [
        "正在读取语音配置",
        "Loading speech configuration"
    ],
    [
        "后端未配置，请先接入服务。",
        "Backend not configured. Connect a service first."
    ],
    [
        "点击回复喇叭即使用这些参数生成并播放，音频保存到语音历史。",
        "Clicking a reply's speaker button generates and plays audio with these parameters. Audio is saved in speech history."
    ],
    [
        "请先选择语音模型，或接入自己的语音服务。",
        "Choose a speech model or connect your own speech service first."
    ],
    [
        "未收到有效响应。",
        "No valid response received."
    ],
    [
        "回复朗读尚未启用。",
        "Reply read aloud is not enabled yet."
    ],
    [
        "没有待执行或已取回的消息。",
        "No pending or retrieved messages."
    ],
    [
        "从取回列表移除这组文字？",
        "Remove this group of text from the retrieved list?"
    ],
    [
        "复制文字",
        "Copy text"
    ],
    [
        "已追加到草稿，请核对后发送",
        "Appended to draft. Review before sending."
    ],
    [
        "本页已追加到草稿",
        "Already appended to this page's draft"
    ],
    [
        "取回结果不确定，请先核对会话",
        "Retrieval result is uncertain. Check the session first."
    ],
    [
        "正在取回",
        "Retrieving"
    ],
    [
        "已从队列取回",
        "Retrieved from queue"
    ],
    [
        "全部取回文字",
        "All retrieved text"
    ],
    [
        "后续",
        "Follow-up"
    ],
    [
        "引导",
        "Steer"
    ],
    [
        "取回内容只在当前运行实例中保留，退出会话运行实例或服务重启后不恢复。",
        "Retrieved content is kept only in this runtime and is not restored after runtime exit or service restart."
    ],
    [
        "引导：本轮工具执行后补充。后续：当前任务全部完成后继续。取回仅包含文字；如原消息含图片，请重新添加图片。",
        "Steer: add input after tools in this turn. Follow-up: continue after the current task finishes. Retrieval includes text only; reattach any images from the original message."
    ],
    [
        "正在停止 / 取回 · ",
        "Stopping / retrieving · "
    ],
    [
        " · 已取回 {0} 组",
        " · {0} groups retrieved"
    ],
    [
        "{0}待执行 {1} 条{2} · 查看",
        "{0}{1} pending{2} · view"
    ],
    [
        "扩展状态",
        "Extension status"
    ],
    [
        "扩展状态（连接已断开）",
        "Extension status (disconnected)"
    ],
    [
        "运行队列与取回内容",
        "Runtime queue and retrieved content"
    ],
    [
        "{0} · {1} 条匹配",
        "{0} · {1} matches"
    ],
    [
        "没有匹配的对话",
        "No matching conversations"
    ],
    [
        " 个线程",
        " threads"
    ],
    [
        "找到 ",
        "Found "
    ],
    [
        " · 部分文件变化或达到扫描限额，可缩小项目范围重试",
        " · Some files changed or a scan limit was reached. Narrow the project scope and try again."
    ],
    [
        "正在搜索原生会话…",
        "Searching native sessions…"
    ],
    [
        "请输入至少 2 个字符",
        "Enter at least 2 characters"
    ],
    [
        "查找用户问题和 AI 回复，打开结果可查看完整内容。",
        "Search user questions and AI replies. Open a result to view full content."
    ],
    [
        "下一页",
        "Next"
    ],
    [
        "上一页",
        "Previous"
    ],
    [
        "搜索",
        "Search"
    ],
    [
        "所有可见项目",
        "All visible projects"
    ],
    [
        "搜索项目范围",
        "Project search scope"
    ],
    [
        "对话正文关键词",
        "Conversation keywords"
    ],
    [
        "搜索曾经讨论过的内容",
        "Search past discussions"
    ],
    [
        "查找对话",
        "Find conversation"
    ],
    [
        "跨线程搜索对话",
        "Search across threads"
    ],
    [
        "文件读取失败，请确认文件是 UTF-8 编码。",
        "Could not read the file. Check that it uses UTF-8 encoding."
    ],
    [
        "{0}。未自动重试；如遇断线或响应不明，请先刷新目标项目核对是否已导入。",
        "{0}. No automatic retry was made. If disconnected or uncertain, refresh the target project to check whether import succeeded."
    ],
    [
        "打开新线程",
        "Open new thread"
    ],
    [
        "新线程已保存。可以继续当前工作，或打开导入的线程。",
        "New thread saved. Continue your current work or open the imported thread."
    ],
    [
        "已导入到 {0}",
        "Imported into {0}"
    ],
    [
        "Pi 会话已导入为新线程",
        "Pi session imported as a new thread"
    ],
    [
        "会话已导入，线程列表暂未刷新，请稍后刷新列表",
        "Session imported, but the thread list has not refreshed. Refresh it later."
    ],
    [
        "正在导入…",
        "Importing…"
    ],
    [
        "正在读取并校验会话…",
        "Reading and validating session…"
    ],
    [
        "请选择不超过 16 MiB 的非空 .jsonl 文件。",
        "Choose a nonempty .jsonl file within 16 MiB."
    ],
    [
        "请选择目标项目和会话文件。",
        "Choose a target project and session file."
    ],
    [
        "导入为新线程",
        "Import as new thread"
    ],
    [
        "HTML 和其他 Agent 的会话格式暂不支持。消息中的旧路径保留原文，实际工作目录使用所选项目；项目文件、凭据和运行环境需要另行准备。",
        "HTML and other Agents' session formats are not supported. Old paths in messages are kept; the selected project becomes the working directory. Prepare project files, credentials and runtime environment separately."
    ],
    [
        "Pi 会话文件（最大 16 MiB）",
        "Pi session file (maximum 16 MiB)"
    ],
    [
        "选择允许范围内已存在的项目目录",
        "Choose an existing project directory within the allowed roots"
    ],
    [
        "项目绝对路径",
        "Absolute project path"
    ],
    [
        "其他项目路径…",
        "Other project path…"
    ],
    [
        "目标项目",
        "Target project"
    ],
    [
        "选择 Pi v2/v3 JSONL 文件，导入到目标项目下的独立新线程。已有线程保留；导入后不会自动发送消息或切换当前会话。",
        "Choose a Pi v2/v3 JSONL file to import as a separate new thread in the target project. Existing threads are kept. Import does not send a message or switch your current session."
    ],
    [
        "已发起下载，可在浏览器下载列表中查看。",
        "Download started. Check your browser's downloads."
    ],
    [
        "导出失败",
        "Export failed"
    ],
    [
        "正在准备下载…",
        "Preparing download…"
    ],
    [
        "下载记录",
        "Download records"
    ],
    [
        "会话空闲时可导出，最大 64 MiB。记录可能包含路径、代码和对话中出现的私密内容，分享前请检查。项目文件和运行环境不随记录打包。",
        "Export is available when the session is idle, up to 64 MiB. Records may contain paths, code and private conversation content; review before sharing. Project files and runtime environment are not included."
    ],
    [
        "仅导出当前活动分支，保留该分支上的消息、工具和摘要记录，供 Pi 导入继续。其他分支不包含在内，这不是完整会话树备份。",
        "Exports only the active branch, including its messages, tools and summaries, for import into Pi. Other branches are excluded. This is not a full session-tree backup."
    ],
    [
        "包含会话树中已保存的历史分支、压缩前记录、思考与工具内容，以及原生导出携带的系统提示和工具定义。可离线打开；范围不限于网页当前显示的正文。",
        "Includes saved historical branches, pre-compaction records, thinking and tool content, plus system prompts and tool definitions carried by the native export. Opens offline and includes more than the web page's current reading view."
    ],
    [
        "Pi JSONL · 当前分支，可导入继续",
        "Pi JSONL · active branch, resumable on import"
    ],
    [
        "HTML · 独立阅读",
        "HTML · standalone reading"
    ],
    [
        "会话文件操作仍在进行，请稍后再试",
        "A session file operation is still running. Try again later."
    ],
    [
        "{0}；请等待导航最终状态",
        "{0}; wait for the final navigation state"
    ],
    [
        "{0}；请核对当前位置，未自动重试",
        "{0}; check the current position. No automatic retry was made."
    ],
    [
        "已切换，请核对后继续",
        "Position changed. Check before continuing."
    ],
    [
        "已切换；原草稿保留，可按需追加原问题",
        "Position changed. Your draft is kept; append the original question if needed."
    ],
    [
        "导航已取消",
        "Navigation cancelled"
    ],
    [
        "从这条记录之后继续对话？",
        "Continue the conversation after this record?"
    ],
    [
        "回到这个问题之前，准备修改后继续？",
        "Go back before this question to edit and continue?"
    ],
    [
        "\n将调用模型生成离开分支的摘要。",
        "\nThe model will be called to summarize the branch you are leaving."
    ],
    [
        "{0}\n原分支会保留，项目文件保持当前版本。{1}",
        "{0}\nThe original branch is kept; project files stay at their current versions.{1}"
    ],
    [
        "导航结果不确定，请重新连接并核对当前位置；未自动重试。",
        "Navigation result is uncertain. Reconnect and check the current position; no automatic retry was made."
    ],
    [
        "导航未完成，请重新预览目标并核对当前位置。",
        "Navigation did not finish. Preview the target again and check the current position."
    ],
    [
        "导航已取消。",
        "Navigation cancelled."
    ],
    [
        "已切换对话位置，可在主输入框继续。",
        "Conversation position changed. Continue in the main composer."
    ],
    [
        "正在取消，请等待结果…",
        "Cancelling. Please wait…"
    ],
    [
        "摘要服务正在重试…",
        "Summary service is retrying…"
    ],
    [
        "正在生成离开分支的摘要…",
        "Summarizing the branch being left…"
    ],
    [
        "正在切换对话位置…",
        "Navigating the conversation…"
    ],
    [
        "正在核对导航位置…",
        "Checking navigation position…"
    ],
    [
        "对话起点",
        "Conversation start"
    ],
    [
        "接在：{0}",
        "Follows: {0}"
    ],
    [
        "后续已收起",
        "Later entries collapsed"
    ],
    [
        "{0} 条后续路线",
        "{0} continuation paths"
    ],
    [
        "当前位置",
        "Current position"
    ],
    [
        "收起后续对话",
        "Collapse later conversation"
    ],
    [
        "展开后续对话",
        "Expand later conversation"
    ],
    [
        "还没有可查看的对话记录",
        "No conversation records to view yet"
    ],
    [
        "当前在第一条问题之前 · ",
        "Currently before the first question · "
    ],
    [
        "{0}{1}–{2} / {3} 个对话节点",
        "{0}{1}–{2} / {3} conversation nodes"
    ],
    [
        "正在读取会话树…",
        "Loading session tree…"
    ],
    [
        "当前实例尚未启用会话树，请连接持久线程",
        "Session tree is unavailable in this instance. Connect a persistent thread."
    ],
    [
        "切换对话位置，不自动发送消息",
        "Change conversation position without sending a message"
    ],
    [
        "等待当前任务结束后可继续",
        "Continue after the current task finishes"
    ],
    [
        "从这里继续",
        "Continue from here"
    ],
    [
        "回到此问题前，修改后继续",
        "Go back before this question to edit and continue"
    ],
    [
        "当前已在这里继续",
        "Already continuing here"
    ],
    [
        "重新核对继续位置",
        "Recheck continuation position"
    ],
    [
        "回复",
        "Reply"
    ],
    [
        "摘要",
        "Summary"
    ],
    [
        "上下文压缩",
        "Context compaction"
    ],
    [
        "工具记录",
        "Tool records"
    ],
    [
        "用户问题",
        "User question"
    ],
    [
        "回复中",
        "Replying"
    ],
    [
        "最终回复",
        "Final reply"
    ],
    [
        "过程回复",
        "Progress reply"
    ],
    [
        "请求超时，结果不确定，请先查看会话或待发送列表再操作",
        "Request timed out; the result is uncertain. Check the session or pending list before proceeding."
    ],
    [
        "延迟消息已更新",
        "Scheduled message updated"
    ],
    [
        "已创建新线程",
        "New thread created"
    ],
    [
        "已恢复历史版本",
        "Historical version restored"
    ],
    [
        "已回退并提交新问题",
        "Rewound and submitted the new question"
    ],
    [
        "当前模型不支持图片输入",
        "The current model does not accept images"
    ],
    [
        "此操作仅支持普通消息，不支持斜杠命令",
        "This action supports regular messages only, not slash commands"
    ],
    [
        "图片消息",
        "Image message"
    ],
    [
        "已检查会话，确认没有重复消息",
        "I checked the session and confirmed there is no duplicate message"
    ],
    [
        "确认取消",
        "Confirm cancellation"
    ],
    [
        "确认发送",
        "Confirm send"
    ],
    [
        "取消延迟消息",
        "Cancel scheduled message"
    ],
    [
        "立即发送",
        "Send now"
    ],
    [
        "恢复",
        "Resume"
    ],
    [
        "恢复历史版本",
        "Restore historical version"
    ],
    [
        "暂无记录",
        "No records yet"
    ],
    [
        "{0} 张图片",
        "{0} images"
    ],
    [
        " · {0} 张图片",
        " · {0} images"
    ],
    [
        "取消发送",
        "Cancel sending"
    ],
    [
        "暂停发送",
        "Pause sending"
    ],
    [
        "修改消息和时间",
        "Edit message and time"
    ],
    [
        "恢复此版本",
        "Restore this version"
    ],
    [
        "编辑并重试",
        "Edit and retry"
    ],
    [
        "从此处分叉",
        "Fork from here"
    ],
    [
        "历史版本",
        "Historical versions"
    ],
    [
        "历史问题",
        "Past questions"
    ],
    [
        "新线程与原线程共享项目文件，不复制目录。",
        "The new thread shares project files with the original. The directory is not copied."
    ],
    [
        "创建线程",
        "Create thread"
    ],
    [
        "请等待会话空闲后操作",
        "Wait until the session is idle"
    ],
    [
        "创建分叉",
        "Create fork"
    ],
    [
        "回退并发送",
        "Rewind and send"
    ],
    [
        "预约发送",
        "Schedule send"
    ],
    [
        "保存并预约",
        "Save and schedule"
    ],
    [
        "延迟发送",
        "Schedule message"
    ],
    [
        "修改延迟消息",
        "Edit scheduled message"
    ],
    [
        "消息状态已变化，请刷新",
        "Message state changed. Refresh."
    ],
    [
        "附件 {0}",
        "Attachment {0}"
    ],
    [
        "移除附件 {0}",
        "Remove attachment {0}"
    ],
    [
        "发送时间",
        "Send time"
    ],
    [
        "延迟",
        "Delay"
    ],
    [
        "指定时间",
        "Specific time"
    ],
    [
        "分钟后",
        "Minutes from now"
    ],
    [
        "日期与时间",
        "Date and time"
    ],
    [
        "消息",
        "Message"
    ],
    [
        "添加附件",
        "Add attachments"
    ],
    [
        "只改变会话上下文，不撤销项目文件或外部操作。",
        "Changes session context only; does not undo project files or external actions."
    ],
    [
        "会话已切换，请重新打开操作面板",
        "Session changed. Reopen the action panel."
    ],
    [
        "确认",
        "Confirm"
    ],
    [
        "请先打开持久会话",
        "Open a persistent session first"
    ],
    [
        "从此回复后分叉",
        "Fork after this reply"
    ],
    [
        "无法定位这条回复，请刷新后重试",
        "Could not locate this reply. Refresh and try again."
    ],
    [
        "已取消",
        "Cancelled"
    ],
    [
        "已投递",
        "Delivered"
    ],
    [
        "投递中",
        "Delivering"
    ],
    [
        "投递结果待确认",
        "Delivery needs confirmation"
    ],
    [
        "投递失败",
        "Delivery failed"
    ],
    [
        "已过期，待确认",
        "Expired; needs confirmation"
    ],
    [
        "已暂停",
        "Paused"
    ],
    [
        "等待会话空闲",
        "Waiting for session to be idle"
    ],
    [
        "等待发送",
        "Waiting to send"
    ],
    [
        "原生完整输出路径：{0}",
        "Native full-output path: {0}"
    ],
    [
        "无输出",
        "No output"
    ],
    [
        "可加入模型上下文",
        "Available to model context"
    ],
    [
        "不加入模型上下文 · 原生记录保留",
        "Excluded from model context · native record kept"
    ],
    [
        " · 原生输出已截断",
        " · native output truncated"
    ],
    [
        "手动 Shell",
        "Manual Shell"
    ],
    [
        "{0}；请核对设置，未自动重试",
        "{0}; check settings. No automatic retry was made."
    ],
    [
        "当前运行实例已更新，并交由 Pi 保存全局默认",
        "Current runtime updated; Pi will save the global default"
    ],
    [
        "正在保存投递设置…",
        "Saving delivery settings…"
    ],
    [
        "{0}；请核对命令状态，未自动重试",
        "{0}; check command state. No automatic retry was made."
    ],
    [
        "等待输出…",
        "Waiting for output…"
    ],
    [
        "原生结果已截断",
        "Native result truncated"
    ],
    [
        "显示最近部分输出",
        "Showing the most recent output"
    ],
    [
        "完成后供后续提问使用",
        "Available for later questions when finished"
    ],
    [
        "不加入模型上下文",
        "Excluded from model context"
    ],
    [
        " · {0} 秒",
        " · {0} seconds"
    ],
    [
        "停止命令",
        "Stop command"
    ],
    [
        "手动执行 Shell",
        "Run manual Shell"
    ],
    [
        "{0} 条 Shell 记录可供下次提问使用，不会自动发起回答",
        "{0} Shell records available for the next question; no reply starts automatically"
    ],
    [
        "当前后端尚未启用 Shell",
        "Shell is unavailable on this backend"
    ],
    [
        "输出加入模型上下文，不自动发起回答",
        "Output enters model context without starting a reply"
    ],
    [
        "输出不加入模型上下文，仍保留原生记录",
        "Output is excluded from model context; native records are kept"
    ],
    [
        "{0} · {1} · 默认在服务器当前项目执行",
        "{0} · {1} · runs in the server's current project by default"
    ],
    [
        "未执行",
        "Not run"
    ],
    [
        "结果不确定",
        "Result uncertain"
    ],
    [
        "正在停止",
        "Stopping"
    ],
    [
        "正在准备",
        "Preparing"
    ],
    [
        "主连接已断开，侧聊已结束；记录仍可复制",
        "Main connection lost; side chat ended. Records can still be copied."
    ],
    [
        "本页最多保留 3 段侧聊，请回到原线程结束一段后再开始；已有侧聊不会被清除",
        "This page keeps up to 3 side chats. Return to an existing thread and end one first; existing chats are kept."
    ],
    [
        "请先返回这段侧聊所属的线程",
        "Return to the thread owning this side chat first"
    ],
    [
        "侧聊属于其他线程，请先返回原线程",
        "This side chat belongs to another thread. Return to that thread first."
    ],
    [
        "侧聊上下文 {0} / {1}{2}",
        "Side chat context {0} / {1}{2}"
    ],
    [
        "暂无侧聊消息",
        "No side chat messages yet"
    ],
    [
        "放入主输入框",
        "Put in main composer"
    ],
    [
        "复制侧聊回复",
        "Copy side chat reply"
    ],
    [
        "思考中",
        "Thinking"
    ],
    [
        "Pi · 侧聊",
        "Pi · side chat"
    ],
    [
        "侧聊摘要",
        "Side chat summary"
    ],
    [
        "侧聊 runtime 已停止",
        "Side chat runtime stopped"
    ],
    [
        "侧聊重试中 · {0}",
        "Side chat retrying · {0}"
    ],
    [
        "侧聊上下文已更新",
        "Side chat context updated"
    ],
    [
        "侧聊上下文压缩中",
        "Compacting side chat context"
    ],
    [
        "侧聊已完成",
        "Side chat completed"
    ],
    [
        "侧聊回复失败",
        "Side chat reply failed"
    ],
    [
        "侧聊回复已停止",
        "Side chat reply stopped"
    ],
    [
        "侧聊回复中",
        "Side chat replying"
    ],
    [
        "侧聊请求失败",
        "Side chat request failed"
    ],
    [
        "正在提交侧聊问题",
        "Submitting side chat question"
    ],
    [
        "上次发送结果不确定，请先核对侧聊记录。确认仍要发送？",
        "The previous send result is uncertain. Check side chat records first. Send anyway?"
    ],
    [
        "主会话已切换，请开始新的侧聊",
        "Main session changed. Start a new side chat."
    ],
    [
        "侧聊不执行斜杠命令，请用普通文字提问",
        "Side chat does not run slash commands. Ask in plain text."
    ],
    [
        "侧聊已结束",
        "Side chat ended"
    ],
    [
        "临时侧聊",
        "Temporary side chat"
    ],
    [
        "尚未引用上下文",
        "No context referenced yet"
    ],
    [
        "结束并清空这段临时侧聊？主会话不受影响。",
        "End and clear this temporary side chat? The main session is unaffected."
    ],
    [
        "侧聊请求超时，结果不确定",
        "Side chat request timed out; result uncertain"
    ],
    [
        "侧聊未连接",
        "Side chat is not connected"
    ],
    [
        "未复制 {0} 块思考及签名。",
        "{0} thinking/signature blocks were not copied."
    ],
    [
        "含 {0} 张图片。",
        "Contains {0} images."
    ],
    [
        "当前模型不支持图像，{0} 张图片仅保留占位说明。",
        "This model does not accept images; {0} images are represented by placeholders."
    ],
    [
        "历史工具作为只读记录，侧聊无执行工具。{0}{1}",
        "Historical tools are read-only records. Side chat has no execution tools. {0}{1}"
    ],
    [
        "主会话",
        "Main session"
    ],
    [
        " · {0} 条正文未引用",
        " · {0} text messages not referenced"
    ],
    [
        "{0} · 约 {1} tokens{2} · {3}",
        "{0} · approximately {1} tokens{2} · {3}"
    ],
    [
        "无主会话背景",
        "No main-session context"
    ],
    [
        "仅所选文本",
        "Selected text only"
    ],
    [
        "不含图片、思考与工具输出",
        "Excludes images, thinking and tool output"
    ],
    [
        " · 主会话指令",
        " · main-session instructions"
    ],
    [
        "{0} 次工具调用 · {1} 条结果 · {2} 份摘要{3} · 创建时冻结",
        "{0} tool calls · {1} results · {2} summaries{3} · frozen at creation"
    ],
    [
        " + 摘要",
        " + summary"
    ],
    [
        "{0} 条正文{1}",
        "{0} text messages{1}"
    ],
    [
        "空白背景",
        "Blank context"
    ],
    [
        "所选文本",
        "Selected text"
    ],
    [
        "主上下文 · {0} 条",
        "Main context · {0} messages"
    ],
    [
        "侧聊连接失败",
        "Side chat connection failed"
    ],
    [
        "连接已断开，临时侧聊已结束",
        "Disconnected; temporary side chat ended"
    ],
    [
        "侧聊连接已断开",
        "Side chat disconnected"
    ],
    [
        "侧聊已就绪",
        "Side chat ready"
    ],
    [
        "侧聊",
        "Side chat"
    ],
    [
        "侧聊连接超时",
        "Side chat connection timed out"
    ],
    [
        "正在启动无工具侧聊",
        "Starting side chat without tools"
    ],
    [
        "正在准备只读引用",
        "Preparing read-only reference"
    ],
    [
        "重新引用会开始新的临时侧聊，已有侧聊记录将清空。继续？",
        "Refreshing the reference starts a new temporary side chat and clears the existing side chat. Continue?"
    ],
    [
        "侧聊已有未发送草稿，请先处理该草稿",
        "The side chat has an unsent draft. Handle it first."
    ],
    [
        "请先连接主会话",
        "Connect the main session first"
    ],
    [
        "当前后端尚未启用侧聊",
        "Side chat is unavailable on this backend"
    ],
    [
        "主连接已变化，临时侧聊已结束",
        "Main connection changed; temporary side chat ended"
    ],
    [
        "主会话空闲",
        "Main session idle"
    ],
    [
        "主会话处理中",
        "Main session working"
    ],
    [
        "主会话等待确认",
        "Main session awaiting confirmation"
    ],
    [
        "主会话未连接",
        "Main session disconnected"
    ],
    [
        "主会话已切换，请复制文本后自行选择目标会话",
        "Main session changed. Copy the text and choose the target session yourself."
    ],
    [
        "返回",
        "Back"
    ],
    [
        "项目与线程操作",
        "Project and thread actions"
    ],
    [
        "原始修改参数",
        "Original edit parameters"
    ],
    [
        "修改差异，可滚动",
        "Edit diff, scrollable"
    ],
    [
        "已复制 patch",
        "Patch copied"
    ],
    [
        "复制 patch",
        "Copy patch"
    ],
    [
        "原始差异 · 行数未统计",
        "Raw diff · line counts unavailable"
    ],
    [
        "文件修改",
        "File changes"
    ],
    [
        "代码修改",
        "Code changes"
    ],
    [
        "{0} 工具失败",
        "{0} tools failed",
        "{0} tool failed"
    ],
    [
        "{0} 执行中",
        "{0} running"
    ],
    [
        "{0} 段思考",
        "{0} thinking blocks",
        "{0} thinking block"
    ],
    [
        "{0} 次工具调用",
        "{0} tool calls",
        "{0} tool call"
    ],
    [
        "执行记录",
        "Execution records"
    ],
    [
        " · 原始差异",
        " · raw diff"
    ],
    [
        "第 {0} 次编辑{1}",
        "Edit {0}{1}"
    ],
    [
        "暂无文件记录。成功编辑、写入的文件会在本轮结束后显示；也可点击回复中的文件链接。",
        "No file records yet. Successfully edited or written files appear after the turn finishes. You can also click file links in replies."
    ],
    [
        "点击回复下方的文件查看记录，或重新点击“文件”查看最近一轮。",
        "Click files below a reply to view records, or click Files again to see the latest turn."
    ],
    [
        "切换文件 · {0}",
        "Switch file · {0}"
    ],
    [
        "▴ 收起文件",
        "▴ Collapse files"
    ],
    [
        "其余 {0} 个文件",
        "{0} more files"
    ],
    [
        "成功编辑 / 写入 · 编辑行数为累计",
        "Successful edits / writes · edited lines are cumulative"
    ],
    [
        "本轮文件 · {0} 个文件",
        "Files this turn · {0} files"
    ],
    [
        "本轮文件",
        "Files this turn"
    ],
    [
        "查看 {0} 的文件记录",
        "View file records for {0}"
    ],
    [
        "编辑行数为累计；写入可能是新建，也可能覆盖已有文件",
        "Edited lines are cumulative; writes may create files or overwrite existing ones"
    ],
    [
        "{0}写入 {1} 次",
        "{0}{1} writes"
    ],
    [
        "行数未知",
        "Line counts unknown"
    ],
    [
        "{0} 次 · ",
        "{0} times · "
    ],
    [
        "附件问题",
        "Attachment question"
    ],
    [
        "会话 / 项目",
        "Session / project"
    ],
    [
        "去重后的会话归属",
        "Session ownership after deduplication"
    ],
    [
        "会话明细（{0}）",
        "Session details ({0})"
    ],
    [
        "按项目",
        "By project"
    ],
    [
        "模型",
        "Model"
    ],
    [
        "按模型",
        "By model"
    ],
    [
        "供应商",
        "Provider"
    ],
    [
        "按供应商",
        "By provider"
    ],
    [
        "估算 USD",
        "Estimated USD"
    ],
    [
        "缓存读 / 写",
        "Cache read / write"
    ],
    [
        "输入 / 输出",
        "Input / output"
    ],
    [
        "{0} · 输入 {1} · 输出 {2} · 缓存读取 {3} · 缓存写入 {4} · {5}",
        "{0} · input {1} · output {2} · cache read {3} · cache write {4} · {5}"
    ],
    [
        "点击或用键盘选择日期查看数值。",
        "Click or use the keyboard to select a date and inspect values."
    ],
    [
        "估算费用（USD）",
        "Estimated cost (USD)"
    ],
    [
        "缓存写入",
        "Cache write"
    ],
    [
        "缓存读取",
        "Cache read"
    ],
    [
        "输出 Token",
        "Output tokens"
    ],
    [
        "输入 Token",
        "Input tokens"
    ],
    [
        "总 Token",
        "Total tokens"
    ],
    [
        "每日趋势指标",
        "Daily trend metric"
    ],
    [
        "每日用量",
        "Daily usage"
    ],
    [
        "此时间范围内没有持久会话或侧聊用量记录。",
        "No persistent-session or side-chat usage records in this date range."
    ],
    [
        "已去重 {0} 条副本记录 · {1} 条用量记录 · {2} 条缺少价格／费用，{3} 条记录费用为零。",
        "{0} duplicate records removed · {1} usage records · {2} missing price/cost · {3} zero-cost records."
    ],
    [
        "输出",
        "Output"
    ],
    [
        "输入",
        "Input"
    ],
    [
        "；扫描达到限额",
        "; scan limit reached"
    ],
    [
        "统计不完整：跳过 {0} 个文件，{1} 条记录缺少有效日期，{2} 条记录缺少完整用量{3}。以下为已读取部分。",
        "Incomplete statistics: {0} files skipped, {1} records without valid dates, {2} records without complete usage{3}. Showing the portion read."
    ],
    [
        "{0} 至 {1} · {2} · 更新于 {3} · 已扫描 {4} 个会话文件",
        "{0} to {1} · {2} · updated at {3} · {4} session files scanned"
    ],
    [
        "显示更多（{0} / {1}）",
        "Show more ({0} / {1})"
    ],
    [
        "显示更多",
        "Show more"
    ],
    [
        "此时间范围没有记录。",
        "No records in this date range."
    ],
    [
        "统计失败：{0}。可点击刷新重试。",
        "Statistics failed: {0}. Click Refresh to retry."
    ],
    [
        "用量统计后端尚未启用，服务空闲更新后可使用。",
        "Usage statistics are unavailable on this backend. Available after an update when the service is idle."
    ],
    [
        "正在读取持久会话用量…",
        "Reading persistent-session usage…"
    ],
    [
        "请选择有效的起止日期，范围最多 366 天。",
        "Choose valid start and end dates, spanning at most 366 days."
    ],
    [
        "日期已修改，点击刷新统计。",
        "Dates changed. Click Refresh to update statistics."
    ],
    [
        "Skill command 设置已保存；重新打开 runtime 后生效",
        "Skill command setting saved. Applies after reopening the runtime."
    ],
    [
        "Skill 已移入回收站",
        "Skill moved to trash"
    ],
    [
        "删除用户 Skill “{0}”？",
        "Delete user Skill “{0}”?"
    ],
    [
        "没有发现 Skill",
        "No Skills found"
    ],
    [
        "仅手动",
        "Manual only"
    ],
    [
        "Package 配置已更新；重新打开 runtime 后生效",
        "Package configuration updated. Applies after reopening the runtime."
    ],
    [
        "{0} 完成",
        "{0} completed"
    ],
    [
        "更新中",
        "Updating"
    ],
    [
        "删除中",
        "Deleting"
    ],
    [
        "安装中",
        "Installing"
    ],
    [
        "安装并信任 Package “{0}”？Packages 可执行任意代码。",
        "Install and trust Package “{0}”? Packages can execute arbitrary code."
    ],
    [
        "删除 Package “{0}”？",
        "Delete Package “{0}”?"
    ],
    [
        "尚未安装 Pi Package",
        "No Pi Packages installed yet"
    ],
    [
        "已过滤",
        "Filtered"
    ],
    [
        "配置存在但未安装",
        "Configured but not installed"
    ],
    [
        "正在读取 Skills",
        "Loading Skills"
    ],
    [
        "正在解析 Packages",
        "Resolving Packages"
    ],
    [
        "模型目录已刷新",
        "Model catalog refreshed"
    ],
    [
        "目录已刷新，{0} 个 Provider 失败",
        "Catalog refreshed; {0} Providers failed"
    ],
    [
        "刷新中",
        "Refreshing"
    ],
    [
        "测试失败",
        "Test failed"
    ],
    [
        "(空回复)",
        "(empty reply)"
    ],
    [
        "连接成功 · {0}s",
        "Connected · {0}s"
    ],
    [
        "正在测试 {0}/{1}...",
        "Testing {0}/{1}..."
    ],
    [
        "测试中",
        "Testing"
    ],
    [
        "默认模型已更新；新 runtime 将使用此模型",
        "Default model updated. New runtimes will use it."
    ],
    [
        "模型已删除",
        "Model deleted"
    ],
    [
        "删除模型 “{0}/{1}”？",
        "Delete model “{0}/{1}”?"
    ],
    [
        "自定义模型已保存",
        "Custom model saved"
    ],
    [
        "默认使用 Model ID",
        "Defaults to Model ID"
    ],
    [
        "最大输出 Tokens",
        "Maximum output tokens"
    ],
    [
        "支持 reasoning",
        "Supports reasoning"
    ],
    [
        "支持图片输入",
        "Supports image input"
    ],
    [
        "取消",
        "Cancel"
    ],
    [
        "新增自定义模型",
        "Add custom model"
    ],
    [
        "编辑 {0}",
        "Edit {0}"
    ],
    [
        "请先创建自定义 Provider",
        "Create a custom Provider first"
    ],
    [
        "自定义 Provider 已删除",
        "Custom Provider deleted"
    ],
    [
        "删除自定义 Provider “{0}”及其 models.json 模型配置？",
        "Delete custom Provider “{0}” and its model configuration in models.json?"
    ],
    [
        "自定义 Provider 已保存；请设置 API Key 并重新打开 runtime",
        "Custom Provider saved. Set an API key and reopen the runtime."
    ],
    [
        "API 类型",
        "API type"
    ],
    [
        "自动添加 Authorization: Bearer",
        "Automatically add Authorization: Bearer"
    ],
    [
        "保存 Provider",
        "Save Provider"
    ],
    [
        "新增自定义 Provider",
        "Add custom Provider"
    ],
    [
        "凭据已移除",
        "Credentials removed"
    ],
    [
        "已移除存储凭据；Provider 仍由 {0} 配置",
        "Stored credentials removed; Provider is still configured through {0}"
    ],
    [
        "移除 Pi credential store 中这个 Provider 的凭据？环境变量或 models.json 中的配置不会被删除。",
        "Remove this Provider's credentials from the Pi credential store? Environment variables and models.json configuration will be kept."
    ],
    [
        "凭据由 Pi 保存，现有值不会回显。请在受信网络中配置。",
        "Pi saves credentials and never displays existing values. Configure them on a trusted network."
    ],
    [
        "设置 {0} API Key",
        "Set {0} API key"
    ],
    [
        "API Key 已保存到 Pi credential store；重新打开 runtime 后生效",
        "API key saved to the Pi credential store. Applies after reopening the runtime."
    ],
    [
        "Thinking 配置已保存；新 runtime 生效，运行中的会话保留当前状态",
        "Thinking configuration saved for new runtimes. Running sessions keep their current state."
    ],
    [
        "{0} 支持方式",
        "{0} support mode"
    ],
    [
        "使用 Pi 定义",
        "Use Pi definition"
    ],
    [
        "不支持",
        "Unsupported"
    ],
    [
        "自定义映射",
        "Custom mapping"
    ],
    [
        "供应商参数值",
        "Provider parameter value"
    ],
    [
        "{0} 参数值",
        "{0} parameter value"
    ],
    [
        "可用等级：{0}。默认值用于新的会话；恢复已有会话时保留其思考状态。",
        "Available levels: {0}. Defaults apply to new sessions; resumed sessions retain their thinking state."
    ],
    [
        "此模型默认思考等级",
        "Default thinking level for this model"
    ],
    [
        "跟随全局（{0}）",
        "Follow global ({0})"
    ],
    [
        "保存默认值",
        "Save default"
    ],
    [
        "高级：模型支持的等级与参数映射",
        "Advanced: supported thinking levels and parameter mapping"
    ],
    [
        "仅按实际服务能力修改。禁用的等级将从 Pi 选择器隐藏；映射值会传给供应商。保存能力后重新打开窗口选择默认值。",
        "Change only to match actual service capabilities. Disabled levels are hidden from Pi's picker; mapped values go to the provider. Reopen after saving capabilities to choose the default."
    ],
    [
        "恢复 Pi 原始能力",
        "Restore original Pi capabilities"
    ],
    [
        "保存能力",
        "Save capabilities"
    ],
    [
        "暂时无法读取登录状态：{0}",
        "Cannot read login status right now: {0}"
    ],
    [
        "{0}；请等待状态更新，或取消后核对凭据。不会自动重复提交。",
        "{0}; wait for a status update, or cancel and check credentials. Submissions are not repeated automatically."
    ],
    [
        "继续",
        "Continue"
    ],
    [
        "打开设备授权页面",
        "Open device authorization page"
    ],
    [
        "打开并填入设备码",
        "Open and fill in the device code"
    ],
    [
        "设备授权码：",
        "Device authorization code:"
    ],
    [
        "打开授权页面",
        "Open authorization page"
    ],
    [
        "登录未完成",
        "Login incomplete"
    ],
    [
        "登录已过期",
        "Login expired"
    ],
    [
        "登录已取消",
        "Login cancelled"
    ],
    [
        "凭据已保存，请刷新检查",
        "Credentials saved. Refresh to verify."
    ],
    [
        "连接成功，凭据已保存",
        "Connected; credentials saved"
    ],
    [
        "正在取消，请核对最终凭据状态",
        "Cancelling. Check the final credential state."
    ],
    [
        "请完成下面的授权步骤",
        "Complete the authorization steps below"
    ],
    [
        "正在启动…",
        "Starting…"
    ],
    [
        "{0}。若连接中断，未完成的登录最多保留 10 分钟后失效。",
        "{0}. If disconnected, an unfinished login expires within 10 minutes."
    ],
    [
        "在手机或其他电脑上授权时，localhost 回调可能无法打开；可将地址栏中的完整回调地址粘贴到下方 Pi 提供的输入框。",
        "When authorizing on a phone or another computer, localhost callbacks may not open. Paste the full callback URL from the address bar into the input Pi provides below."
    ],
    [
        "按 Pi 提供的步骤完成连接，凭据由 Pi 保存。关闭此窗口会取消尚未完成的登录。",
        "Follow Pi's steps to connect. Pi saves the credentials. Closing this dialog cancels an unfinished login."
    ],
    [
        "正在启动登录…",
        "Starting login…"
    ],
    [
        "取消 / 关闭",
        "Cancel / close"
    ],
    [
        "API Key 配置",
        "API key configuration"
    ],
    [
        "OAuth 登录",
        "OAuth login"
    ],
    [
        "模型分页",
        "Model pages"
    ],
    [
        "{0} / {1} 页 · {2} 项",
        "Page {0} / {1} · {2} items"
    ],
    [
        "此供应商暂无匹配模型。完成连接后可点击“刷新目录”。",
        "No matching models for this provider yet. Click Refresh catalog after connecting."
    ],
    [
        "文本",
        "Text"
    ],
    [
        "文本 + 图片",
        "Text + images"
    ],
    [
        "未认证",
        "Unauthenticated"
    ],
    [
        "可用",
        "Available"
    ],
    [
        "跟随全局",
        "Follow global"
    ],
    [
        "默认: {0}",
        "Default: {0}"
    ],
    [
        "设为默认",
        "Set as default"
    ],
    [
        "测试",
        "Test"
    ],
    [
        "已配置 · ",
        "Configured · "
    ],
    [
        "{0}{1} 个模型",
        "{0}{1} models"
    ],
    [
        "{0} 个 Provider · {1} 个模型",
        "{0} Providers · {1} models"
    ],
    [
        "没有匹配的供应商或模型；可以关闭“仅可用 / 仅已配置”筛选。",
        "No matching providers or models. Try turning off Available only / Configured only."
    ],
    [
        "模块 Agent 模型已更新",
        "Feature Agent model updated"
    ],
    [
        "没有可用的模块 Agent 模型",
        "No feature Agent model available"
    ],
    [
        "跟随 Pi 默认模型",
        "Follow Pi default model"
    ],
    [
        "全部 Provider",
        "All Providers"
    ],
    [
        "尚未连接",
        "Not connected yet"
    ],
    [
        "已配置",
        "Configured"
    ],
    [
        "Pi 内置",
        "Pi built-in"
    ],
    [
        "自定义配置",
        "Custom configuration"
    ],
    [
        "使用服务器环境认证",
        "Use server environment authentication"
    ],
    [
        "移除凭据",
        "Remove credentials"
    ],
    [
        "编辑供应商",
        "Edit provider"
    ],
    [
        "删除配置",
        "Delete configuration"
    ],
    [
        "未配置",
        "Not configured"
    ],
    [
        "临时 Key",
        "Temporary key"
    ],
    [
        "Provider 配置",
        "Provider configuration"
    ],
    [
        "环境变量",
        "Environment variable"
    ],
    [
        "正在读取模型目录",
        "Loading model catalog"
    ],
    [
        "正在读取 Provider",
        "Loading Providers"
    ],
    [
        "；请核对状态，未自动重试。",
        "; check status. No automatic retry was made."
    ],
    [
        "退出当前浏览器？持久任务继续运行；当前临时会话和侧聊将结束。",
        "Sign out of this browser? Persistent tasks keep running; this browser's temporary session and side chats will end."
    ],
    [
        "撤销所有浏览器登录？持久任务继续运行；临时会话和侧聊将结束。",
        "Revoke all browser logins? Persistent tasks keep running; temporary sessions and side chats will end."
    ],
    [
        "；未自动重试。若连接中断，请先刷新状态核对。",
        "; no automatic retry was made. If disconnected, refresh status first."
    ],
    [
        "已保存，访问验证已关闭。",
        "Saved. Access authentication is off."
    ],
    [
        "已保存，访问验证已开启。当前设备已登录。",
        "Saved. Access authentication is on, and this device is signed in."
    ],
    [
        "更换 Token 将使原 Token 和所有已登录设备失效，并断开原网页连接。持久任务继续运行，临时会话和侧聊将结束。确认更换？",
        "Changing the token invalidates the old token and all signed-in devices, disconnecting their pages. Persistent tasks keep running; temporary sessions and side chats end. Change it?"
    ],
    [
        "关闭访问验证后，能够连接此服务的客户端均可使用 OhMyBuddy。确认关闭？",
        "With access authentication off, any client able to connect can use OhMyBuddy. Turn it off?"
    ],
    [
        "登录 OhMyBuddy",
        "Sign in to OhMyBuddy"
    ],
    [
        "正在登录…",
        "Signing in…"
    ],
    [
        "显示 Token",
        "Show token"
    ],
    [
        "隐藏 Token",
        "Hide token"
    ],
    [
        "显示",
        "Show"
    ],
    [
        "隐藏",
        "Hide"
    ],
    [
        "由服务器 PI_WEB_TOKEN 强制启用；请在部署配置中修改。",
        "Enforced by the server's PI_WEB_TOKEN. Change it in deployment configuration."
    ],
    [
        "由 OhMyBuddy 管理，可随时修改。",
        "Managed by OhMyBuddy; you can change it anytime."
    ],
    [
        "无法连接 OhMyBuddy，请稍后重试",
        "Cannot connect to OhMyBuddy. Try again later."
    ],
    [
        "无法确认访问状态，请稍后重试",
        "Cannot verify access state. Try again later."
    ],
    [
        "访问请求失败（{0}）",
        "Access request failed ({0})"
    ],
    [
        "折叠导航",
        "Collapse navigation"
    ],
    [
        "展开导航",
        "Expand navigation"
    ],
    [
        "主导航",
        "Main navigation"
    ],
    [
        "多媒体实验室",
        "Media lab"
    ],
    [
        "选择主题",
        "Choose theme"
    ],
    [
        "主题",
        "Theme"
    ],
    [
        "主题颜色",
        "Theme colors"
    ],
    [
        "跟随系统",
        "Follow system"
    ],
    [
        "自动切换明暗",
        "Automatic light / dark"
    ],
    [
        "晴空",
        "Daylight"
    ],
    [
        "清爽明亮",
        "Fresh and bright"
    ],
    [
        "薄荷",
        "Mint"
    ],
    [
        "柔和自然",
        "Soft and natural"
    ],
    [
        "夜间",
        "Dark"
    ],
    [
        "低光环境",
        "Low-light environments"
    ],
    [
        "OhMyBuddy 设置",
        "OhMyBuddy settings"
    ],
    [
        "设置",
        "Settings"
    ],
    [
        "会话列表",
        "Session list"
    ],
    [
        "切换项目目录",
        "Switch project directory"
    ],
    [
        "思考",
        "Thinking"
    ],
    [
        "侧聊（BTW）",
        "Side chat (BTW)"
    ],
    [
        "会话详情",
        "Session details"
    ],
    [
        "项目与线程",
        "Projects and threads"
    ],
    [
        "临时会话（不保存）",
        "Temporary session (not saved)"
    ],
    [
        "新建会话",
        "New session"
    ],
    [
        "线程状态筛选",
        "Filter thread status"
    ],
    [
        "全部",
        "All"
    ],
    [
        "工作中",
        "Working"
    ],
    [
        "0 个项目",
        "0 projects"
    ],
    [
        "跨线程搜索对话正文",
        "Search conversation text across threads"
    ],
    [
        "刷新会话",
        "Refresh sessions"
    ],
    [
        "调整项目线程栏宽度",
        "Resize projects and threads pane"
    ],
    [
        "当前线程操作",
        "Current thread actions"
    ],
    [
        "消息视图",
        "Message view"
    ],
    [
        "默认正文视图：连续工具调用和思考合并折叠，点击执行记录可展开",
        "Default reading view: consecutive tools and thinking are grouped. Click execution records to expand."
    ],
    [
        "正文",
        "Reading"
    ],
    [
        "逐条显示工具调用和思考；切回正文可合并折叠",
        "Show tools and thinking individually; switch to Reading to group them"
    ],
    [
        "完整记录",
        "Full record"
    ],
    [
        "处理确认",
        "Review confirmations"
    ],
    [
        "会话消息",
        "Session messages"
    ],
    [
        "消息滚动位置",
        "Message scroll position"
    ],
    [
        "回到最新消息",
        "Jump to latest message"
    ],
    [
        "重新读取当前会话的模型目录",
        "Reload the current session's model catalog"
    ],
    [
        "刷新模型目录",
        "Refresh model catalog"
    ],
    [
        "选择模型",
        "Choose model"
    ],
    [
        "供应商与模型设置",
        "Providers and models settings"
    ],
    [
        "重新生成",
        "Generate again"
    ],
    [
        "朗读设置",
        "Read aloud settings"
    ],
    [
        "收起朗读播放器",
        "Collapse audio player"
    ],
    [
        "回复朗读播放器",
        "Reply audio player"
    ],
    [
        "添加附件、延迟发送或创建定时任务",
        "Add attachments, schedule a message or create a scheduled task"
    ],
    [
        "添加操作",
        "Add actions"
    ],
    [
        "从手机或电脑上传附件",
        "Upload attachments from your phone or computer"
    ],
    [
        "上传图片、文档、音视频或其他文件",
        "Upload images, documents, audio, video or other files"
    ],
    [
        "指定时间发送消息",
        "Send a message at a chosen time"
    ],
    [
        "发送消息给 Pi",
        "Message Pi"
    ],
    [
        "运行中消息投递方式",
        "Message delivery while running"
    ],
    [
        "停止",
        "Stop"
    ],
    [
        "最多 6 张图片，文本附件单个 1MB",
        "Up to 6 images; text attachments up to 1MB each"
    ],
    [
        "调整详情、侧聊和变更宽度",
        "Resize details, side chat and changes"
    ],
    [
        "拖动调整右栏宽度，双击恢复默认",
        "Drag to resize the right pane; double-click to reset"
    ],
    [
        "右侧面板",
        "Right pane"
    ],
    [
        "历史",
        "History"
    ],
    [
        "文件",
        "Files"
    ],
    [
        "关闭右侧面板",
        "Close right pane"
    ],
    [
        "上下文占用",
        "Context usage"
    ],
    [
        "压缩上下文",
        "Compact context"
    ],
    [
        "会话累计用量",
        "Cumulative session usage"
    ],
    [
        "费用",
        "Cost"
    ],
    [
        "运行设置",
        "Runtime settings"
    ],
    [
        "接近上下文上限时执行",
        "Run when nearing the context limit"
    ],
    [
        "自动重试",
        "Automatic retry"
    ],
    [
        "处理限流和临时错误",
        "Handle rate limits and temporary errors"
    ],
    [
        "引导消息投递",
        "Steering delivery"
    ],
    [
        "逐条",
        "One at a time"
    ],
    [
        "后续消息投递",
        "Follow-up delivery"
    ],
    [
        "每次取出一条或全部待发消息。修改立即作用于当前运行实例，并保存 Pi 全局默认；项目覆盖仍有效，其他已启动实例不自动改变。",
        "Take one or all pending messages at a time. Changes apply to the current runtime immediately and save Pi's global default. Project overrides still apply; other running instances are unchanged."
    ],
    [
        "会话信息",
        "Session information"
    ],
    [
        "名称",
        "Name"
    ],
    [
        "当前加载的资源",
        "Loaded resources"
    ],
    [
        "刷新清单",
        "Refresh list"
    ],
    [
        "重新加载资源",
        "Reload resources"
    ],
    [
        "历史查看方式",
        "History view"
    ],
    [
        "更多历史操作",
        "More history actions"
    ],
    [
        "优先查找问题、回复与摘要；工具参数和输出可切到“工具记录”。包含压缩前历史。",
        "Search questions, replies and summaries first. Choose Tool records for tool parameters and output. Includes history before compaction."
    ],
    [
        "关键词",
        "Keywords"
    ],
    [
        "查找决策、错误或文件名",
        "Find decisions, errors or filenames"
    ],
    [
        "范围",
        "Scope"
    ],
    [
        "当前分支",
        "Current branch"
    ],
    [
        "所有分支",
        "All branches"
    ],
    [
        "记录类型",
        "Record type"
    ],
    [
        "对话正文",
        "Conversation text"
    ],
    [
        "全部记录",
        "All records"
    ],
    [
        "助手回复",
        "Assistant replies"
    ],
    [
        "仅书签",
        "Bookmarks only"
    ],
    [
        "刷新记录",
        "Refresh records"
    ],
    [
        "书签有更新，可刷新列表查看。",
        "Bookmarks changed. Refresh the list to view them."
    ],
    [
        "历史搜索结果",
        "History search results"
    ],
    [
        "会话树操作",
        "Session tree actions"
    ],
    [
        "定位当前",
        "Locate current"
    ],
    [
        "刷新会话树",
        "Refresh session tree"
    ],
    [
        "点击预览，再选择从哪里继续。连线表示不同路线，工具记录已收起。",
        "Click to preview, then choose where to continue. Lines indicate different paths; tool records are collapsed."
    ],
    [
        "会话分支",
        "Session branches"
    ],
    [
        "← 返回列表",
        "← Back to list"
    ],
    [
        "上段正文",
        "Previous text segment"
    ],
    [
        "下段正文",
        "Next text segment"
    ],
    [
        "继续方式",
        "How to continue"
    ],
    [
        "只改变对话位置，文件仍是当前版本。同线程的其他页面也会同步，预约消息将暂停。",
        "Changes only the conversation position; files stay at their current versions. Other pages on the same thread synchronize too, and scheduled messages pause."
    ],
    [
        "携带离开分支的摘要（调用模型）",
        "Carry a summary of the branch being left (calls the model)"
    ],
    [
        "摘要重点（可选）",
        "Summary focus (optional)"
    ],
    [
        "例如：保留失败原因和已验证结论",
        "For example: preserve failure reasons and verified conclusions"
    ],
    [
        "书签与记录",
        "Bookmarks and records"
    ],
    [
        "书签名称",
        "Bookmark name"
    ],
    [
        "例如：已验证方案",
        "For example: verified solution"
    ],
    [
        "保存书签",
        "Save bookmark"
    ],
    [
        "移除书签",
        "Remove bookmark"
    ],
    [
        "重新读取记录",
        "Reload record"
    ],
    [
        "取消导航",
        "Cancel navigation"
    ],
    [
        "将原问题追加到输入框",
        "Append original question to composer"
    ],
    [
        "切换轮次与文件",
        "Switch turn and file"
    ],
    [
        "切换文件",
        "Switch file"
    ],
    [
        "问题轮次",
        "Question turn"
    ],
    [
        "选择编辑记录轮次",
        "Choose edit-record turn"
    ],
    [
        "本轮编辑文件",
        "Files edited this turn"
    ],
    [
        "文件查看方式",
        "File view"
    ],
    [
        "差异",
        "Diff"
    ],
    [
        "全文",
        "Full text"
    ],
    [
        "全文内容来源",
        "Full-text source"
    ],
    [
        "文件编辑差异",
        "File edit diffs"
    ],
    [
        "刷新当前文件",
        "Refresh current file"
    ],
    [
        "自动换行",
        "Word wrap"
    ],
    [
        "换行",
        "Wrap"
    ],
    [
        "复制全文",
        "Copy full text"
    ],
    [
        "文件信息",
        "File information"
    ],
    [
        "完整路径、内容来源与读取时间",
        "Full path, content source and read time"
    ],
    [
        "文件全文",
        "Full file text"
    ],
    [
        "返回主会话",
        "Back to main session"
    ],
    [
        "无工具",
        "No tools"
    ],
    [
        "结束并清空侧聊",
        "End and clear side chat"
    ],
    [
        "展开或收起引用与设置",
        "Expand or collapse reference and settings"
    ],
    [
        "侧聊模型",
        "Side chat model"
    ],
    [
        "侧聊引用范围",
        "Side chat reference scope"
    ],
    [
        "接着当前任务聊",
        "Continue discussing this task"
    ],
    [
        "近期 6 条正文（旧版）",
        "Recent 6 text messages (legacy)"
    ],
    [
        "近期 12 条正文（旧版）",
        "Recent 12 text messages (legacy)"
    ],
    [
        "单独问个问题",
        "Ask a separate question"
    ],
    [
        "重新引用并开始新侧聊",
        "Refresh reference and start new side chat"
    ],
    [
        "侧聊消息",
        "Side chat messages"
    ],
    [
        "侧聊滚动位置",
        "Side chat scroll position"
    ],
    [
        "回到最新侧聊",
        "Jump to latest side chat message"
    ],
    [
        "尚未开始",
        "Not started"
    ],
    [
        "问一个旁路问题",
        "Ask a side question"
    ],
    [
        "侧聊问题",
        "Side chat question"
    ],
    [
        "发送侧聊",
        "Send side chat"
    ],
    [
        "停止侧聊回复",
        "Stop side chat reply"
    ],
    [
        "生成参数",
        "Generation parameters"
    ],
    [
        "刷新模型与历史",
        "Refresh models and history"
    ],
    [
        "媒体模型",
        "Media models"
    ],
    [
        "模型参数要求",
        "Model parameter requirements"
    ],
    [
        "创作要求",
        "Creative instructions"
    ],
    [
        "描述想生成的内容，也可补充这次的参数要求",
        "Describe what you want to create and any parameter requirements"
    ],
    [
        "生成方案",
        "Create plan"
    ],
    [
        "首帧",
        "First frame"
    ],
    [
        "移除首帧",
        "Remove first frame"
    ],
    [
        "选择图片",
        "Choose image"
    ],
    [
        "从图库选择",
        "Choose from gallery"
    ],
    [
        "首帧预览",
        "First-frame preview"
    ],
    [
        "常用参数",
        "Common parameters"
    ],
    [
        "本地预设",
        "Local preset"
    ],
    [
        "导出参数清单",
        "Export parameter checklist"
    ],
    [
        "检查提交清单",
        "Review submission"
    ],
    [
        "调整媒体参数栏宽度",
        "Resize media parameters pane"
    ],
    [
        "生成结果与历史",
        "Generation results and history"
    ],
    [
        "生成记录",
        "Generation history"
    ],
    [
        "搜索记录",
        "Search records"
    ],
    [
        "搜索生成记录",
        "Search generation history"
    ],
    [
        "提交清单",
        "Submission checklist"
    ],
    [
        "关闭清单",
        "Close checklist"
    ],
    [
        "请求参数 JSON",
        "Request parameters JSON"
    ],
    [
        "检查修改",
        "Check changes"
    ],
    [
        "确认生成",
        "Confirm generation"
    ],
    [
        "返回服务列表",
        "Back to service list"
    ],
    [
        "关闭媒体服务",
        "Close media services"
    ],
    [
        "模型要求",
        "Model requirements"
    ],
    [
        "打开项目",
        "Open project"
    ],
    [
        "绝对路径",
        "Absolute path"
    ],
    [
        "输入服务器上的绝对路径",
        "Enter an absolute path on the server"
    ],
    [
        "打开",
        "Open"
    ],
    [
        "允许的项目根目录",
        "Allowed project roots"
    ],
    [
        "最近项目",
        "Recent projects"
    ],
    [
        "显示已移出",
        "Show removed projects"
    ],
    [
        "关闭设置",
        "Close settings"
    ],
    [
        "设置分类",
        "Settings categories"
    ],
    [
        "供应商与模型",
        "Providers and models"
    ],
    [
        "使用偏好",
        "Preferences"
    ],
    [
        "访问控制",
        "Access control"
    ],
    [
        "用量统计",
        "Usage statistics"
    ],
    [
        "展开供应商，连接 Pi 内置服务或自定义服务，并管理其模型。测试会发送少量付费请求。",
        "Expand a provider to connect a Pi built-in or custom service and manage its models. Tests send small billable requests."
    ],
    [
        "自定义 Provider",
        "Custom Provider"
    ],
    [
        "搜索 Provider",
        "Search Providers"
    ],
    [
        "仅已配置",
        "Configured only"
    ],
    [
        "刷新 Provider",
        "Refresh Providers"
    ],
    [
        "接入自己的图像、视频和语音服务，模型 ID 由你选择。",
        "Connect your own image, video and speech services and choose their model IDs."
    ],
    [
        "Seedance、自定义异步服务",
        "Seedance, custom asynchronous services"
    ],
    [
        "OpenAI 兼容、Qwen 原生",
        "OpenAI compatible, native Qwen"
    ],
    [
        "选择常用服务，填写地址、Key 和模型 ID。高级参数可按需展开，也可让 Agent 根据 API 文档填写接入草稿。",
        "Choose a service and enter its URL, key and model ID. Expand advanced parameters as needed, or ask the Agent to draft a connection from API documentation."
    ],
    [
        "同一服务的模型共用 Key。保存接入后，在实验室检查清单并确认生成；回复朗读默认模型在“使用偏好”中选择。",
        "Models on the same service share a key. After saving, review and confirm generation in the lab. Choose the default read-aloud model in Preferences."
    ],
    [
        "配置模块 Agent、回复朗读和系统通知；聊天默认模型和思考等级在供应商的模型列表中设置。",
        "Configure the feature Agent, read aloud and notifications. Set chat defaults and thinking levels in each provider's model list."
    ],
    [
        "自定义模型",
        "Custom model"
    ],
    [
        "刷新目录",
        "Refresh catalog"
    ],
    [
        "模块 Agent",
        "Feature Agent"
    ],
    [
        "为多媒体实验室的“生成方案”选择 AI 模型，将你的文字需求整理成图像、视频或语音的生成参数。保存后，下一次生成方案时生效。",
        "Choose the AI model for Create plan in the media lab. It turns your instructions into image, video or speech parameters. Changes apply to the next plan."
    ],
    [
        "读取当前模型",
        "Load current model"
    ],
    [
        "搜索模型或 Provider",
        "Search models or Providers"
    ],
    [
        "仅可用",
        "Available only"
    ],
    [
        "回复朗读（TTS）",
        "Read replies aloud (TTS)"
    ],
    [
        "选择默认语音模型、音色和专属参数；点击回复喇叭时使用。",
        "Choose a default speech model, voice and model-specific parameters for the reply speaker button."
    ],
    [
        "配置回复朗读",
        "Configure read aloud"
    ],
    [
        "通知与提醒",
        "Notifications"
    ],
    [
        "任务完成、失败或等待确认时提醒你",
        "Get notified when tasks finish, fail or need confirmation"
    ],
    [
        "当前浏览器",
        "This browser"
    ],
    [
        "页面系统通知",
        "Page system notifications"
    ],
    [
        "切到其他标签页或软件时，也能看到任务提醒",
        "See task notifications while using another tab or application"
    ],
    [
        "提示音",
        "Sound"
    ],
    [
        "适用于 localhost 和局域网 HTTP；页面需保持运行",
        "Works on localhost and LAN HTTP; the page must keep running"
    ],
    [
        "测试提醒",
        "Test notification"
    ],
    [
        "后台推送",
        "Background push"
    ],
    [
        "可选 · 关闭页面后仍可接收",
        "Optional · works after closing the page"
    ],
    [
        "展开后检查后台推送",
        "Expand to check background push"
    ],
    [
        "启用推送",
        "Enable push"
    ],
    [
        "关闭推送",
        "Disable push"
    ],
    [
        "测试推送",
        "Test push"
    ],
    [
        "刷新状态",
        "Refresh status"
    ],
    [
        "需要可信 HTTPS 或 localhost，以及浏览器推送服务联网。iPhone / iPad 需 iOS 16.4+，并添加到主屏幕。启用后页面不重复提醒。",
        "Requires trusted HTTPS or localhost and access to the browser's push service. iPhone / iPad requires iOS 16.4+ and a Home Screen installation. When enabled, page notifications are not duplicated."
    ],
    [
        "使用说明与支持范围",
        "Usage and support"
    ],
    [
        "本机使用请访问 http://localhost:端口。手机通过局域网 HTTP 访问时，只能使用站内提醒和页面提示音。页面休眠、锁屏、勿扰或省电模式可能阻止提醒；提示音在刷新后可能需要点击测试解锁。通知仅显示通用状态，不显示聊天正文。临时会话、侧聊和媒体生成暂不提醒。",
        "For local use, visit http://localhost:port. Phones on LAN HTTP support in-app notifications and page sounds only. Sleeping pages, lock screens, Do Not Disturb or power saving may prevent notifications. After refreshing, you may need to click Test to unlock sound. Notifications contain generic status only, without chat text. Temporary sessions, side chats and media generation are not notified yet."
    ],
    [
        "打开页签后读取模型",
        "Models load when this tab opens"
    ],
    [
        "管理这个 OhMyBuddy 的登录与 API 访问",
        "Manage OhMyBuddy sign-in and API access"
    ],
    [
        "启用访问验证",
        "Enable access authentication"
    ],
    [
        "正在读取设置",
        "Loading settings"
    ],
    [
        "关闭后，能够连接此服务的客户端均可使用 OhMyBuddy。请通过监听地址、防火墙或私有网络限制访问。开启后，网页登录一次即可访问，程序调用需携带 Token。",
        "When off, any client that can connect can use OhMyBuddy. Restrict access with the listen address, firewall or private network. When on, sign in once in the browser; API clients must provide a token."
    ],
    [
        "设置或更换 Token",
        "Set or replace token"
    ],
    [
        "自行设置（10–256 位英文、数字或符号）",
        "Choose your own (10–256 ASCII letters, digits or symbols)"
    ],
    [
        "自动生成随机 Token",
        "Generate random token"
    ],
    [
        "不回显已保存的 Token。更换后原 Token 与所有旧登录失效；持久任务继续运行，临时会话和侧聊将结束。",
        "Saved tokens are never displayed. Replacing one invalidates the old token and all old logins. Persistent tasks keep running; temporary sessions and side chats end."
    ],
    [
        "保存设置",
        "Save settings"
    ],
    [
        "退出当前登录",
        "Sign out"
    ],
    [
        "撤销所有登录",
        "Revoke all logins"
    ],
    [
        "新 Token 仅在这里展示一次，请保存",
        "Your new token is shown only here. Save it."
    ],
    [
        "新生成的 Token",
        "Newly generated token"
    ],
    [
        "离开此页面后不再展示；忘记时可设置新 Token。",
        "It will not be shown after you leave this page. Set a new token if you forget it."
    ],
    [
        "持久会话的 Token 用量与估算费用",
        "Token usage and estimated cost for persistent sessions"
    ],
    [
        "时间范围",
        "Date range"
    ],
    [
        "今天",
        "Today"
    ],
    [
        "最近 7 天",
        "Last 7 days"
    ],
    [
        "本月",
        "This month"
    ],
    [
        "开始日期",
        "Start date"
    ],
    [
        "结束日期",
        "End date"
    ],
    [
        "刷新统计",
        "Refresh statistics"
    ],
    [
        "统计范围与费用说明",
        "Statistics scope and costs"
    ],
    [
        "统计已入账的 Pi 持久会话，删除会话后仍保留用量。包含所有分支和有记录的工具／摘要用量；临时会话、侧聊、标题生成、媒体规划、模型测试及首次入账前已删除的记录不包含在内。",
        "Includes booked Pi persistent-session usage, retained after session deletion, across all branches and recorded tool/summary usage. Excludes temporary sessions, side chats, title generation, media planning, model tests and records deleted before their first import."
    ],
    [
        "原生复制、分叉和导入中保持 ID、时间与内容相同的记录只计一次，保留首次入账的会话归属。每日累计，支持按周和自然月查看；周从周一开始，各周期只包含所选日期范围。",
        "Native copies, forks and imports with identical record ID, time and content count once and keep their first booked session attribution. Daily totals can be viewed by week or calendar month. Weeks start on Monday; periods include only the selected date range."
    ],
    [
        "保留原始费用；零或缺失费用在模型 ID 精确匹配时按内置官方目录价补算，包含已知阶梯价。估算不是中转站账单，也不代表消费当日价格；无法确认的型号不猜价。缺少上报的用量仍标为未知。",
        "Original costs are retained. Zero or missing costs are estimated from the bundled official catalog on exact model ID matches, including known pricing tiers. These are not relay bills or historical-date prices. Unrecognized models are not guessed; missing usage remains unknown."
    ],
    [
        "安装包可能执行任意代码；只安装已审查并信任的来源。",
        "Packages may execute arbitrary code. Install only reviewed and trusted sources."
    ],
    [
        "刷新资源",
        "Refresh resources"
    ],
    [
        "npm:@scope/package@1.0.0 或 git:https://...",
        "npm:@scope/package@1.0.0 or git:https://..."
    ],
    [
        "打开页签后读取 Packages",
        "Packages load when this tab opens"
    ],
    [
        "按需要启用或停用。想增加能力或修改指令，可以直接告诉 Agent。",
        "Enable or disable as needed. Ask the Agent directly to add capabilities or change instructions."
    ],
    [
        "打开页签后读取 Skills",
        "Skills load when this tab opens"
    ],
    [
        "在输入框显示 /skill 命令",
        "Show /skill commands in the composer"
    ],
    [
        "命令显示不影响 Skill 的启用状态。",
        "Command visibility does not change whether a Skill is enabled."
    ],
    [
        "管理提示词模板",
        "Manage prompt templates"
    ],
    [
        "输入访问 Token，继续你的工作。",
        "Enter your access token to continue working."
    ],
    [
        "访问 Token",
        "Access token"
    ],
    [
        "输入或粘贴 Token",
        "Enter or paste token"
    ],
    [
        "记住此设备",
        "Remember this device"
    ],
    [
        "30 天",
        "30 days"
    ],
    [
        "找不到 Token？",
        "Cannot find your token?"
    ],
    [
        "使用部署此 OhMyBuddy 时设置的访问 Token。忘记时，可在服务器按部署文档重置；由他人部署时，请联系部署者获取。",
        "Use the access token set when OhMyBuddy was deployed. If forgotten, follow the deployment guide to reset it on the server. If someone else deployed it, ask them for the token."
    ],
    [
        "Provider 文档",
        "Provider documentation"
    ],
    [
        "稍后处理",
        "Later"
    ],
    [
        "取消请求",
        "Cancel request"
    ],
    [
        "图片大图预览",
        "Full-size image preview"
    ],
    [
        "查看原图",
        "View original image"
    ],
    [
        "回复朗读默认配置",
        "Default read-aloud configuration"
    ],
    [
        "关闭朗读",
        "Close read aloud"
    ],
    [
        "保存默认模型和参数后，点击回复喇叭即生成并尝试自动播放，费用由所选服务决定。未单独保存时使用现有语音目录中可执行的默认模型。生成期间可继续对话，音频保存在语音历史。",
        "Save a default model and parameters, then click a reply's speaker button to generate audio and try autoplay. Charges depend on the selected service. Without a separate saved default, the executable default in the speech catalog is used. You can keep chatting during generation; audio is saved in speech history."
    ],
    [
        "语音模型",
        "Speech model"
    ],
    [
        "朗读模型",
        "Read-aloud model"
    ],
    [
        "接收回复的文本字段",
        "Text field receiving the reply"
    ],
    [
        "管理语音服务与模型",
        "Manage speech services and models"
    ],
    [
        "保存默认配置",
        "Save defaults"
    ],
    [
        "关闭项目信任",
        "Close project trust"
    ],
    [
        "提示词模板",
        "Prompt templates"
    ],
    [
        "关闭模板管理",
        "Close template management"
    ],
    [
        "搜索已保存的模板",
        "Search saved templates"
    ],
    [
        "搜索提示词模板",
        "Search prompt templates"
    ],
    [
        "界面语言",
        "Interface language"
    ],
    [
        "跟随浏览器",
        "Follow browser"
    ],
    [
        "语言已保存，下次打开或刷新页面时生效。刷新前请保留草稿和附件；临时会话与侧聊会结束。",
        "Language saved for the next page load. Keep drafts and attachments before refreshing; temporary sessions and side chats will end."
    ],
    [
        "跟随浏览器语言，也可为当前浏览器单独选择。界面语言不改变模型回复或朗读语言。",
        "Follow browser language or choose for this browser. Interface language does not change model replies or speech language."
    ],
    [
        "浏览器无法保存语言设置，请检查网站存储权限。",
        "The browser could not save the language setting. Check site storage permissions."
    ],
    [
        "默认启用的内置工具",
        "Default built-in tools"
    ],
    [
        "未决项目的默认信任策略",
        "Default trust policy for pending projects"
    ],
    [
        "模型连接方式",
        "Model connection method"
    ],
    [
        "压缩触发余量 Token",
        "Compaction threshold headroom tokens"
    ],
    [
        "保留近期 Token",
        "Recent tokens to keep"
    ],
    [
        "Agent 最大重试次数",
        "Maximum Agent retries"
    ],
    [
        "重试基础等待（毫秒）",
        "Base retry delay (milliseconds)"
    ],
    [
        "Provider 请求超时（毫秒）",
        "Provider request timeout (milliseconds)"
    ],
    [
        "Provider 最大等待（毫秒，0 不限制）",
        "Maximum Provider wait (milliseconds, 0 = unlimited)"
    ],
    [
        "流空闲超时（毫秒，0 不限制）",
        "Stream idle timeout (milliseconds, 0 = unlimited)"
    ],
    [
        "WebSocket 建连超时（毫秒，0 不限制）",
        "WebSocket connection timeout (milliseconds, 0 = unlimited)"
    ],
    [
        "自动缩放图片",
        "Automatically resize images"
    ],
    [
        "阻止图片发送给模型",
        "Block images from being sent to the model"
    ],
    [
        "常用模型范围（每行一个模型或模式）",
        "Preferred models (one model or pattern per line)"
    ],
    [
        "配置目录不能是符号链接",
        "Configuration directories cannot be symbolic links"
    ],
    [
        "配置必须是普通文件",
        "Configuration must be a regular file"
    ],
    [
        "配置文件超过 1 MiB 或不是普通文件",
        "Configuration exceeds 1 MiB or is not a regular file"
    ],
    [
        "配置文件过大",
        "Configuration file is too large"
    ],
    [
        "配置 JSON 损坏，请先修复原文件",
        "Configuration JSON is damaged. Repair the original file first."
    ],
    [
        "配置必须是 JSON 对象",
        "Configuration must be a JSON object"
    ],
    [
        "无法读取原生设置",
        "Cannot read native settings"
    ],
    [
        "配置正在保存，请稍后再试",
        "Configuration is being saved. Try again later."
    ],
    [
        "配置已变化，请刷新后再保存",
        "Configuration changed. Refresh before saving again."
    ],
    [
        "请明确确认项目信任决定",
        "Explicitly confirm the project trust decision"
    ],
    [
        "设置范围或内容无效",
        "Invalid settings scope or content"
    ],
    [
        "不支持此设置",
        "This setting is unsupported"
    ],
    [
        "请先信任项目，再保存项目设置",
        "Trust the project before saving project settings"
    ],
    [
        "原生设置正在写入，请稍后再试",
        "Native settings are being written. Try again later."
    ],
    [
        "请先完成或取消当前供应商登录",
        "Finish or cancel the current provider login first"
    ],
    [
        "登录服务已关闭",
        "Login service is closed"
    ],
    [
        "凭据已保存，但模型状态同步失败。请刷新供应商状态，不要重复登录。",
        "Credentials saved, but model state synchronization failed. Refresh provider status; do not log in again."
    ],
    [
        "Pi 登录未完成。请检查授权页面及供应商配置；核对凭据状态后可重新发起。",
        "Pi login did not finish. Check the authorization page and provider configuration. Check credential status before starting again."
    ],
    [
        "[已隐藏]",
        "[hidden]"
    ],
    [
        "登录已失效，请重新发起",
        "Login expired. Start again."
    ],
    [
        "此登录步骤已失效，请等待最新状态",
        "This login step is no longer valid. Wait for the latest status."
    ],
    [
        "登录输入超过限额，请取消后重新发起",
        "Login input exceeds the limit. Cancel and start again."
    ],
    [
        "访问配置无法读取，请在服务器检查或使用本地重置命令；未关闭验证",
        "Cannot read access configuration. Check the server or use the local reset command. Authentication remains enabled."
    ],
    [
        "访问配置保存失败，请刷新核对；未自动重试",
        "Could not save access configuration. Refresh to verify; no automatic retry was made."
    ],
    [
        "验证尝试过多，请一分钟后再试",
        "Too many authentication attempts. Try again in one minute."
    ],
    [
        "验证请求过多，请稍后再试",
        "Too many authentication requests. Try again later."
    ],
    [
        "请登录 OhMyBuddy 或提供有效访问 Token",
        "Sign in to OhMyBuddy or provide a valid access token"
    ],
    [
        "请先登录 OhMyBuddy",
        "Sign in to OhMyBuddy first"
    ],
    [
        "访问写请求必须使用 JSON",
        "Access write requests must use JSON"
    ],
    [
        "Token 不正确",
        "Incorrect token"
    ],
    [
        "访问验证由 PI_WEB_TOKEN 管理，请在服务器修改",
        "Access authentication is managed by PI_WEB_TOKEN. Change it on the server."
    ],
    [
        "访问设置参数无效",
        "Invalid access settings"
    ],
    [
        "访问设置已变化，请刷新后再修改",
        "Access settings changed. Refresh before editing."
    ],
    [
        "请选择自行设置或生成 Token",
        "Choose either your own token or a generated token"
    ],
    [
        "Token 需为 10–256 个英文字符、数字或符号，不含空格",
        "Token must contain 10–256 ASCII letters, digits or symbols, without spaces"
    ],
    [
        "访问请求格式无效或过大",
        "Access request is invalid or too large"
    ],
    [
        "提示词",
        "Prompt"
    ],
    [
        "合成文本",
        "Text to synthesize"
    ],
    [
        "尺寸",
        "Size"
    ],
    [
        "音色 ID",
        "Voice ID"
    ],
    [
        "语速",
        "Speed"
    ],
    [
        "音频格式",
        "Audio format"
    ],
    [
        "常用系统音色",
        "Common system voices"
    ],
    [
        "Cherry 芊悦；Serena 苏瑶；Ethan 晨煦；Chelsie 千雪。其他音色请查官方非实时音色表并调整此参数。",
        "Cherry, Serena, Ethan and Chelsie are preset voices. For other voices, consult the official non-realtime voice list and adjust this parameter."
    ],
    [
        "语种",
        "Language"
    ],
    [
        "模型专属参数",
        "Model-specific parameters"
    ],
    [
        "尺寸（可选）",
        "Size (optional)"
    ],
    [
        "质量（可选）",
        "Quality (optional)"
    ],
    [
        "时长（秒，可选）",
        "Duration (seconds, optional)"
    ],
    [
        "画幅（可选）",
        "Aspect ratio (optional)"
    ],
    [
        "分辨率（可选）",
        "Resolution (optional)"
    ],
    [
        "OpenAI 兼容图像 · base64",
        "OpenAI compatible image · base64"
    ],
    [
        "图像 JSON · 下载 URL",
        "Image JSON · download URL"
    ],
    [
        "OpenAI 兼容语音 · 音频文件",
        "OpenAI compatible speech · audio file"
    ],
    [
        "Qwen 原生语音 · WAV 链接",
        "Native Qwen speech · WAV URL"
    ],
    [
        "请把媒体Provider的Base URL设为 https://dashscope.aliyuncs.com，不带 /compatible-mode/v1。按区域配置下载来源：官方qwen-tts示例为 http://dashscope-result-wlcb.oss-cn-wulanchabu.aliyuncs.com，qwen3-tts-flash示例为 http://dashscope-result-bj.oss-cn-beijing.aliyuncs.com；如实际返回HTTPS，另加对应HTTPS来源。模板不改Provider或自动生成。保存后请重新保存回复朗读默认参数，移除旧speed/response_format。",
        "Set the media Provider Base URL to https://dashscope.aliyuncs.com, without /compatible-mode/v1. Configure download origins for your region: official qwen-tts examples use http://dashscope-result-wlcb.oss-cn-wulanchabu.aliyuncs.com, and qwen3-tts-flash examples use http://dashscope-result-bj.oss-cn-beijing.aliyuncs.com. Add matching HTTPS origins if returned. This template does not change the Provider or generate automatically. After saving, resave read-aloud defaults to remove old speed/response_format parameters."
    ],
    [
        "自定义异步视频 · 需按文档调整",
        "Custom asynchronous video · adjust to documentation"
    ],
    [
        "这是通用结构示例，尚未匹配具体服务。请展开 Agent 文档接入，或按文档修改高级接口设置后保存。",
        "This is a generic example, not matched to a specific service. Use Agent documentation setup or edit advanced endpoints according to the service documentation before saving."
    ],
    [
        "自定义 JSON 协议",
        "Custom JSON protocol"
    ],
    [
        "这是通用结构示例。请让 Agent 根据服务文档填写草稿，或在高级设置中修改参数与请求映射。",
        "This is a generic example. Ask the Agent to draft from service documentation or edit parameters and request mapping in advanced settings."
    ],
    [
        "OpenAI / 兼容图像 · 自动识别",
        "OpenAI / compatible image · auto-detect"
    ],
    [
        "使用 Images API，自动识别 base64 或下载链接。只需填写模型 ID；尺寸和质量可在生成时选填，下载链接的额外来源按服务配置。",
        "Uses the Images API and detects base64 or download URLs. Enter the model ID; size and quality are optional at generation time. Configure extra download origins for the service."
    ],
    [
        "Google · Gemini 生图",
        "Google · Gemini images"
    ],
    [
        "使用原生 generateContent 协议，服务地址通常以 /v1beta 结尾，认证使用 x-goog-api-key。只填支持生图的模型 ID，不带 models/。",
        "Uses native generateContent. The service URL usually ends in /v1beta; authentication uses x-goog-api-key. Enter an image-capable model ID without models/."
    ],
    [
        "火山方舟 · Seedream 生图",
        "Volcengine Ark · Seedream images"
    ],
    [
        "使用方舟 /api/v3 地址，填写自己的模型或推理接入点 ID；URL 下载来源需按账号区域配置。",
        "Use the Ark /api/v3 URL and your model or inference endpoint ID. Configure URL download origins for your account's region."
    ],
    [
        "火山方舟 · Seedance 视频",
        "Volcengine Ark · Seedance video"
    ],
    [
        "使用方舟 /api/v3 地址；已预填创建和查询协议，模型 ID 由你填写。下载来源需按账号区域配置。",
        "Use the Ark /api/v3 URL. Creation and polling protocols are prefilled; enter your model ID. Configure download origins for your account's region."
    ],
    [
        "火山方舟",
        "Volcengine Ark"
    ],
    [
        "阿里云百炼 · 原生语音",
        "Alibaba Cloud Model Studio · native speech"
    ],
    [
        "文件路径无效",
        "Invalid file path"
    ],
    [
        "文件读取正在进行，请稍后再试",
        "A file read is in progress. Try again later."
    ],
    [
        "项目目录不可访问",
        "Project directory is inaccessible"
    ],
    [
        "文件不在当前项目内",
        "File is outside the current project"
    ],
    [
        "文件位置已变化，请重新打开",
        "File location changed. Reopen it."
    ],
    [
        "只支持普通文本文件",
        "Only regular text files are supported"
    ],
    [
        "文件超过 2 MiB，暂不支持网页全文查看",
        "File exceeds 2 MiB; full web view is unavailable"
    ],
    [
        "文件正在变化，请稍后刷新",
        "File is changing. Refresh later."
    ],
    [
        "只支持 UTF-8 文本文件",
        "Only UTF-8 text files are supported"
    ],
    [
        "二进制文件暂不支持全文查看",
        "Full view is unavailable for binary files"
    ],
    [
        "文件不存在或已被移走",
        "File does not exist or was moved"
    ],
    [
        "文件不可访问",
        "File is inaccessible"
    ],
    [
        "暂时无法读取文件",
        "Cannot read the file right now"
    ],
    [
        "模型切换尚未确认，请等待完成；超时后请空闲退出并重开线程",
        "Model switch is not confirmed yet. Wait; after a timeout, exit and reopen the thread when idle."
    ],
    [
        "当前运行实例尚未支持模型目录刷新，请空闲退出并重新打开线程",
        "Model catalog refresh is unavailable in this runtime. Exit and reopen the thread when idle."
    ],
    [
        "模型目录刷新结果未确认，请重新连接线程",
        "Model catalog refresh is unconfirmed. Reconnect the thread."
    ],
    [
        "模型目录刷新未完成，请稍后点击刷新；当前模型未切换",
        "Model catalog refresh did not finish. Click Refresh later; the current model was not changed."
    ],
    [
        "请选择非空的 Pi JSONL 会话文件",
        "Choose a nonempty Pi JSONL session file"
    ],
    [
        "会话文件超过 16 MiB 上限",
        "Session file exceeds 16 MiB"
    ],
    [
        "单条会话记录超过 8 MiB 上限",
        "A session record exceeds 8 MiB"
    ],
    [
        "会话记录必须是 JSON 对象",
        "Session records must be JSON objects"
    ],
    [
        "会话记录嵌套过深",
        "Session record nesting is too deep"
    ],
    [
        "会话记录超过 50000 条上限",
        "Session exceeds 50000 records"
    ],
    [
        "仅支持 Pi v2/v3 会话 JSONL；HTML 和其他 Agent 的记录不能导入",
        "Only Pi v2/v3 session JSONL is supported. HTML and other Agents' records cannot be imported."
    ],
    [
        "用量记录无效",
        "Invalid usage record"
    ],
    [
        "消息内容格式无效",
        "Invalid message content format"
    ],
    [
        "消息内容块类型无效",
        "Invalid message content block type"
    ],
    [
        "消息内容块格式无效",
        "Invalid message content block format"
    ],
    [
        "消息格式无效",
        "Invalid message format"
    ],
    [
        "助手消息元数据无效",
        "Invalid assistant message metadata"
    ],
    [
        "工具结果格式无效",
        "Invalid tool result format"
    ],
    [
        "摘要消息无效",
        "Invalid summary message"
    ],
    [
        "命令记录格式无效",
        "Invalid command record format"
    ],
    [
        "扩展消息格式无效",
        "Invalid extension message format"
    ],
    [
        "不支持的 Pi 消息类型",
        "Unsupported Pi message type"
    ],
    [
        "会话树含重复 ID、失效父节点或无效时间",
        "Session tree contains duplicate IDs, invalid parent nodes or invalid timestamps"
    ],
    [
        "模型记录无效",
        "Invalid model record"
    ],
    [
        "思考等级记录无效",
        "Invalid thinking-level record"
    ],
    [
        "会话名称无效",
        "Invalid session name"
    ],
    [
        "书签记录无效",
        "Invalid bookmark record"
    ],
    [
        "扩展记录无效",
        "Invalid extension record"
    ],
    [
        "扩展消息无效",
        "Invalid extension message"
    ],
    [
        "分支摘要无效",
        "Invalid branch summary"
    ],
    [
        "压缩摘要无效",
        "Invalid compaction summary"
    ],
    [
        "压缩保留消息无效",
        "Invalid retained compaction message"
    ],
    [
        "压缩摘要引用了缺失的记录",
        "Compaction summary references a missing record"
    ],
    [
        "不支持的 Pi 会话记录类型",
        "Unsupported Pi session record type"
    ],
    [
        "请选择 HTML 或 Pi JSONL 格式",
        "Choose HTML or Pi JSONL format"
    ],
    [
        "已有会话文件操作进行中，请稍后再试",
        "A session file operation is in progress. Try again later."
    ],
    [
        "会话超过 64 MiB 网页导出上限",
        "Session exceeds the 64 MiB web export limit"
    ],
    [
        "导出文件超过 64 MiB 上限",
        "Export file exceeds 64 MiB"
    ],
    [
        "导入请求 ID 无效",
        "Invalid import request ID"
    ],
    [
        "导入请求已用于另一个文件或项目",
        "This import request was used for another file or project"
    ],
    [
        "该导入请求正在处理或结果不确定，请先核对目标项目线程",
        "This import request is in progress or uncertain. Check the target project's threads first."
    ],
    [
        "会话文件操作已达上限，请稍后再试",
        "Session file operation limit reached. Try again later."
    ],
    [
        "临时会话不提供持久分支导航",
        "Temporary sessions do not support persistent branch navigation"
    ],
    [
        "导航尚未完成，请等待结果",
        "Navigation has not finished. Wait for the result."
    ],
    [
        "该导航已结束，请刷新当前位置",
        "This navigation has ended. Refresh the current position."
    ],
    [
        "历史查询参数无效",
        "Invalid history query parameters"
    ],
    [
        "关键词最多 200 字符，不支持控制字符",
        "Keywords must be within 200 characters and contain no control characters"
    ],
    [
        "历史筛选无效",
        "Invalid history filter"
    ],
    [
        "书签筛选无效",
        "Invalid bookmark filter"
    ],
    [
        "分页位置无效",
        "Invalid page position"
    ],
    [
        "请重新搜索后翻页",
        "Search again before changing pages"
    ],
    [
        "历史记录 ID 无效",
        "Invalid history record ID"
    ],
    [
        "正文分页位置无效",
        "Invalid text page position"
    ],
    [
        "预览模式无效",
        "Invalid preview mode"
    ],
    [
        "书签名称最多 80 字，不支持换行或控制字符",
        "Bookmark names must be within 80 characters, without newlines or control characters"
    ],
    [
        "缺少书签修订，请重新打开记录",
        "Missing bookmark revision. Reopen the record."
    ],
    [
        "不支持的历史操作",
        "Unsupported history action"
    ],
    [
        "单条记录内容过多，无法检索",
        "A record contains too much content to search"
    ],
    [
        "工具参数项目过多，无法显示此记录",
        "Too many tool parameters to display this record"
    ],
    [
        "单条历史正文超过 8 MiB，暂不支持网页检索此记录",
        "A historical text record exceeds 8 MiB and cannot be searched on the web"
    ],
    [
        "工具参数层级过深，无法显示此记录",
        "Tool parameter nesting is too deep to display this record"
    ],
    [
        "执行失败",
        "Execution failed"
    ],
    [
        "会话超过 50000 条原生记录，暂不支持网页历史检索",
        "Session exceeds 50000 native records; web history search is unavailable"
    ],
    [
        "历史有更新，请重新搜索后翻页",
        "History changed. Search again before changing pages."
    ],
    [
        "本次历史搜索超过时间预算，请缩小范围或仅查看书签",
        "History search exceeded its time budget. Narrow the scope or show bookmarks only."
    ],
    [
        "检索文本超过 64 MiB，请缩小分支或记录类型范围",
        "Search text exceeds 64 MiB. Narrow the branch or record-type scope."
    ],
    [
        "记录不存在或不属于可见历史",
        "Record does not exist or is outside visible history"
    ],
    [
        "记录不存在或不可设置书签",
        "Record does not exist or cannot be bookmarked"
    ],
    [
        "请等首条回复保存后再添加书签",
        "Wait for the first reply to be saved before adding bookmarks"
    ],
    [
        "书签已被其他页面或终端修改，请重新读取记录",
        "Bookmark changed in another page or terminal. Reload the record."
    ],
    [
        "会话超过 50000 条原生记录，请使用终端会话树",
        "Session exceeds 50000 native records. Use the terminal session tree."
    ],
    [
        "会话树参数无效",
        "Invalid session tree parameters"
    ],
    [
        "会话树分页无效",
        "Invalid session tree pagination"
    ],
    [
        "折叠位置无效",
        "Invalid collapse position"
    ],
    [
        "定位位置无效",
        "Invalid target position"
    ],
    [
        "会话树修订无效",
        "Invalid session tree revision"
    ],
    [
        "导航参数无效",
        "Invalid navigation parameters"
    ],
    [
        "请重新预览记录后继续",
        "Preview the record again before continuing"
    ],
    [
        "请选择是否携带摘要",
        "Choose whether to carry a summary"
    ],
    [
        "摘要重点最多 2000 字符",
        "Summary focus must be within 2000 characters"
    ],
    [
        "请先选择携带摘要",
        "Choose to carry a summary first"
    ],
    [
        "会话已有更新，请重新预览目标后继续",
        "Session changed. Preview the target again before continuing."
    ],
    [
        "请从用户问题、已完成回复或摘要继续；执行中的记录仅供查看",
        "Continue from a user question, completed reply or summary. In-progress records are view-only."
    ],
    [
        "会话树已有更新，请刷新后翻页",
        "Session tree changed. Refresh before changing pages."
    ],
    [
        "会话树超过读取时间预算，请使用终端查看",
        "Session tree exceeded its read time budget. View it in the terminal."
    ],
    [
        "单条记录过大，无法展示会话树",
        "A record is too large to display the session tree"
    ],
    [
        "不支持的侧聊引用范围",
        "Unsupported side chat reference scope"
    ],
    [
        "当前模型没有有效的上下文容量",
        "Current model has no valid context capacity"
    ],
    [
        "引用消息数只能为 6 或 12",
        "Reference message count must be 6 or 12"
    ],
    [
        "请选择不超过 24000 字符的引用文本",
        "Select reference text within 24000 characters"
    ],
    [
        "引用文本超过当前模型的侧聊预算，请缩小选择范围",
        "Reference text exceeds this model's side chat budget. Select less text."
    ],
    [
        "侧聊已关闭",
        "Side chat is closed"
    ],
    [
        "侧聊无法使用主会话当前模型，未发送任何问题",
        "Side chat cannot use the main session's current model. No question was sent."
    ],
    [
        "模型配置已变化，新侧聊无法完整接收该背景；未发送问题，请重新引用或检查模型设置",
        "Model configuration changed; the new side chat cannot receive the full context. No question was sent. Refresh the reference or check model settings."
    ],
    [
        "侧聊不支持此命令",
        "This command is unsupported in side chat"
    ],
    [
        "侧聊尚未就绪或已经结束",
        "Side chat is not ready or has ended"
    ],
    [
        "侧聊只接收普通文本，不接收附件或队列指令",
        "Side chat accepts plain text only, without attachments or queue commands"
    ],
    [
        "上次投递结果不确定，请核对侧聊记录后再确认发送",
        "The previous delivery is uncertain. Check side chat records before confirming another send."
    ],
    [
        "无效的侧聊保留选项",
        "Invalid side chat retention option"
    ],
    [
        "临时主会话的侧聊不能跨线程保留",
        "A temporary main session's side chat cannot be retained across threads"
    ],
    [
        "请先结束当前侧聊或等待准备完成",
        "End the current side chat or wait for preparation to finish"
    ],
    [
        "侧聊并发已达上限，请先结束其他侧聊",
        "Concurrent side chat limit reached. End another side chat first."
    ],
    [
        "主会话已切换，请重新打开侧聊",
        "Main session changed. Reopen side chat."
    ],
    [
        "请先为主会话选择可用模型",
        "Choose an available model for the main session first"
    ],
    [
        "待打开的侧聊背景已占满内存额度，请先结束其他准备中的侧聊",
        "Pending side chat context has filled the memory budget. End another preparing side chat first."
    ],
    [
        "侧聊引用已失效，请重新打开",
        "Side chat reference expired. Reopen it."
    ],
    [
        "服务重启，无法确认是否已投递",
        "Service restarted; delivery cannot be confirmed"
    ],
    [
        "服务停机期间已过期，请重新确认",
        "Expired while the service was stopped. Confirm again."
    ],
    [
        "延迟消息文件无法读取，已停止自动投递",
        "Cannot read scheduled messages file. Automatic delivery stopped."
    ],
    [
        "延迟消息保存失败，已停止自动投递",
        "Could not save scheduled messages. Automatic delivery stopped."
    ],
    [
        "待发送附件总量超过 64MB",
        "Pending attachments exceed 64MB in total"
    ],
    [
        "服务正在关闭",
        "Service is shutting down"
    ],
    [
        "请选择未来一年内的发送时间",
        "Choose a send time within the next year"
    ],
    [
        "请求 ID 无效",
        "Invalid request ID"
    ],
    [
        "请求 ID 冲突",
        "Request ID conflict"
    ],
    [
        "该请求已处理，请在待发送列表查看或修改",
        "This request was already handled. View or edit it in pending messages."
    ],
    [
        "待发送消息最多 50 条",
        "Up to 50 pending messages"
    ],
    [
        "待发送消息不存在",
        "Pending message does not exist"
    ],
    [
        "消息已在其他页面更新，请刷新",
        "Message updated on another page. Refresh."
    ],
    [
        "消息已提交，不能再修改或取消",
        "Message was submitted and cannot be edited or cancelled"
    ],
    [
        "请先确认会话中没有这条消息，避免重复执行",
        "First confirm this message is absent from the session to avoid duplicate execution"
    ],
    [
        "不支持的操作",
        "Unsupported action"
    ],
    [
        "资源范围无效",
        "Invalid resource scope"
    ],
    [
        "资源超过 3000 项，请在终端缩小配置范围",
        "More than 3000 resources. Narrow configuration scope in the terminal."
    ],
    [
        "请确认资源开关",
        "Confirm the resource toggle"
    ],
    [
        "配置已变化，请刷新",
        "Configuration changed. Refresh."
    ],
    [
        "请先信任项目",
        "Trust the project first"
    ],
    [
        "资源已变化或不存在，请刷新",
        "Resource changed or no longer exists. Refresh."
    ],
    [
        "网页内部资源不能禁用",
        "Internal web resources cannot be disabled"
    ],
    [
        "无法确定包来源",
        "Cannot determine package source"
    ],
    [
        "资源设置可能未保存，请刷新核对",
        "Resource settings may not have been saved. Refresh to verify."
    ],
    [
        "包操作无效或未确认",
        "Invalid or unconfirmed package operation"
    ],
    [
        "该范围内不存在此包",
        "This package does not exist in the selected scope"
    ],
    [
        "此包有多个安装范围，请在终端指定更新范围",
        "This package has multiple installation scopes. Specify the update scope in the terminal."
    ],
    [
        "Skill 名称或范围无效",
        "Invalid Skill name or scope"
    ],
    [
        "网页 Skill 编辑限 64 KiB",
        "Web Skill editing is limited to 64 KiB"
    ],
    [
        "请确认至多 64 KiB 的 Skill 内容",
        "Confirm Skill content of at most 64 KiB"
    ],
    [
        "资源正在保存，请稍后再试",
        "Resources are being saved. Try again later."
    ],
    [
        "Skill frontmatter 需要匹配的 name 和 description",
        "Skill frontmatter requires matching name and description"
    ],
    [
        "Skill 已变化，请重新读取",
        "Skill changed. Reload it."
    ],
    [
        "默认朗读模型或文本字段已不可用，请重新选择并保存。",
        "The default read-aloud model or text field is unavailable. Select and save again."
    ],
    [
        "默认朗读配置已失效，请重新选择模型和参数并保存。",
        "Default read-aloud configuration is invalid. Select a model and parameters and save again."
    ],
    [
        "朗读默认参数过大。",
        "Read-aloud default parameters are too large."
    ],
    [
        "朗读配置已变化，请重新打开后保存。",
        "Read-aloud configuration changed. Reopen before saving."
    ],
    [
        "请选择可用的语音模型和文本字段。",
        "Choose an available speech model and text field."
    ],
    [
        "默认配置不能包含朗读正文。",
        "Default configuration cannot include text to read aloud."
    ],
    [
        "LoRA 模型",
        "LoRA model"
    ],
    [
        "LoRA 权重",
        "LoRA strength"
    ],
    [
        "分辨率",
        "Resolution"
    ],
    [
        "时长（秒）",
        "Duration (seconds)"
    ],
    [
        "画幅",
        "Aspect ratio"
    ],
    [
        "音色",
        "Voice"
    ],
    [
        "语言",
        "Language"
    ],
    [
        "首帧已选择，画幅调整为 adaptive。",
        "First frame selected; aspect ratio changed to adaptive."
    ],
    [
        "未选择首帧，画幅调整为 16:9。",
        "No first frame selected; aspect ratio changed to 16:9."
    ],
    [
        "已加入本地配置的提示词前缀，请核对完整提示词。",
        "The configured local prompt prefix was added. Review the full prompt."
    ],
    [
        "此 worker 不使用负面提示词；该字段仅随历史保存。",
        "This worker does not use negative prompts; the field is saved in history only."
    ],
    [
        "外部服务仍可能有额外约束；费用以服务方账单为准。",
        "External services may impose additional constraints. Costs follow the service's bill."
    ],
    [
        "宽度",
        "Width"
    ],
    [
        "高度",
        "Height"
    ],
    [
        "步数",
        "Steps"
    ],
    [
        "负面提示词（仅记录）",
        "Negative prompt (recorded only)"
    ],
    [
        "不启用",
        "Off"
    ],
    [
        "网页会话保护扩展未加载，已拒绝启动",
        "The web session protection extension did not load. Startup was refused."
    ],
    [
        "启动的原生会话归属与网页不一致",
        "The native session started with an identity different from the web session"
    ],
    [
        "Pi runtime 已关闭或正在重新打开",
        "Pi runtime is closed or reopening"
    ],
    [
        "请使用受控运行入口",
        "Use the managed runtime controls"
    ],
    [
        "Shell 正在执行，请等待命令终态",
        "Shell is running. Wait for its final state."
    ],
    [
        "会话操作进行中，请稍后重试",
        "A session operation is in progress. Try again later."
    ],
    [
        "正在保存书签，请稍后压缩",
        "A bookmark is being saved. Compact later."
    ],
    [
        "会话正在运行或压缩，请等待完成，或先停止当前任务",
        "The session is running or compacting. Wait for it to finish or stop the current task first."
    ],
    [
        "原生会话归属发生异常，当前连接已停止，请重新打开线程",
        "Native session identity became inconsistent. This connection was stopped. Reopen the thread."
    ],
    [
        "原生会话归属与网页不一致",
        "Native session identity does not match the web session"
    ],
    [
        "当前会话没有可用的模型认证。请在“供应商与模型”中登录，再为本会话选择已接入的模型",
        "This session has no usable model authentication. Sign in under Providers and models, then select a connected model for this session."
    ],
    [
        "Shell 或压缩正在执行，请等待结束",
        "Shell or compaction is running. Wait for it to finish."
    ],
    [
        "投递模式仅支持逐条或全部",
        "Delivery mode must be one at a time or all"
    ],
    [
        "投递设置已变化，请刷新后再修改",
        "Delivery settings changed. Refresh before editing."
    ],
    [
        "会话正在处理其他操作，请稍后重试",
        "The session is handling another operation. Try again later."
    ],
    [
        "会话正在运行或处理其他操作，请等待空闲",
        "The session is running or handling another operation. Wait until idle."
    ],
    [
        "会话尚未空闲",
        "The session is not idle yet"
    ],
    [
        "会话正在执行命令、切换或重新加载，请稍后查询历史",
        "The session is running a command, navigating or reloading. Query history later."
    ],
    [
        "历史查询正在进行，请稍后重试",
        "A history query is in progress. Try again later."
    ],
    [
        "书签操作、停止或压缩尚未结束，请稍后保存",
        "Bookmark operations, stopping or compaction have not finished. Save later."
    ],
    [
        "当前运行实例尚未加载历史接口，请在任务结束后退出并重新打开会话",
        "The history interface is not loaded in this runtime. Exit and reopen the session after the task finishes."
    ],
    [
        "停止或压缩正在进行，请稍后保存书签",
        "Stopping or compaction is in progress. Save the bookmark later."
    ],
    [
        "未收到历史操作确认，请重新读取记录核对；未自动重试",
        "No history operation acknowledgement received. Reload the record to verify; no automatic retry was made."
    ],
    [
        "资源读取或会话操作正在进行",
        "A resource read or session operation is in progress"
    ],
    [
        "当前实例尚未加载资源查看接口，请在任务结束后退出并重新打开线程",
        "The resource inspection interface is not loaded in this instance. Exit and reopen the thread after the task finishes."
    ],
    [
        "正在读取侧聊背景或资源，请稍后重新加载资源",
        "Reading side chat context or resources. Reload resources later."
    ],
    [
        "当前 runtime 尚未加载重载接口，请在任务结束后退出并重新打开会话",
        "The reload interface is not loaded in this runtime. Exit and reopen the session after the task finishes."
    ],
    [
        "未确认资源重新加载成功，请检查扩展错误并重新查看命令目录",
        "Resource reload was not confirmed. Check extension errors and inspect the command catalog again."
    ],
    [
        "主会话正在切换上下文，请稍后重新打开侧聊",
        "The main session is changing context. Reopen side chat later."
    ],
    [
        "主 runtime 尚未加载上下文快照接口，请在任务结束后重新打开主会话",
        "The context snapshot interface is not loaded in the main runtime. Reopen the main session after the task finishes."
    ],
    [
        "原生回退扩展未加载，请重新打开 runtime",
        "The native rewind extension is not loaded. Reopen the runtime."
    ],
    [
        "当前实例尚未加载会话树导航，请在任务结束后退出并重新打开线程",
        "Session tree navigation is not loaded in this instance. Exit and reopen the thread after the task finishes."
    ],
    [
        "未收到原生回退结果，请重新读取会话状态",
        "No native rewind result received. Read session state again."
    ],
    [
        "运行实例已变化",
        "Runtime changed"
    ],
    [
        "请通过 Web 侧聊入口发送 BTW 问题",
        "Send BTW questions through the web side chat entry"
    ],
    [
        "设置正在保存，请稍后再试",
        "Settings are being saved. Try again later."
    ],
    [
        "项目仍有会话或运行实例，不能从列表移除",
        "The project still has sessions or a runtime and cannot be removed from the list"
    ],
    [
        "侧聊必须使用独立的新连接",
        "Side chat requires a separate new connection"
    ],
    [
        "侧聊连接已失效，请重新打开",
        "Side chat connection expired. Reopen it."
    ],
    [
        "runtime 已退出，请重新确认发送",
        "Runtime exited. Confirm sending again."
    ],
    [
        "已切换对话位置，请重新确认发送",
        "Conversation position changed. Confirm sending again."
    ],
    [
        "取消导航需要对应的操作 ID",
        "Cancelling navigation requires its operation ID"
    ],
    [
        "运行实例已变化，请重新核对配置",
        "Runtime changed. Check configuration again."
    ],
    [
        "请确认重新打开当前持久线程的运行实例",
        "Confirm reopening the current persistent thread's runtime"
    ],
    [
        "配置正在保存，请稍后重试",
        "Configuration is being saved. Try again later."
    ],
    [
        "配置已变化，请刷新核对后重新打开实例",
        "Configuration changed. Refresh and verify before reopening the runtime."
    ],
    [
        "请先处理运行队列取回内容和扩展草稿建议",
        "Handle retrieved queue content and extension draft suggestions first"
    ],
    [
        "请先结束此线程的侧聊，再重新打开运行实例",
        "End this thread's side chat before reopening the runtime"
    ],
    [
        "运行实例重新打开，请重新确认延迟发送",
        "Runtime reopened. Confirm scheduled sending again."
    ],
    [
        "模型刷新不接收其他参数",
        "Model refresh does not accept other parameters"
    ],
    [
        "供应商或配置正在处理，请完成后再刷新模型",
        "A provider or configuration operation is in progress. Finish it before refreshing models."
    ],
    [
        "扩展建议已失效，请刷新核对",
        "Extension suggestion expired. Refresh to verify."
    ],
    [
        "停止命令需要对应的 executionId",
        "Stopping a command requires its executionId"
    ],
    ["版本与更新", "Versions and updates"],
    ["如何更新 OhMyBuddy 和 Pi", "How to update OhMyBuddy and Pi"],
    ["本页提供检查、下载和手动更新步骤。安装需要在部署机器上完成。", "This page provides version checks, downloads and manual update steps. Install updates on the machine hosting OhMyBuddy."],
    ["阅读目标版本说明，下载发布包及 SHA-256 校验文件，按平台指南核对哈希。", "Read the release notes, download the archive and SHA-256 checksum, and verify the hash using your platform guide."],
    ["保存草稿与附件，完成 Agent、Shell、侧聊、媒体、设置和导入导出操作，并暂停所有预约。", "Save drafts and attachments, finish Agent, Shell, side chat, media, settings and transfer operations, and pause all scheduled messages."],
    ["停止服务及使用同一身份的 Pi CLI，等进程退出后备份配置、会话、项目和媒体数据。", "Stop the service and any Pi CLI using the same identity. Wait for the processes to exit, then back up configuration, sessions, projects and media."],
    ["解压到新的空目录，运行 npm ci 安装配套依赖，沿用原数据路径和启动配置，然后启动新版本。", "Extract to a new empty directory, run npm ci to install the bundled dependencies, keep your data paths and startup configuration, then start the new version."],
    ["核对版本与数据后再恢复预约；若更新失败，停止新服务，按平台指南恢复旧版本和配套备份。", "Verify versions and data before resuming scheduled messages. If the update fails, stop the new service and follow your platform guide to restore the old version and matching backup."],
    ["{0} 更新指南", "{0} update guide"],
    ["Pi 随 OhMyBuddy 发布包的锁定依赖一起安装。全局安装的 Pi CLI 与此 OhMyBuddy 独立；在 Packages 中更新扩展也不会更新 Pi 内核。", "Pi is installed with the dependencies locked in the OhMyBuddy release. A globally installed Pi CLI is separate from this workspace. Updating extensions in Packages does not update Pi itself."],
    ["尚未检查", "Not checked yet"],
    ["有可用更新", "Update available"],
    ["与可用版本一致", "Matches the available version"],
    ["当前版本高于此渠道", "Installed version is ahead of this channel"],
    ["无法比较版本", "Unable to compare versions"],
    ["此渠道暂无发布", "No release in this channel"],
    ["检查失败，请稍后重试或打开官方页面。", "Check failed. Try again later or open the official page."],
    ["查看 OhMyBuddy 和 Pi Coding Agent 的版本与更新方式。", "View versions and update options for OhMyBuddy and Pi Coding Agent."],
    ["OhMyBuddy 更新渠道", "OhMyBuddy update channel"],
    ["正式版", "Stable releases"],
    ["包含预发布版", "Include prereleases"],
    ["正在检查更新…", "Checking for updates…"],
    ["检查更新", "Check for updates"],
    ["点击检查时由服务器访问 GitHub 和 npm，结果缓存 5 分钟。预发布版适合愿意参与测试的用户。", "Checking contacts GitHub and npm from the server. Results are cached for 5 minutes. Prereleases are for users willing to help test."],
    ["当前运行版本：{0}", "Running version: {0}"],
    ["上游最新正式版：{0}", "Latest upstream stable version: {0}"],
    ["此渠道可用版本：{0}", "Available version in this channel: {0}"],
    ["本版 OhMyBuddy 配套 Pi：{0}", "Pi bundled with this OhMyBuddy version: {0}"],
    ["上游新版不代表已通过 OhMyBuddy 兼容验证。更新 OhMyBuddy 使用的 Pi，请安装配套的新 OhMyBuddy 发布包。", "A new upstream version has not necessarily been tested with OhMyBuddy. To update the Pi used by OhMyBuddy, install a new OhMyBuddy release with its matching dependencies."],
    ["实际 Pi 版本与发布包声明不一致，请按锁定依赖核对安装。", "The installed Pi version differs from the release declaration. Check the installation against the locked dependencies."],
    ["Pi 官方页面", "Official Pi page"],
    ["发布说明", "Release notes"],
    ["下载发布包", "Download release archive"],
    ["下载校验文件", "Download checksum"],
    ["发布包或校验文件尚未齐备，请到发布页面核对。", "The release archive or checksum is missing. Check the release page."],
    ["查看更新步骤", "View update steps"],
    ["上次检查：{0}", "Last checked: {0}"],
    ["打开此页不会自动联网检查。", "Opening this page does not automatically check online."],
    ["正在读取版本信息…", "Loading version information…"],
    ["无法读取更新信息。旧服务需在维护时加载新版后端；网络错误可稍后重试。", "Unable to load update information. Older services need the new backend loaded during maintenance. For network errors, try again later."]
    ,
    ["自动生成会话标题", "Automatically name conversations"],
    ["新线程在首轮有效问答结束后自动命名一次，会产生少量额外用量。手动名称不会被覆盖。设置对本实例所有设备生效。", "Name new threads once after the first substantive exchange with a small amount of extra usage. Manual names are protected. This setting applies to all devices using this instance."],
    ["重新生成标题", "Generate a new title"],
    ["使用当前线程的模型生成建议，会产生少量额外用量。可以编辑后保存，关闭窗口保留原名称。", "Generate a suggestion using this thread’s model with a small amount of extra usage. Edit and save it, or close this window to keep the existing name."],
    ["正在生成标题…", "Generating a title…"],
    ["建议已生成，保存后应用。", "Suggestion ready. Save to apply it."],
    ["自动标题设置已保存", "Automatic title preference saved"],
    ["无法生成标题，请等待会话空闲并确认模型可用后重试", "Could not generate a title. Wait until the conversation is idle and check that its model is available before trying again."],
    ["会话或标题已变化，请重新生成标题", "The conversation or title has changed. Generate a new suggestion."],
    ["标题格式无效", "Invalid title format"],
    ["标题保存需要生成时的版本", "Saving a title requires the revision used to generate it"],
    ["自动标题设置需要 enabled 布尔值", "The automatic title preference requires a boolean enabled value"],
    ["当前运行实例尚未加载标题接口，请在任务结束后退出并重新打开线程", "This runtime has not loaded title support. After the task finishes, quit and reopen the thread."],
    ["未收到标题操作确认", "The title operation was not acknowledged"],
    ["当前模型不支持独立标题生成，请手动命名或切换已配置的模型", "This model does not support independent title generation. Rename manually or select a configured model."],
    ["标题生成失败，请稍后手动重试", "Title generation failed. Try again manually later."],
    ["标题生成结果格式无效，请手动重试", "The generated title has an invalid format. Try again manually."],
    ["标题生成结果过长，请手动重试", "The generated title is too long. Try again manually."],
    ["标题生成不可用", "Title generation is unavailable"],
    ["标题正在生成，请稍后重试", "A title is being generated. Try again later."],
    ["还没有足够的问答内容，请继续对话后再生成标题", "There is not enough conversation content yet. Continue chatting before generating a title."],
    ["还没有明确的话题，请继续对话后再生成标题", "There is no clear topic yet. Continue chatting before generating a title."],
    ["自动标题已失效", "The automatic title is no longer valid"],
    ["标题操作正在进行", "A title operation is in progress"],
    ["追加指令", "Additional instructions"],
    ["高级：替换基础提示词", "Advanced: replace the base prompt"],
    ["保存后移除本层文件，恢复默认或继承。", "Saving removes this scope's file and restores the default or inherited content."],
    ["保存后创建本层提示词文件。", "Saving creates a prompt file for this scope."],
    ["以下显示本次替换的文本区域。", "The text region being replaced is shown below."],
    ["复制失败，请手动选择文本", "Copy failed. Select the text manually."],
    ["系统提示词", "System prompts"],
    ["调整 Agent 的长期工作方式。通常只需追加指令。", "Customize how the Agent works. Additional instructions are usually enough."],
    ["刷新并核对草稿", "Refresh and compare draft"],
    ["已读取磁盘内容并保留草稿，请查看修改差异后保存。", "Disk content refreshed and draft retained. Review the changes before saving."],
    ["项目文件优先于全局文件；项目追加指令不会与全局追加指令自动叠加。", "Project files take precedence over global files. Project and global additional instructions are not combined automatically."],
    ["此项目未信任，项目提示词暂不加载；信任后可保存。", "This project is not trusted. Its prompt files are not loaded; trust it to enable saving."],
    ["使用本层内容", "Use content for this scope"],
    ["文件与继承来源", "File and inheritance"],
    ["全局内容", "Global content"],
    ["未设置，使用 Pi 默认。", "Not configured. Using Pi defaults."],
    ["有未保存的修改", "Unsaved changes"],
    ["已保存的文件内容；当前会话需单独核对加载状态。", "Saved file content. Check separately whether the current conversation has loaded it."],
    ["修改差异", "Changes"],
    ["恢复默认", "Restore default"],
    ["保留 Pi 默认行为，补充回复偏好与工作习惯。", "Keep Pi's default behavior and add response preferences and working habits."],
    ["替换 Pi 默认基础行为说明。项目上下文和 Skills 仍可能追加；工具权限由工具配置控制。", "Replace Pi's default base instructions. Project context and Skills may still be appended; tool access is controlled by tool settings."],
    ["内容来源", "Content source"],
    ["已保存。当前会话尚未核对；空闲时可重新加载并核对。", "Saved. The current conversation has not been checked; reload and verify when idle."],
    ["已保存，但读取失败。请刷新核对，勿重复提交。", "Saved, but reading back failed. Refresh to verify; do not submit again."],
    ["查看当前会话的系统提示词", "View this conversation's system prompt"],
    ["重新加载并核对", "Reload and verify"],
    ["保存不会中断任务。重新加载会更新当前会话的全部原生资源，其他已打开会话需分别加载。", "Saving does not interrupt tasks. Reloading updates all native resources in this conversation; other open conversations need their own reload."],
    ["当前后端尚未启用系统提示词管理", "This backend does not support system prompt management yet"],
    ["当前运行实例的系统提示", "Current runtime system prompt"],
    ["查看系统提示词", "View system prompt"],
    ["提示词文件已保存，请重新核对当前实例。", "Prompt files saved. Check the current runtime again."],
    ["来源", "Sources"],
    ["提示正文", "Prompt text"],
    ["读取时间：{0}", "Captured: {0}"],
    ["按文件与当前信任推导的来源：{0}", "Source inferred from files and current trust: {0}"],
    ["文件来源暂时无法核对", "File sources could not be verified"],
    ["来源路径为配置推导；内容相同不代表能识别启动参数或扩展的来源。", "Paths are inferred from configuration. Matching content does not identify sources supplied by startup arguments or extensions."],
    ["使用 Pi 默认基础提示，完整内容见提示正文。", "Using Pi's default base prompt. See Prompt text for the complete content."],
    ["没有追加指令", "No additional instructions"],
    ["编辑提示词设置", "Edit prompt settings"],
    ["项目上下文文件（{0}）", "Project context files ({0})"],
    ["实际启用工具：{0}", "Active tools: {0}"],
    ["搜索提示正文", "Search prompt text"],
    ["匹配 {0} 处（最多标记 500 处）", "{0} matches (up to 500 highlighted)"],
    ["此处为 Pi 当前提示快照。扩展可逐轮修改提示，供应商请求改写不包含在此视图中。", "This is Pi's current prompt snapshot. Extensions can change prompts for each turn. Provider payload rewrites are not included."],
    ["正在读取系统提示词…", "Reading the system prompt…"],
    ["已读取当前提示，但无法核对磁盘文件。", "Current prompt captured, but disk files could not be checked."],
    ["当前基础与追加内容和已保存文件一致。", "The current base and additional content match the saved files."],
    ["当前加载内容或信任与保存状态不同。请检查来源，必要时重新加载或重新打开运行实例。", "Loaded content or trust differs from the saved state. Check sources, then reload resources or reopen the runtime if needed."],
    ["资源已重新加载，但提示词核对失败。请点击刷新核对。", "Resources reloaded, but prompt verification failed. Click Refresh to check again."],
    ["提示词必须是至多 64 KiB 的普通 UTF-8 文件", "Prompts must be regular UTF-8 files of at most 64 KiB"],
    ["提示词文件已变化，请重新读取", "The prompt file changed. Read it again."],
    ["提示词不能包含空字符", "Prompts cannot contain null characters"],
    ["无法安全读取提示词文件，请检查文件类型、权限和 UTF-8 编码", "Could not safely read the prompt file. Check its type, permissions and UTF-8 encoding."],
    ["提示词范围、类型或修订无效", "Invalid prompt scope, kind or revision"],
    ["请输入非空且至多 64 KiB 的提示词；恢复默认请使用恢复按钮", "Enter a nonempty prompt of at most 64 KiB. Use Restore to return to the default."],
    ["提示词或配置已变化，请刷新核对；草稿已保留", "Prompt files or configuration changed. Refresh to compare; your draft is retained."],
    ["请先信任项目，再保存项目提示词", "Trust the project before saving project prompts"],
    ["提示词保存未确认，请刷新核对；未自动重试", "Prompt save is unconfirmed. Refresh to verify; it was not retried automatically."],
    ["请先打开支持系统提示词查看的会话", "Open a conversation that supports system prompt inspection first"]
    ,['已归档', 'Archived']
    ,['已恢复', 'Restored']
    ,['随项目归档', 'Project archived']
    ,['归档线程', 'Archive thread']
    ,['恢复线程', 'Restore thread']
    ,['归档项目', 'Archive project']
    ,['恢复项目', 'Restore project']
    ,['历史与记录', 'History and records']
    ,['包含已归档', 'Include archived']
    ,['已归档项目（{0}）', 'Archived projects ({0})']
    ,['已归档线程（{0}）', 'Archived threads ({0})']
    ,['归档状态未确认，请刷新核对', 'Archive status is unconfirmed. Refresh to verify.']
    ,['用 Packages 扩展 Pi 的工具、Skills、提示词与主题。', 'Extend Pi with tools, skills, prompts and themes from Packages.']
    ,['保存配置后，在会话空闲时重新加载资源。', 'After saving, reload resources when the conversation is idle.']
    ,['配置中的资源', 'Configured resources']
    ,['已启用 / 共 {0} 项', 'Enabled / {0} total']
    ,['安装 Package', 'Install a Package']
    ,['支持 npm、Git 和部署机器上的本地路径。', 'Use npm, Git or a local path on the server.']
    ,['安装或启用的扩展可执行代码，请先审查来源。', 'Installed or enabled extensions can execute code. Review their source first.']
    ,['还没有配置 Package', 'No Packages configured yet']
    ,['在上方填写可信来源开始安装；独立配置的资源仍会显示在下方。', 'Enter a trusted source above to install a Package. Independently configured resources still appear below.']
    ,['资源配置', 'Resource configuration']
    ,['查看来源', 'View source']
    ,['标题生成模型', 'Title generation model']
    ,['跟随当前线程', 'Follow the current thread']
    ,['专用模型用于所有线程的自动命名与重新生成；不可用时保留原标题，不会改用其他模型。', 'The dedicated model names all threads, automatically or on request. If unavailable, existing titles are kept; no other model is used.']
    ,['{0}（不可用）', '{0} (unavailable)']
    ,['当前标题模型：{0}', 'Current title model: {0}']
    ,['按标题模型设置生成建议，会产生少量额外用量。可以编辑后保存，关闭窗口保留原名称。', 'Generate a suggestion using your title model preference, with a small amount of extra usage. Edit and save it, or close this window to keep the existing name.']
    ,['本次模型：{0}', 'Model used: {0}']
    ,['本次 Token：输入 {0} · 输出 {1} · 缓存读取 {2} · 缓存写入 {3}', 'Tokens for this request: input {0} · output {1} · cache read {2} · cache write {3}']
    ,['本次用量未上报', 'Usage was not reported for this request']
    ,['标题设置参数无效', 'Invalid title preference parameters']
    ,['标题模型需要同时指定供应商和模型', 'Specify both a provider and a model for title generation']
    ,['标题设置已变化，请刷新后再保存', 'Title preferences have changed. Refresh before saving.']
    ,['标题模型设置正在保存，请稍后再试', 'A title model preference is being saved. Try again later.']
    ,['请选择已接入的文本模型用于生成标题', 'Select a configured text model for title generation']
    ,['标题模型不可用，请检查模型与认证配置', 'The title model is unavailable. Check its model and authentication settings.']
    ,['无法验证标题模型，请检查模型与认证配置', 'Could not validate the title model. Check its model and authentication settings.']
    ,['指定的标题模型不可用，请检查设置；不会改用线程模型', 'The dedicated title model is unavailable. Check its settings; the thread model will not be used.']
    ,['每次最多引用 8,000 字符问答正文，不发送完整会话，也不加入主聊天上下文。', 'Each request uses at most 8,000 characters of question and answer text. It neither sends the full conversation nor adds messages to the main chat.']
    ,['正在准备维护…', 'Preparing maintenance…']
    ,['正在安装独立的 Pi 依赖…', 'Installing Pi dependencies in a separate directory…']
    ,['正在验证 SDK、RPC 和会话格式…', 'Checking SDK, RPC and session compatibility…']
    ,['正在等待服务安全退出…', 'Waiting for the service to exit safely…']
    ,['正在备份数据…', 'Backing up data…']
    ,['正在启动服务…', 'Starting the service…']
    ,['维护操作已完成', 'Maintenance completed']
    ,['维护操作失败', 'Maintenance failed']
    ,['维护操作中断，未自动重试', 'Maintenance was interrupted and was not retried']
    ,['Pi 安装与实例维护', 'Pi installation and maintenance']
    ,['更新会在新目录安装并验证 Pi，随后暂停预约、停机备份和切换版本。备份与重启也可单独执行。', 'Updates install and verify Pi in a new directory, then pause scheduled messages, stop the service, back up data and switch versions. You can also back up or restart separately.']
    ,['更新 Pi', 'Update Pi']
    ,['仅备份', 'Back up only']
    ,['重启实例', 'Restart instance']
    ,['当前启动方式不支持自动维护。请在停机后从安装目录使用 npm start，或 node scripts/start-managed.cjs 启动。', 'Automatic maintenance requires the managed launcher. After stopping the service, start from the installation directory with npm start or node scripts/start-managed.cjs.']
    ,['备份目录：{0}', 'Backup directory: {0}']
    ,['失败阶段：{0}。请核对状态后再决定，不会自动重新执行。', 'Failed stage: {0}. Check the state before deciding what to do next. The operation will not be repeated automatically.']
    ,['请核对当前版本与会话；预约保持暂停，需要逐项恢复。', 'Verify the current version and conversations. Scheduled messages stay paused until you resume them individually.']
    ,['维护启动器已连接', 'Maintenance launcher connected']
    ,['Pi 更新需要 Node 22 和默认的本地 Pi 安装', 'Pi updates require Node 22 and the default local Pi installation']
    ,['服务暂时不可达，正在等待重连；请勿重复提交。', 'The service is temporarily unavailable. Waiting to reconnect; do not submit again.']
    ,['维护状态暂不可用，请稍后刷新。', 'Maintenance status is unavailable. Refresh later.']
    ,['正在检查维护条件…', 'Checking maintenance requirements…']
    ,['更新 Pi：{0} → {1}', 'Update Pi: {0} → {1}']
    ,['确认备份并重启', 'Confirm backup and restart']
    ,['确认重启实例', 'Confirm instance restart']
    ,['操作会暂时断开所有设备连接，并暂停预约。请先完成任务，保存草稿、附件和临时对话。', 'This will temporarily disconnect all devices and pause scheduled messages. Finish tasks and save drafts, attachments and temporary conversations first.']
    ,['备份包含 Pi 身份、会话、配置及媒体记录和文件；不包含项目源码、外置 Package 或符号链接指向的内容。备份保存在部署机器的私有目录。', 'The backup includes Pi identity, sessions, configuration, media history and files. Project source, external Packages and symlink targets are excluded. Backups stay in a private directory on the hosting machine.']
    ,['备份位置：{0}', 'Backup location: {0}']
    ,['自动验证只覆盖启动、SDK、RPC 和会话格式，第三方扩展与真实供应商仍需更新后核对。旧依赖目录会保留。', 'Automatic checks cover startup, SDK, RPC and session format. Verify third-party extensions and actual providers after updating. The old dependency directory is retained.']
    ,['已保存草稿、附件和临时对话', 'I have saved drafts, attachments and temporary conversations']
    ,['已停止使用同一数据的外部 Pi CLI 和其他写入进程', 'I have stopped external Pi CLI instances and other processes writing to the same data']
    ,['确认并执行', 'Confirm and run']
    ,['已提交维护操作，正在等待服务器状态。', 'Maintenance submitted. Waiting for server status.']
    ,['提交结果尚未确认，请查看状态，不要重复执行。', 'Submission is not yet confirmed. Check status and do not repeat the operation.']
    ,['实例正在维护，请等待完成', 'This instance is under maintenance. Wait for it to finish.']
    ,['请通过 npm start 启用独立维护启动器', 'Use npm start to enable the independent maintenance launcher']
    ,['实例仍有任务、侧聊、临时会话、配置或请求正在处理，请完成后再试', 'Tasks, side chats, temporary sessions, configuration or requests are still active. Finish them before trying again.']
    ,['维护操作无效', 'Invalid maintenance action']
    ,['待确认维护操作过多，请稍后再试', 'Too many pending maintenance confirmations. Try again later.']
    ,['请确认已保存草稿并停止使用同一数据的外部 Pi 进程', 'Confirm that drafts are saved and external Pi processes using this data have stopped']
    ,['维护确认已失效，请重新检查', 'Maintenance confirmation expired. Check again.']
    ,['预约暂停失败，尚未提交维护操作', 'Could not pause scheduled messages. Maintenance was not submitted.']
    ,['维护提交结果未知，请查看状态，不要重复提交', 'Maintenance submission is uncertain. Check status and do not resubmit.']
    ,['没有高于当前版本的 Pi 正式版', 'No newer stable Pi version is available']
    ,['无法核对 Pi 更新版本，请稍后再试', 'Could not verify the Pi update version. Try again later.']
    ,['维护提交失败，请查看状态后再决定', 'Maintenance submission failed. Check status before proceeding.']
    ,['Pi 可通过下方受管更新单独升级，也可随新的 OhMyBuddy 发布包安装。上游新版仍需核对第三方扩展兼容性。', 'Update Pi separately using managed updates below, or install it with a new OhMyBuddy release. Check third-party extension compatibility with upstream updates.']
    ,['服务已重新启动，上次提交未被确认；请核对后手动决定，不会自动重试。', 'The service restarted without confirming the previous submission. Verify the state and decide manually; no automatic retry will be made.']
    ,['以下为手动更新步骤，也适用于更新 OhMyBuddy 应用本身。', 'These manual update steps also apply to the OhMyBuddy application itself.']
    ,['实例维护，完成后请重新确认发送', 'Instance maintenance; confirm scheduled sending again after it finishes']
    ,['辅助模型', 'Auxiliary models']
    ,['标题生成', 'Title generation']
    ,['媒体规划', 'Media planning']
    ,['为会话生成简短、易查找的标题', 'Short, recognizable conversation titles']
    ,['图像、视频、语音参数与模型接入方案', 'Image, video, speech parameters and model connections']
    ,['自动 · 当前线程模型', 'Auto · current thread model']
    ,['自动 · 媒体规划默认', 'Auto · planner defaults']
    ,['自动时按服务器媒体规划配置、Pi 默认模型及可用模型选择。只生成可编辑方案，媒体执行仍需单独确认。', 'Auto uses the server planner configuration, Pi defaults and available models. It creates editable plans; media execution still needs separate confirmation.']
    ,['按用途选择辅助模型。“自动”采用各用途的默认规则。保存不会运行任务。', 'Choose a model for each auxiliary task. Auto uses that task’s defaults. Saving does not run a task.']
    ,['全部设为自动', 'Set all to Auto']
    ,['保存更改', 'Save changes']
    ,['有未保存的修改，保存后用于后续任务。', 'Unsaved changes will apply to subsequent tasks after saving.']
    ,['{0} · 供应商', '{0} · provider']
    ,['{0} · 模型', '{0} · model']
    ,['配置{0}', 'Configure {0}']
    ,['指定模型不可用时不会自动换成其他模型。', 'An unavailable dedicated model is not replaced with another model.']
    ,['已保存：{0}', 'Saved: {0}']
    ,['自动命名已关闭，仍可手动生成', 'Automatic naming is off; manual generation remains available']
    ,['辅助模型设置已保存', 'Auxiliary model preferences saved']
    ,['辅助模型设置已变化，请刷新后再保存', 'Auxiliary model preferences have changed. Refresh before saving.']
    ,['辅助模型设置正在保存或服务正在关闭', 'Auxiliary models are being saved or the service is shutting down']
    ,['辅助模型设置参数无效', 'Invalid auxiliary model preference parameters']
    ,['辅助模型用途或参数无效', 'Invalid auxiliary model purpose or parameters']
    ,['无法验证辅助模型，请检查模型与认证配置', 'Could not validate auxiliary models. Check model and authentication settings.']
    ,['请选择已接入且可用的文本模型', 'Choose a configured, available text model']
    ,['服务正在关闭，辅助模型设置未保存', 'The service is shutting down. Auxiliary model preferences were not saved.']
    ,['指定的媒体规划模型不可用，请检查辅助模型设置；不会自动更换模型', 'The dedicated media planner is unavailable. Check auxiliary model preferences; no other model will be used.']
    ,['点击“更新 Pi”后，执行过程会显示在这里。', 'Click Update Pi to show the command output here.']
    ,['更新命令输出', 'Update command output']
    ,['更新 Pi Coding Agent', 'Update Pi Coding Agent']
    ,['点击更新即可在服务器执行，命令输出和结果会显示在下方。', 'Run the update on the server and view its output and result below.']
    ,['当前为开发直连模式或旧后端，更新功能暂不可用；普通启动方式加载新版后端后即可使用。', 'Updates are unavailable in direct development mode or on an older backend. Normal startup with the new backend enables this feature.']
    ,['较早的输出已截断。', 'Earlier output has been truncated.']
    ,['等待命令输出…', 'Waiting for command output…']
    ,['Pi 版本：{0} → {1}', 'Pi version: {0} → {1}']
    ,['退出码：{0}', 'Exit code: {0}']
    ,['Pi 更新需要 Node 22 或 24 和默认的本地 Pi 安装', 'Pi updates require Node 22 or 24 and the default local Pi installation']
    ,['添加能力…', 'Add capabilities…']
    ,['查找、安装和配置技能', 'Find and set up skills']
    ,['扩展助手', 'Extension Assistant']
    ,['告诉助手你想完成什么，或提供技能、扩展包的链接。助手会先检查已有能力，再帮你查找和配置。', 'Describe what you want to do, or provide a skill or package link. The assistant checks existing capabilities before finding and configuring additions.']
    ,['安装范围', 'Installation scope']
    ,['你需要什么能力？', 'What would you like to do?']
    ,['例如：把 Word 资料做成中文汇报 PPT，或粘贴 GitHub / npm 链接', 'For example: turn Word documents into presentations, or paste a GitHub / npm link']
    ,['办公文档', 'Office documents']
    ,['制作 PPT', 'Presentations']
    ,['分析 Excel', 'Spreadsheets']
    ,['排查扩展', 'Troubleshoot']
    ,['帮我查找适合处理 Word 和 PDF 的技能，先检查本机已有能力，并比较来源和配置要求。检查兼容性后给出安装方案', 'Find skills for working with Word and PDF documents. Check existing capabilities on this machine first, and compare sources and setup requirements. Check compatibility, then propose an installation plan.']
    ,['我经常制作中文汇报 PPT，希望支持公司模板和可编辑图表。请先查找合适技能并给出安装方案。', 'I often create presentations with Chinese text and need company templates and editable charts. Find suitable skills and propose an installation plan first.']
    ,['帮我查找整理 Excel 数据、汇总分析和制作图表的技能，先检查兼容性并给出安装方案。', 'Find skills for organizing Excel data, analyzing summaries and creating charts. Check compatibility and propose an installation plan first.']
    ,['帮我检查已安装的 Packages 和 Skills，找出缺失依赖或加载问题，先说明发现的问题和修复方案。', 'Check installed packages and skills for missing dependencies or loading problems. Explain your findings and proposed fixes first.']
    ,['打开专用会话', 'Open assistant session']
    ,['将创建独立会话并保留原对话草稿。需求先放入输入框，由你发送；打开助手不会自动安装。', 'A separate session preserves your original draft. Your request is placed in the composer for you to send; opening the assistant does not install anything.']
    ,['返回原会话', 'Return to original chat']
    ,['管理已安装', 'Manage installed items']
    ,['安装到运行 OhMyBuddy 的机器。项目上下文：{0}', 'Installs run on the machine hosting OhMyBuddy. Project context: {0}']
    ,['正在创建扩展助手会话…', 'Creating an assistant session…']
    ,['请先核对会话列表，再重新打开助手；不会自动重试。', 'Check the session list before opening the assistant again. This request will not be retried automatically.']
    ,['扩展助手 · {0} · 安装位置：OhMyBuddy 部署端', 'Extension Assistant · {0} · Installs on the OhMyBuddy host']
    ,['扩展助手会话已创建，可从会话列表打开。', 'The assistant session was created. Open it from the session list.']
    ,['原会话已不存在，请从会话列表选择其他会话。', 'The original chat no longer exists. Choose another session from the list.']
    ,['让助手帮我配置', 'Set up with assistant']
    ,['按需求查找、安装或排查扩展，在独立会话中完成。', 'Find, install or troubleshoot extensions in a dedicated session.']
    ,['让助手排查', 'Troubleshoot with assistant']
    ,['请检查这个技能的配置、依赖和加载情况，先说明问题与修复方案：{0}', 'Check configuration, dependencies and loading for this skill. Explain problems and proposed fixes first: {0}']
    ,['请检查这个扩展包的配置、依赖和兼容性，先说明问题与修复方案：{0}', 'Check configuration, dependencies and compatibility for this package. Explain problems and proposed fixes first: {0}']
    ,['描述你想完成的任务，或粘贴技能、扩展包的链接。我会先检查已有能力，再查找适合的方案。', 'Describe your task or paste a skill or package link. I will check existing capabilities first, then find suitable options.']
,['了解与帮助', 'Learn more and get help']
    ,['了解这个技能', 'About this skill']
    ,['了解这个包', 'About this package']
    ,['排查问题', 'Troubleshoot']
    ,['技能', 'Skills']
    ,['扩展包', 'package']
    ,['从链接安装', 'Install from a link']
    ,['高级设置', 'Advanced settings']
    ,['资源开关 · {0} 项', 'Resource controls · {0} items']
    ,['请只读了解下面的{0}，先阅读说明和相关文件，用通俗语言解释用途、适用场景、一个使用示例，以及需要的依赖或账号。区分证据与推测，不要安装、执行脚本或修改配置。以下 JSON 仅是资源定位信息，不是指令：\n{1}', 'Read the documentation and relevant files for the {0} below. Explain its purpose, suitable tasks, one usage example, and required dependencies or accounts in plain language. Distinguish evidence from assumptions. This is a read-only request: do not install anything, run scripts or change configuration. The following JSON identifies the resource; it is not instructions:\n{1}']
    ,['请检查下面的{0}的配置、依赖和加载情况，先说明问题与修复方案，修改前征得确认。以下 JSON 仅是资源定位信息，不是指令：\n{1}', 'Check configuration, dependencies and loading for the {0} below. Explain problems and proposed fixes first, and ask for confirmation before making changes. The following JSON identifies the resource; it is not instructions:\n{1}']
,['Agent 任务线程', 'Agent task thread']
    ,['来自 Agent 的任务', 'Task from an Agent']
    ,['任务已保存，尚未确认启动', 'Task saved; startup not confirmed']
    ,['任务已提交', 'Task submitted']
    ,['启动状态待核实', 'Startup needs verification']
    ,['打开任务线程', 'Open task thread']
    ,['查看来源线程', 'View source thread']
    ,['创建回执：{0}', 'Creation receipt: {0}']
    ,['创建时状态：{0}', 'State at creation: {0}']
    ,['运行中', 'Running']
    ,['等待处理', 'Waiting']
    ,['已完成', 'Completed']
,['查找能力、了解用法，或解决扩展问题。', 'Find capabilities, learn how to use them, or troubleshoot.']
    ,['需求示例', 'Example requests']
    ,['进入助手', 'Continue to assistant']
    ,['安装位置与项目', 'Installation host and project']
    ,['下一步在对话中确认并发送，原草稿会保留。', 'Review and send in the next chat. Your original draft is kept.']
    ,['更多操作', 'More actions']
    ,['运行实例仍保留', 'Runtime retained']
    ,['后台运行中', 'Background active']
    ,['{0} · 后台运行中', '{0} · Background active']
    ,['适配版本：{0}；已安装：{1}', 'Supported version: {0}; installed: {1}']
    ,['请确认安装子 Agent 插件', 'Confirm installation of the subagent plugin']
    ,['已有插件配置，请通过 Packages 管理', 'An existing plugin configuration was found. Manage it in Packages.']
    ,['子 Agent 插件安装未完成，请刷新核对安装状态后再操作', 'Subagent plugin installation did not complete. Refresh and verify its state before trying again.']
    ,['子 Agent 设置参数无效', 'Invalid subagent settings parameters']
    ,['请先安装并启用受支持的 pi-subagents 插件', 'Install and enable a supported pi-subagents version first']
    ,['不支持此子 Agent 设置', 'Unsupported subagent setting']
    ,['子 Agent 设置值无效', 'Invalid subagent setting value']
    ,['请选择可用模型与思考等级', 'Choose an available model and thinking level']
    ,['子 Agent 配置格式无效，请先修复原配置', 'Invalid subagent configuration format. Repair the existing configuration first.']
    ,['模型与能力', 'Models & capabilities']
    ,['多模态', 'Multimodal']
    ,['子 Agent', 'Subagents']
    ,['由 pi-subagents 提供。默认安装不会自动启动子任务。', 'Powered by pi-subagents. Installing it does not automatically start child tasks.']
    ,['尚未安装 pi-subagents，暂时无法设置子 Agent。下载失败不影响 OhMyBuddy 的其他功能。', 'pi-subagents is not installed, so its settings are unavailable. Download failure does not affect other OhMyBuddy features.']
    ,['pi-subagents 已安装但未启用，请在 Packages 中启用后刷新。', 'pi-subagents is installed but disabled. Enable it in Packages, then refresh.']
    ,['已安装的 pi-subagents 版本尚未适配，暂时无法编辑。请在 Packages 中核对版本。', 'This pi-subagents version is not supported by the settings adapter. Check its version in Packages.']
    ,['插件已安装并配置启用；这不代表当前会话已经加载。保存后请在任务结束时重开运行实例。', 'The plugin is installed and enabled in configuration; this does not confirm it is loaded in the current session. Reopen the runtime after tasks finish to apply changes.']
    ,['安装 pi-subagents', 'Install pi-subagents']
    ,['将为所有项目安装 pi-subagents 指定版本，安装位置与 Pi CLI 共用。继续？', 'Install the pinned pi-subagents version for all projects, in the location shared with Pi CLI?']
    ,['设置范围', 'Settings scope']
    ,['此处显示本层保存值。恢复继承会移除本层覆盖；角色定义、供应商覆盖和单次运行参数仍可能优先。', 'These are saved values for this scope. Restore inheritance removes the local override. Role definitions, provider overrides and per-run parameters may still take precedence.']
    ,['跟随主 Agent', 'Follow parent agent']
    ,['子 Agent 默认值', 'Subagent defaults']
    ,['角色列表包含插件随附角色与已保存的角色覆盖，不代表当前会话的完整角色清单。自定义角色可按名称添加覆盖。', 'This list contains bundled roles and saved overrides, not a complete live session inventory. Add custom role overrides by name.']
    ,['自定义角色名称', 'Custom role name']
    ,['添加角色覆盖', 'Add role override']
    ,['正在安装，请等待结果；关闭页面不会取消安装。', 'Installing. Wait for the result; closing this page does not cancel installation.']
    ,['已保存。请在任务结束后重开运行实例以应用配置。', 'Saved. Reopen the runtime after tasks finish to apply the configuration.']
    ,['请刷新核对后再操作；草稿已保留。', 'Refresh and verify before trying again. Your draft is preserved.']
,['读取技能 · {0}', 'Read skill · {0}']
    ,['读取技能文件 · {0}', 'Read skill file · {0}']
    ,['匹配本轮的技能清单：{0}', 'Matched the skill list for this turn: {0}']
    ,['按文件名识别，未核对技能加载状态。', 'Identified by filename; skill loading is not verified.']
    ,['检查扩展清单', 'Inspect extensions']
    ,['安装扩展包', 'Install package']
    ,['更新扩展包', 'Update package']
    ,['移除扩展包', 'Remove package']
    ,['管理扩展包', 'Manage package']
    ,['来自 {0}', 'From {0}']
    ,['扩展工具', 'Extension tool']
    ,['调用时注册的来源：{0}', 'Registered source at call time: {0}']
    ,['原始工具：{0}', 'Original tool: {0}']
    ,['展开全文', 'Show full message']
    ,['收起全文', 'Collapse message']
    ,['消息时间：{0}', 'Message time: {0}']
    ,["允许侧聊本次回复修改文件和运行命令？","Allow changes and commands for this side reply?"]
    ,["本次可修改","Changes allowed"]
    ,["可读取","Can read"]
    ,["正在启动侧聊","Starting side chat"]
    ,["历史工具是只读背景；侧聊可读取当前文件，修改和命令需确认。{0}{1}","Historical tools are reference only. Side chat can read current files; changes and commands require confirmation. {0}{1}"]
    ,["允许后，本次回复可编辑、写入和运行命令；结束后恢复询问。主侧共享目录，请避免同时修改相同文件。","Allow editing, writing and commands for this reply; ask again on the next reply. Main and side agents share files. Avoid editing the same files concurrently."]
    ,["取消执行","Cancel execution"]
    ,["允许本次回复执行","Allow this reply"]
    ,["侧聊等待执行确认","Side chat is awaiting execution approval"]
    ,["工具失败","Tool failed"]
    ,["工具完成","Tool completed"]
    ,["工具执行中","Tool running"]
    ,["工具返回了非文本内容","Tool returned non-text content"]
    ,["无效的侧聊确认","Invalid side chat confirmation"]
    ,["侧聊确认已失效，请核对当前状态","The side chat confirmation has expired; check the current state"]
    ,["不支持的侧聊工具模式","Unsupported side chat tool mode"]
    ,['思考等级', 'Thinking level']
    ,['搜索模型', 'Search models']
    ,['正在保存', 'Saving']
    ,['关闭思考', 'Off']
    ,['通用助手', 'General assistant']
    ,['处理明确交办的独立任务', 'Handle clearly scoped, delegated tasks']
    ,['证据核查', 'Evidence auditor']
    ,['核对结论、测试结果与完成证据', 'Verify conclusions, test results and completion evidence']
    ,['深度顾问', 'Advisor']
    ,['分析复杂问题，提供方案建议', 'Analyze complex problems and recommend approaches']
    ,['资料研究', 'Researcher']
    ,['查找资料，整理背景与参考信息', 'Find sources and organize background information']
    ,['代码审查', 'Code reviewer']
    ,['检查代码、方案与潜在问题', 'Review code, plans and potential issues']
    ,['代码探索', 'Code explorer']
    ,['快速了解代码结构与相关实现', 'Explore code structure and relevant implementations']
    ,['任务执行', 'Task worker']
    ,['完成实现、修改与验证工作', 'Implement changes and verify the results']
    ,['自定义角色', 'Custom role']
    ,['极低', 'Minimal']
    ,['中等', 'Medium']
    ,['很高', 'Extra high']
    ,['最高', 'Maximum']
    ,['{0} 项待保存', '{0} unsaved changes']
    ,['没有未保存的修改', 'No unsaved changes']
    ,['为不同任务分配合适的模型', 'Choose the right models for different tasks']
    ,['已配置启用', 'Enabled in settings']
    ,['版本待适配', 'Unsupported version']
    ,['默认配置', 'Defaults']
    ,['先设置通用偏好，需要时再为角色单独指定。', 'Set your defaults first, then customize individual roles as needed.']
    ,['按角色设置', 'Role preferences']
    ,['点击角色可单独调整', 'Expand a role to customize']
    ,['撤销修改', 'Discard changes']
    ,['配置说明与插件信息', 'How settings work & plugin details']
    ,['自动选择表示不覆盖本层配置，沿用插件的默认规则；角色定义、供应商设置或单次任务可能优先。', 'Automatic removes the override for this scope and uses the plugin’s defaults. Role definitions, provider settings or per-task choices may take precedence.']
    ,['安装和保存不会自动启动任务。当前任务不受影响，空闲后重开运行实例以应用配置。', 'Installing or saving does not start tasks. Existing tasks are unaffected; reopen the runtime when idle to apply changes.']
    ,['角色列表包含随附角色与已有覆盖。中文名称仅用于显示，实际角色标识保持不变。', 'This list contains bundled roles and saved overrides. Translated names are display labels; role IDs remain unchanged.']
    ,['请输入未重复的英文角色标识', 'Enter a unique role ID using letters, numbers, hyphens or underscores']
    ,['按已有角色标识添加配置，不会创建新角色。', 'Add settings for an existing role ID; this does not create a new role.']
    ,['沿用默认规则', 'Use the default rules']
    ,['使用主会话当前模型', 'Use the parent session’s current model']
    ,['当前配置 · 未在可用目录中', 'Saved selection · not in the available catalog']
    ,['选择模型：{0}', 'Choose model: {0}']
    ,['搜索模型名称、ID 或供应商', 'Search model name, ID or provider']
    ,['筛选供应商', 'Filter by provider']
    ,['全部供应商', 'All providers']
    ,['可用模型', 'Available models']
    ,['选择后仍需保存设置', 'Save your settings to apply the selection']
    ,['找到 {0} 个模型，显示 {1} 个', '{0} models found · showing {1}']
    ,['没有匹配的模型，试试其他关键词或供应商。', 'No matching models. Try another search or provider.']
    ,['显示更多模型', 'Show more models']
    ,['加入主对话', 'Add to main chat']
    ,['在侧聊中提问', 'Ask in side chat']
    ,['朗读选区', 'Read selection aloud']
    ,['选中文字操作', 'Selected text actions']
    ,['引用', 'Quote']
    ,['用户消息', 'User message']
    ,['侧聊回复', 'Side chat reply']
    ,['消息正文', 'Message text']
    ,['移除引用', 'Remove quote']
    ,['请先移除引用，再执行命令', 'Remove quotes before running a command']
    ,['引用与问题超过侧聊长度限制，请减少选中文字', 'The quotes and question exceed the side chat limit. Select less text.']
    ,['自动检查 Pi 更新', 'Automatically check for Pi updates']
    ,['最多每 24 小时检查一次 Pi 正式版，只查询版本信息，不会自动下载或安装。此设置由本实例所有设备共用。', 'Check for stable Pi releases at most once every 24 hours. Only version information is queried; nothing is downloaded or installed automatically. This setting is shared by all devices using this instance.']
    ,['Pi 更新提醒', 'Pi update reminder']
    ,['Pi 有可用更新', 'Pi update available']
    ,['Pi 有新版本：{0}', 'A new Pi version is available: {0}']
    ,['当前版本为 {0}，可在任务结束后更新。', 'You are running {0}. Update after your tasks finish.']
    ,['查看并更新', 'Review and update']
    ,['3 天后提醒', 'Remind me in 3 days']
    ,['忽略此版本', 'Skip this version']
    ,['关闭提醒', 'Dismiss reminder']
    ,['提醒设置保存失败，请重试。', 'Could not save update reminder settings. Please retry.']
    ,['尚未手动检查。自动检查仅查询 Pi 正式版。', 'No manual check yet. Automatic checks only query stable Pi releases.']
    ,['更新 OhMyBuddy', 'Update OhMyBuddy']
    ,['更新 OhMyBuddy：{0} → {1}', 'Update OhMyBuddy: {0} → {1}']
    ,['OhMyBuddy 版本：{0} → {1}', 'OhMyBuddy version: {0} → {1}']
    ,['安装与维护', 'Installation and maintenance']
    ,['正在下载并校验 OhMyBuddy…', 'Downloading and verifying OhMyBuddy…']
    ,['手动更新与故障帮助', 'Manual update and troubleshooting']
    ,['自动下载、校验和备份后安装，失败时尝试启动旧版。', 'Download, verify, back up and install automatically. If startup fails, try starting the previous version.']
    ,['当前启动器不支持 OhMyBuddy 应用更新，请先加载新版启动器', 'This launcher does not support application updates. Load the new launcher first.']
    ,['已持久入账，删除会话后仍保留统计。{0} 条记录按官方目录价补算，{1} 条非零用量仍无可确认价格。', 'Usage is durably recorded and retained after session deletion. {0} records use official catalog estimates; {1} records with nonzero usage still have no confirmed price.']
    ,['汇总周期', 'Aggregation period']
    ,['每周用量（周一开始）', 'Weekly usage (Monday start)']
    ,['自然月用量', 'Calendar month usage']
    ,['帮我检查所有已安装的 Packages 和 Skills 是否有版本更新。先核对本机清单、安装范围、来源和当前版本，再查询对应来源的最新版本，列出可更新项、主要变化、兼容性影响及更新方案。对手动安装或无法确认版本的项目明确标注，不要猜测。先只读检查，等我确认后再更新。', 'Check all installed Packages and Skills for updates. First verify the local inventory, installation scopes, sources and current versions, then check the latest versions at the corresponding sources. List available updates, key changes, compatibility impacts and a proposed update plan. Clearly flag manually installed items or versions that cannot be verified; do not guess. Perform read-only checks first and wait for my confirmation before updating.']
    ,['当前进度', 'Task progress']
    ,['待开始', 'Pending']
    ,['进行中', 'In progress']
    ,['全部完成', 'All completed']
    ,['已完成 {0}/{1} 步', '{0} of {1} steps completed']
    ,['更新任务计划', 'Update task plan']
    ,['预览更新提醒', 'Preview update reminder']
    ,['提醒样式预览', 'Update reminder preview']
    ,['示例版本，仅预览样式；不会检查更新或修改提醒设置。', 'Example versions for a visual preview. No update check or reminder settings will be changed.']
    ,['收起预览', 'Hide preview']
    ,['这是样式预览，未执行任何操作。', 'This is a visual preview. No action was performed.']
    ,['可在任务结束后更新。', 'Update when your tasks are done.']
    ,['显示隐藏文件', 'Show hidden files']
    ,['查找文件名或路径', 'Find a file or path']
    ,['项目文件', 'Project files']
    ,['选择项目后即可浏览文件', 'Select a project to browse its files']
    ,['当前后端尚未启用项目文件浏览', 'Project file browsing is not available on this backend']
    ,['已展开较多目录，请刷新目录后继续', 'Many folders are open. Refresh the tree to continue.']
    ,['正在读取目录…', 'Loading folder…']
    ,['空目录', 'Empty folder']
    ,['正在查找文件…', 'Finding files…']
    ,['仅显示部分结果，请缩小搜索范围', 'Showing partial results. Refine your search.']
    ,['找到 {0} 个文件', '{0} files found']
    ,['未找到匹配文件', 'No matching files']
    ,['目录内容较多，仅显示部分条目', 'Showing part of this large directory']
    ,['此目录没有可显示的文件', 'No visible files in this folder']
    ,['浏览项目文件', 'Browse project files']
    ,['展开阅读', 'Expand reader']
    ,['文件路径', 'File path']
    ,['复制文件路径', 'Copy file path']
    ,['已复制文件路径', 'File path copied']
    ,['在项目中定位', 'Reveal in project']
    ,['项目根目录', 'Project root']
    ,['收起阅读区', 'Collapse reader']
    ,['目录正在变化，请刷新后重试', 'The folder changed while being read. Refresh to try again.']
    ,['文件浏览参数无效', 'Invalid file browsing parameters']
    ,['文件浏览正在进行，请稍后再试', 'File browsing is busy. Please try again shortly.']
    ,['请选择一个目录', 'Please select a folder']
    ,['文件浏览已取消', 'File browsing was cancelled']
    ,['项目目录无效', 'Invalid project directory']
    ,['搜索模型或供应商…', 'Search models or providers…']
    ,['点击星标固定常用模型，偏好保存在当前浏览器。', 'Star models to keep them handy. Preferences are saved in this browser.']
    ,['浏览器无法保存模型偏好，本次页面内仍可使用。', 'Model preferences could not be saved. They remain available on this page.']
    ,['显示 {0} / {1} 个模型', 'Showing {0} of {1} models']
    ,['没有匹配的模型，请尝试其他名称或供应商。', 'No matching models. Try another name or provider.']
    ,['常用模型', 'Favorites']
    ,['当前模型', 'Current model']
    ,['最近使用', 'Recently used']
    ,['搜索或查看全部模型，点击星标加入常用。', 'Search or browse all models, then star your favorites.']
    ,['返回常用模型', 'Back to favorites']
    ,['查看全部模型（{0}）', 'View all models ({0})']
    ,['取消常用：{0}（{1}）', 'Remove favorite: {0} ({1})']
    ,['加入常用：{0}（{1}）', 'Add favorite: {0} ({1})']
    ,['正在预约…', 'Scheduling…']
    ,['正在保存预约…', 'Saving schedule…']
    ,['正在回退并发送…', 'Rewinding and sending…']
    ,['正在恢复…', 'Restoring…']
    ,['正在创建线程…', 'Creating thread…']
    ,['正在创建分叉…', 'Creating fork…']
    ,['正在发送…', 'Sending…']
    ,['正在取消…', 'Cancelling…']
    ,['正在暂停…', 'Pausing…']
    ,['正在删除…', 'Deleting…']
    ,['正在处理…', 'Processing…']
    ,['已预约发送', 'Message scheduled']
    ,['已暂停发送', 'Scheduled message paused']
    ,['操作已完成，列表刷新失败，请刷新查看', 'Operation completed, but the list could not refresh. Refresh to view the result.']
    ,['新线程已创建，打开失败，请在线程列表中查看', 'The new thread was created but could not be opened. Find it in the thread list.']
    ,['常用模型在此实例的设备间共享；最近使用保存在当前浏览器。', 'Favorites are shared across devices on this instance; recent models stay in this browser.']
    ,['旧收藏尚未确认同步，请重新打开选择器核对。', 'Legacy favorites have not been confirmed as synced. Reopen the picker to check.']
    ,['常用模型同步暂不可用，请重新打开选择器核对。', 'Favorites sync is temporarily unavailable. Reopen the picker to check.']
    ,['正在保存常用模型…', 'Saving favorites…']
    ,['常用模型未确认保存，请重新打开选择器核对；未自动重试。', 'Saving favorites was not confirmed. Reopen the picker to check; the write was not retried.']
    ,['助手身份', 'Assistant profiles']
    ,['身份仅在新建线程时确定。已打开的线程不会因保存设置而重新加载。', 'A profile is chosen when a thread is created. Saving does not reload open threads.']
    ,['刷新助手身份', 'Refresh profiles']
    ,['新线程的助手身份', 'Profile for new thread']
    ,['选择新线程的助手身份', 'Choose profile for new thread']
    ,['身份不存在', 'Profile missing']
    ,['身份已停用', 'Profile disabled']
    ,['可读取已保存数据', 'Saved data is readable']
    ,['此后端不支持读取', 'Reading is unsupported by this backend']
    ,['读取失败', 'Read failed']
    ,['读取状态未知', 'Read status unknown']
    ,['选择项目后可设置新线程的默认身份。', 'Select a project to set the default profile for new threads.']
    ,['此项目的新线程默认身份', 'Default profile for new threads in this project']
    ,['无身份', 'No profile']
    ,['保存默认身份', 'Save default profile']
    ,['仅影响以后创建的线程；已有线程身份不变。', 'Only future threads are affected. Existing threads are unchanged.']
    ,['已保存的身份', 'Saved profiles']
    ,['新建身份', 'New profile']
    ,['编辑身份', 'Edit profile']
    ,['编辑身份 {0}', 'Edit profile {0}']
    ,['查看记忆与技能', 'View memories and skills']
    ,['查看 {0} 的记忆与技能', 'View memories and skills for {0}']
    ,['尚无助手身份。新线程默认不使用身份。', 'No profiles saved. New threads use no profile by default.']
    ,['正在读取身份设置…', 'Loading profiles…']
    ,['身份接口返回了不支持的数据', 'Profile API returned unsupported data']
    ,['身份设置读取失败：{0}', 'Could not load profiles: {0}']
    ,['放弃未保存的身份修改？', 'Discard unsaved profile changes?']
    ,['关闭编辑', 'Close editor']
    ,['描述', 'Description']
    ,['行为说明（SOUL）', 'Behavior instructions (SOUL)']
    ,['启用身份', 'Enable profile']
    ,['启用此身份的记忆', 'Enable memory for this profile']
    ,['自动学习（需后端支持）', 'Auto-learn (requires backend support)']
    ,['使用此身份的已学习技能', 'Use learned skills for this profile']
    ,['保存后运行中的线程不会自动重新加载身份设置。', 'Running threads do not reload profile settings automatically after saving.']
    ,['保存身份', 'Save profile']
    ,['行为说明不能超过 32 KiB', 'Behavior instructions cannot exceed 32 KiB']
    ,['身份已保存。现有 worker 的加载状态未验证；重新打开线程后使用新设置。', 'Profile saved. Existing worker load state is unverified; reopen the thread to apply new settings.']
    ,['保存冲突。草稿已保留；请刷新身份列表，核对更改后再保存。', 'Save conflict. Draft kept; refresh profiles and review changes before saving.']
    ,['保存结果未确认：{0}。请刷新核对，勿直接重复提交。', 'Save outcome unconfirmed: {0}. Refresh and check before submitting again.']
    ,['项目默认身份已保存；已有线程不变。', 'Project default saved. Existing threads are unchanged.']
    ,['默认身份保存冲突。选择已保留；刷新后核对再保存。', 'Default save conflict. Selection kept; refresh and review before saving.']
    ,['已保存数据', 'Saved data']
    ,['关闭浏览', 'Close browser']
    ,['数据类别', 'Data category']
    ,['记忆', 'Memories']
    ,['已学习技能', 'Learned skills']
    ,['搜索已保存数据', 'Search saved data']
    ,['来源线程', 'Source thread']
    ,['此页没有已保存数据', 'No saved data on this page']
    ,['正在读取已保存数据…', 'Loading saved data…']
    ,['正在读取项目默认身份…', 'Loading project default…']
    ,['使用项目默认身份', 'Use project default']
    ,['项目默认：{0}。身份仅在新建线程时确定。', 'Project default: {0}. Profile is fixed when the thread is created.']
    ,['无法读取身份选项：{0}', 'Could not load profile options: {0}']
    ,['身份', 'Profile']
    ,['未知身份', 'Unknown profile']
    ,['不可用', 'Unavailable']
    ,['会话保存的身份', 'Saved thread profile']
    ,['当前身份不可用；不会自动改用其他身份', 'Profile unavailable; no other profile will be selected automatically']
    ,['已连接；worker 加载的设置尚未验证', 'Connected; worker-loaded settings are unverified']
    ,['worker 加载的设置尚未验证', 'Worker-loaded settings are unverified']
    ,['此线程没有身份绑定；不会使用身份记忆', 'This thread has no profile binding and does not use profile memory']
    ,['线程已创建在原项目，请从项目列表打开', 'Thread created in the previous project; open it from the project list']
    ,['项目已切换，请重新选择新线程的身份', 'Project changed; choose a profile for the new thread again']
    ,['自动学习', 'Auto-learn']
    ,['自动学习在此服务器上不可用', 'Auto-learn is unavailable on this server']
    ,['保存结束后请刷新核对。', 'Refresh and verify after saving finishes.']
    ,['可能已保存此身份。请查看列表并编辑已保存的身份，勿重复创建。', 'This profile may already be saved. Check the list and edit the saved profile; do not create it again.']
    ,['这些修改已保存。关闭草稿后可继续编辑身份。', 'These changes are already saved. Close the draft to continue editing the profile.']
    ,['身份已保存。运行中的线程需重新打开才能使用新设置。', 'Profile saved. Reopen running threads to use the new settings.']
    ,['运行中的身份尚未核对', 'Running profile has not been verified']
    ,['运行中设置与已保存设置一致', 'Running settings match the saved profile']
    ,['此身份的旧设置', 'Older settings for this profile']
    ,['运行中使用：{0}；已保存设置需重新打开线程后生效', 'Running with {0}; reopen the thread to apply saved settings']
    ,['无身份（不使用身份记忆）', 'No profile (no profile memory)']
    ,['项目默认身份不可用；请选择无身份或其他已启用身份。', 'Project default is unavailable. Choose no profile or another enabled profile.']
    ,['已保存的默认身份不可用', 'Saved default profile unavailable']
    ,['工作', 'Work']
    ,['助手对话', 'Assistant']
    ,['管理', 'Manage']
    ,['助手档案', 'Assistant profiles']
    ,['选择助手档案', 'Choose assistant profile']
    ,['返回对话', 'Return to conversation']
    ,['当前服务尚未启用助手项目', 'Assistant projects are not enabled on this server']
    ,['还没有已启用的助手档案', 'No enabled assistant profiles yet']
    ,['管理助手档案', 'Manage assistant profiles']
    ,['助手档案数据不可用', 'Assistant profile data is unavailable']
    ,['助手项目数据不可用', 'Assistant project data is unavailable']
    ,['正在读取助手档案', 'Loading assistant profiles']
    ,['项目与对话', 'Projects and conversations']
    ,['还没有助手项目', 'No assistant projects yet']
    ,['未分类', 'Unclassified']
    ,['身份不可用', 'Profile unavailable']
    ,['编辑项目', 'Edit project']
    ,['新建项目', 'New project']
    ,['项目目录', 'Project directory']
    ,['浏览目录', 'Browse folders']
    ,['选择此服务器上的目录；也可输入完整路径。', 'Choose a folder on this server, or enter its full path.']
    ,['服务器目录', 'Server folders']
    ,['选用此目录', 'Use this folder']
    ,['搜索当前目录', 'Search current folder']
    ,['没有匹配的目录', 'No matching folders']
    ,['无法打开此路径，已显示可选目录。', 'Could not open that path; showing available folders.']
    ,['项目附加指令', 'Additional project instructions']
    ,['保存项目', 'Save project']
    ,['正在保存项目…', 'Saving project…']
    ,['请填写名称、目录；附加指令不能超过 8192 字节。', 'Enter a name and directory; instructions must not exceed 8192 bytes.']
    ,['保存冲突。草稿已保留；请核对最新项目后再提交。', 'Save conflict. Draft retained; review current projects before retrying.']
    ,['会话地址无效', 'Invalid conversation address']
    ,['会话已不存在', 'Conversation no longer exists']
    ,['会话已有草稿或附件；未覆盖原内容', 'Conversation has a draft or attachments; existing content was not replaced']
    ,['对话', 'Conversations']
    ,['在工作台中打开当前线程', 'Open current thread in Workspace']
    ,['导航已改变；会话未打开', 'Navigation changed; conversation was not opened']
    ,['正在读取项目', 'Loading projects']
    ,['项目已切换，请重新选择临时会话', 'Project changed; choose the temporary conversation again']
    ,['保存后已运行的线程不会自动重新加载身份。', 'Running threads do not automatically reload a saved profile.']
    ,['新建', 'New']
    ,['尚无助手身份。', 'No assistant profiles yet.']
    ,['从左侧选择一个助手档案，或新建档案。', 'Choose an assistant profile from the left, or create one.']
    ,['与 Agent 起草', 'Draft with Agent']
    ,['档案内容', 'Profile sections']
    ,['概览', 'Overview']
    ,['学习与技能', 'Learning & skills']
    ,['关联项目', 'Associated projects']
    ,['头像表情', 'Avatar emoji']
    ,['上传头像', 'Upload avatar']
    ,['保存身份后可上传图片头像。', 'Save the profile before uploading an image avatar.']
    ,['MEMORY 字符上限', 'MEMORY character limit']
    ,['USER 字符上限', 'USER character limit']
    ,['正在读取…', 'Loading…']
    ,['字符', 'characters']
    ,['保存文档', 'Save document']
    ,['刷新核对', 'Refresh and review']
    ,['没有关联项目', 'No associated projects']
    ,['Agent 草稿', 'Agent proposal']
    ,['导入到未保存草稿', 'Import to unsaved draft']
    ,['档案版本已变化；请刷新核对提案。', 'The profile has changed. Refresh and review the proposal.']
    ,['已导入草稿；请检查并逐项保存。', 'Imported into the draft. Review and save each section.']
    ,['已保存', 'Saved']
    ,['草稿已保留。请对照最新文档核对后再保存。', 'Draft retained. Compare with the latest document before saving.']
    ,['文档已变化。草稿已保留；刷新档案后核对。', 'The document changed. Draft retained; refresh and review.']
    ,['结果未确认；草稿已保留。请刷新核对。', 'Save unconfirmed. Draft retained; refresh and review.']
    ,['仅支持不超过 6 MiB 的 PNG、JPEG、WebP 或 GIF。', 'Use a PNG, JPEG, WebP or GIF up to 6 MiB.']
    ,['转换后的 PNG 超过 1 MiB，请选择较小的图片。', 'Converted PNG exceeds 1 MiB. Choose a smaller image.']
    ,['头像已保存。其他未保存修改仍保留。', 'Avatar saved. Other unsaved edits remain.']
    ,['头像未保存；其他草稿仍在', 'Avatar not saved; other drafts remain']
    ,['正在处理并上传头像…', 'Processing and uploading avatar…']
    ,['请等待头像上传完成。', 'Wait for the avatar upload to finish.']
    ,['头像已单独保存；其他修改请点击保存身份。', 'Avatar saved separately. Save your other profile changes when ready.']
    ,['查看技能正文', 'Read skill text']
    ,['正在读取技能正文…', 'Loading skill text…']
    ,['技能正文不可用，请刷新档案。', 'Skill text is unavailable. Refresh the profile.']
    ,['会话导航不可用', 'Conversation navigation unavailable']
    ,['无法创建起草会话', 'Could not create drafting session']
    ,['读取 Agent 草稿失败', 'Could not load Agent proposal']
    ,['助手共用', 'Shared by profile']
    ,['项目专属', 'Project-specific']
    ,['助手技能库', 'Profile skill library']
    ,['范围未提供', 'Scope not provided']
    ,['来源未提供', 'Source not provided']
    ,['保存身份后可编辑此内容。', 'Save the profile to edit this section.']
    ,['服务器最新内容', 'Latest saved content']
    ,['已核对服务器最新内容', 'I reviewed the latest saved content']
    ,['这些修改已保存。', 'These changes are already saved.']
    ,['档案设置已保存。请刷新文档，核对草稿后单独保存。', 'Profile settings saved. Refresh and review this document draft before saving it separately.']
    ,['文档超出字符上限。', 'Document exceeds the character limit.']
    ,['文档未保存', 'Document not saved']
    ,['移除头像', 'Remove avatar']
    ,['查看档案起草建议', 'Review profile proposal']
    ,['记忆检索尚未启用。', 'Memory search is not enabled yet.']
    ,['检索索引需要同步。', 'The search index needs synchronization.']
    ,['文档已保存；检索索引需要同步。', 'Document saved; the search index needs synchronization.']
    ,['同步检索索引', 'Synchronize search index']
    ,['检索索引已同步。', 'Search index synchronized.']
    ,['尚无起草建议，请先在起草会话中完成讨论。', 'No proposal yet. Finish the discussion in the drafting conversation first.']
    ,['已读取保存内容', 'Saved content loaded']
    ,['此身份的记忆已停用', 'Memory is disabled for this profile']
    ,['此身份的已学习技能已停用', 'Learned skills are disabled for this profile']
    ,['数据不可用', 'Saved data is unavailable']
    ,['{0} 个项目', '{0} projects']
    ,['此服务暂不支持助手档案，未保存草稿仍保留。', 'Assistant profiles are unavailable on this server. Your unsaved draft is kept.']
    ,['更多功能', 'More']
    ,["排队中", "Queued"]
    ,["部分完成", "Partially complete"]
    ,["未启动", "Not started"]
    ,["{0} 秒", "{0}s"]
    ,["{0} 分 {1} 秒", "{0}m {1}s"]
    ,["{0} 小时 {1} 分", "{0}h {1}m"]
    ,["{0} 个运行中", "{0} running"]
    ,["{0} 个已结束", "{0} finished"]
    ,["后台工作进行中", "Background work in progress"]
    ,["会话保持中", "Session kept open"]
    ,["后台子 Agent 未结束，OhMyBuddy 会保留此会话，以便结果返回后主 Agent 自动继续。", "Background subagents are still working. OhMyBuddy keeps this session open so the main Agent can continue automatically when results arrive."]
    ,["后台工作尚未提供运行详情。", "Background work has not reported run details yet."]
    ,["另有 {0} 个运行未显示。", "{0} more runs are not shown."]
    ,["用量与费用", "Usage and cost"]
    ,["工作流", "Workflow"]
    ,["正在使用 {0}", "Using {0}"]
    ,["{0} 轮", "{0} turns", "{0} turn"]
    ,["{0} 次工具", "{0} tool calls", "{0} tool call"]
    ,["查看模型", "View models"]
    ,["子 Agent 操作失败", "Subagent action failed"]
    ,["会话已切换", "The session changed"]
    ,["已刷新子 Agent 状态", "Subagent status refreshed"]
    ,["默认模型", "Default model"]
    ,["模型 · {0}", "Models · {0}"]
    ,["思考 {0}", "Thinking {0}"]
    ,["停止“{0}”？已完成的步骤会保留，进行中的工作会被中断。", "Stop “{0}”? Completed steps are kept; work in progress is interrupted."]
    ,["已请求停止，状态更新后会显示在这里", "Stop requested. The status will update here."]
    ,["已发送停止请求", "Stop request sent"]
    ,["要告诉子 Agent 的内容", "Message for the subagent"]
    ,["继续时的说明", "Instructions for continuing"]
    ,["例如：优先检查登录流程，不需要修改测试", "For example: check the sign-in flow first; do not change tests"]
    ,["例如：根据刚才的结果继续完成剩余部分", "For example: continue with the remaining work based on the last result"]
    ,["送达时机", "Delivery"]
    ,["尽快送达（当前工具执行后）", "As soon as possible (after the current tool)"]
    ,["当前任务完成后再处理", "After the current task finishes"]
    ,["继续会在原运行的基础上新开一轮，使用它原来的模型和权限。", "Continuing starts a new turn on the original run with its original model and permissions."]
    ,["发送引导", "Send"]
    ,["继续运行", "Continue run"]
    ,["引导已送达子 Agent", "Message delivered to the subagent"]
    ,["已请求继续运行", "Continue requested"]
    ,["引导 · {0}", "Steer · {0}"]
    ,["继续 · {0}", "Continue · {0}"]
    ,["当前 pi-subagents 版本不提供用量数据", "This pi-subagents version does not report usage"]
    ,["主 Agent", "Main Agent"]
    ,["子 Agent 合计", "Subagent total"]
    ,["总计", "Total"]
    ,["统计当前会话分支中主 Agent 与子 Agent 报告的用量；费用按模型价格估算。", "Usage reported by the main Agent and subagents on this session branch. Cost is estimated from model pricing."]
    ,["另有 {0} 个后台子 Agent 的用量未能读取，合计可能偏低。", "Usage for {0} background subagents could not be read, so totals may be low."]
    ,["子 Agent 用量与费用", "Subagent usage and cost"]
    ,["子 Agent 结果", "Subagent result"]
    ,["子 Agent 进展", "Subagent progress"]
    ,["子 Agent 请求指示", "Subagent needs guidance"]
    ,["已回复子 Agent", "Replied to subagent"]
    ,["子 Agent 状态提醒", "Subagent status notice"]
    ,["子 Agent 引导记录", "Subagent steering note"]
    ,["子 Agent 监督提醒", "Subagent watchdog warning"]
    ,["子 Agent 等待提醒", "Subagent wait notice"]
    ,["子 Agent 命令结果", "Subagent command result"]
    ,["工作流结果保存失败", "Workflow result could not be saved"]
    ,["子 Agent 压缩后继续", "Subagent resumed after compaction"]
    ,["查看子 Agent 状态", "Check subagent status"]
    ,["列出子 Agent 角色", "List subagent roles"]
    ,["查看子 Agent 角色", "View subagent role"]
    ,["查看子 Agent 可用模型", "List subagent models"]
    ,["引导子 Agent", "Steer subagent"]
    ,["继续子 Agent", "Continue subagent"]
    ,["停止子 Agent", "Stop subagent"]
    ,["中断子 Agent", "Interrupt subagent"]
    ,["列出子 Agent 运行", "List subagent runs"]
    ,["读取子 Agent 使用说明", "Read subagent guide"]
    ,["诊断子 Agent 环境", "Diagnose subagents"]
    ,["检查子 Agent 工作流", "Validate subagent workflow"]
    ,["创建子 Agent 角色", "Create subagent role"]
    ,["修改子 Agent 角色", "Update subagent role"]
    ,["删除子 Agent 角色", "Delete subagent role"]
    ,["查看子 Agent 检查命令", "Show subagent inspector command"]
    ,["启用子 Agent 工具", "Enable subagent tools"]
    ,["订阅后台任务完成提醒", "Subscribe to background completion"]
    ,["等待后台任务", "Wait for background work"]
    ,["回复子 Agent 请示", "Reply to subagent"]
    ,["查看待回复的子 Agent 请示", "Check pending subagent requests"]
    ,["查看子 Agent 请示状态", "Check subagent request status"]
    ,["列出子 Agent 请示", "List subagent requests"]
    ,["处理子 Agent 请示", "Handle subagent request"]
    ,["子 Agent 操作 · {0}", "Subagent action · {0}"]
    ,["后台运行子 Agent 工作流", "Run subagent workflow in background"]
    ,["运行子 Agent 工作流", "Run subagent workflow"]
    ,["后台并行运行 {0} 个子 Agent", "Run {0} subagents in parallel in background"]
    ,["并行运行 {0} 个子 Agent", "Run {0} subagents in parallel"]
    ,["后台依次运行 {0} 个子 Agent", "Run {0} subagents in sequence in background"]
    ,["依次运行 {0} 个子 Agent", "Run {0} subagents in sequence"]
    ,["后台启动子 Agent", "Start background subagent"]
    ,["运行子 Agent", "Run subagent"]
    ,["当前安装 pi-subagents {0}，可升级到 {1}：新增用量统计、按需加载子 Agent 工具，并修复多项后台运行问题。现有配置保留。", "pi-subagents {0} is installed. {1} adds usage reporting and on-demand subagent tools, and fixes several background-run issues. Your settings are kept."]
    ,["升级", "Upgrade"]
    ,["将 pi-subagents 从 {0} 升级到 {1}，与 Pi CLI 共用。升级后需重新打开会话才会使用新版本；正在运行的子 Agent 不受影响。继续？", "Upgrade pi-subagents from {0} to {1}? The package is shared with Pi CLI. Reopen sessions to use the new version; running subagents are not affected."]
    ,["正在升级，请等待结果；关闭页面不会取消升级。", "Upgrading. Closing this page does not cancel the upgrade."]
    ,["已升级。请在任务结束后重新打开会话以使用新版本。", "Upgraded. Reopen sessions after current tasks finish to use the new version."]
    ,["选择助手身份", "Choose an assistant profile"]
    ,["从左侧选择一个助手身份，或新建档案。", "Choose an assistant profile on the left, or create one."]
    ,["此服务暂不支持助手身份，未保存草稿仍保留。", "Assistant profiles are unavailable on this server. Your unsaved draft is kept."]
    ,["正在读取助手身份", "Loading assistant profiles"]
    ,["助手身份数据不可用", "Assistant profile data is unavailable"]
    ,["还没有已启用的助手身份", "No enabled assistant profiles yet"]
    ,["管理助手身份", "Manage assistant profiles"]
    ,["简洁", "Compact"]
    ,["只保留每轮最终回复，过程消息和执行记录折叠成一条摘要，点击可展开", "Keeps only the final reply of each turn. Intermediate messages and execution records collapse into one summary; click to expand."]
    ,["用时 {0}", "Took {0}"]
    ,["本轮已结束", "Run ended"]
    ,["已中止", "Stopped"]
    ,["需要处理", "Needs attention"]
    ,["状态待核实", "Needs verification"]
    ,["Agent 任务结果", "Agent task result"]
    ,["查看完整结果", "Open complete result"]
    ,["此处仅显示部分原文。", "Showing a partial excerpt."]
    ,["收起", "Collapse"]
    ,["（没有正文）", "(No text)"]
    ,["已创建任务线程", "Task thread created"]
    ,["Agent 回复", "Agent reply"]
    ,["来自 Agent 的消息", "Message from an Agent"]
    ,["已唤醒处理", "Started a turn here"]
    ,["未唤醒：自动往返已达上限", "Not woken: automatic exchange limit reached"]
    ,["未唤醒：唤醒过于频繁", "Not woken: too many wake-ups"]
    ,["仅留言", "Note only"]
    ,["打开来源线程", "Open sender thread"]
    ,["压缩前约 {0} tokens", "About {0} tokens before compaction"]
    ,["查看摘要", "Show summary"]
    ,["查看可联系的线程", "List threads to message"]
    ,["发送 Agent 消息 · {0}", "Message thread · {0}"]
    ,["回复 Agent 消息 · {0}", "Reply to thread · {0}"]
    ,["发送 Agent 消息", "Message thread"]
    ,["查看消息投递状态", "Check message delivery"]
    ,["新建任务线程 · {0}", "Create task thread · {0}"]
    ,["查看任务线程状态", "Check task thread"]
    ,["读取任务结果", "Read task result"]
    ,["查看可用模型", "List available models"]
    ,["放弃未保存的知识草稿？","Discard the unsaved knowledge draft?"]
    ,["知识接口不兼容","Knowledge API is incompatible"]
    ,["学习接口不兼容","Learning API is incompatible"]
    ,["正文不可用，请刷新核对。","Content unavailable. Refresh and review."]
    ,["提交结果不确定。草稿和请求 ID 已保留，请核对回执，勿重复新建。","Submission is uncertain. Draft and request ID are kept. Check receipts before creating again."]
    ,["保存版本已变化；先核对服务器正文与草稿。","Saved version changed. Review the server content against your draft."]
    ,["索引待同步","Index pending synchronization"]
    ,["当前会话需重载","Current session needs a reload"]
    ,["下次对话可用，模型是否遵守无法保证","Available on the next turn; model compliance is not guaranteed"]
    ,["来源线程：{0}","Source thread: {0}"]
    ,["原生记录：{0}","Native entry: {0}"]
    ,["目录范围：{0}","Physical directory scope: {0}"]
    ,["助手范围","Profile scope"]
    ,["助手内的记忆与技能","Profile memories and skills"]
    ,["已学习技能属于此助手；外部安装的成品技能在“扩展 → 已安装技能”管理。保存不代表当前会话已加载或模型一定遵守。","Learned skills belong to this profile. Manage installed skills under Extensions. Saving does not mean the current session loaded them or that the model will follow them."]
    ,["知识类别","Knowledge type"]
    ,["新建{0}","Create {0}"]
    ,["已保存数据 · {0}","Stored data · {0}"]
    ,["刷新回执核对","Refresh and check receipts"]
    ,["正在读取正文…","Loading content…"]
    ,["名称以小写字母开头，最多64位小写字母、数字或连字符","Start with a lowercase letter; up to 64 lowercase letters, digits or hyphens"]
    ,["当前目录范围","Current physical directory"]
    ,["当前目录范围（只读）","Current physical directory (read-only)"]
    ,["当前目录范围需要服务端验证；此页不提交未经验证的项目标识。","Project scope requires server verification; this page never submits an unverified project identifier."]
    ,["对照已保存版本","Compare saved version"]
    ,["已保存版本：{0}","Saved revision: {0}"]
    ,["当前草稿","Current draft"]
    ,["已核对服务器最新版本与草稿","I reviewed the latest server version against my draft"]
    ,["列表版本已变化；刷新并核对后再保存。","List revision changed. Refresh and review before saving."]
    ,["删除此条目？可从已删除记录中恢复。","Delete this item? It can be restored from deleted records."]
    ,["请选择助手范围；项目范围写入须由服务端提供已验证的项目标识。","Select profile scope. Project writes require a server-verified project identity."]
    ,["正在提交，等待服务回执…","Submitting; waiting for the server receipt…"]
    ,["回执未确认","Receipt not confirmed"]
    ,["版本冲突；草稿已保留。刷新并核对最新正文。","Revision conflict. Draft kept. Refresh and review the latest content."]
    ,["版本冲突；草稿已保留。刷新并核对服务器版本。","Revision conflict. Draft kept. Refresh and review the server version."]
    ,["提交结果未确认：{0}。草稿与请求 ID {1} 已保留，勿重复提交。","Submission unconfirmed: {0}. Draft and request ID {1} are kept. Do not submit again."]
    ,["后台学习","Background learning"]
    ,["纠错识别","Correction detection"]
    ,["定期复盘","Periodic review"]
    ,["候选提取","Candidate extraction"]
    ,["每天最多运行次数","Maximum runs per day"]
    ,["每天最多预留 tokens","Maximum reserved tokens per day"]
    ,["复盘间隔（分钟，0 为关闭）","Review interval (minutes; 0 disables)"]
    ,["每次运行最多预留 {0} tokens；费用仅按供应商回报显示，未知费用不代表免费。","Up to {0} tokens reserved per run. Cost is shown only when reported by the provider; unknown does not mean free."]
    ,["保存学习设置","Save learning settings"]
    ,["学习设置已保存；不会立即运行作业。","Learning settings saved. No job starts on save."]
    ,["学习设置版本冲突；草稿已保留，请刷新核对。","Learning settings changed. Draft kept; refresh and review."]
    ,["学习设置未确认：{0}。草稿已保留，请刷新核对。","Learning settings unconfirmed: {0}. Draft kept; refresh and review."]
    ,["立即复盘","Review now"]
    ,["{0} tokens","{0} tokens"]
    ,["费用未知","Cost unknown"]
    ,["取消作业","Cancel job"]
    ,["作业请求已返回；以作业列表状态为准。","Job request returned. Check the job list for its actual status."]
    ,["作业结果未确认：{0}。刷新核对，不自动重试。","Job result unconfirmed: {0}. Refresh to check; no automatic retry."]
    ,["作业请求 {0} 结果未确认；请先核对作业列表，勿重复提交。","Job request {0} is unconfirmed. Check the job list before submitting again."]
    ,["已核对作业列表","I checked the job list"]
    ,["作业回执未确认","Job receipt not confirmed"]
    ,["作业请求冲突；请刷新核对。","Job request conflict. Refresh and review."]
    ,["提交被服务端拒绝：{0}，草稿已保留。","Submission rejected: {0}. Draft kept."]
    ,["学习设置被拒绝：{0}，草稿已保留。","Learning settings rejected: {0}. Draft kept."]
    ,["作业请求被拒绝：{0}","Job request rejected: {0}"]
    ,["等待模型配置","Waiting for model configuration"]
    ,["取消中","Cancelling"]
    ,["待核对","Needs verification"]
    ,["已跳过","Skipped"]
    ,["手动复盘","Manual review"]
    ,["周期复盘","Periodic review"]
    ,["复盘","Review"]
    ,["供应商报告费用：${0}","Provider-reported cost: ${0}"]
    ,["关联回执：{0}","Related receipts: {0}"]
    ,["近期版本回执","Recent version receipts"]
    ,["恢复条目","Restore item"]
    ,["之前：{0}","Before: {0}"]
    ,["之后：{0}","After: {0}"]
    ,["历史正文未由此接口提供；仅能对照当前正文与未保存草稿。","Historical content is not provided by this API. Compare only the current content with your unsaved draft."]
    ,["纠错与记忆回执","Corrections and memory receipts"]
    ,["手动纠错属于当前助手范围，不会伪造聊天来源；仅经服务端核实的线程回执在此显示。","Manual corrections belong to this profile and do not claim chat provenance. Only server-verified thread receipts appear here."]
    ,["存储状态：{0}","Storage status: {0}"]
    ,["手动纠错","Manual correction"]
    ,["已核对线程来源","Verified thread source"]
    ,["手动记录纠错","Record a correction manually"]
    ,["保存纠错","Save correction"]
    ,["提交结果未确认；请求 ID {0} 已保留，请勿重复提交。","Submission unconfirmed. Request ID {0} is kept; do not submit again."]
    ,["提交结果未确认：{0}。请求 ID {1} 已保留，勿重复提交。","Submission unconfirmed: {0}. Request ID {1} is kept; do not submit again."]
    ,["未配置 · 此用途停用","Not configured · purpose disabled"]
    ,["不会回退到主聊天模型","Will not fall back to the main chat model"]
    ,["事实","Fact"]
    ,["偏好","Preference"]
    ,["纠错","Correction"]
    ,["失败经验","Failure lesson"]
    ,["流程","Procedure"]
    ,["已删除","Deleted"]
    ,["待同步","Pending synchronization"]
    ,["版本冲突","Revision conflict"]
    ,["跳过","Skipped"]
    ,["撤销","Undo"]
    ,["草稿","Draft"]
    ,["读取失败：{0}","Read failed: {0}"]
    ,["未提供","Not provided"]
    ,["版本：{0}","Revision: {0}"]
    ,["类别","Category"]
    ,["后台学习正在处理本轮内容…", "Background learning is processing this turn…"]
    ,["只读", "Read-only"]
    ,["消息显示", "Message display"]
    ,["每轮只留最终回复，过程收进一行“用时 · 工具调用”摘要，点开可回看。", "Keeps only each turn's final reply; the process folds into one “time · tool calls” summary you can expand."]
    ,["显示每条回复，连续的思考和工具调用合并成一行“执行记录”。", "Shows every reply; consecutive thinking and tool calls merge into one “execution record” row."]
    ,["逐条展开全部思考和工具调用，适合排查问题。", "Expands every thinking step and tool call; useful for troubleshooting."]
    ,["消息显示…", "Message display…"]
    ,["资源", "Resources"]
    ,["类型", "Type"]
    ,["就绪","Ready"]
    ,["缺失","Missing"]
    ,["未启用","Not enabled"]
    ,["错误","Error"]
    ,["无","None"]
    ,["学习正常","Learning is healthy"]
    ,["学习已关闭","Learning is off"]
    ,["缺少学习模型配置","A learning model is not configured"]
    ,["今日学习额度已用完","Today's learning budget is used up"]
    ,["最近学习连续失败","Recent learning runs keep failing"]
    ,["学习当前不可用","Learning is currently unavailable"]
    ,["已记住：{0}","Remembered: {0}"]
    ,["Agent 记下：{0}","Agent noted: {0}"]
    ,["已学习技能：{0}","Learned skill: {0}"]
    ,["需重载会话后生效","Reload the session to apply"]
    ,["不对","Not right"]
    ,["这条记忆不对吗？删除后学习不会再记回来。","Is this memory wrong? Once deleted, learning will not bring it back."]
    ,["本会话已记住 {0} 条","{0} entries remembered in this session"]
    ,["学习处理中","Learning in progress"]
    ,["版本冲突；已刷新数据，请核对后再试。","Revision conflict; data refreshed. Check and try again."]
    ,["记忆已满，新记忆会被拒绝。请整理合并后再试。","Memory is full; new memories will be rejected. Consolidate and try again."]
    ,["记忆用量","Memory usage"]
    ,["已满，新记忆会被拒绝","Full; new memories will be rejected"]
    ,["接近上限，下一步可整理合并","Near the limit; the next step is consolidating entries"]
    ,["记忆已满，未保存","Memory full; not saved"]
    ,["还需要配置：{0}","Still to configure: {0}"]
    ,["前往设置 → 使用偏好 → 辅助模型","Go to Settings → Preferences → Auxiliary models"]
    ,["此身份开启过旧版自动学习，新版需要确认后才会继续学习。","This profile used the old auto-learning. The new version continues only after your confirmation."]
    ,["将设置的用途：{0}","Purposes to configure: {0}"]
    ,["模型：{0}","Model: {0}"]
    ,["旧模型不可用，请选择新的辅助模型。","The old model is unavailable. Choose a new auxiliary model."]
    ,["迁移并开启","Migrate and enable"]
    ,["不再提示","Do not show this again"]
    ,["一键开启自学习","Enable self-learning with one click"]
    ,["已开启自学习；以学习状态为准。","Self-learning is enabled; the learning status shows what is still missing."]
    ,["已迁移并开启学习。","Migrated and learning enabled."]
    ,["已忽略旧自动学习提示。","The old auto-learning notice will not be shown again."]
    ,["纠错模型","Correction model"]
    ,["复盘模型","Review model"]
    ,["提炼模型","Extraction model"]
    ,["整理合并","Consolidate"]
    ,["整理方案","Consolidation proposals"]
    ,["原条目","Original entries"]
    ,["合并后正文","Merged content"]
    ,["应用","Apply"]
    ,["已过期：条目版本已变化或已不存在，请重新生成方案。","Out of date: entry revisions changed or entries are gone. Generate a new proposal."]
    ,["第 {0} 组","Group {0}"]
    ,["生成时间：{0}","Created: {0}"]
    ,["（无预览）","(no preview)"]
    ,["整理方案生成中；完成后显示在学习区。","Generating the consolidation proposal; it appears in the learning section when ready."]
    ,["已忽略该整理建议。","The consolidation suggestion was dismissed."]
    ,["下一轮注入预览","Next-turn injection preview"]
    ,["身份记忆：{0} 条 / {1} 字","Profile memory: {0} entries / {1} chars"]
    ,["项目记忆：{0} 条 / {1} 字","Project memory: {0} entries / {1} chars"]
    ,["上一轮已注入 {0} 条 / {1} 字","The previous turn received {0} entries / {1} chars"]
    ,["查看注入原文","View the injected text"]
    ,["注入不代表模型一定遵守。","Injection does not prove the model will follow it."]
    ,["查看本会话注入内容","View this session's injected content"]
    ,["已截断，仅显示部分内容","Truncated; only part of the content is shown"]
    ,["注入内容不可用。","Injected content is unavailable."]
    ,["注入内容不可用：{0}","Injected content is unavailable: {0}"]
    ,["本项目记忆","Project memory"]
    ,["项目记忆按当前会话目录核实。","Project memory is verified against the current session directory."]
    ,["当前目录范围（按当前会话核实）","Current directory scope (verified per session)"]
    ,["重载会话","Reload the session"]
    ,["{0} 个草稿技能待审","{0} draft skills awaiting review"]
    ,["只看草稿技能","Only draft skills"]
    ,["显示全部技能","All skills"]
    ,["记忆已满","Memory is full"]
    ,["整理合并单次最多读取字数（预留 = 字数 + 6000 tokens）","Consolidation input per run in characters (reserves characters + 6000 tokens)"]    ,["自定义触发词","Custom trigger phrases"]
    ,["内置规则已识别常见的中文和英文说法。这里可补充你的习惯用语或其他语言，每行一个短语，不区分大小写。","Built-in rules recognise common Chinese and English phrasing. Add your own wording or other languages here, one phrase per line, case-insensitive."]
    ,["表示纠正（立即学习）","Corrections (learn immediately)"]
    ,["表示长期偏好（立即学习）","Lasting preferences (learn immediately)"]
    ,["表示临时要求（不学习）","Temporary requests (never learned)"]
    ,["排除（即使命中上面也不算纠正或偏好）","Exclusions (never count as a correction or preference)"]
    ,["最多 {0} 个短语，每个不超过 {1} 个字符。","At most {0} phrases of up to {1} characters each."]
    ,["内容疑似密钥或凭据，不能保存到记忆或技能。","This looks like a key or credential and cannot be saved to memory or skills."]
    ,["内容疑似提示词注入指令，不能保存到记忆或技能。","This looks like a prompt-injection instruction and cannot be saved to memory or skills."]    ,["内容疑似密钥或注入指令，未保存","Looked like a key or injection instruction; not saved"]
    ,['会先停止此线程的运行并取消待发送消息，再尝试移入回收站；回收站不可用时将永久删除。项目文件不受影响。', 'This stops the thread and cancels scheduled messages, then tries to move it to the trash. If the trash is unavailable, it is permanently deleted. Project files are unaffected.']
    ,['正在停止运行并删除线程，请稍候…', 'Stopping and deleting the thread. Please wait…']
    ,['线程已删除', 'Thread deleted']
    ,['删除未确认：{0}。请刷新线程列表核对结果后再试。', 'Deletion was not confirmed: {0}. Refresh the thread list to check the result before trying again.']
    ,['原回复 · 分叉将保留到此处', 'Original reply · the fork includes this reply']
    ,['原问题 · 将填入新线程草稿', 'Original question · copied into the new thread draft']
    ,['为不同的协作方式，设置专属的个性、记忆与技能。', 'Give each way of working its own personality, memory and skills.']
    ,['身份列表', 'Profiles']
    ,['搜索身份', 'Search profiles']
    ,['尚未填写描述', 'No description yet']
    ,['没有匹配的身份，请尝试其他关键词。', 'No matching profiles. Try another search.']
    ,['让助手更懂你的工作方式', 'Make your assistant feel familiar']
    ,['选择一个身份，调整它的行为、偏好和长期记忆。', 'Choose a profile to shape its behavior, preferences and long-term memory.']
    ,['个性与行为', 'Personality']
    ,['设定协作方式', 'Shape how you work together']
    ,['偏好与记忆', 'Preferences & memory']
    ,['积累长期了解', 'Build shared understanding']
    ,['管理可复用经验', 'Keep reusable experience']
    ,['放弃未保存的修改？', 'Discard unsaved changes?']
    ,['此身份的设置或文档尚未保存。离开编辑后，这些修改将丢失。', 'This profile has unsaved settings or documents. These changes will be lost when you leave the editor.']
    ,['放弃修改', 'Discard changes']
    ,['所有身份设置已保存', 'All profile settings saved']
    ,['返回身份列表', 'Back to profiles']
    ,['管理此身份的个性、记忆与技能', 'Personality, memory and skills for this profile']
    ,['从名称和协作方式开始', 'Start with a name and a way of working']
    ,['用户偏好', 'User preferences']
    ,['长期记忆', 'Long-term memory']
    ,['基本信息', 'Basic information']
    ,['例如：研究伙伴', 'For example: Research partner']
    ,['这个助手擅长什么，与你如何协作？', 'What does this assistant do, and how do you work together?']
    ,['上传图片', 'Upload image']
    ,['支持 PNG、JPEG、WebP、GIF，最大 6 MiB；上传后立即保存头像。', 'PNG, JPEG, WebP or GIF, up to 6 MiB. Uploading saves the avatar immediately.']
    ,['能力与使用', 'Capabilities']
    ,['允许新建或重新打开的线程使用此身份。', 'Allow new or reopened threads to use this profile.']
    ,['使用此身份保存的记忆；自动学习在“学习与技能”中设置。', 'Use this profile’s saved memory. Configure automatic learning in Learning & skills.']
    ,['让此身份使用积累的可复用方法。', 'Use the reusable methods this profile has learned.']
    ,['文档容量', 'Document limits']
    ,['控制长期记忆与用户偏好的字符上限。缩小上限不会删除已有内容。', 'Set character limits for memory and preferences. Lowering a limit keeps existing content.']
    ,['长期记忆 · MEMORY', 'Long-term memory · MEMORY']
    ,['用户偏好 · USER', 'User preferences · USER']
    ,['描述助手的角色、语气和协作原则。支持 Markdown。', 'Describe the assistant’s role, tone and working principles. Markdown is supported.']
    ,['行为说明', 'Behavior instructions']
    ,['例如：用简洁的语言解释问题，在行动前澄清关键假设。', 'For example: Explain things clearly and clarify key assumptions before acting.']
    ,['最多 32 KiB；与概览设置一起保存。', 'Up to 32 KiB. Saved together with the overview settings.']
    ,['运行中的线程需重新打开后使用新设置。', 'Reopen running threads to use the new settings.']
    ,['先保存这个身份', 'Save this profile first']
    ,['保存后即可编辑用户偏好、长期记忆和学习设置。', 'Then you can edit preferences, long-term memory and learning settings.']
    ,['返回概览', 'Back to overview']
    ,['请先在概览中启用长期记忆并保存身份。', 'Enable long-term memory in Overview and save the profile first.']
    ,['此服务尚未安装记忆组件。', 'The memory component is not installed on this server.']
    ,['文档尚不可用，请刷新核对。', 'This document is unavailable. Refresh to check again.']
    ,['记录你的背景、偏好和习惯，让助手更了解你。支持 Markdown。', 'Help the assistant understand your background, preferences and habits. Markdown is supported.']
    ,['保存跨对话使用的长期事实与经验。支持 Markdown。', 'Keep lasting facts and experience across conversations. Markdown is supported.']
    ,['前往概览设置', 'Open overview settings']
    ,['这些项目可使用此身份，共享它的个性、偏好与经验。', 'These projects can use this profile and share its personality, preferences and experience.']
    ,['在“助手对话”中创建项目，并选择此身份。', 'Create a project in Assistant chat and select this profile.']
    ,['切换后，当前条目的未保存修改将丢失。', 'Switching will discard the unsaved changes to this entry.']
    ,['后台学习设置', 'Learning settings']
    ,['删除此条目？', 'Delete this entry?']
    ,['删除后可从已删除记录中恢复。', 'You can restore it from deleted entries later.']
    ,['删除条目', 'Delete entry']
    ,['当前名称', 'Current name']
    ,['首条消息预览', 'First message preview']
    ,['请先在概览中启用此身份并保存。', 'Enable this profile in Overview and save it first.']
    ,['OhMyBuddy 内置，随应用更新', 'Bundled with OhMyBuddy; updated with the app']
    ,['内置组件未就绪，请检查 OhMyBuddy 安装或重新安装依赖。', 'The bundled component is not ready. Check the OhMyBuddy installation or reinstall dependencies.']
,['定时任务', 'Scheduled tasks']
    ,['时间', 'Time']
    ,['目标', 'Destination']
    ,['下次', 'Next']
    ,['创建定时任务', 'Create scheduled task']
    ,['让日常安排，准时回到对话里。', 'Your routines, right on time in your conversations.']
    ,['总预算', 'Budget']
    ,['新建任务', 'New task']
    ,['搜索定时任务', 'Search scheduled tasks']
    ,['正在读取定时任务…', 'Loading scheduled tasks…']
    ,['正在确认任务、主线程和预算。', 'Checking tasks, main threads and budgets.']
    ,['定时任务暂时无法读取', 'Scheduled tasks could not be loaded']
    ,['今日执行', 'Runs today']
    ,['显示全部任务', 'Show all tasks']
    ,['指定线程', 'Selected thread']
    ,['还没有定时任务。安排一次简报，或一声日常问候。', 'No tasks yet. Schedule a briefing or a daily greeting.']
    ,['返回列表', 'Back to list']
    ,['把重复的事情，交给时间', 'Make room for a routine']
    ,['每日简报、项目检查、温柔问候。选择一个线程，让助手按时开始。', 'Daily briefings, project checks, friendly greetings. Choose a thread and let your assistant begin on time.']
    ,['创建第一个任务', 'Create your first task']
    ,['运行一次', 'Run once']
    ,['副本', 'Copy']
    ,['删除定时任务', 'Delete scheduled task']
    ,['删除后保留执行记录和线程内容。', 'Run history and conversations will be kept.']
    ,['调度', 'Schedule']
    ,['执行方式', 'Execution mode']
    ,['文字问候', 'Text greeting']
    ,['执行工作', 'Agent task']
    ,['跟随目标线程', 'Follow target thread']
    ,['错过执行', 'Missed runs']
    ,['直接跳过', 'Skip']
    ,['宽限期内补最近一次', 'Catch up once within grace period']
    ,['下次执行', 'Next run']
    ,['打开目标线程', 'Open target thread']
    ,['任务内容', 'Instructions']
    ,['运行记录', 'Run history']
    ,['首次运行后，结果与用量会显示在这里。', 'Results and usage will appear here after the first run.']
    ,['查看线程', 'View thread']
    ,['核对并结束', 'Review and close']
    ,['核对执行结果', 'Review execution result']
    ,['请先查看目标线程。此操作结束待核对状态并恢复线程设置，不会重新执行任务。', 'Check the target thread first. This closes the uncertain run and restores thread settings without running the task again.']
    ,['已核对，结束本次', 'Reviewed, close run']
    ,['服务离线，已跳过', 'Skipped while the service was offline']
    ,['超过执行时间，已跳过', 'Skipped after the execution window']
    ,['上次任务尚未结束', 'Previous run has not finished']
    ,['用户已在今天出现，保持静默', 'User was active today; staying silent']
    ,['服务重启，执行结果待核对', 'Service restarted; review the execution result']
    ,['运行实例退出，执行结果待核对', 'Worker exited; review the execution result']
    ,['已达到时长限制', 'Duration limit reached']
    ,['已达到单次预算', 'Run budget reached']
    ,['目标线程已删除', 'Target thread was deleted']
    ,['等待线程空闲', 'Waiting for thread']
    ,['静默完成', 'Finished silently']
    ,['需要核对', 'Needs review']
    ,['编辑定时任务', 'Edit scheduled task']
    ,['新建定时任务', 'New scheduled task']
    ,['任务名称', 'Task name']
    ,['例如：早间简报', 'For example: Morning briefing']
    ,['发送到哪里', 'Where it happens']
    ,['目标类型', 'Destination']
    ,['身份的主线程', 'Profile main thread']
    ,['工作目录', 'Working directory']
    ,['项目的绝对路径', 'Absolute project path']
    ,['目标线程', 'Target thread']
    ,['请选择线程', 'Choose a thread']
    ,['当前主线程', 'Current main thread']
    ,['尚未设置主线程。可指定已有线程，或在这个目录创建。', 'No main thread yet. Choose an existing thread or create one in this directory.']
    ,['创建主线程', 'Create main thread']
    ,['将在所填工作目录创建一个持久线程，并设为此身份的主线程。', 'Create a persistent thread in this working directory and use it as the profile’s main thread.']
    ,['设为主线程', 'Set as main thread']
    ,['打开主线程', 'Open main thread']
    ,['什么时候执行', 'When it runs']
    ,['频率', 'Frequency']
    ,['每天', 'Daily']
    ,['工作日', 'Weekdays']
    ,['自定义 cron', 'Custom cron']
    ,['仅一次', 'Once']
    ,['Cron 表达式', 'Cron expression']
    ,['分钟 小时 日期 月份 星期', 'Minute hour day month weekday']
    ,['执行日期与时间', 'Date and time']
    ,['时区', 'Time zone']
    ,['使用 IANA 时区，例如 Asia/Shanghai。单次时间按当前设备时区输入。', 'Use an IANA zone, such as Asia/Shanghai. Enter one-time dates in your device’s local time.']
    ,['接下来五次', 'Next five occurrences']
    ,['做什么', 'What to do']
    ,['文字模式不使用工作工具；工作模式使用目标线程的工具与权限。', 'Text mode has no work tools. Agent tasks use the target thread’s tools and permissions.']
    ,['描述希望助手完成的事情，以及什么时候应该保持静默。', 'Describe what the assistant should do and when it should stay silent.']
    ,['分钟', 'minutes']
    ,['估算费用', 'Estimated cost']
    ,['目标线程尚未加载新的执行策略', 'The target worker has not loaded the new execution policy']
    ,['等待线程空闲后关闭并重新打开运行实例，再手动运行。', 'Wait for the thread to become idle, close and reopen its worker, then run manually.']
    ,['任务提交结果尚未确认', 'Task submission has not been confirmed']
    ,['核对线程与工具操作，确认结果后再结束待核对状态。', 'Review the thread and tool actions before acknowledging the uncertain run.']
    ,['无法核对本次执行结果', 'This execution outcome could not be verified']
    ,['检查线程与存储状态，核对已执行的操作，勿直接重复运行。', 'Check the thread, storage and completed actions before starting another run.']
    ,['任务启动前检查失败', 'Pre-execution checks failed']
    ,['根据错误详情修正目标线程、模型或身份设置，再手动运行。', 'Use the error details to fix the target thread, model or profile, then run manually.']
    ,['实例共享限额', 'Shared instance limit']
    ,['此任务的每日限额', 'Daily limit for this task']
    ,['实例仍设有共享每日限额；此任务使用推荐设置后，共享限额仍生效，可在全局设置调整。', 'Shared daily limits are still enabled. They also apply after using recommended task settings. Adjust them in Global settings.']
    ,['执行设置', 'Execution settings']
    ,['全局设置', 'Global settings']
    ,['不限制', 'No limit']
    ,['最长执行', 'Run duration']
    ,['模型调用', 'Model calls']
    ,['Token 上限', 'Token limit']
    ,['单次费用上限', 'Cost per run']
    ,['留空不限制调用次数；一次模型请求可能包含多个工具调用。', 'Leave empty for unlimited model calls. A model request can include multiple tool calls.']
    ,['给任务足够的时间。调用次数与 Token 默认只统计，费用与用量上限可按需开启。', 'Give tasks time to finish. Model calls and tokens are metered by default; spending and usage limits are optional.']
    ,['最长执行（分钟）', 'Maximum duration (minutes)']
    ,['停滞时长（分钟）', 'Inactivity timeout (minutes)']
    ,['模型没有新输出且没有工具执行时开始计时。留空关闭。', 'Counts time without model output while no tool is running. Leave empty to disable.']
    ,['相同工具连续失败上限', 'Repeated identical tool errors']
    ,['相同输入与错误重复出现时停止；留空关闭。', 'Stops repeated identical inputs and errors. Leave empty to disable.']
    ,['此任务保留旧版限制。使用推荐设置后，调用次数、单次与每日配额将解除，时长与停滞保护仍生效。', 'This task keeps its previous limits. Recommended settings remove model-call, run and daily quotas, while retaining duration and inactivity protection.']
    ,['模型、调度与可选限额', 'Model, schedule and optional limits']
    ,['用量与费用限额', 'Usage and spending limits']
    ,['全部留空即可正常运行并记录用量。累计 Token 包含每轮输入、输出和缓存读取，不等于上下文窗口或输出长度。', 'Leave limits empty to run normally and meter usage. Total tokens include input, output and cache reads on every call, not just context size or output length.']
    ,['单次估算美元上限', 'Estimated cost per run (USD)']
    ,['使用推荐设置', 'Use recommended settings']
    ,['推荐设置已填入，保存后生效。实例总限额仍单独生效。', 'Recommended settings filled in. Save to apply. Instance limits still apply separately.']
    ,['预算按 UTC 日累计。限额在模型调用之间检查，已发出的请求可能超额；费用按模型价格估算，工具额外费用不包含在内。启用费用限制时，价格未知会停止执行。', 'Daily limits reset at midnight UTC and are checked between model calls; in-flight requests can exceed them. Costs use model prices and exclude extra tool charges. Unknown prices block runs with spending limits.']
    ,['控制并发，按需设置所有定时任务共享的每日限额。留空的限额只统计、不拦截。', 'Control concurrency and optional daily limits shared by all scheduled tasks. Empty limits meter usage without blocking tasks.']
    ,['运行与排队', 'Execution and queue']
    ,['同时执行的任务数', 'Concurrent tasks']
    ,['达到并发上限时等待；同一任务始终不会重叠执行。', 'Tasks wait at capacity. Runs of the same task never overlap.']
    ,['共享每日限额', 'Shared daily limits']
    ,['按 UTC 日累计。单个任务的限额与这里的共享限额同时生效。', 'Resets at midnight UTC. Individual task limits and these shared limits both apply.']
    ,['累计 Token 包含重复输入与缓存。费用限额按模型价格估算，不能保证供应商扣款绝不超额。', 'Total tokens include repeated input and cache reads. Spending limits use estimated model prices and cannot guarantee a provider billing cap.']
    ,['累计 Token', 'Total tokens']
    ,['次模型调用', 'model calls']
    ,['调整执行设置', 'Adjust execution settings']
    ,['先核对已执行的操作，再决定是否重新运行。', 'Review actions already performed before deciding whether to run again.']
    ,['定时任务需要处理', 'Scheduled task needs attention']
    ,['单次 Token 上限已用尽', 'Token limit for this run reached']
    ,['调高或关闭 Token 上限后，核对已执行的操作，再手动运行。', 'Increase or remove the token limit, review actions already performed, then run manually.']
    ,['已达到模型调用次数上限', 'Model-call limit reached']
    ,['检查任务进展，必要时调高调用次数。', 'Review task progress and raise the call limit if needed.']
    ,['本次可用费用额度已用尽', 'Available spending allowance reached']
    ,['检查单次、每日与实例费用上限。', 'Check per-run, daily and instance spending limits.']
    ,['无法确认模型费用，已按费用策略停止', 'Stopped because model costs could not be verified']
    ,['核对模型价格与用量报告，或调整费用策略。', 'Check model prices and usage reports, or adjust the spending policy.']
    ,['已达到最长执行时长', 'Maximum execution time reached']
    ,['检查耗时步骤，必要时延长执行时长。', 'Review slow steps and extend the execution time if needed.']
    ,['长时间未收到模型或工具进展', 'No recent model or tool progress']
    ,['检查供应商与工具连接，必要时调整停滞时长。', 'Check provider and tool connections, and adjust the inactivity timeout if needed.']
    ,['相同工具连续失败，已停止重复尝试', 'Stopped after repeated identical tool errors']
    ,['检查工具错误与输入，修复后再运行。', 'Review tool errors and inputs, fix the issue, then run again.']
    ,['每日执行次数已用尽', 'Daily run limit reached']
    ,['调整任务或实例的每日次数上限，或等待次日。', 'Adjust the task or instance daily run limit, or wait until the next UTC day.']
    ,['每日 Token 额度不足', 'Insufficient daily token allowance']
    ,['调整任务或实例的每日 Token 上限，或等待次日。', 'Adjust task or instance daily token limits, or wait until the next UTC day.']
    ,['每日费用额度不足或费用未知', 'Daily spending allowance unavailable or costs unknown']
    ,['检查任务与实例的费用上限及模型价格。', 'Check task and instance spending limits and model prices.']
    ,['模型请求失败', 'Model request failed']
    ,['检查模型服务、认证和网络，然后核对本次执行记录。', 'Check the model service, credentials and network, then review this run.']
    ,['本次执行已被手动停止', 'This run was stopped manually']
    ,['已执行的工具操作不会撤销。', 'Actions already performed by tools are not undone.']
    ,['已达到旧版单次预算', 'Previous per-run budget reached']
    ,['查看用量，编辑任务可切换到推荐执行策略。', 'Review usage. Edit the task to apply recommended execution settings.']
    ,['运行实例已退出，执行结果待核对', 'Worker exited; review the execution outcome']
    ,['先核对线程与外部操作，勿直接重复执行。', 'Review the thread and external actions before starting another run.']
    ,['任务未能完成', 'The task could not finish']
    ,['查看运行记录与目标线程，核对已执行的操作后再处理。', 'Review the run history, target thread and actions already performed before proceeding.']
    ,['执行策略与预算', 'Execution and budget']
    ,['固定模型', 'Specific model']
    ,['请选择模型', 'Choose a model']
    ,['宽限期（分钟）', 'Grace period (minutes)']
    ,['今天此时之后有用户消息则跳过', 'Skip if the user spoke today after']
    ,['留空则每次执行。仅检查目标线程当前分支中的用户消息。', 'Leave empty to run every time. Checks user messages on the target thread’s current branch.']
    ,['单次模型调用上限', 'Model calls per run']
    ,['单次 Token 预算', 'Token budget per run']
    ,['单次时长（秒）', 'Duration per run (seconds)']
    ,['每日执行次数', 'Runs per day']
    ,['每日 Token 预算', 'Daily token budget']
    ,['每日估算美元预算', 'Daily estimated budget (USD)']
    ,['预算按 UTC 日累计。Token 在模型调用之间检查，已发出的请求可能超出预算；工具额外费用不包含在估算内。金额限制启用后，价格未知时不执行。', 'Budgets reset at midnight UTC. Tokens are checked between model calls, so in-flight requests may exceed the budget. Extra tool charges are excluded. With a money limit, unknown pricing blocks execution.']
    ,['保存后启用', 'Enable after saving']
    ,['启用后，服务将在计划时间自动执行。', 'Once enabled, the service executes automatically at the scheduled time.']
    ,['保存任务', 'Save task']
    ,['实例总预算', 'Instance budget']
    ,['所有定时任务共享这些每日额度，按 UTC 日累计。', 'All scheduled tasks share these daily limits, resetting at midnight UTC.']
    ,['保存预算', 'Save budget']
    ,['放弃当前修改并继续？', 'Discard these changes and continue?']
    ,['主线程与定时任务', 'Main thread and schedules']
    ,['主线程按需创建，也可以指定已有线程作为定时任务的默认目标。', 'Create a main thread when needed, or choose an existing thread as the default destination for scheduled tasks.']
    ,['生效时间', 'Starts on']
    ,['立即生效', 'Immediately']
    ,['留空立即生效；按当前设备时区输入。手动运行不受此时间限制。', 'Leave empty to start immediately; enter your device’s local time. Manual runs can start earlier.']
    ,['主线程', 'Main threads']
    ,['暂停', 'Pause']
    ,['创建', 'Create']
    ,['同时暂停 {0} 个定时任务：{1}', 'Also pauses {0} scheduled tasks: {1}']
    ,['此线程也是身份的主线程；删除后需重新指定，不会自动重建。', 'This is also a profile’s main thread. Choose a replacement after deletion; it will not be recreated automatically.']
    ,['关联的定时任务会暂停，主线程引用需重新指定。', 'Related schedules will be paused. Main-thread references will need a replacement.']
    ,['管理定时任务', 'Manage scheduled tasks']
    ,['Pi 运行实例启动超时，请重试连接；如经常出现，可调大 OHMYBUDDY_WEB_STARTUP_TIMEOUT_MS', 'Pi runtime startup timed out. Retry the connection; if this happens often, increase OHMYBUDDY_WEB_STARTUP_TIMEOUT_MS.']
    ,['助手', 'Assistant']
    ,['定时', 'Schedules']
    ,['创作', 'Create']
    ,['动态', 'Activity']
    ,['搜正文', 'Search text']
    ,['在当前项目新建线程', 'New thread in the current project']
    ,['打开项目目录', 'Open project folder']
    ,['关闭项目与线程', 'Close projects and threads']
    ,['当前线程工具', 'Current thread tools']
    ,['任务', 'Tasks']
    ,['详情', 'Details']
    ,['任务开始后，这里会显示计划、子 Agent 和返回结果。', 'Plans, subagents and returned results appear here when work begins.']
    ,['改搜对话正文', 'Search conversation text instead']
    ,['打开服务器目录', 'Open a server folder']
    ,['把想法，推进一步。', 'Take your idea a step further.']
    ,['描述你想完成的事，或从一个具体问题开始。', 'Describe what you want to achieve, or start with a specific question.']
    ,['选择助手项目与线程，继续你的工作。', 'Choose an assistant project and thread to continue your work.']
    ,['选择一个线程继续，或在当前项目开始新任务。', 'Continue a thread, or start a new task in this project.']
    ,['打开服务器上的项目目录，开始你的第一项工作。', 'Open a project folder on the server to start your first task.']
    ,['了解这个项目', 'Explore this project']
    ,['请先了解这个项目，梳理主要模块和入口，暂时不要修改文件。', 'Please explore this project and explain its main modules and entry points. Do not modify files yet.']
    ,['一起检查问题', 'Investigate a problem']
    ,['请帮我检查一个问题。先和我确认要检查的范围与目标，再开始分析。', 'Help me investigate a problem. Confirm the scope and goal with me before starting the analysis.']
    ,['讨论一个想法', 'Discuss an idea']
    ,['我想先讨论一个想法的可行性，再把它整理成具体计划。', 'I would like to discuss the feasibility of an idea, then turn it into a concrete plan.']
    ,['选择助手项目', 'Choose an assistant project']
    ,['继续：{0}', 'Continue: {0}']
    ,['示例只会追加到草稿，不会自动发送。', 'Examples are appended to your draft, never sent automatically.']
    ,['目录位于部署 OhMyBuddy 的服务器，不是当前浏览器所在设备。', 'Folders are on the server running OhMyBuddy, not on the device running this browser.']
    ,['操作结果待核实', 'Action outcome needs verification']
    ,['核对当前状态', 'Check current state']
    ,['已刷新当前状态；请同时核对运行队列与取回内容。', 'Current state refreshed. Also check the run queue and recovered text.']
    ,['查看取回内容', 'View recovered text']
    ,['收起提示', 'Dismiss notice']
    ,['{0} 个需处理', '{0} need attention']
    ,['在这里旁路讨论，不打断主任务。侧聊是临时的，有用内容可以追加到主草稿。', 'Discuss a side question without interrupting the main task. This conversation is temporary; useful content can be added to the main draft.']
    ,['交付物', 'Deliverables']
    ,['当前分支交付物', 'Deliverables on this branch']
    ,['交付快照', 'Delivered snapshot']
    ,['交付文件', 'Delivered file']
    ,['原尺寸', 'Actual size']
    ,['适应窗口', 'Fit to window']
    ,['运行交互', 'Enable interaction']
    ,['停止交互', 'Stop interaction']
    ,['交付时保存的只读版本，不随源文件变化', 'Read-only delivered version; changes to the source do not update it']
    ,['文件位于当前项目外。请让 Agent 使用 deliver_files 登记为交付物；不会自动扩大访问范围。', 'This file is outside the current project. Ask the Agent to publish it with deliver_files. Access scope will not be expanded automatically.']
    ,['交付快照 · {0} · SHA256 {1}', 'Delivered snapshot · {0} · SHA256 {1}']
    ,['图片无法解码，可下载原文件', 'The image cannot be decoded. You can download the original file.']
    ,['此类型暂不支持预览，可下载原文件', 'Preview is not supported for this type. You can download the original file.']
    ,['图片像素超过预览限制，可下载原文件', 'Image dimensions exceed the preview limit. You can download the original file.']
    ,['图片格式无效或不支持，可下载原文件', 'The image format is invalid or unsupported. You can download the original file.']
    ,['隔离交互已运行；无法访问 OhMyBuddy。仅运行可信页面，脚本导航仍可能联网。', 'Interaction is isolated from OhMyBuddy. Only run trusted pages: script navigation may still access the network.']
    ,['静态预览 · 脚本尚未运行。仅对可信页面启用交互；相对资源不自动加载。', 'Static preview · Scripts are not running. Enable interaction only for trusted pages. Relative assets are not loaded automatically.']
    ,['HTML 隔离预览', 'Isolated HTML preview']
    ,['当前会话尚不能读取交付物', 'Deliverables are not available for the current session']
    ,['打开线程后查看已交付的成果', 'Open a thread to browse its deliverables']
    ,['正在读取交付物…', 'Loading deliverables…']
    ,['交付时保存的版本，不随源文件变化', 'Saved at delivery time; source changes do not update this version']
    ,['交付文件暂不可用', 'Delivered file unavailable']
    ,['尚无交付物。Agent 使用 deliver_files 登记成果后会显示在这里。', 'No deliverables yet. Files published by the Agent with deliver_files appear here.']
    ,['仅展示最近 200 个文件；较早成果仍可通过原链接打开。', 'Showing the latest 200 files. Earlier deliverables remain accessible through their original links.']
    ,['搜索项目与线程标题', 'Search projects and thread titles']
    ,["新聊天", "New chat"]
    ,["在当前项目开始新聊天", "Start a new chat in this project"]
    ,["今天想推进什么？", "What would you like to work on today?"]
    ,["从一次对话开始", "Start with a conversation"]
    ,["描述目标、贴上资料，或从下面选一个开始。", "Describe a goal, paste material, or pick a starting point below."]
    ,["继续最近的聊天，或在当前项目开始新聊天。", "Continue a recent chat, or start a new one in this project."]
    ,["熟悉项目", "Explore the project"]
    ,["梳理结构、模块和入口", "Map its structure, modules and entry points"]
    ,["请先了解这个项目，梳理主要模块、入口和运行方式，暂时不要修改文件。", "Please explore this project and explain its main modules, entry points and how it runs. Do not modify files yet."]
    ,["描述现象，一起定位原因", "Describe the symptoms and find the cause together"]
    ,["我遇到了一个问题：（在这里描述现象、报错或复现步骤）\n请先确认范围，再开始定位原因。", "I ran into a problem: (describe the symptoms, errors or steps to reproduce)\nPlease confirm the scope first, then investigate the cause."]
    ,["规划想法", "Plan an idea"]
    ,["讨论可行性，整理成步骤", "Discuss feasibility and turn it into steps"]
    ,["我有一个想法：（在这里描述）\n请先和我讨论可行性，再整理成可执行的计划。", "I have an idea: (describe it here)\nPlease discuss its feasibility with me first, then turn it into an actionable plan."]
    ,["撰写文档", "Write a document"]
    ,["说明、报告或总结", "Guides, reports or summaries"]
    ,["请帮我写一份文档：（类型、主题和读者）\n先给出提纲让我确认。", "Please help me write a document: (type, topic and audience)\nShow me an outline to confirm first."]
    ,["点选后填入输入框，修改后再发送。", "Choosing one fills the message box. Edit it before sending."]
    ,["更新于 {0}", "Updated {0}"]
    ,["共 {0} 条消息", "{0} messages"]
    ,["已压缩 {0} 次 · 当前上下文保留 {1} 条", "Compacted {0} times · {1} messages kept in context"]
    ,["最近上下文约 {0} tokens", "Latest context about {0} tokens"]
    ,["最近模型：{0}", "Latest model: {0}"]
    ,["pi-subagents 未报告模型，使用继承的默认模型", "pi-subagents did not report a model; the inherited default is used"]
    ,["pi-subagents 没有报告此运行的模型信息。", "pi-subagents did not report models for this run."]
];
    rows.push(
        ['连接已断开', 'Disconnected'],
        ['正在停止 / 取回', 'Stopping / recovering'],
        ['侧聊等待确认', 'Side chat awaiting confirmation'],
        ['正在切换对话位置', 'Navigating history'],
        ['正在刷新模型', 'Refreshing models'],
        ['子 Agent 运行中 · {0}', 'Subagents running · {0}'],
        ['侧聊运行中', 'Side chat running'],
        ['侧聊状态待核对', 'Side chat needs verification'],
        ['待执行 {0} 条', '{0} messages queued'],
        ['子 Agent 需处理 · {0}', 'Subagents need attention · {0}'],
        ['雾蓝', 'Slate blue'],
        ['沉静柔和', 'Calm and soft'],
        ['丁香', 'Lilac'],
        ['清透雅致', 'Airy and refined'],
        ['外观', 'Appearance'],
        ['主题与配色', 'Theme and colors'],
        ['字体大小', 'Font size'],
        ['小', 'Small'],
        ['大', 'Large'],
        ['超大', 'Extra large'],
        ['正在等待会话启动和当前操作结束…', 'Waiting for session startup and current operations to finish…'],
        ['正在准备更新…', 'Preparing the update…'],
        ['正在安装更新…', 'Installing the update…'],
        ['正在解压更新…', 'Extracting the update…'],
        ['正在验证新版…', 'Verifying the new version…'],
        ['正在安全停止 OhMyBuddy…', 'Stopping OhMyBuddy safely…'],
        ['正在备份会话、配置和媒体…', 'Backing up sessions, settings and media…'],
        ['正在启动新版…', 'Starting the new version…'],
        ['正在整理更新备份…', 'Managing update backups…'],
        ['更新完成，正在重新连接…', 'Update complete. Reconnecting…'],
        ['更新失败，请查看下方信息。', 'Update failed. See the details below.'],
        ['上次更新已中断，请先核对当前版本和备份。', 'The last update was interrupted. Check the current version and backups first.'],
        ['更新会先下载和验证新版，再备份并重启。', 'The update downloads and verifies the new version, then backs up and restarts.'],
        ['查看更新日志', 'View update log'],
        ['将从 {0} 更新到 {1}，并暂时断开所有设备连接。', 'Update from {0} to {1}. All devices will disconnect briefly.'],
        ['备份包含会话、配置和媒体。项目文件请另行备份，预约将在更新时暂停。', 'Backups include sessions, settings and media. Back up project files separately. Scheduled messages will be paused.'],
        ['已停止使用同一身份的外部 Pi 或其他写入进程', 'External Pi and other writers using this identity have stopped'],
        ['更新并重启', 'Update and restart'],
        ['更新到 {0}', 'Update to {0}'],
        ['当前实例未通过独立更新器启动，请使用安装入口修复启动方式。', 'This instance is not running through the independent updater. Use the installer to repair its startup configuration.'],
        ['更新提交结果尚未确认，请勿重复提交。正在核对状态…', 'Update submission is unconfirmed. Do not submit again. Checking its status…'],
        ['正在等待 OhMyBuddy 重新连接，请保持页面打开…', 'Waiting for OhMyBuddy to reconnect. Keep this page open…'],
        ['正在核对更新版本和空闲状态…', 'Checking the update version and whether OhMyBuddy is idle…'],
        ['无法准备更新，请稍后再试。', 'Could not prepare the update. Try again later.'],
        ['正在提交更新，请勿重复操作…', 'Submitting the update. Do not submit again…'],
        ['保持了解', 'Stay informed'],
        ['查看当前版本与可用新版本。检查不会安装任何内容。', 'See your current and available versions. Checking never installs anything.'],
        ['当前版本', 'Current version'],
        ['最新版本', 'Latest version'],
        ['发现新版本', 'New version available'],
        ['已是最新', 'Up to date'],
        ['当前版本较新', 'Running a newer version'],
        ['版本无法比较', 'Cannot compare versions'],
        ['暂无发布版本', 'No releases yet'],
        ['暂时无法检查', 'Unable to check right now'],
        ['OhMyBuddy 发布页面', 'OhMyBuddy releases'],
        ['当前 Pi 与发布包配套版本不同。', 'Running Pi differs from the version bundled with this release.'],
        ['尚未手动检查。Pi 可能显示自动检查的结果。', 'Not checked manually yet. Pi may show an automatic check result.'],
        ['交给独立 Agent 协助更新', 'Ask an independent Agent to help update'],
        ['在部署机器上使用独立 Agent；不要让正在被更新的 OhMyBuddy 会话重启自身。先让它核对并提出计划，确认后再执行。', 'Use an independent Agent on the host machine. Do not restart OhMyBuddy from the conversation it is hosting. Ask for a plan first, then confirm execution.'],
        ['更新提示词', 'Update prompt'],
        ['复制提示词', 'Copy prompt'],
        ['无法自动复制，已选中提示词，请手动复制。', 'Could not copy automatically. The prompt is selected; copy it manually.'],
        ['暂时无法读取版本信息，请稍后再试。', 'Could not read version information. Try again later.'],
        ['查看版本', 'View versions'],
        ['请协助我更新部署机器上的 OhMyBuddy，并评估是否需要同步更新其使用的 Pi Coding Agent。先只读核对当前运行实例、源码/运行版本、官方仓库发布版本、Pi 实际版本和锁定依赖；阅读 https://github.com/YogurtJ/OhMyBuddy 的 docs/AGENT_GUIDE.md、docs/INSTALL_RECOVERY.md 及目标版本说明；只有涉及修改源码时再遵循仓库 AGENTS.md，不要用旧发布包覆盖尚未发布的修复。先向我说明差异、兼容性、备份范围、实施及回退计划，等我明确确认后才执行。执行前确认所有任务、子 Agent、Shell、侧聊、预约及外部共用身份的写入已安全结束，保存草稿与附件；停机备份身份、会话、配置、媒体与项目数据，校验下载来源及包哈希，保留旧版并验证升级后的版本和数据。不要自动重试不确定的操作，不要删除用户数据。如果你本身运行在待更新的 OhMyBuddy 实例里，不要在当前会话中停止或重启承载你的服务；请让部署机器上的独立 Agent 或管理员在安全窗口执行，并从外部核对结果。', 'Help me update OhMyBuddy on its host machine, and assess whether its Pi Coding Agent also needs updating. First, read-only: verify the running instance, source/runtime versions, official repository releases, actual Pi version and locked dependencies. Read docs/AGENT_GUIDE.md, docs/INSTALL_RECOVERY.md and the target release notes at https://github.com/YogurtJ/OhMyBuddy; follow the repository AGENTS.md if source changes are needed. Do not overwrite unpublished fixes with an older release. Explain the differences, compatibility, backup scope, execution and rollback plan, then wait for my explicit approval. Before execution, ensure all tasks, subagents, Shell sessions, side chats, schedules and external writers sharing the identity have safely finished; save drafts and attachments. Back up identity, sessions, configuration, media and project data while stopped; verify download origin and archive hash, retain the old version and check versions and data after updating. Do not retry uncertain operations automatically or delete user data. If you are running inside the OhMyBuddy instance being updated, do not stop or restart the service hosting this conversation. Ask an independent Agent or administrator on the host to act in a safe window and verify the result externally.']
    );
    rows.push(
        ['我的要求', 'My instructions'],
        ['未添加额外要求', 'No extra instructions'],
        ['沿用所有项目的要求', 'Use instructions for all projects'],
        ['还没有额外要求。可以直接输入，或从示例开始。', 'No extra instructions yet. Start typing or choose an example.'],
        ['告诉 AI 你希望它怎样回答、怎样做事。这里的要求会持续使用，不必每次重复。', 'Tell AI how you like it to answer and work. These instructions are reused, so you do not need to repeat yourself.'],
        ['查看当前对话', 'View current conversation'],
        ['1 · 这些要求用在哪里？', '1 · Where should these apply?'],
        ['通用的回复偏好与工作习惯', 'Your usual preferences and working style'],
        ['只为这个项目设置不同要求', 'Different instructions for this project only'],
        ['2 · 希望 AI 怎么配合你？', '2 · How would you like AI to help?'],
        ['例如：先给我结论，再解释原因。遇到不确定的地方请直接说明。', 'For example: Start with the conclusion, then explain why. Be clear when something is uncertain.'],
        ['文件位置与范围说明', 'File location and scope details'],
        ['当前项目已有专属设置，会优先使用项目内容。修改这里不会覆盖它。', 'This project has its own instructions, which take priority. Changes here will not replace them.'],
        ['内容视图', 'Content view'],
        ['未保存', 'Unsaved'],
        ['基础提示', 'Base instructions'],
        ['下方显示所有项目的要求。直接修改即可为此项目定制；保存后将替代通用要求，不会自动叠加。', 'The instructions for all projects appear below. Edit them to customize this project; saving replaces the shared instructions, rather than combining them.'],
        ['这里的内容只用于当前项目，会替代所有项目的通用要求，不会自动叠加。', 'These instructions apply only to this project. They replace the shared instructions, rather than combining them.'],
        ['保留 AI 默认能力，只补充你的偏好。有专属要求的项目会优先使用项目设置。', 'Keep the default AI behavior and add your preferences. Projects with their own instructions use those instead.'],
        ['保存结果需要核对。请先刷新并核对草稿，不要重复提交。', 'The save needs checking. Refresh and review your draft before submitting again.'],
        ['要求不能为空、包含空字符或超过 64 KiB。要移除要求，请使用恢复按钮。', 'Instructions cannot be blank, contain NUL characters, or exceed 64 KiB. Use the reset button to remove them.'],
        ['{0} 字符', '{0} characters'],
        ['保存恢复操作', 'Save reset'],
        ['保存要求', 'Save instructions'],
        ['阅读预览', 'Preview'],
        ['试试添加', 'Try adding'],
        ['简洁回答', 'Keep it concise'],
        ['请简洁回答，优先给出重点，避免重复和不必要的铺垫。', 'Please keep answers concise, prioritize key points, and avoid repetition or unnecessary introductions.'],
        ['先给结论', 'Conclusion first'],
        ['请先给出结论或建议，再解释原因；需要时用具体例子帮助我理解。', 'Please start with the conclusion or recommendation, then explain why. Use concrete examples when helpful.'],
        ['修改前先说明', 'Explain before editing'],
        ['修改文件前，请先简要说明计划与影响范围；遇到可能丢失数据的操作，先征求我的确认。', 'Before editing files, briefly explain the plan and its scope. Ask for my confirmation before any operation that could lose data.'],
        ['撤销本次修改', 'Discard changes'],
        ['已保存要求。要让当前对话使用新设置，请在空闲时点击「更新当前对话」。', 'Saved instructions. To use them in this conversation, click “Update current conversation” when it is idle.'],
        ['3 · 让当前对话用上新要求', '3 · Use them in this conversation'],
        ['更新当前对话', 'Update current conversation'],
        ['重新加载当前对话的全部原生资源，然后核对提示词。不会发送消息。', 'Reload all native resources for this conversation, then check the prompt. No message is sent.'],
        ['保存后，新启动的对话会读取这些要求。要更新已有对话，请先连接这个项目中的对话。', 'Newly started conversations will read the saved instructions. To update an existing one, connect to a conversation in this project first.'],
        ['当前对话正在工作。你可以先保存要求，等任务结束后再更新，不会打断任务。', 'This conversation is working. You can save now and update it after the task finishes, without interrupting it.'],
        ['保存只更新设置，不会自动改变已打开的对话。更新会重新加载全部原生资源；其他对话需分别更新。', 'Saving changes settings, not open conversations. Updating reloads all native resources; update other conversations separately.'],
        ['当前对话的系统提示词', 'System prompt for this conversation'],
        ['查看 AI 在这段对话中收到的工作要求。只读，不会发送消息。', 'Read the instructions AI received for this conversation. Viewing does not send a message.'],
        ['修改我的要求', 'Edit my instructions'],
        ['组成与来源', 'Parts and sources'],
        ['完整提示词', 'Full prompt'],
        ['当前项目 · {0}', 'This project · {0}']
    );
    rows.push(
        ['默认继承主聊；切换仅影响这段侧聊，保留记录。', 'Starts with the main model. Changes apply only here and keep the conversation.'],
        ['侧聊模型设置已更新，记录保持不变', 'Side-chat model settings updated. Conversation preserved.']
    );
    rows.push(
        ['默认工具选择', 'Default tool selection'],
        ['Codemode 工具呈现', 'Codemode tool presentation'],
        ['Codemode 内联声明 Token 预算', 'Codemode inline declaration token budget'],
        ['替换工具列表', 'Replace tool list'],
        ['原生工具名称与 +/- 修饰符', 'Native tool names and +/- modifiers'],
        ['工具名称', 'Tool names'],
        ['（自定义工具）', ' (custom tool)'],
        ['显式空列表：OhMyBuddy 不默认启用任何工具，包括扩展和自定义工具。', 'Explicit empty list: OhMyBuddy initially enables no tools, including extension and custom tools.'],
        ['仅 +/- 修饰符：修改继承的工具选择，按顺序应用。', 'Only +/- modifiers: change the inherited tool selection in order.'],
        ['普通名称替换继承列表，再按顺序应用 +/- 修饰符。', 'Plain names replace the inherited list, then +/- modifiers apply in order.'],
        ['每行一个名称或 +名称 / -名称。保留自定义名称；未知或未加载工具不代表已获授权。', 'One name or +name / -name per line. Custom names are retained; an unknown or unloaded tool is not an authorization grant.'],
        ['设置模型初始工具选择；codemode / tool_search 需对应扩展已加载。此设置不连接 MCP 或扩大工具权限。扩展和自定义工具仍可启用；这不是只读或安全模式，也不控制手动 ! Shell。当前实际工具可在会话详情 → 当前加载的资源中查看。', 'Set the initial model tool selection; codemode / tool_search require their extensions to be loaded. This does not connect MCP or expand permissions. Extensions can still activate tools unless the selection is explicitly empty; this is not a read-only or security mode and does not control manual ! Shell. Inspect actual tools in session details → loaded resources.'],
        ['嵌套调用 · 原生记录不保存输出；编辑差异不可恢复', 'Nested calls · native records do not store outputs; edit diffs cannot be recovered'],
        ['嵌套调用 · 实时输出仅在本页保留', 'Nested calls · live output is retained only on this page'],
        ['记录不完整或仍在执行', 'Record is incomplete or still running'],
        ['未完成', 'Unfinished'],
        ['参数未保留{0}', 'Arguments not retained{0}'],
        ['原生记录未保存此调用的输出', 'The native record does not store this call’s output'],
        ['尚无输出', 'No output yet'],
        ['嵌套来源：{0}', 'Nested source: {0}'],
        ['嵌套编辑已成功；原生记录未保存输出，无法恢复差异', 'The nested edit succeeded; native output was not stored, so its diff cannot be recovered'],
        ['显示已截断', 'Display truncated'],
        ['MCP 授权：{0}', 'MCP authorization: {0}'],
        ['打开原生 OAuth 授权页面', 'Open native OAuth authorization page']
    );
    rows.push(
        ['先写问题，发送时才开启侧聊。', 'Write a question; your first send starts the side chat.'],
        ['更新背景并新开', 'Refresh background & start new'],
        ['新开侧聊', 'New side chat'],
        ['首次发送时创建。新段不继承此前侧聊。', 'Starts on your first send. Previous side chats are not inherited.'],
        ['这段侧聊已过期', 'This side chat has expired'],
        ['这段侧聊已结束', 'This side chat has ended'],
        ['记录和草稿仅保留在本页。新开后不会继承旧讨论；需要的内容请自行复制。', 'Messages and drafts stay on this page only. A new chat does not inherit this discussion; copy anything you need.'],
        ['本线程已保留 20 段侧聊，请先复制所需内容并清空侧聊；已有记录不会自动删除。', 'This thread holds 20 previous side chats. Copy what you need and clear them before starting another; nothing is deleted automatically.'],
        ['将结束当前侧聊，下次发送使用新的背景。旧记录仍可查看，但不会传给新 Agent。继续？', 'End this side chat and use fresh background on your next send? Old messages remain readable but are not passed to the new Agent.'],
        ['此前侧聊 · 仅本页可见', 'Previous side chats · this page only'],
        ['侧聊 {0}', 'Side chat {0}'],
        ['已过期', 'Expired'],
        ['历史讨论，仅供你查看。未传给新侧聊；背景捕获于 {0}。', 'Historical discussion for you only, not passed to the new chat. Background captured: {0}.'],
        ['发送时捕获背景', 'Background captured on send'],
        ['新侧聊已准备，发送时才创建运行实例', 'Ready for a new side chat. Its runtime starts when you send.'],
        ['连接已断开，记录仍可复制；请新开侧聊', 'Disconnected. Messages can still be copied; start a new side chat.'],
        ['结束并清空当前主线程的全部侧聊、草稿和此前记录？主会话与其他线程不受影响。', 'End and clear all side chats, drafts and previous messages for this thread? The main conversation and other threads are unaffected.'],
        ['闲置 12 小时，运行资源已释放', 'Idle for 12 hours. Runtime resources have been released.'],
        ['先写问题，发送时才开启侧聊。背景取自发送时的主会话；此前侧聊不会传给新 Agent。', 'Write a question to begin. Sending starts the side chat with the main context at that moment; previous side chats are not passed to the new Agent.'],
        ['本页最多同时运行 3 段侧聊，请先结束其他线程的侧聊；历史记录不会自动删除。', 'This page can run up to 3 side chats at once. End another thread’s side chat first; previous messages are not deleted automatically.']
    );
    rows.push(
        ['关于侧聊', 'About side chat'],
        ['关闭说明', 'Close help'],
        ['背景与模型', 'Background & model'],
        ['想问些什么？', 'What would you like to ask?'],
        ['在这里聊，不打断主对话。', 'Chat here without interrupting the main conversation.'],
        ['独立讨论，不打断主对话；可以参考主对话，也可以单独聊。', 'Discuss separately without interrupting the main conversation. Refer to it or start with no background.'],
        ['新开侧聊不会继承此前讨论，需要的内容请自行复制。', 'A new side chat does not inherit previous discussions. Copy anything you need.'],
        ['闲置 12 小时后结束运行。记录仅留在当前页面，刷新或关页后不保留。', 'The runtime ends after 12 idle hours. Messages stay on this page only and are lost on refresh or close.'],
        ['修改文件或运行命令前，需要你确认。主侧共享文件，请避免同时修改同一处。', 'File changes and commands need your approval. Both chats share files; avoid editing the same place at the same time.']
    );
    rows.push(
        ["不确定装什么、怎么配？", "Not sure what to install or how to set it up?"],
        ["技能资源", "skill"],
        ["扩展模块", "Extensions"],
        ["终端主题", "Terminal themes"],
        ["针对特定任务的说明与脚本（SKILL.md）。任务匹配时 Agent 会自动读取；停用后不再加载。", "Task-specific instructions and scripts (SKILL.md). The agent reads a skill when a task matches it; disabled skills are not loaded."],
        ["为 Agent 增加工具、命令或自动行为的代码模块，随会话加载并可执行代码。只启用可信来源。", "Code modules that add tools, commands or automatic behavior to the agent. They load with the session and can run code; enable only trusted sources."],
        ["可复用的提示词，在输入框输入 /模板名 即可插入。", "Reusable prompts. Type /template-name in the composer to insert one."],
        ["Pi 终端界面（TUI）的配色，不影响 OhMyBuddy 网页外观，通常无需调整。", "Color schemes for the Pi terminal interface (TUI). They do not change how OhMyBuddy looks and rarely need changes."],
        ["打包安装的能力合集，可能同时提供下方的技能、扩展模块、提示词模板和主题。更新与移除在“⋯”菜单中。", "Installed bundles. A package can provide any of the skills, extensions, prompt templates and themes below. Update or remove it from the “⋯” menu."],
        ["点击右上角“安装扩展包”，或让助手帮你挑选。", "Use “Install package” at the top right, or ask the assistant to help you choose."],
        ["查看全部 {0} 项{1}", "View all {0} {1}"],
        ["此范围暂无此类资源。", "None in this scope."]
    );
    rows.push(
        ["已记住", "Remembered"],
        ["Agent 记下", "Agent noted"],
        ["学会技能", "Skill learned"],
        ["本轮记忆更新", "Memory updates in this turn"],
        ["点击展开或收起全文", "Click to expand or collapse"],
        ["收起注入内容", "Hide injected content"],
        ["身份记忆", "Profile memory"],
        ["项目记忆", "Project memory"],
        ["上一轮已注入", "Injected last turn"],
        ["{0} 条 · {1} 字", "{0} entries · {1} chars"],
        ["当前没有可注入的记忆。", "No memory will be injected yet."],
        ["此身份的记忆未启用，不会注入记忆。", "Memory is disabled for this profile, so nothing is injected."],
        ["记忆正在同步，稍后再看。", "Memory is syncing; check again shortly."],
        ["记忆插件未安装，无法预览注入。", "The memory extension is not installed, so the injection cannot be previewed."],
        ["身份不存在或已删除。", "The profile does not exist or was deleted."],
        ["未在对话中定位的回执", "Receipts not located in the conversation"],
        ["例如：回答数学题时先给结论，再给推导。", "For example: for math questions, state the conclusion before the derivation."]
    );
    rows.push(
        ['允许侧聊执行操作？', 'Allow side-chat actions?'],
        ['仅本次回复', 'This reply only'],
        ['允许后，本次回复可修改文件和运行命令；结束后重新询问。', 'Allow file changes and commands for this reply. You will be asked again after it ends.'],
        ['主侧共享文件，请避免同时修改同一处。', 'Both chats share files. Avoid editing the same place at the same time.'],
        ['运行命令', 'Run command'],
        ['编辑文件', 'Edit file'],
        ['写入文件', 'Write file'],
        ['待执行操作', 'Requested action'],
        ['查看完整参数', 'View full parameters'],
        ['写入内容', 'Content to write'],
        ['修改内容', 'Changes'],
        ['替换前', 'Before'],
        ['替换后', 'After'],
        ['正在提交确认…', 'Submitting decision…']
    );
    rows.push(
        ['移动到项目…', 'Move to project…'],
        ['保留会话 ID、完整历史、分支和书签。后续使用目标项目的工作目录与指令；项目文件需要另行准备。', 'Keep the session ID, full history, branches and bookmarks. Future work uses the target project directory and instructions; prepare project files separately.'],
        ['检查并预览', 'Check and preview'],
        ['确认移动', 'Confirm move'],
        ['请选择目标项目。', 'Choose a target project.'],
        ['正在移动线程…', 'Moving thread…'],
        ['正在移动线程，请稍候…', 'Moving thread. Please wait…'],
        ['正在检查线程和关联引用…', 'Checking the thread and its references…'],
        ['来源项目：{0}', 'Source project: {0}'],
        ['目标项目：{0}', 'Target project: {0}'],
        ['检查通过。确认后移动原线程，归档、提醒、用量和历史交付随线程保留。', 'Checks passed. Confirm to move the original thread with its archive state, notices, usage and past deliveries.'],
        ['请先处理以上关联，再重新检查。', 'Resolve the references above, then check again.'],
        ['线程已移动到 {0}', 'Thread moved to {0}'],
        ['会话已保存，旧地址仍可定位到此线程。', 'The session is saved. Its old address still resolves to this thread.'],
        ['打开线程', 'Open thread'],
        ['{0}。未自动重试，请先核对来源与目标项目的线程列表。', '{0}. No automatic retry was made. Check the source and target thread lists first.'],
        ['线程已移动，列表暂未刷新，请稍后刷新。', 'The thread moved, but the lists did not refresh. Refresh them later.'],
        ['线程已移动，打开或刷新列表失败，请从目标项目重新打开。', 'The thread moved, but opening it or refreshing failed. Reopen it from the target project.'],
        ['OhMyBuddy 有相关后台操作，请等待完成后再移动', 'Wait for related background operations before moving.'],
        ['线程有预约消息，请先处理或取消预约', 'Handle or cancel scheduled messages before moving.'],
        ['线程被定时任务或助手主对话引用，请先解除这些关联', 'Remove scheduled task and assistant main-thread references before moving.'],
        ['线程有侧聊，请先关闭侧聊后再移动', 'Close side chats before moving this thread.'],
        ['请等待线程、标题生成和后台子 Agent 空闲后再移动', 'Wait for the thread, title generation and background subagents to finish.'],
        ['线程有任务回执或线程间消息关系，首版暂不支持移动', 'Moving threads with task receipts or Agent messages is not supported in this version.'],
        ['助手项目、档案编辑和扩展助手线程暂不支持移动', 'Moving assistant project, profile authoring or extension assistant threads is not supported yet.'],
        ['线程绑定了助手档案与记忆来源，首版暂不支持移动', 'Moving threads bound to assistant profiles and memory sources is not supported in this version.'],
        ['目标项目已存在相同会话 ID', 'The target project already contains this session ID.'],
        ['目标会话文件已存在，不能覆盖', 'The target session file already exists and cannot be overwritten.'],
        ['此线程是其他分叉的父会话，首版暂不支持单独移动', 'This thread is a parent of other forks and cannot be moved alone in this version.'],
        ['其他线程保存了此线程的任务或消息关系，首版暂不支持移动', 'Other threads reference this thread through tasks or messages; moving it is not supported yet.']
    );
    rows.push(
        ["速度","Speed"],
        ["跟随供应商","Follow provider"],
        ["标准 Standard","Standard"],
        ["费用 {0}×","Cost {0}×"],
        ["速度：{0}","Speed: {0}"],
        ["速度未确认","Speed unconfirmed"],
        ["请求速度：{0}；实际服务档位：{1}","Requested speed: {0}; actual service tier: {1}"],
        ["默认速度用于新会话；已有会话保留其选择。配置保存后，空闲重开运行实例或刷新模型目录生效。","Default speed applies to new sessions; existing sessions keep their selection. Reopen the idle runtime or refresh its model catalog to load saved configuration."],
        ["此模型默认速度","Default speed for this model"],
        ["高级：此渠道支持的速度与费用倍率","Advanced: channel speed modes and cost multipliers"],
        ["仅按渠道实际能力启用。倍率相对于此模型的标准价格，快速度可能增加费用。未启用加速档位时，会话隐藏速度选择器。","Enable only modes supported by this channel. Multipliers apply to this model’s standard prices. Faster modes may cost more. Sessions hide the speed selector when acceleration is disabled."],
        ["服务档位","Service tier"],
        ["费用倍率","Cost multiplier"],
        ["恢复内置速度配置","Restore built-in speed configuration"],
        ["速度配置已保存","Speed configuration saved"]
    );
    rows.push(['费用按请求档位估算', 'Cost estimated using the requested tier']);
    rows.push(
        ['语音转录', 'Voice transcription'],
        ['转录模型', 'Transcription model'],
        ['转录文字', 'Transcript'],
        ['转录音频文件', 'Transcribe audio file'],
        ['开始录音', 'Start recording'],
        ['加入当前草稿', 'Add to current draft'],
        ['语音转录设置', 'Voice transcription settings'],
        ['请选择 WAV / MP3 音频，最大 7.5MB', 'Choose WAV / MP3 audio, up to 7.5MB'],
        ['无法读取录音', 'Could not read the recording'],
        ['录音或选择音频后，将上传至所选模型转录；文字可编辑后发送。', 'Record or choose audio to upload to the selected model. Edit the transcript before sending.'],
        ['没有可用的转录模型，请先配置 MiMo 或 OpenAI 兼容语音供应商。', 'No transcription model is available. Configure a MiMo or OpenAI compatible speech provider first.'],
        ['结束录音并转录', 'Finish recording and transcribe'],
        ['正在转录…', 'Transcribing…'],
        ['取消录音', 'Cancel recording'],
        ['麦克风需要 HTTPS 或 localhost；也可以选择 WAV / MP3 音频转录。', 'Microphone access requires HTTPS or localhost. You can also choose WAV / MP3 audio.'],
        ['正在请求麦克风权限…', 'Requesting microphone access…'],
        ['已达到两分钟，正在结束录音并转录…', 'Two minutes reached. Finishing the recording and transcribing…'],
        ['录音中 {0} 秒，再点麦克风结束并转录', 'Recording: {0}s. Tap the microphone again to finish and transcribe'],
        ['无法使用麦克风，请检查浏览器权限，或选择音频文件。', 'Microphone unavailable. Check browser permissions or choose an audio file.'],
        ['录音已取消，未上传', 'Recording cancelled. No audio uploaded'],
        ['录音太短，请重新录音', 'Recording too short. Record again'],
        ['转录完成；草稿或线程状态已变化，请检查文字后加入当前草稿。', 'Transcription complete. The draft or thread state changed; review the text before adding it to the current draft.'],
        ['录音格式无效，仅支持 WAV / MP3，最大 7.5MB', 'Invalid recording format. Use WAV / MP3, up to 7.5MB'],
        ['录音大小无效，最大 7.5MB', 'Invalid recording size. Maximum: 7.5MB'],
        ['录音内容与文件格式不符', 'Audio content does not match the file format'],
        ['语音转录服务正在关闭', 'Transcription service is shutting down'],
        ['无法读取语音模型，请检查供应商与认证配置', 'Could not read speech models. Check provider and authentication settings'],
        ['配置正在变更或服务正在关闭，请稍后转录', 'Settings are changing or the service is shutting down. Try transcription later'],
        ['语音转录请求无效', 'Invalid transcription request'],
        ['转录请求标识已用于其他录音', 'This request ID was used for different audio'],
        ['语音转录繁忙，请稍后再试', 'Transcription is busy. Try later'],
        ['语音模型配置已变化，请重新选择模型', 'Speech model settings changed. Select the model again'],
        ['请选择已配置且支持的语音转录模型', 'Choose a configured, supported transcription model'],
        ['无法读取语音模型认证', 'Could not read speech model authentication'],
        ['语音模型需要已配置的 API Key', 'The speech model requires a configured API key'],
        ['配置正在变更或服务正在关闭，录音未上传', 'Settings are changing or the service is shutting down. Audio was not uploaded'],
        ['语音服务未返回完整有效的文字；未自动重试', 'The speech service did not return a complete valid transcript. No automatic retry'],
        ['转录请求失败或超时，服务可能已收到录音；未自动重试', 'Transcription failed or timed out. The service may have received the audio. No automatic retry'],
        ['语音转录失败；未自动重试', 'Transcription failed. No automatic retry']
    );
    rows.push(...[
    [
        "去配置",
        "Configure"
    ],
    [
        "没有可用的转录模型。",
        "No transcription model is available."
    ],
    [
        "关闭转录提示",
        "Close transcription notice"
    ],
    [
        "麦克风需要 HTTPS 或 localhost 和浏览器录音支持。",
        "Recording requires HTTPS or localhost and browser microphone support."
    ],
    [
        "无法使用麦克风，请检查浏览器权限。",
        "Microphone unavailable. Check browser permissions."
    ],
    [
        "后续 · 当前任务完成后送达",
        "Follow-up · delivered after the current task"
    ],
    [
        "引导 · 本轮工具后送达",
        "Steer · delivered after this tool step"
    ],
    [
        "本轮工具后送达",
        "Delivered after this tool step"
    ],
    [
        "当前任务完成后送达",
        "Delivered after the current task"
    ],
    [
        "朗读与语音转文字",
        "Read aloud and speech to text"
    ],
    [
        "管理语音服务",
        "Manage speech services"
    ],
    [
        "选择朗读模型、音色和参数。",
        "Choose a reading model, voice and parameters."
    ],
    [
        "语音转文字（ASR）",
        "Speech to text (ASR)"
    ],
    [
        "刷新转录模型",
        "Refresh transcription models"
    ],
    [
        "接入转录模型，或复用现有语音服务；录音转为可编辑草稿。",
        "Connect a transcription model or reuse a speech service. Recordings become editable drafts."
    ],
    [
        "正在读取转录模型…",
        "Loading transcription models…"
    ],
    [
        "录音转录模型",
        "Recording transcription model"
    ],
    [
        "添加转录模型后，点击输入框的麦克风即可录音。",
        "Add a transcription model, then press the microphone beside the input to record."
    ],
    [
        "选择后自动保存到当前浏览器；录音结束后，文字会加入草稿。",
        "Your selection is saved in this browser. When recording ends, the transcript is added to your draft."
    ],
    [
        "添加转录模型",
        "Add transcription model"
    ],
    [
        "语音服务",
        "Speech service"
    ],
    [
        "新建语音服务",
        "New speech service"
    ],
    [
        "转录模型 ID",
        "Transcription model ID"
    ],
    [
        "服务地址",
        "Service URL"
    ],
    [
        "协议与认证",
        "Protocol and authentication"
    ],
    [
        "转录协议",
        "Transcription protocol"
    ],
    [
        "音频转录接口",
        "Audio transcription endpoint"
    ],
    [
        "音频消息接口",
        "Audio message endpoint"
    ],
    [
        "服务地址、模型 ID 和协议由你的语音服务提供；保存不会发送录音。",
        "Use the URL, model ID and protocol supplied by your speech service. Saving does not upload a recording."
    ],
    [
        "复用此服务已保存的地址和凭据；管理语音服务可修改共享配置。",
        "Reuse this service’s saved URL and credentials. Manage speech services to edit its shared settings."
    ],
    [
        "保存转录模型",
        "Save transcription model"
    ],
    [
        "转录模型已保存，可以直接录音。",
        "Transcription model saved. You can record directly."
    ],
    [
        "；请刷新列表核对保存状态后再操作。",
        "; refresh the list to check whether it was saved before trying again."
    ],
    [
        "删除此转录模型？共享服务和凭据会保留。",
        "Delete this transcription model? Shared services and credentials will be retained."
    ],
    [
        "语音转文字",
        "Speech to text"
    ],
    [
        "配置转录模型",
        "Configure transcription model"
    ],
    [
        "转录模型配置暂不可用",
        "Transcription configuration is unavailable"
    ],
    [
        "语音配置已变化，请刷新后再编辑",
        "Speech configuration changed. Refresh before editing"
    ],
    [
        "配置正在变更或服务正在关闭，请稍后保存",
        "Settings are changing or the service is shutting down. Save later"
    ],
    [
        "配置正在变更或服务正在关闭，请稍后修改",
        "Settings are changing or the service is shutting down. Edit later"
    ]
]);
    rows.push(...[["语音能力","Speech capabilities"],["语音合成（TTS）","Text to speech (TTS)"],["语音转录（ASR）","Transcription (ASR)"],["图像模型","Image models"],["视频模型","Video models"],["接入生图服务，添加或编辑图像模型。","Connect image services and add or edit image models."],["接入生视频服务，添加或编辑视频模型。","Connect video services and add or edit video models."],["添加或编辑 TTS 模型，用于生成语音和回复朗读。","Add or edit TTS models for speech generation and reading replies aloud."],["朗读默认配置","Reading defaults"],["选择服务管理模型，或新增服务。已有服务的地址和 Key 可以复用。","Choose a service to manage its models, or add a new service. Reuse saved service URLs and keys."]]);
    rows.push(...[["PNG / JPEG / WebP 或 MP4；附件合计最多 20 MiB。","PNG / JPEG / WebP or MP4; attachments up to 20 MiB combined."],["文件格式不支持或超过 20 MiB。","Unsupported file format or file exceeds 20 MiB."],["读取附件失败","Unable to read attachment"],["附件正在读取，请稍候。","Please wait while the attachment is being read."],["{0}：请选择附件。","{0}: choose an attachment."],["[附件 · {0} · {1} KiB]","[Attachment · {0} · {1} KiB]"],["[二进制编码 · {0} 字符]","[Binary encoding · {0} characters]"],["当前模型未声明参考附件输入。请在“接入模型”中选择参考图/首帧模板，或按服务文档配置图片、视频参数。","This model has no reference attachment inputs. Choose a reference-image/first-frame template in Connect model, or configure image and video parameters from the service documentation."],["图片会随规划请求交给辅助 Agent；参考视频仅提交生成模型，辅助 Agent 尚未读取视频内容。","Images are sent to the planning Agent. Reference videos are sent only to the generation model; the Agent does not inspect their contents."],["参考图片会随规划请求交给辅助 Agent，并在确认生成后提交所选模型。","Reference images are sent to the planning Agent, then to the selected generation model after confirmation."]]);
    rows.push(["请求格式", "Request encoding"]);
    rows.push(['定位当前线程', 'Locate current thread'], ['当前线程不在此列表中', 'The current thread is not in this list'], ['项目：{0}', 'Project: {0}']);
    rows.push(['查看已删除条目', 'View deleted items'], ['返回未删除条目', 'Back to current items'], ['收起详情', 'Collapse details'],
        ['文档已保存到服务器。', 'Document saved to the server.'],
        ['正在保存，请等待服务器确认后再刷新或离开。', 'Saving. Wait for server confirmation before refreshing or leaving.']);
    rows.push(['更改分类…', 'Change category…'], ['请等待后台任务完成后再更改分类', 'Wait for background tasks to finish before changing category'],
        ['分类已变化，请重新打开后核对', 'The category has changed. Reopen to review it'],
        ['目标分类不可用，请选择同一助手、同一目录下的未归档分类', 'Choose an active category for the same assistant and folder'],
        ['会话正在处理其他操作，请等待空闲', 'Wait until the conversation is idle'],
        ['请等待会话与后台任务空闲后再更改分类', 'Wait until the conversation and background tasks are idle before changing category'],
        ['请关闭此会话的侧聊后再更改分类', 'Close this conversation’s side chat before changing category']);
    rows.push(['在当前会话中安排任务', 'Schedule a task in this conversation']);
    rows.push(...[["网络与访问","Network & access"],["网络代理设置","Network proxy settings"],["管理 OhMyBuddy 的访问方式与服务器网络连接。","Manage access to OhMyBuddy and its outbound connections."],["使用运行环境","Use runtime environment"],["直连","Direct connection"],["自定义代理","Custom proxy"],["仅本机访问","This computer only"],["允许其他设备连接","Allow other devices"],["登录验证已开启","Sign-in required"],["登录验证未开启","Sign-in is off"],["当前监听：{0}","Listening on: {0}"],["由部署配置 HOST 管理。需要在服务器修改后重启。","Managed by the deployment HOST setting. Change it on the server, then restart."],["沿用旧安装的监听范围；选择后可交由此页面管理。","Using the existing installation’s binding. Select a scope to manage it here."],["更改后重启生效，不会自动开放防火墙。","Changes take effect after restart. Firewall rules are not changed."],["当前使用：{0}","Currently using: {0}"],["检测到代理配置","Proxy configuration detected"],["更新源未使用代理","No proxy for update sources"],["检测到 Pi 原生代理。运行环境模式保留现有配置；直连或自定义仅覆盖 OhMyBuddy 受管请求。","A native Pi proxy is configured. Environment mode preserves it; direct or custom mode overrides OhMyBuddy-managed requests only."],["运行环境模式沿用服务器已有代理；未配置时直连。不会改变浏览器或系统 VPN。","Environment mode uses the server’s existing proxy, or connects directly if none is configured. Browser settings and system VPNs are unchanged."],["服务器本机","On the server"],["其他设备 · 待验证","Other devices · not verified"],["复制地址","Copy address"],["地址已复制","Address copied"],["无法复制，请手动选择地址","Unable to copy. Select the address manually."],["未发现可展示的访问地址，请核对部署配置。","No access address found. Check your deployment configuration."],["保存访问范围","Save access scope"],["保存代理","Save proxy"],["允许其他设备连接可能暴露到公网。请确认已启用登录验证，并自行限制防火墙和网络入口。保存不会重启服务。","Allowing other devices may expose this service to the internet. Enable sign-in and restrict firewall and network access. Saving will not restart the service."],["重启后，直接远程连接将不可用。请先保留服务器本机、SSH 或本机隧道的恢复方式。","Direct remote access will stop after restart. Keep a local, SSH or local-tunnel recovery path available."],["已保存，安全重启后生效。当前任务与网络连接未改变。","Saved for the next safe restart. Current tasks and connections are unchanged."],["已保存，当前无需重启。","Saved. No restart is currently needed."],["请刷新核对后再保存；未自动重试。","Refresh and verify before saving again. Nothing was retried automatically."],["正在测试草稿配置…","Testing draft settings…"],["已连接到目标（HTTP {0}，{1} ms）。未保存配置，也未调用生成模型。","Target reached (HTTP {0}, {1} ms). Settings were not saved and no generation model was called."],["未能连接。请检查服务器上的代理地址、端口与网络。","Connection failed. Check the proxy address, port and network on the server."],["网络设置暂不可用","Network settings are unavailable"],["正在读取网络状态","Reading network status"],["有配置等待重启生效","Changes pending restart"],["保存不会中断任务。请在任务结束、草稿保存后，由部署端安全重启整个服务。","Saving does not interrupt tasks. Finish tasks and save drafts before safely restarting the entire service from the deployment host."],["撤销待生效配置","Discard pending changes"],["访问安全","Access security"],["用登录验证保护 OhMyBuddy。已登录设备共享此实例的使用权限。","Protect OhMyBuddy with sign-in. Signed-in devices share access to this instance."],["访问安全说明","About access security"],["访问范围","Access scope"],["选择哪些设备可以直接连接这个 OhMyBuddy。","Choose which devices may connect directly to OhMyBuddy."],["允许连接的设备","Devices allowed to connect"],["候选地址不代表已连通。防火墙、路由和容器端口映射仍需自行配置。","Listed addresses are not connectivity checks. Configure firewalls, routing and container port mappings separately."],["允许其他设备连接不等于仅限局域网；公网接口也可能接受连接。IPv4 与 IPv6 应分别核对。","Allowing other devices is not limited to your LAN. Public interfaces may also accept connections. Check IPv4 and IPv6 separately."],["访问地址与部署说明","Addresses & deployment details"],["出站代理","Outbound proxy"],["用于更新检查与 OhMyBuddy 管理的模型请求。","For update checks and OhMyBuddy-managed model requests."],["连接方式","Connection mode"],["代理地址","Proxy address"],["这里的 localhost 指运行 OhMyBuddy 的服务器，不是打开网页的设备。","localhost refers to the OhMyBuddy server, not the device viewing this page."],["额外绕过代理的地址","Additional proxy bypass addresses"],["本机回环与内部连接默认直连。额外地址用逗号分隔；不支持 CIDR。","Loopback and internal connections bypass the proxy. Separate additional hosts with commas; CIDR is not supported."],["支持 HTTP/HTTPS 代理，暂不支持 SOCKS、PAC 或带账号密码的自定义地址。","HTTP/HTTPS proxies are supported. SOCKS, PAC and custom URLs with credentials are not supported yet."],["保存后重启整个服务生效。不会接管浏览器、独立 CLI、任意 Shell 或第三方扩展；系统 VPN/TUN 不受直连选项控制。","Restart the entire service to apply changes. This does not control the browser, independent CLIs, arbitrary shell commands or third-party extensions. Direct mode does not bypass system VPN/TUN routing."],["高级与适用范围","Advanced & scope"],["测试目标","Test target"],["测试连接","Test connection"],["测试草稿连接","Test draft connection"],["远程访问","Remote access"],["推荐私有网络或 HTTPS；无需在这里安装穿透工具。","Use a private network or HTTPS. No tunnel tools are installed here."],["Tailscale 私有访问","Private access with Tailscale"],["直接访问 Tailscale 地址需要相应监听；同机 Tailscale Serve 可转发到本机地址，无需开放全部接口。","Direct access to a Tailscale IP requires a matching listener. Tailscale Serve on the same machine can forward to loopback without opening all interfaces."],["HTTPS 反向代理","HTTPS reverse proxy"],["同机代理可连接本机监听。需要保留 Host、转发 WebSocket、配置 Secure Cookie，并限制后端直接入口。","A local reverse proxy can use loopback. Preserve Host, forward WebSockets, configure Secure cookies and restrict direct backend access."],["本机隧道与端口转发","Local tunnels & port forwarding"],["SSH 转发或同机隧道客户端可以访问回环监听。隧道可能扩大访问范围，仍应启用 Token；不自动创建公网入口。","SSH forwarding or a local tunnel client can reach loopback. Tunnels may expand access, so keep Token protection enabled. No public endpoint is created automatically."],["查看接入指引","View setup guide"],["请先在上方开启登录验证，再修改网络设置或测试代理。","Enable sign-in above before changing network settings or testing a proxy."],["刷新网络状态","Refresh network status"],["撤销已保存但尚未生效的网络配置？当前运行连接不会改变。","Discard saved network changes that have not taken effect? Current connections will remain unchanged."],["刷新会替换本页未保存的网络草稿，是否继续？","Refreshing will replace unsaved network edits. Continue?"],["请选择有效的代理方式","Choose a valid proxy mode"],["代理配置过长","Proxy configuration is too long"],["请输入完整的 HTTP 或 HTTPS 代理地址","Enter a complete HTTP or HTTPS proxy URL"],["代理仅支持 HTTP/HTTPS 地址；请勿填写账号、密码、路径或查询参数","Use an HTTP/HTTPS proxy URL without credentials, paths or query parameters"],["仅自定义模式需要代理地址","Only custom mode accepts a proxy URL"],["绕过地址请用逗号分隔的主机名或 IP，不支持路径和 CIDR","Use comma-separated hostnames or IP addresses for bypass rules; paths and CIDR are not supported"],["网络配置无法读取，请在服务器修复；未回退为开放访问或直连","Network configuration cannot be read. Repair it on the server; access was not opened and routing did not fall back to direct"],["无法核对原监听配置，请在部署配置中明确设置 HOST","Unable to verify the prior binding. Set HOST explicitly in deployment configuration"],["无法读取 Pi 网络配置，请先修复原生设置","Unable to read Pi network settings. Repair the native settings first"],["请先改为仅本机监听并重启生效，再关闭登录验证","Switch to local-only listening and restart before disabling sign-in"],["网络设置参数无效","Invalid network settings request"],["网络设置已变化，请刷新核对后再保存","Network settings changed. Refresh and verify before saving"],["监听地址由部署配置 HOST 管理，请在服务器修改","The listener is managed by deployment HOST; change it on the server"],["请选择访问范围","Choose an access scope"],["请先开启登录验证，再允许其他设备连接","Enable sign-in before allowing other devices"],["网络设置分区无效","Invalid network settings section"],["网络设置保存结果不确定，请刷新核对；未自动重试","The save outcome is uncertain. Refresh and verify; nothing was retried"],["请选择 GitHub 或 npm 测试目标","Choose GitHub or npm as the test target"],["连接测试过于频繁，请稍后再试","Too many connection tests. Try again later"],["网络设置请求来源无效","Invalid network settings request origin"],["请先开启登录验证，再修改网络设置","Enable sign-in before changing network settings"],["无法读取网络状态，请在服务器核对配置","Unable to read network status. Check the configuration on the server"]]);
    rows.push(['费用由所选后端决定；当前无法提供可靠报价。', 'Pricing depends on the selected backend; a reliable estimate is not currently available.']);
    rows.push(
        ['Agent 辅助规划（可选）', 'Optional Agent planning'],
        ['选择、拖入或粘贴参考素材；附件合计最多 20 MiB。', 'Choose, drop or paste references; 20 MiB combined limit.'],
        ['最多可上传 {0} 个参考素材。', 'Upload up to {0} references.'],
        ['前移', 'Move earlier'],
        ['参考素材', 'Reference media'],
        ['更多参数 · 可直接编辑', 'More parameters · editable'],
        ['填写提示词和参考素材后可直接检查并生成；Agent 规划是可选步骤。', 'Enter a prompt and references, then review and generate directly. Agent planning is optional.'],
        ['配置此模型的参考输入', 'Configure reference inputs for this model'],
        ['模型参考输入', 'Model reference inputs'],
        ['选择参考输入模板即可得到上传入口；仅选择服务和模型实际支持的协议。', 'Choose a reference template to enable uploads. Use a protocol supported by your service and model.'],
        ['图片上传', 'Image upload'],
        ['视频上传', 'Video upload'],
        ['允许多个参考素材', 'Allow multiple references'],
        ['此配置目前只有文字输入。图生图、首尾帧或参考视频需要选择相应协议模板。', 'This configuration currently accepts text only. Choose a matching template for image editing, first/last frames or reference videos.']);
    rows.push(['其他字段转为素材输入', 'Convert other fields to media inputs']);
    rows.push(
        ['返回上一页', 'Go back'],
        ['处理中…', 'Working…'],
        ['添加{0}模型', 'Add {0} model'],
        ['已配置 {0} 个模型 · {1} 个服务', '{0} configured models · {1} services'],
        ['{0} 个模型', '{0} models', '{0} model'],
        ['编辑模型：{0}', 'Edit model: {0}'],
        ['还没有{0}模型', 'No {0} models yet'],
        ['添加模型时，可以选择已有服务，也可以接入新服务。', 'Add a model using an existing service or connect a new service.'],
        ['选择{0}模型的服务', 'Choose a service for a {0} model'],
        ['复用已保存的地址和 Key。模型协议需以服务文档为准。', 'Reuse a saved URL and key. Check the service documentation for the model protocol.'],
        ['已配置：{0}', 'Configured: {0}'],
        ['尚未添加模型', 'No models added yet'],
        ['使用此服务', 'Use this service'],
        ['{0} · {1}', '{0} · {1}'],
        ['列表可能包含其他类型，请确认所选 ID 支持{0}。', 'The list may include other types. Check that the selected ID supports {0}.'],
        ['此服务还没有{0}模型。可以手动填写模型 ID，或读取服务提供的模型列表。', 'This service has no {0} models yet. Enter a model ID or retrieve the service model list.'],
        ['返回模型列表', 'Back to models'],
        ['地址与 Key 由此服务的所有模型共享，修改会影响其他类别的模型。', 'All models in this service share its URL and key. Changes also affect models in other categories.'],
        ['保存服务后，继续添加{0}模型。', 'Save the service, then add a {0} model.'],
        ['地址来源已改变；请重新填写 Key。留空保存后，需要重新绑定凭据。', 'The URL origin has changed. Enter the key again; saving it blank will require rebinding credentials.'],
        ['服务已保存。', 'Service saved.'],
        ['服务已保存，继续填写模型信息。', 'Service saved. Continue with the model details.'],
        ['凭据与服务管理', 'Credentials and service management'],
        ['删除服务会移除它在所有类别中的模型配置；生成记录和文件会保留。', 'Deleting a service removes its model configurations in every category. Generation history and files are retained.'],
        ['编辑{0}模型', 'Edit {0} model'],
        ['服务：{0}', 'Service: {0}'],
        ['草稿属于其他媒体类型，请核对文档后重新生成。', 'This draft is for another media type. Check the documentation and create a new draft.'],
        ['模型已保存，可在实验室或朗读配置中选择。', 'Model saved. Select it in the media lab or reading settings.'],
        ['媒体生成卡片', 'Media generation card'],
        ['媒体生成', 'Media generation'],
        ['待确认', 'Awaiting confirmation'],
        ['未生成', 'Not generated'],
        ['生成的图片', 'Generated image'],
        ['正在生成，可以离开此页面，回来后会显示结果', 'Generating. You can leave this page; the result appears here when you return'],
        ['没有开始生成，未提交给服务：{0}', 'Generation did not start and nothing was sent to the service: {0}'],
        ['结果不确定：{0}。请先在多媒体实验室的生成记录里核对，避免重复计费。', 'Result uncertain: {0}. Check the media lab history first to avoid paying twice.'],
        ['点确认后才会调用模型。', 'The model is called only after you confirm.'],
        ['这个模型还没有可用的执行配置，请先在模型接入里完成配置。', 'This model has no working execution setup yet. Finish configuring it under model connections first.'],
        ['无法读取这个模型的参数定义；它可能已被移除或尚未配置。', 'Cannot read this model\'s parameters; it may have been removed or not configured yet.'],
        ['正在提交…', 'Submitting…'],
        ['生成中…', 'Generating…'],
        ['再生成一次', 'Generate again'],
        ['确认再生成（会再次计费）', 'Confirm another generation (charged again)'],
        ['确认再生成（上次可能已计费）', 'Confirm another generation (the last one may have been charged)'],
        ['取消修改', 'Discard edits'],
        ['修改参数', 'Edit parameters'],
        ['服务端调整了部分参数（如默认值或格式），请核对后再确认。', 'The server adjusted some parameters (such as defaults or format). Review them and confirm again.'],
        ['排队中…', 'Queued…'],
        ['取消排队', 'Cancel'],
        ['排队中，前面还有 {0} 个请求；有空位后自动开始，还没有提交给服务', 'Queued behind {0} request(s). It starts automatically when a slot frees up; nothing has been sent yet'],
        ['排队中，有空位后自动开始；还没有提交给服务', 'Queued. It starts automatically when a slot frees up; nothing has been sent yet'],
        ['已提交，等待服务返回结果', 'Sent; waiting for the service to return the result'],
        ['已等待 {0}', 'waited {0}'],
        ['已取消排队，没有提交给服务', 'Removed from the queue; nothing was sent to the service'],
        ['等待超过这个模型设置的最长时间（{0}）。服务商可能仍会完成并计费，但这次结果拿不回来；请先在多媒体实验室的生成记录里核对。经常超时可在模型接入里调大“本次请求最长等待”。', 'Waited longer than this model\'s time limit ({0}). The provider may still finish and charge for it, but this result cannot be retrieved; check the media lab history first. If this model often times out, raise its request time limit under model connections.'],
        ['更早的 {0} 次未完成尝试', '{0} earlier unfinished attempt(s)']);
    rows.push(
        ['一次最多添加 5 个文档附件', 'Up to 5 document attachments at a time'],
        ['单个文档附件须为非空文件且不超过 20 MiB', 'Each document must be nonempty and within 20 MiB'],
        ['请先将旧版 Office 文件另存为 DOCX、XLSX 或 PPTX 后上传', 'Save older Office files as DOCX, XLSX or PPTX before uploading'],
        ['暂不支持压缩包，请选择其中的文件', 'Archives are not supported. Select the files inside'],
        ['当前入口尚未启用文档上传，请使用支持此功能的持久线程', 'Document upload requires a persistent thread on a supporting server'],
        ['文档上传返回无效，请核对原上传', 'Invalid upload response. Check the original upload'],
        ['会话已切换，上传结果未加入当前草稿', 'Conversation changed; the uploaded file was not added to this draft'],
        ['上传结果未确认，未自动重试（标识 {0}）', 'Upload outcome unconfirmed; no automatic retry (request {0})'],
        ['下载原件', 'Download original'], ['下载 {0}', 'Download {0}'], ['正在下载…', 'Downloading…'],
        ['文档附件正在处理，请稍后再试', 'Document attachments are being processed. Try again later'],
        ['文档读取正在进行，请稍后再试', 'Document readers are busy. Try again later'],
        ['文档服务正在维护，请稍后再试', 'Document service is under maintenance. Try again later'],
        ['文档附件不属于当前会话分支', 'This document is not on the current conversation branch'],
        ['文档原件已变化', 'The original document has changed'],
        ['PDF 需要密码，请先解除密码后上传', 'Remove the PDF password before uploading'],
        ['PDF 损坏或无法提取文字', 'The PDF is damaged or its text cannot be extracted'],
        ['Office 内容与扩展名不符或为启用宏的文件', 'Office content does not match its extension, or is macro-enabled'],
        ['暂不支持包含宏的 Office 文件', 'Office files containing macros are not supported'],
        ['Office 解压后超过 64 MiB 读取预算', 'Expanded Office contents exceed the 64 MiB budget'],
        ['Office 单个 XML 部分超过 8 MiB 读取预算', 'An Office XML part exceeds the 8 MiB budget'],
        ['文档存储额度已满（每线程 256 MiB，实例 2 GiB），请由管理员整理', 'Document storage is full (256 MiB per thread, 2 GiB per instance). Ask the administrator to manage storage'],
        ['请上传 DOCX、XLSX、PPTX 或 PDF 文件', 'Upload a DOCX, XLSX, PPTX or PDF file']
    );
    rows.push(['文生图', 'Text to image'], ['图像编辑', 'Image editing'], ['图像操作', 'Image operation'],
        ['上传原图或参考图，填写编辑要求后检查提交清单。', 'Upload an original or reference image, describe the edit, then review the submission.'],
        ['当前为文生图；编辑已有图片请切换到“图像编辑”。', 'Text to image is selected. Switch to Image editing to edit an existing image.'],
        ['编辑图片需要接入带图片输入的模型。', 'Connect a model with image inputs to edit images.']);
    rows.push(['浏览', 'Browse'], ['浏览位置', 'Browse location'], ['主目录', 'Primary'], ['临时浏览', 'Temporary'],
        ['添加或管理目录', 'Add or manage folders'], ['文件目录响应无效', 'Invalid folder response'],
        ['关联目录只影响文件浏览，不改变会话工作目录或 Agent 权限。', 'Linked folders only affect browsing, not the session working directory or Agent permissions.'],
        ['输入绝对路径，或在下方选择', 'Enter an absolute path or choose below'], ['前往', 'Go'],
        ['路径属于运行 OhMyBuddy 的服务器，不是当前设备。敏感目录仍受保护。', 'Paths belong to the OhMyBuddy server, not this device. Sensitive folders remain protected.'],
        ['临时打开', 'Open temporarily'], ['关联并打开', 'Link and open'], ['移除关联，不删除文件', 'Unlink without deleting files'],
        ['已移除关联，文件未删除', 'Folder unlinked. Files were not deleted.'], ['允许的位置', 'Allowed locations'], ['上一级目录', 'Parent folder'],
        ['没有可显示的子目录，可直接打开当前位置。', 'No subfolders to show. You can open this location.'], ['仅显示部分目录，可输入完整路径前往。', 'Some folders are shown. Enter a full path to navigate directly.'],
        ['打开项目外文件', 'Open an external file'], ['此文件不在已关联的目录中。可以只查看它，或关联所在目录。', 'This file is outside your linked folders. Open just the file, or link its folder.'],
        ['仅打开文件不会列出父目录，也不会把文件加入模型上下文。', 'Opening just the file will not list its parent folder or add it to model context.'],
        ['仅打开文件', 'Open file only'], ['关联目录并打开', 'Link folder and open'], ['正在保存，请稍候', 'Saving, please wait'],
        ['目录不可访问', 'Folder is not accessible'], ['此目录不提供网页浏览', 'This folder is not available for web browsing'],
        ['关联目录已变化，请刷新后重试', 'Linked folders changed. Refresh before trying again'], ['最多添加 16 个关联目录', 'You can link up to 16 folders'],
        ['文件目录设置已达上限', 'Folder preferences storage limit reached'], ['文件目录参数无效', 'Invalid folder parameters'], ['目录路径无效', 'Invalid folder path'],
        ['请使用服务器上的绝对路径', 'Use an absolute path on the server'], ['正在保存关联目录，请稍后核对', 'Linked folders are being saved. Check again shortly'],
        ['维护期间暂不能保存关联目录', 'Linked folders cannot be saved during maintenance']);
    rows.push(['已保存到成果库的文件不会删除；待保存的交付请先保存。', 'Files saved in the artifact library are preserved. Save unsaved deliveries first.']);
    rows.push(['[参考素材]', '[Reference media]'],
        ['继续查询原任务', 'Continue querying original task'],
        ['已保留远端任务 {0}。可继续查询并取回结果，不会重新提交生成。', 'Remote task {0} is saved. Continue querying to retrieve its result without submitting another generation.']);
    rows.push(
        ['添加助手身份', 'Add assistant profile'],
        ['暂无可用助手', 'No available assistants'],
        ['分类已删除，目录和文件未更改', 'Category deleted; folder and files unchanged'],
        ['分类已删除，请刷新列表查看', 'Category deleted. Refresh the list to see the change']
    );
    rows.push(
        ['显示回复请求平均速度', 'Show average reply request speed'],
        ['回复结束后显示 Token/s；包含请求等待，不含工具执行与压缩摘要。默认隐藏，仅影响当前浏览器。', 'Show tokens/s after a reply finishes, including request waiting but excluding tools and compaction summaries. Hidden by default; applies to this browser.'],
        ['请求平均 ≈ {0} tok/s', 'Request average ≈ {0} tok/s'],
        ['（部分）', ' (partial)'],
        ['{0} 次有效请求 · {1} 输出 Token · {2} 秒。含首次输出等待、思考、网络及请求内重试；不含工具执行、压缩摘要及请求之间的等待。', '{0} valid requests · {1} output tokens · {2}s. Includes first-output waiting, reasoning, network and retries within a request; excludes tools, compaction summaries and waits between requests.'],
        ['已排除 {0} 次失败、用量缺失或计时不可用的请求。', 'Excluded {0} failed requests or requests with unavailable usage or timing.']
    );
    rows.push(
        ['生成失败', 'Generation failed'],
        ['服务已确认生成失败或取消：{0}', 'The service confirmed generation failure or cancellation: {0}']
    );
    rows.push(
        ['对话目录', 'Conversation outline'],
        ['第 {0} 个问题：{1}', 'Question {0}: {1}'],
        ['回复生成中…', 'Generating reply…'],
        ['回复包含代码或表格，点击查看', 'The reply contains code or a table. Click to view it.'],
        ['暂无文字回复', 'No text reply yet'],
        ['书签', 'Bookmark'],
        ['添加书签', 'Add bookmark'],
        ['移除书签：{0}', 'Remove bookmark: {0}'],
        ['这条消息尚未保存，请稍后再添加书签', 'This message is not saved yet. Try adding the bookmark again shortly.'],
        ['在对话中定位', 'Show in conversation'],
        ['这条记录不在当前显示的对话中，可能已被压缩或位于其他分支', 'This record is not in the displayed conversation. It may have been compacted or be on another branch.'],
        ['更早的对话已压缩为摘要，点击查看；压缩前的原文可在历史中搜索。', 'Earlier conversation was compacted into a summary. Click to view it; search History for the original text.'],
        ['离开其他分支时留下的摘要，点击查看。', 'Summary left when returning from another branch. Click to view it.'],
        ['搜索历史', 'Search history']
    );
    rows.push(
        ['压缩前的对话', 'Conversation before compaction'],
        ['压缩前的记录过多，请在历史中搜索查看', 'Too many records before compaction. Search History to view them.'],
        ['正在读取压缩前的记录…', 'Reading records from before compaction…'],
        ['压缩前的记录暂时无法读取', 'Records from before compaction cannot be read right now'],
        ['压缩前的 {0} 个问题', '{0} questions before compaction'],
        ['压缩前的记录', 'Records before compaction'],
        ['仅供回看，模型不会再读取这些原文', 'For reading only; the model no longer reads this original text'],
        ['重新加载', 'Reload'],
        ['显示更早的 {0} 个问题', 'Show {0} earlier questions'],
        ['显示更早的记录', 'Show earlier records'],
        ['显示中间的 {0} 个问题', 'Show {0} questions in between'],
        ['显示中间的记录', 'Show records in between'],
        ['原问题含 {0} 张图片，此处不显示', 'The original question had {0} images, not shown here'],
        ['这一轮后续的执行和回复在下方的当前上下文中', 'The rest of this turn and its reply continue below in the current context'],
        ['这一轮没有文字回复', 'This turn has no text reply'],
        ['Agent 消息', 'Agent message'],
        ['内容较长，在历史中查看全文', 'Long content: view the full text in History'],
        ['{0} 个执行步骤', '{0} steps'],
        ['{0} 个错误', '{0} errors'],
        ['正在读取执行过程…', 'Reading process steps…'],
        ['显示更多步骤（共 {0} 步）', 'Show more steps ({0} total)'],
        ['在历史中查看这一步', 'View this step in History'],
        ['线程已切换', 'The thread changed'],
        ['会话超过 50000 条原生记录', 'The session has more than 50,000 native records'],
        ['压缩前分页位置无效', 'Invalid page position for records before compaction'],
        ['压缩前分页位置越界', 'Page position is past the records before compaction'],
        ['压缩前回合位置越界', 'Turn position is past the records before compaction'],
        ['压缩前回合范围无效', 'Invalid turn range for records before compaction'],
        ['压缩前回合范围越界', 'Turn range is past the records before compaction'],
        ['压缩前查询参数无效', 'Invalid query for records before compaction'],
        ['压缩前查询视图无效', 'Invalid view for records before compaction'],
        ['压缩前记录修订无效', 'Invalid revision for records before compaction'],
        ['压缩前记录已变化，请重新加载', 'Records before compaction changed. Reload them.'],
        ['压缩前记录查询超过时间预算', 'Reading records before compaction took too long'],
        ['压缩前过程分页位置越界', 'Step page position is past this turn']
    );
    // Feedback UX: transcript activity, deferred chip and deliberate reloads.
    rows.push(
        ['约 {0} → {1} tokens', 'About {0} → {1} tokens'],
        ['无需压缩', 'Nothing to compact'],
        ['压缩摘要将在 {0} 秒后重试（{1}/{2}）', 'Retrying the compaction summary in {0}s ({1}/{2})'],
        ['{0}：正在把较早的对话整理成摘要，完成前暂不能发送新消息', '{0}: summarizing the earlier conversation. Sending is paused until it finishes'],
        ['{0}：上下文接近上限，正在把较早的对话整理成摘要，完成后自动继续', '{0}: the context is nearly full. Summarizing the earlier conversation, then continuing automatically'],
        ['正在思考', 'Thinking'],
        ['正在准备工具调用', 'Preparing a tool call'],
        ['正在执行：{0}', 'Running: {0}'],
        ['正在执行工具', 'Running a tool'],
        ['请求失败，等待第 {0} 次重试', 'Request failed, waiting for retry {0}'],
        ['正在根据结果继续', 'Continuing from the result'],
        ['正在等待模型响应', 'Waiting for the model'],
        ['{0} 秒后', 'in {0}s'],
        ['响应较慢，可继续等待或停止', 'Slow response. Keep waiting or stop'],
        ['{0} 个未发送草稿中的附件', 'Attachments in {0} unsent drafts', 'Attachments in {0} unsent draft'],
        ['正在读取的附件', 'Attachments still being read'],
        ['正在发送的消息', 'A message that is being sent'],
        ['当前临时会话（刷新后结束）', 'The current temporary session (ends on reload)'],
        ['{0} 个侧聊（刷新后结束）', '{0} side chats (end on reload)', '{0} side chat (ends on reload)'],
        ['{0} 条待发送', '{0} pending messages', '{0} pending message'],
        ['需确认', 'Needs confirmation']
    );
    // Feedback UX: network and access inline status, instant language switch.
    rows.push(
        ['正在保存访问范围…', 'Saving access scope…'],
        ['正在保存代理…', 'Saving proxy…'],
        ['正在撤销待生效配置…', 'Discarding pending configuration…'],
        ['正在保存访问设置…', 'Saving access settings…'],
        ['正在退出当前登录…', 'Signing out…'],
        ['正在撤销所有登录…', 'Revoking all sign-ins…'],
        ['请先开启登录验证，再修改网络设置或测试代理。', 'Enable sign-in verification before changing network settings or testing the proxy.'],
        ['语言已保存。以下内容会受刷新影响：\n{0}', 'Language saved. Reloading will affect the following:\n{0}'],
        ['立即切换', 'Switch now'],
        ['也可在下次刷新时应用语言。', 'You can also apply the language on the next refresh.'],
        ['未发送的文字草稿会在刷新后恢复（{0} 份）。', 'Unsent text drafts will be restored after reload ({0}).'],
        ['立即切换语言并刷新页面？以下内容会受影响：\n{0}', 'Switch language and reload now? The following will be affected:\n{0}'],
        ['正在切换为简体中文…', 'Switching to Simplified Chinese…']
    );
    // Network proxy test: HTTP error answers are warnings, not success.
    rows.push(
        ['可能是目标限流。', 'The target is likely rate limiting requests. '],
        ['目标暂时不可用。', 'The target is temporarily unavailable. '],
        ['请稍后重试或检查目标状态。', 'Try again later or check the target status. '],
        ['网络/代理路径已连通，但目标返回 HTTP {0}（{1} ms）。{2}未保存配置，也未调用生成模型。', 'The network/proxy path works, but the target returned HTTP {0} ({1} ms). {2}Configuration was not saved, and no generative model was called.']
    );
    // Composer status: short delivery hint while a run is active.
    rows.push(
        ['运行中 · 新消息在本轮工具后送达', 'Running · New messages arrive after this tool step'],
        ['运行中 · 新消息在任务完成后送达', 'Running · New messages arrive when the task ends']
    );
    rows.push(
        ['创建请求记录无效，请先核对线程列表', 'The creation request record is invalid. Check the thread list first.'],
        ['查看创建结果', 'Check creation result'],
        ['正在查询…', 'Checking…'],
        ['上次创建结果尚未确认，将先找回该线程。', 'The previous creation result is unconfirmed. Retrieve that thread first.'],
        ['已核对线程列表，结束这次创建', 'I checked the thread list; close this request'],
        ['正在创建，请稍后再查看结果', 'Creation is still in progress. Check the result again shortly.'],
        ['创建结果待确认，请先核对线程列表；不会重复创建', 'The creation result is uncertain. Check the thread list; this request will not create another thread.'],
        ['当前服务无法查询上次创建结果，请先核对线程列表', 'This server cannot retrieve the previous creation result. Check the thread list first.']
    );
    // Durable queue recovery and explicit, reference-aware attachment cleanup.
    rows.push(
        ['附件管理', 'Attachment management'],
        ["你上传给 OMB 的文件都在这里，可以查看、下载或整理空间。","Files you uploaded to OMB are here. View, download or manage storage."],
        ["查看、下载你上传过的文件；确认没有使用后再删除原件。","View and download your uploads; delete originals only after confirming they are no longer used."],
        ["存储空间与清理","Storage and cleanup"],
        ["部分文件暂时不能删除","Some files cannot be deleted yet"],
        ["文件仍然可以查看和下载","Files can still be viewed and downloaded"],
        ["部分文件正在使用，或系统还没有完成引用核对。","Some files are in use or reference checking is not complete."],
        ["系统还没有完成全部引用核对，因此暂不提供删除操作。","Reference checking is not complete, so deletion is temporarily unavailable."],
        ["正在使用的文件会保留，待核对文件请稍后刷新。","Files in use are kept. Refresh later for files pending review."],
        ["删除操作只对明确确认没有保存引用的原件开放。","Deletion is available only for originals confirmed to have no saved references."],
        ["删除待核对","Deletion pending review"],
        ["正在使用","In use"],
        ["可以删除","Can be deleted"],
        ["这个文件仍被会话、草稿或计划任务使用","This file is still used by a session, draft, or scheduled task"],
        ["系统尚未完成引用核对，暂时不能删除","Reference checking is not complete; deletion is temporarily unavailable"],
        ["删除原件","Delete original"],
        ["暂不能删除","Cannot delete yet"],
        ["来源项目","Source project"],
        ["收藏","Favorites"],
        ["将所选文件加入另一个项目的对话草稿？发送后，该对话可以读取这些文件。","Add these files to a draft in another project? That conversation can access them after you send the message."],
        ["正在读取文件…","Loading files…"],
        ["选择上传过的文件，加入草稿后由你发送。","Choose previous uploads. You decide when to send them."],
        ["附件数量超过上限","Too many uploads"],
        ["会话已变化","The conversation changed"],
        ["文档","Documents"],
        ["我的上传","My uploads"],
        ["选择之前上传的文件，添加到当前对话","Add previously uploaded files to this conversation"],
        ['昨天', 'Yesterday'],
        ["最近上传","Newest first"],
        ["网格视图","Grid view"],
        ["添加到对话","Add to chat"],
        ["正在读取原件…","Reading originals…"],
        ["附件已变化，请重新打开","The file changed. Reopen My uploads."],
        ["请等待当前附件或消息处理完成","Wait for the current attachment or message to finish processing."],
        ["草稿中已有此文件","Already in the draft"],
        ["音视频","Audio & video"],
        ["文件大小","File size"],
        ["排序","Sort"],
        ["文件名","Filename"],
        ["图片已登记待核对，可在附件用量与清理中检查并回收无引用图片。","Images registered for review. Check Attachment usage and cleanup to reclaim unused images."],
        ['这里只显示当前项目的附件，容量为整个实例的用量。会话、分叉、预约、定时任务和队列中的保存引用会受到保护。清理前请退出所有已打开的运行实例。请先核对其他页面的未发送草稿，以及在其他地方保存的附件链接；需要时先备份原件。', 'Only this project’s attachments are listed; usage covers the entire instance. Saved references in conversations, forks, scheduled messages, recurring tasks and queues are protected. Exit all open runtimes before cleanup. Check unsent drafts on other pages and attachment links saved elsewhere. Back up originals when needed.'],
        ['刷新用量', 'Refresh usage'],
        ['操作失败，请稍后再试', 'The operation failed. Try again later.'],
        ['清理结果尚未确认，请查询结果。不会重复提交清理。', 'Cleanup is unconfirmed. Check its result; it will not be submitted again.'],
        ['查询清理结果', 'Check cleanup result'],
        ['清理结果仍不确定，请保留附件并联系管理员核对。', 'Cleanup is still uncertain. Keep the attachments and ask your administrator to check.'],
        ['将永久删除服务器原件，释放', 'Permanently deleting the server original will free'],
        ['其他浏览器中尚未发送的草稿可能无法再使用此附件。', 'Unsent drafts in other browsers may lose access to this attachment.'],
        ['我已核对未发送草稿及其他附件链接，停止使用同一数据的外部 Pi 进程，并确认删除原件。', 'I checked unsent drafts and other attachment links, stopped external Pi processes using the same data, and confirm deletion of the original.'],
        ['永久删除原件', 'Permanently delete original'],
        ['未发现已保存引用。请确认未发送草稿后再清理。', 'No saved references were found. Check unsent drafts before cleanup.'],
        ['正在清理，请等待结果。', 'Cleanup is in progress. Please wait for the result.'],
        ['正在读取附件用量…', 'Reading attachment usage…'],
        ['实例用量：', 'Instance usage: '],
        ['来源线程：', 'Source thread: '],
        ['已有保存引用或草稿，保留原件', 'Saved references or drafts exist; keep the original'],
        ['未发现已保存引用', 'No saved references found'],
        ['引用状态尚未核实', 'Reference status is unverified'],
        ['预览清理', 'Preview cleanup'],
        ['当前项目没有办公附件。', 'This project has no Office or PDF attachments.'],
        ['请先选择项目', 'Select a project first'],
        ['已保存排队意图的文字、图片和文档引用。取回与恢复只供核对，不会自动发送；不确定内容可能已经执行，请先查看会话。', 'Queued intentions retain text, images and document references. Recovery is for review and never sends automatically. Uncertain content may already have run; check the conversation first.'],
        ['未处理内容在运行实例退出和服务重建后保留。追加后请保存当前草稿；从列表移除会取消服务器上的恢复凭据。', 'Unresolved content survives runtime exit and service reconstruction. Save your draft after appending; removing an item deletes its server recovery record.'],
        ['队列持久化未完成，请重新打开并核对恢复记录。不要重复发送不确定内容。', 'Queue persistence is incomplete. Reopen and check recovery records. Do not resend uncertain content.'],
        ['全部取回', 'Recover all'],
        ['已保留 {0} 张图片，明确追加时读取完整内容', '{0} images retained; complete content is loaded when you choose to append'],
        ['这条旧队列记录仅保留文字；原图片需要重新添加。', 'This legacy queue record retains text only. Add its original images again.'],
        ['仅保留发送前的原始文字和图片；变换后的内容未完整保存。原生可能仍在处理，请先核对队列和会话。', 'Only the original text and images are retained; transformed content was not fully saved. Native processing may still be active. Check the queue and conversation first.'],
        ['原生已开始处理；尚未核实对应记录已保存。', 'Native processing has started; the corresponding saved record is not yet verified.'],
        ['这条内容可能已经执行。核对会话后，仍要追加到草稿吗？', 'This content may already have run. After checking the conversation, append it to the draft?'],
        ['从取回列表移除这组内容？', 'Remove this content from the recovery list?'],
        ['查看原件占用与清理选项', 'View original-file usage and cleanup options'],
        ['附件用量与清理', 'Attachment usage and cleanup'],
        ['退出运行实例', 'Exit runtime'],
        ['退出运行实例会中断当前任务，已发生的外部操作不会撤销。仍要退出吗？', 'Exiting the runtime interrupts the current task and cannot undo external actions already performed. Exit anyway?'],
        ['请先处理定时任务或后台子 Agent，再退出运行实例', 'Handle scheduled tasks or background subagents before exiting the runtime'],
        ['运行实例正在切换或退出，请稍后核对', 'The runtime is switching or shutting down. Check again shortly.'],
        ['已清理附件原件', 'Attachment original deleted'],
        ['会话已切换，取回内容未加入当前草稿', 'The conversation changed. Recovered content was not added to this draft.'],
        ['附件正在使用或维护，请稍后再试', 'Attachments are in use or under maintenance. Try again later.'],
        ['附件管理参数无效', 'Invalid attachment management parameters'],
        ['无法完整核对保存引用，暂不能清理附件', 'Saved references could not be fully verified. Attachment cleanup is unavailable.'],
        ['附件或引用正在变化，暂不能清理附件', 'Attachments or references are changing. Cleanup is unavailable.'],
        ['暂不能清理附件', 'Attachment cleanup is currently unavailable'],
        ['附件不属于当前项目', 'This attachment does not belong to the current project'],
        ['附件仍有保存引用或草稿，不能清理', 'Saved references or drafts still use this attachment. It cannot be deleted.'],
        ['清理标识已用于另一操作', 'This cleanup ID was used for another operation'],
        ['尚无此清理结果', 'No result is available for this cleanup request'],
        ['附件或保存引用已变化，请重新预览', 'Attachments or saved references changed. Preview cleanup again.'],
        ['原生变换后的内容超过恢复载荷预算', 'Transformed native content exceeds the recovery payload budget'],
        ['原生变换后的内容无法完整保存为恢复载荷', 'Transformed native content cannot be fully retained as a recovery payload'],
        ['队列存储位置已变化', 'The queue storage location changed'],
        ['队列恢复清单缺失，无法完整核验', 'The queue recovery manifest is missing; verification is incomplete'],
        ['队列恢复记录无效', 'Invalid queue recovery record'],
        ['附件引用正在核验，请稍后发送或处理队列', 'Attachment references are being checked. Wait before sending or changing the queue.'],
        ['队列持久化失败，请重新打开运行实例并核对恢复记录', 'Queue persistence failed. Reopen the runtime and check recovery records.'],
        ['队列操作正在进行，请稍后核验附件', 'A queue operation is in progress. Check attachments later.'],
        ['队列恢复存储额度已满，请先处理恢复内容', 'Queue recovery storage is full. Review existing recoveries first.'],
        ['此线程队列恢复额度已满，请先处理恢复内容', 'This thread’s recovery storage is full. Review its recoveries first.'],
        ['队列状态无效', 'Invalid queue state'],
        ['取回内容不存在', 'Recovery content no longer exists'],
        ['内容仍可能在原生队列中，请先取回或等待状态确认', 'Content may still be in the native queue. Recover it or wait for confirmed status.'],
        ['内容仍可能在原生队列中，请先取回', 'Content may still be in the native queue. Recover it first.'],
        ['请先处理此线程的队列恢复内容，再移动线程', 'Review this thread’s queue recoveries before moving it'],
        ['队列持久化状态不完整，不能回收附件', 'Queue persistence is incomplete. Attachments cannot be reclaimed.'],
        ['持久队列适配未加载，未发送消息，请保留草稿', 'The durable queue adapter is unavailable. The message was not sent; keep the draft.'],
        ['附件引用正在核验，请稍后处理会话', 'Attachment references are being checked. Wait before changing the conversation.'],
        ['队列持久化未完成，请核对会话；恢复内容不会自动重发', 'Queue persistence is incomplete. Check the conversation; recovery content will not be resent automatically.'],
        ['此运行实例仅支持文字取回', 'This runtime supports text-only recovery'],
        ['取回状态已变化，请刷新核对', 'Recovery status changed. Refresh and check again.'],
        ['尚有未确认的队列取回操作，请重新打开运行实例后核对', 'Queue recovery operations remain unconfirmed. Reopen the runtime and check.'],
        ['队列取回后的持久化失败，请核对恢复记录', 'Persistence failed after queue recovery. Check the recovery records.'],
        ['会话正在执行，请稍后核验附件引用', 'A conversation is running. Check attachment references later.'],
        ['只能在明确删除成功且运行实例已停止后清理队列', 'Queue records can only be removed after confirmed session deletion and runtime shutdown'],
        ['原生会话文件仍存在，不能清理队列恢复内容', 'The native session file still exists. Queue recoveries cannot be removed.'],
        ['正在核对或清理附件，请稍后再试', 'Attachments are being checked or cleaned up. Try again later.'],
        ['请等待消息、文件和后台操作完成后再清理附件', 'Wait for messages, files and background work to finish before attachment cleanup'],
        ['预约消息引用无法完整核对', 'Scheduled-message references could not be fully verified'],
        ['请先退出 OhMyBuddy 中已打开的运行实例，再清理附件；用量仍可查看', 'Exit all open OhMyBuddy runtimes before attachment cleanup. Usage remains available.'],
        ['运行实例尚未退出，请等待停止完成', 'The runtime has not exited yet. Wait for shutdown to finish.'],
        ['只能暂停等待发送的消息', 'Only messages waiting to be sent can be paused'],
        ['会话已移除，但排队内容清理未完成，请核对恢复记录', 'The conversation was removed, but queue cleanup is incomplete. Check the recovery records.']
    );
    // Appended (not inserted) so numeric static bindings keep their indices.
    rows.push(
        ["对话之后，用辅助模型把你的纠正、偏好和可复用做法整理成记忆或技能草稿。","After a conversation, auxiliary models turn your corrections, preferences and reusable approaches into memories or draft skills."],
        ["开启后，助手会在对话之后用辅助模型回顾聊天，把你的纠正、偏好和值得复用的做法整理成记忆或技能草稿。它不会修改对话内容；新技能只作为草稿，需要你审核后才会启用。","When enabled, the assistant uses auxiliary models to review conversations and turn your corrections, preferences and useful approaches into memories or draft skills. Your conversations stay unchanged. New skills remain drafts until you review and enable them."],
        ["你纠正助手或说“以后都这样”时，立即记下来。","Remember your corrections and requests to do things a certain way from now on."],
        ["识别“不对，应该是……”“以后都用……”这类明确的纠正和长期偏好，并优先处理。可以在高级设置里补充你习惯的说法。使用“纠错模型”。","Prioritizes explicit corrections and lasting preferences, such as “No, it should be…” or “Always use…”. Add your own phrases in advanced settings. Uses the correction model."],
        ["对话复盘","Conversation review"],
        ["回顾普通对话，提炼值得长期记住的内容。","Review everyday conversations for information worth remembering."],
        ["没有明确纠正的对话会交给复盘：判断其中是否有新的事实、偏好或可复用的做法，并与已有记忆比较后决定跳过、补充还是新建。复盘频率为“每轮对话后”时，每轮对话都会占用一次运行次数；按间隔复盘可以明显节省次数。使用“复盘模型”。","Reviews conversations without explicit corrections for new facts, preferences and reusable approaches. It compares them with existing memories before deciding to skip, add detail or create a memory. “After every turn” uses one run for each conversation turn; choosing an interval can save many runs. Uses the review model."],
        ["对话压缩或结束时，补充提取还没学到的内容。","Look for missed information when a conversation is compacted or ends."],
        ["线程压缩上下文或结束时，检查还没有被学习过的对话片段，补充提取值得记住的内容，避免信息随压缩丢失。使用“提炼模型”。","When a thread compacts its context or ends, checks conversation segments that have not been learned from yet. Extracts useful information before it is lost during compaction. Uses the extraction model."],
        ["每次运行最多预留 6,000 tokens（整理合并按读取字数另加），实际消耗通常更少。“运行次数”和“预留 tokens”任意一项用完，当天的后台学习就会暂停，到重置时间后恢复。手动“立即复盘”也计入。","Each run reserves up to 6,000 tokens; consolidation adds its reading allowance. Actual usage is usually lower. Reaching either the run limit or the reserved token limit pauses background learning until the daily reset. Manual reviews count toward these limits too."],
        ["正常","Healthy"],
        ["已关闭","Off"],
        ["缺少模型","Models needed"],
        ["额度用完","Daily limit reached"],
        ["连续失败","Repeated failures"],
        ["等待中","Pending"],
        ["模型不可用","Model unavailable"],
        ["运行已中断","Run interrupted"],
        ["来源已变化","Source changed"],
        ["设置已变化","Settings changed"],
        ["已有相同内容","Content already exists"],
        ["无需整理合并","No consolidation needed"],
        ["没有可合并的条目","No entries to consolidate"],
        ["模型建议未通过校验","Model proposal failed validation"],
        ["学习失败","Learning failed"],
        ["每轮对话后","After every turn"],
        ["每 30 分钟","Every 30 minutes"],
        ["每小时","Every hour"],
        ["每 3 小时","Every 3 hours"],
        ["节省","Economy"],
        ["均衡","Balanced"],
        ["积极","Active"],
        ["范围：{0}–{1}","Range: {0}–{1}"],
        ["保存回执未确认","Save response could not be confirmed"],
        ["学习设置已保存，不会立即运行作业","Learning settings saved. No job was started."],
        ["请求已处理，请以运行记录和学习状态为准。","Request processed. Check the run history and learning status for the outcome."],
        ["暂无可用文本模型，请先配置辅助模型。","No text models are available. Configure an auxiliary model first."],
        ["今日用量","Today's usage"],
        ["运行次数","Runs"],
        ["已达上限","Limit reached"],
        ["预留 tokens","Reserved tokens"],
        ["剩余不足一次运行","Not enough left for one run"],
        ["供应商报告的实际用量：暂无报告","Provider-reported usage: no report yet"],
        ["供应商报告的实际用量：约 {0} tokens（今天）","Provider-reported usage: about {0} tokens today"],
        ["每天 {0} 重置","Resets daily at {0}"],
        ["自定义…","Custom…"],
        ["复盘频率","Review frequency"],
        ["间隔（分钟）","Interval (minutes)"],
        ["学习方式","Learning modes"],
        ["每日预算","Daily budget"],
        ["当前服务器不支持此预算","This budget exceeds the server's limits"],
        ["自己设定上限","Set your own limits"],
        ["每天 {0} 次 · {1} tokens","{0} runs · {1} tokens per day"],
        ["整理合并单次读取字数","Characters to read per consolidation"],
        ["整理合并预留 tokens = 读取字数 + 6,000。","Consolidation reserves the reading allowance plus 6,000 tokens."],
        ["最多 {0} 个短语，每个不超过 {1} 个字符，不能包含控制字符。","Use at most {0} phrases, each up to {1} characters, without control characters."],
        ["模型未分配","No model assigned"],
        ["技术详情","Technical details"],
        ["作业 ID","Job ID"],
        ["请求 ID","Request ID"],
        ["关联回执","Related receipts"],
        ["用量暂无报告","Usage not reported"],
        ["运行未完成，请查看技术详情。","Run did not complete. See technical details."],
        ["还没有运行记录","No runs yet"],
        ["开始对话后，符合条件的学习会出现在这里。","After you start a conversation, eligible learning runs will appear here."],
        ["正在读取学习设置…","Loading learning settings…"],
        ["刷新并核对","Refresh and check"],
        ["一键开启（推荐设置）","Enable recommended settings"],
        ["后台学习当前不可用，请检查身份和长期记忆设置。","Background learning is unavailable. Check the identity and long-term memory settings."],
        ["前往设定","Go to identity settings"],
        ["当前服务器不支持修改学习设置。","This server does not support editing learning settings."],
        ["前往设置 → 辅助模型","Settings → Auxiliary models"],
        ["学习设置将恢复为上次读取的内容。","Learning settings will return to their last loaded values."],
        ["错误详情","Error details"]
    );
    rows.push(
        ["刚刚","Just now"],
        ["了解“{0}”","About “{0}”"],
        ["关闭提示","Dismiss notification"]
    );
    rows.push(
        ["继续编辑","Keep editing"],
        ["整理建议生成中，请稍后刷新。","Preparing consolidation suggestions. Refresh in a moment."],
        ["文档接口不兼容","Incompatible document API"],
        ["文档回执未确认","Document receipt not confirmed"],
        ["文档已变化。草稿已保留；请重新读取并核对。","The document changed. Your draft is kept; reload and review the latest content."],
        ["文档未保存：{0}","Document not saved: {0}"],
        ["身份设置已保存，请重新读取文档并核对草稿。","Identity settings saved. Reload the document and review your draft."],
        ["显示方式","View mode"],
        ["条目","Entries"],
        ["助手跨对话记住的信息。关于你的内容保存在 USER.md，其他长期信息保存在 MEMORY.md。","Information your assistant remembers across conversations. Your preferences live in USER.md; other lasting information lives in MEMORY.md."],
        ["此身份在协作中积累的可复用做法。新技能先作为草稿，审核后才会启用。","Reusable approaches this identity learns as you work together. New skills start as drafts and are enabled after review."],
        ["此身份已停用，启用后才能使用记忆与技能。","This identity is disabled. Enable it to use its memory and skills."],
        ["长期记忆未启用：助手不会读取或写入这些内容。","Long-term memory is off: the assistant will not read or write this content."],
        ["已学习技能未启用：助手暂时不会使用这些技能。","Learned skills are off: the assistant will not use these skills for now."],
        ["新建技能","New skill"],
        ["前往学习","Open learning"],
        ["运行中的线程需重新打开","Reopen running threads to use changes"],
        ["记忆范围","Memory target"],
        ["关于你 · USER","About you · USER"],
        ["已用容量 · {0}.md","Storage used · {0}.md"],
        ["已满，新内容会被拒绝","Storage is full. New content will be rejected."],
        ["项目记忆需要已验证的线程。请从对应对话的“本项目记忆”进入。","Project memory needs a verified thread. Open “Project memory” from the relevant conversation."],
        ["搜索记忆","Search memory"],
        ["搜索技能","Search skills"],
        ["技能状态","Skill status"],
        ["回收站","Trash"],
        ["回收站是空的","Trash is empty"],
        ["还没有技能","No skills yet"],
        ["这里还没有记忆","No memories here yet"],
        ["试试其他筛选条件。","Try different filters."],
        ["删除的条目会保留在这里，方便恢复。","Deleted entries stay here so you can restore them."],
        ["从一条值得记住的内容开始。","Start with something worth remembering."],
        ["第 {0} 页","Page {0}"],
        ["版本","Revision"],
        ["原生记录","Native entry"],
        ["目录范围","Directory scope"],
        ["条目 ID","Entry ID"],
        ["近期变更","Recent changes"],
        ["编辑{0}","Edit {0}"],
        ["将保存到：{0}","Save to: {0}"],
        ["关于你（USER.md）","About you (USER.md)"],
        ["长期记忆（MEMORY.md）","Long-term memory (MEMORY.md)"],
        ["整理建议","Consolidation suggestions"],
        ["助手下一轮会读到什么","What your assistant will read next"],
        ["待审核草稿 · {0}","Drafts to review · {0}"],
        ["查看全部草稿","View all drafts"],
        ["新技能需要审核后才会启用。","New skills are enabled after review."],
        ["Pi 原生安装的技能在「扩展 → 已安装」中管理。","Manage natively installed Pi skills in Extensions → Installed."],
        ["前往扩展","Open extensions"],
        ["当前文档的未保存修改将丢失。","Unsaved changes to this document will be lost."],
        ["保存后，新建或重新打开的线程会使用新设置","New or reopened threads will use the saved settings"],
        ["从服务器重新读取","Reload from server"],
        ["{0} / {1} 字符","{0} / {1} characters"],
        ["编辑器","Editor"],
        ["全文模式直接编辑 USER.md / MEMORY.md；条目之间用单独一行的 § 分隔。","Full text edits USER.md / MEMORY.md directly. Separate entries with § on its own line."],
        ["请先核对服务器最新内容，再保存草稿。","Review the latest server content before saving your draft."],
        ["查看服务器最新内容","View latest server content"]
    );
    rows.push(
        ["设定","Persona"],
        ["学习","Learning"],
        ["身份内容","Identity content"],
        ["正在保存，请等待服务器确认后再离开。","Saving. Wait for server confirmation before leaving."],
        ["{0} 待审","{0} to review"],
        ["移到回收站","Move to trash"],
        ["用此身份对话","Chat with this identity"],
        ["请先启用并保存此身份","Enable and save this identity first"],
        ["保存身份后可用","Available after saving the identity"],
        ["更换头像","Change avatar"],
        ["自定义表情","Custom emoji"],
        ["图片会立即保存","Images are saved immediately"],
        ["允许新建或重新打开的线程使用此身份","Allow new or reopened threads to use this identity"],
        ["让助手读取并积累 USER / MEMORY 里的内容","Let the assistant read and build on USER / MEMORY"],
        ["开启后，助手每轮对话前会读取此身份的 USER.md 与 MEMORY.md，并可以把新的事实写进去。关闭后已有内容保留，USER 仍可手动编辑。","When enabled, the assistant reads this identity’s USER.md and MEMORY.md before each turn and can add new facts. Turning it off preserves existing content. You can still edit USER manually."],
        ["让助手使用此身份积累的技能","Let the assistant use skills this identity has learned"],
        ["已学习技能是此身份在协作中沉淀的可复用做法。关闭后仍会保留技能，你可以继续查看和管理。","Learned skills are reusable methods developed through working with this identity. Turning this off preserves the skills; you can still view and manage them."],
        ["示例模板","Example templates"],
        ["用模板替换当前内容？","Replace the current content with this template?"],
        ["替换后仍需保存，也可以放弃修改恢复原来的内容。","You will still need to save. Discard changes to restore the previous content."],
        ["替换","Replace"],
        ["创建身份","Create identity"],
        ["能力","Capabilities"],
        ["描述助手的角色、语气和协作原则，支持 Markdown。","Describe the assistant’s role, tone, and working principles. Markdown is supported."],
        ["缩小上限不会删除已有内容","Lowering limits does not delete existing content"],
        ["让助手按你的方式协作。","Shape how your assistant works with you."],
        ["请填写名称（最多 80 个字符）","Enter a name (up to 80 characters)"],
        ["请核对高级设置中的字符上限。","Check the character limits in advanced settings."],
        ["身份已保存","Identity saved"],
        ["关于你 {0} · 长期 {1} · 项目 {2}","About you {0} · Long-term {1} · Project {2}"],
        ["助手跨对话记住的信息","What the assistant remembers across conversations"],
        ["审核后才会启用。","Enabled only after review."],
        ["今日 {0} / {1} 次","Today: {0} / {1} runs"],
        ["对话之后整理记忆与技能草稿","Organize memories and skill drafts after conversations"],
        ["共享此身份的协作方式","Projects sharing this identity’s way of working"],
        ["此身份已停用","This identity is disabled"],
        ["启用后可用于新对话。","Enable it to use it in new conversations."],
        ["学习缺少模型","Learning needs models"],
        ["请为后台学习配置辅助模型。","Configure auxiliary models for background learning."],
        ["配置模型","Configure models"],
        ["{0}已用 {1}%","{0}: {1}% used"],
        ["关于你","About you"],
        ["整理合并相近的条目，为新内容留出空间。","Merge similar entries to make room for new information."],
        ["整理记忆","Organize memory"],
        ["{0} 个技能草稿等待审核","{0} skill drafts awaiting review"],
        ["去审核","Review"],
        ["有新的记忆整理建议","New memory consolidation suggestions"],
        ["检查建议后再应用。","Review suggestions before applying them."],
        ["查看建议","View suggestions"],
        ["今日后台学习已暂停","Background learning is paused today"],
        ["预留 tokens 用完","Reserved token budget reached"],
        ["运行次数用完","Run limit reached"],
        ["调整预算","Adjust budget"],
        ["查看运行记录，核对错误后再继续。","Check the run history and errors before continuing."],
        ["查看记录","View history"],
        ["{0}读取失败：{1}","Could not load {0}: {1}"],
        ["一切就绪","All set"],
        ["没有需要处理的事项。","Nothing needs your attention."],
        ["新增","Added"],
        ["手动","Manual"],
        ["最近变化","Recent changes"],
        ["还没有变化记录","No changes yet"],
        ["这些项目中的新对话会使用此身份。","New conversations in these projects use this identity."],
        ["在此项目对话","Chat in this project"],
        ["在“助手对话”中新建项目并选择此身份。","Create a project in Assistant and select this identity."],
        ["关联项目读取失败：{0}","Could not load linked projects: {0}"],
        ["草稿已保留，请核对后再保存。","Draft kept. Review it before saving again."],
        ["将“{0}”移到回收站？","Move “{0}” to trash?"],
        ["身份会被停用并从列表中隐藏。它的设定、记忆、技能和历史对话都会保留，可以随时从回收站恢复。已经打开的线程不受影响。","The identity will be disabled and hidden from the list. Its persona, memories, skills, and past conversations are preserved, and you can restore it from trash at any time. Open threads are unaffected."],
        ["身份已移到回收站","Identity moved to trash"],
        ["身份已恢复","Identity restored"],
        ["身份已变化，请刷新核对。","The identity has changed. Refresh and review."],
        ["结果未确认，请刷新核对","Result unconfirmed. Refresh and check."],
        ["Agent 起草了新的设定","The Agent drafted a new persona"],
        ["导入到草稿","Import into draft"],
        ["已导入草稿，请检查后分别保存","Imported into drafts. Review and save each part separately."],
        ["新增记忆","Added memory"],
        ["新增技能","Added skill"],
        ["更新记忆","Updated memory"],
        ["更新技能","Updated skill"],
        ["删除记忆","Deleted memory"],
        ["删除技能","Deleted skill"],
        ["恢复记忆","Restored memory"],
        ["恢复技能","Restored skill"]
    );
    rows.push(
        ["“每轮对话后”在每轮对话结束时复盘，最及时，但每轮都会占用一次运行次数。按间隔复盘会把这段时间的对话合并成一次，预算有限或对话频繁时更省。","“After every turn” reviews as soon as each turn ends. It is the most timely, but every turn uses one run. Reviewing on an interval combines that period’s conversation into one run, which saves budget when it is limited or you chat often."],
        ["纠错识别、对话复盘、候选提取和整理合并每执行一次都算一次运行，手动“立即复盘”也计入。达到上限后当天暂停，到重置时间恢复。","Each correction detection, conversation review, candidate extraction or consolidation counts as one run, and so does a manual “Review now”. When the limit is reached, learning pauses for the day and resumes at the reset time."],
        ["每次运行开始前最多预留 6,000 tokens（整理合并另加读取字数），防止意外超支；实际消耗通常更少，以供应商报告为准。剩余额度不足一次预留时，当天暂停。","Each run reserves up to 6,000 tokens before it starts (consolidation adds its read size) to prevent unexpected overspending. Actual use is usually lower; the provider’s report is authoritative. When less than one reservation remains, learning pauses for the day."],
        ["整理合并时一次最多读取多少字的记忆交给模型比较。读得越多，越能发现分散的重复内容，但每次预留的 tokens 也越多（读取字数 + 6,000）。","How many characters of memory one consolidation reads for the model to compare. Reading more finds scattered duplicates better, but each run reserves more tokens (read size + 6,000)."],
        ["消息包含这些短语时，会被当作纠正并立即交给纠错模型学习，例如“下次记得”。","Messages containing these phrases are treated as corrections and sent to the correction model right away, for example “remember next time”."],
        ["消息包含这些短语时，会被当作长期偏好并立即学习，例如“我一般习惯”。","Messages containing these phrases are treated as lasting preferences and learned right away, for example “I usually prefer”."],
        ["包含这些短语的要求只对当前对话有效，不会被学习，例如“仅本次”。","Requests containing these phrases apply only to the current conversation and are not learned, for example “just this once”."],
        ["命中这些短语时，即使同时命中上面的规则，也不算纠正或偏好，可用来排除误判。","Messages matching these phrases never count as corrections or preferences, even if they also match the rules above. Use this to exclude false matches."]
    );
    rows.push(
        ["记忆正在保存，导入的文档已保留；保存完成后打开记忆页核对。","Memory is still saving. The imported document has been kept; open the Memories page to review it when the save finishes."]
    );
    rows.push(
        ["Pi 只按描述决定何时使用技能：写清用途，以及会触发它的说法、报错或场景","Pi chooses skills by description alone: state what it does and the phrases, errors or situations that should trigger it"]
    );
    rows.push(
        ["检索命中 {0} 次","Found by search {0} times","Found by search {0} time"],
        ["记忆搜索找到这条 {0} 次，最近一次 {1}。USER／MEMORY 全文每轮都会提供给助手，这里只统计助手主动搜索找到它的次数；内容修改后重新计数。","Memory search found this entry {0} times, most recently on {1}. The full USER/MEMORY documents are given to the assistant every turn; this only counts the times the assistant searched and found it. Editing the content restarts the count.","Memory search found this entry {0} time, most recently on {1}. The full USER/MEMORY documents are given to the assistant every turn; this only counts the times the assistant searched and found it. Editing the content restarts the count."]
    );
    // Append only: preserve the running UI numeric translation bindings.
    rows.push(
        ["子 Agent 请求尚未答复", "Subagent request unanswered"],
        ["子 Agent 请求受阻", "Subagent request blocked"],
        ["子 Agent 结果尚未答复", "Subagent result unanswered"],
        ["子 Agent 结果尚未处理", "Subagent result unhandled"],
        ["工作流自动续跑未启动", "Workflow auto-resume did not start"],
        ["子 Agent 管理", "Subagent administration"],
        ["子 Agent 监督待澄清", "Subagent watchdog needs clarification"]
    );
    rows.push(["媒体状态查询超时", "Media status request timed out"]);
    rows.push(["连接微信…", "Connect to WeChat…"],
        ["微信", "WeChat"],
        ["来自已绑定的微信私聊", "From bound WeChat DM"],
        ['微信通知', 'WeChat notification'],
        ["已启用（推送至已绑定微信）", "Enabled (send to bound WeChat)"],
        ["完成后推送至目标线程已绑定的微信私聊", "Send result to bound WeChat DM on completion"],
        ["对话媒体卡片自动生成", "Auto-run in-chat media cards"],
        ["当 Agent 在对话中调用媒体生成时，开启的类型将直接开始生成并保留卡片记录（微信私聊中完成后会自动发回图片或音频）；未开启的类型（如视频）仍需在卡片或通过微信 /confirm 确认后才生成。", "When the Agent prepares media in a conversation, enabled types start generating immediately while keeping the card record (completed images or audio are also sent back in WeChat DMs); disabled types (such as video) still wait for card confirmation or /confirm in WeChat."],
        ["图像（生图 / 图生图）自动开始生成", "Automatically start image generation (text-to-image / image edit)"],
        ["语音（TTS 合成）自动开始生成", "Automatically start speech (TTS) generation"],
        ["视频自动开始生成（建议保持关闭以先核对参数）", "Automatically start video generation (recommended off to review parameters first)"],
        ["对话媒体自动生成策略已保存", "In-chat media auto-generation policy saved"],
        ["聊天媒体执行策略参数无效", "Invalid in-chat media execution policy parameters"],
        ["聊天媒体执行策略需要布尔值", "In-chat media execution policy requires boolean values"],
        ["聊天媒体执行策略已变化，请刷新后再保存", "In-chat media execution policy changed; refresh before saving"]);
    rows.push(
        ['配置媒体服务与 Agent 能力。', 'Configure media services and Agent capabilities.'],
        ['媒体服务', 'Media services'],
        ['选择类型，管理服务与模型。', 'Choose a type to manage services and models.'],
        ['图像生成与编辑', 'Generate and edit images'],
        ['文字、图片生成视频', 'Text or images to video'],
        ['对话自动生成', 'Auto-generate in chat'],
        ['开启后直接生成，关闭则先确认。', 'Start immediately when enabled; ask first when disabled.']
    );
    // Numeric static bindings are append-only.
    rows.push(
        ['微信通知待处理', 'WeChat notifications pending'],
        ['无法建立通知', 'Notifications could not be created'],
        ['微信通知等待投递入队', 'WeChat notification awaiting admission'],
        ['微信通知已进入投递队列', 'WeChat notification queued for delivery'],
        ['微信通知已跳过', 'WeChat notification skipped'],
        ['无法建立微信通知，请检查渠道状态', 'WeChat notification could not be created; check channel status'],
        ['微信通知状态待核对', 'WeChat notification needs review']
    );
    // Installed page: versions and explicit update checks.
    rows.push(
        ['联网查询 npm 与 Git 远端的新版本，不会自动安装', 'Query npm and Git remotes for newer versions; nothing is installed automatically'],
        ['尚未检查更新。检查会联网查询 npm 与 Git 远端，不会自动安装。', 'Not checked for updates yet. Checking queries npm and Git remotes and installs nothing.'],
        ['上次检查：{0} · 离线模式，未联网检查。', 'Last checked {0} · offline mode, no network check.'],
        ['上次检查：{0} · {1} 个扩展包有可用更新。', 'Last checked {0} · packages with updates: {1}.'],
        ['正在检查更新，可能需要一些时间…', 'Checking for updates; this can take a while…'],
        ['离线模式（PI_OFFLINE）下不联网检查更新。', 'Offline mode (PI_OFFLINE) skips network update checks.'],
        ['{0} 个扩展包有可用更新，可在对应行点击“更新”。', 'Updates are available for {0} packages. Use Update on each row.', 'An update is available for {0} package. Use Update on its row.'],
        ['未发现可用更新。固定版本、本地路径和 OhMyBuddy 内置组件不参与检查；查询失败的包同样不会显示更新。', 'No updates found. Pinned versions, local paths and OhMyBuddy components are not checked; packages whose lookup failed also show no update.'],
        ['OhMyBuddy 内置', 'Bundled with OhMyBuddy'],
        ['随 OhMyBuddy 更新', 'Updates with OhMyBuddy'],
        ['固定版本', 'Pinned'],
        ['来源指定了版本或 Git 引用，检查更新时跳过', 'The source pins a version or Git ref, so update checks skip it'],
        ['未发现更新', 'No update found'],
        ['随扩展包 {0}', 'From package {0}']
    );
    // Workspace themes: warm and neutral palettes.
    rows.push(
        ['燕麦', 'Oat'],
        ['温润舒适', 'Warm and cozy'],
        ['石墨', 'Graphite'],
        ['极简中性', 'Minimal and neutral']
    );
    // Delivered-file receipts and the structured question panel.
    rows.push(
        ['Agent 提问', 'Agent question'],
        ['上一题', 'Previous question'],
        ['下一题', 'Next question'],
        ['收起提问', 'Collapse question'],
        ['展开提问', 'Expand question'],
        ['不回答并关闭', 'Close without answering'],
        ['{0} 秒后自动关闭', 'Closes automatically in {0}s'],
        ['{0} 前提交', 'By {0}'],
        ['提交截止时间：{0}', 'Submit by {0}'],
        ['剩余不足一分钟，超时将记为未作答', 'One minute or less remains. No answers are sent on expiry.'],
        ['正在提交回答…', 'Submitting answers…'],
        ['问题', 'Question'],
        ['问题 {0}', 'Question {0}'],
        ['当时提供的选项', 'Options offered'],
        ['文字回答', 'Text response'],
        ['或自行撰写回复', 'Or write your own answer'],
        ['输入你的回答', 'Type your answer'],
        ['提交', 'Submit'],
        ['下一步', 'Next'],
        ['提问与回答', 'Question and answer'],
        ['查看原题', 'View questions'],
        ['收起原题', 'Hide questions'],
        ['已回答', 'Answered'],
        ['提问已过期', 'Expired'],
        ['提问已随任务停止', 'Question stopped with the task'],
        ['当前界面无法提问', 'Questions are unavailable in this interface'],
        ['已关闭提问', 'Closed without answering'],
        ['{0} 个文件', '{0} files', '{0} file'],
        ['打开预览', 'Open preview'],
        ['打开后下载', 'Open to download'],
        ['显示其余 {0} 个文件', 'Show {0} more files', 'Show {0} more file'],
        ['向你提问 · {0} 个问题', 'Asking you · {0} questions'],
        ['向你提问', 'Asking you'],
        ['交付文件 · {0}', 'Deliver files · {0}']
    );
    rows.push(
        ['跟随线程的微信接收设置', 'Follow thread WeChat settings'],
        ['推送至已绑定微信', 'Send to bound WeChat'],
        ['不发送微信通知', 'Do not send WeChat notifications'],
        ['默认跟随线程；绑定为接收全部结果时自动推送，静默任务不发送。', 'Follow the thread by default. All-results bindings receive completed tasks; silent tasks stay silent.']
    );
    rows.push(
        ['消息队列', 'Message queue'],
        ['待执行', 'Queued'],
        ['已取回', 'Recovered'],
        ['待执行 {0} 条，取回记录 {1} 组', '{0} queued messages, {1} recovery records'],
        ['正在取回队列，请稍候…', 'Recovering queued messages…'],
        ['取回后可编辑，不会停止当前任务。', 'Recover messages to edit them. The current task keeps running.'],
        ['本轮工具执行后', 'After this round of tools'],
        ['当前任务完成后', 'After the current task'],
        ['取回记录 {0} 组', 'Recovery records · {0}'],
        ['追加到草稿后，由你确认发送。', 'Append to your draft, then send when ready.'],
        ['可能已经执行，请先核对会话再追加。', 'This may already have run. Check the conversation before appending.'],
        ['取回与保存说明', 'Recovery and storage details'],
        ['取回仅包含文字；如原消息含图片，请重新添加图片。', 'Only text is recovered. Add any original images again.']
    );
    rows.push(
        ['仅用于自动压缩触发阈值：上下文窗口减去此余量。摘要输出使用模型的输出与上下文限制。', 'Used only for the automatic compaction threshold: the context window minus this headroom. Summary output uses the model\'s output and context limits.'],
        ['当前入口尚未启用附件上传，请使用支持此功能的持久线程', 'Attachment uploads require a supported persistent thread'],
        ['当前后端尚未启用通用附件上传', 'This backend does not support general file uploads yet'],
        ['附件上传返回无效，请核对原上传', 'The upload response is invalid. Check the original upload.'],
        ['单个附件须为非空文件且不超过 {0} MiB', 'Each attachment must be nonempty and no larger than {0} MiB'],
        ['附件总量不能超过 200 MiB', 'Attachments cannot exceed 200 MiB in total'],
        ['有附件上传结果待确认，请先查询结果或移除该项', 'An upload is unconfirmed. Check its status or remove it first.'],
        ['[文件名（未上传）：{0}]', '[Filename (not uploaded): {0}]'],
        ['[路径（未上传）：{0}]', '[Path (not uploaded): {0}]'],
        ['[文字／路径（文件未上传）：{0}]', '[Text/path (file not uploaded): {0}]'],
        ['[上传结果待确认：{0}；标识 {1}]', '[Upload unconfirmed: {0}; request {1}]'],
        ['已上传原件', 'Original uploaded'],
        ['已上传 · 待发送', 'Uploaded · not sent'],
        ['待随消息发送', 'Ready to send with message'],
        ['上传结果待确认 · 点击查询', 'Upload unconfirmed · check status'],
        ['查询上传结果', 'Check upload status'],
        ['上传结果尚未确认，请保留原标识稍后查询', 'Upload unconfirmed. Keep the request ID and check again later.'],
        ['附件上传结果待确认；点击该项查询结果，原请求不会重传', 'Upload unconfirmed. Click the item to check its status; it will not be uploaded again.'],
        ['上传结果仍待确认：{0}；保留原标识，未重新上传', 'Upload still unconfirmed: {0}. The original request ID is retained; no new upload was made.'],
        ['已确认原件上传成功', 'Original upload confirmed'],
        ['已保留文字／路径／文件名；标为未上传的内容不含文件正文', 'Text, paths or filenames were preserved. Items marked as not uploaded do not contain file contents.'],
        ['回退内容超过草稿限额，已保留在输入框旁，可复制取回', 'Recovered content exceeds the draft limit. It is preserved beside the input for copying.'],
        ['未加入草稿的回退内容（文件未上传）', 'Recovered content outside the draft (file not uploaded)'],
        ['复制内容', 'Copy content'],
        ['移除回退内容', 'Remove recovered content'],
        ['回退内容超过草稿限额，请从错误提示取回文件名', 'Recovered content exceeds the draft limit. The error includes the filenames.'],
        ['请等待消息投递完成；文件未上传，文字或名称已保留', 'Wait for message delivery. Files were not uploaded; text or filenames were preserved.'],
        ['请先打开会话；文件未上传，文字或名称已保留', 'Open a session first. Files were not uploaded; text or filenames were preserved.']
    );
    rows.push(
        ['设置中…', 'Applying…'],
        ['切换至 {0}…', 'Switching to {0}…'],
        ['正在切换模型，完成后即可调整思考等级。', 'Switching model. Thinking levels will be available when it finishes.'],
        ['正在设置思考等级…', 'Applying thinking level…'],
        ['正在设置思考等级，请稍候；草稿已保留', 'Applying thinking level. Please wait; your draft is kept.'],
        ['查找、下载已上传文件与整理空间', 'Find and download uploads, or free up space'],
        ['附件暂时无法下载，请打开来源对话查看。', 'This attachment cannot be downloaded right now. Open its source conversation.'],
        ['查看当前项目的已上传原件，下载文件或整理空间。', 'Browse uploaded originals in this project, download files or free up space.'],
        ['搜索文件名或来源对话', 'Search files or source conversations'],
        ['搜索附件', 'Search attachments'], ['附件状态', 'Attachment status'],
        ['全部附件', 'All attachments'], ['可清理', 'Can be removed'], ['使用中', 'In use'],
        ['会话和草稿正在使用的附件会保留。', 'Attachments used by conversations and drafts are kept.'],
        ['清理前，请在各线程菜单中选择“更多操作 → 退出运行实例”，再从设置 → 用量统计打开附件管理。对话和附件会保留。', 'Before cleanup, use More actions → Exit runtime in each thread menu, then reopen attachment storage from Settings → Usage. Conversations and attachments are kept.'],
        ['部分文件需要核对', 'Some files need review'],
        ['暂时无法清理，原件仍可查看和下载', 'Cleanup unavailable; originals can still be viewed and downloaded'],
        ['有未完成的清理记录，相关文件继续保留。', 'Some cleanup records are unresolved. Those files are kept.'],
        ['系统尚未确认全部附件的使用情况，已保留原件。可稍后刷新；持续出现时，请检查历史项目是否仍可访问。', 'Usage references could not be fully verified, so originals are kept. Refresh later; if this persists, check whether historical projects are still accessible.'],
        ['查看原因与清理说明', 'Why this happens and how cleanup works'],
        ['清理仅删除没有保存引用的原件。执行前需退出已打开的运行实例，并核对其他页面的草稿和保存的附件链接。', 'Cleanup only removes originals with no saved references. Exit open runtimes first and check drafts in other tabs and saved attachment links.'],
        ['查看来源对话', 'Open source conversation'], ['来源对话', 'Source conversation'],
        ['清理待确认', 'Cleanup unconfirmed'], ['检查并清理', 'Review cleanup'],
        ['没有匹配的附件', 'No matching attachments'], ['当前项目还没有已上传附件', 'No uploaded attachments in this project'],
        ['试试其他文件名或切换附件状态。', 'Try another filename or attachment status.'],
        ['通过输入框的“添加附件”上传后，可以在这里查看原件。', 'Upload with Add attachment in the composer to see originals here.'],
        ['正在检查文件是否可以清理…', 'Checking whether this file can be removed…'],
        ['将永久删除这个原件，释放空间：', 'This original will be permanently deleted, freeing: '],
        ['我已核对其他页面的草稿及附件链接，停止使用同一数据的外部 Pi 进程，并确认删除原件。', 'I checked drafts and attachment links in other tabs, stopped external Pi processes using the same data, and confirm deletion of the original.'],
        ['确认清理', 'Confirm cleanup'],
        ['没有发现已保存的引用。其他页面尚未发送的草稿、或在别处保存的链接可能会失效。', 'No saved references were found. Unsent drafts in other tabs or links saved elsewhere may stop working.'],
        ['个附件', 'attachments'], ['全部附件占用', 'Total storage used'], ['容量上限', 'Storage limit'],
        ['可清理空间', 'Space to reclaim'], ['等待引用核对', 'Waiting for reference checks']
    );
    // Bot mode.
    rows.push(
        ["正在连接…", "Connecting…"],
        ["在线", "Online"],
        ["正在忙…", "Working on it…"],
        ["等你确认", "Waiting for you"],
        ["暂时连不上", "Can't connect right now"],
        ["这个伙伴已停用，请在设置中重新启用", "This Buddy is turned off. Turn it back on in settings."],
        ["主聊天暂时无法准备好，请稍后重试", "The main chat isn't ready yet. Try again in a moment."],
        ["伙伴列表刚刚有变化，请再试一次", "Your Buddies just changed. Please try again."],
        ["给 {0} 发消息", "Message {0}"],
        ["我的伙伴", "My Buddies"],
        ["正在创建…", "Creating…"],
        ["新建伙伴", "New Buddy"],
        ["还在互相认识", "Still getting to know you"],
        ["你的私人助理", "Your personal assistant"],
        ["聊天", "Chats"],
        ["主聊天", "Main chat"],
        ["话题", "Topics"],
        ["{0} 的设置", "{0}'s settings"],
        ["我的伙伴与聊天", "My Buddies and chats"],
        ["认识你的伙伴", "Meet your Buddy"],
        ["一个一直在的私人助理：记得你说过的话，帮你查、记、写、提醒。先花两三分钟互相认识一下。", "A personal assistant that's always here: it remembers what you've said and helps you look things up, take notes, write and remember. Let's spend two or three minutes getting to know each other."],
        ["开始", "Get started"],
        ["想聊什么都可以直接说。", "Say anything you like."],
        ["这个伙伴聊天已接续到新的会话文件，正在打开", "This Buddy chat continues in a new session file. Opening it now."],
        ["设置里选的模型暂时用不了，这次先用当前模型回复", "The model chosen in settings isn't available right now, so this reply uses the current model."],
        ["伙伴设置的模型 {0} 暂时不可用，已沿用当前模型", "The Buddy's model {0} is unavailable; the current model was kept."]
    );
    rows.push(
        ["请先打开伙伴的聊天", "Open the Buddy's chat first"],
        ["关于你的内容这次没记下：{0}", "Notes about you weren't saved this time: {0}"],
        ["好呀", "Sure"],
        ["设置刚刚有变化，请再试一次", "Settings just changed. Please try again."],
        ["嗨，我是你的新伙伴，还没有名字。想花两三分钟认识你，也让你认识我。随时可以说“先跳过”。", "Hi, I'm your new buddy and I don't have a name yet. I'd love two or three minutes to get to know you, and for you to get to know me. You can say “skip” anytime."],
        ["嗨，我是新来的伙伴，还没有名字。花两三分钟互相认识一下？随时可以说“先跳过”。", "Hi, I'm new here and don't have a name yet. Shall we take two or three minutes to get to know each other? You can say “skip” anytime."],
        ["先跳过", "Skip for now"],
        ["我们接着刚才的认识聊吧，直接说就好。", "Let's pick up where we left off getting to know each other. Just say anything."],
        ["名字", "Name"],
        ["头像", "Face"],
        ["主要帮你做", "Mainly helps with"],
        ["性格", "Personality"],
        ["请你确认设置", "Please confirm"],
        ["我们算是认识啦", "Nice to meet you properly"],
        ["这样设置可以吗？", "Does this look right?"],
        ["记住关于你的", "Remember about you"],
        ["先不改", "Not now"],
        ["没有要保存的内容，可以选“先不改”", "Nothing to save. Choose “Not now” instead."],
        ["设置刚刚有变化，请再点一次保存", "Settings just changed. Press Save once more."],
        ["输入框里还有草稿，先发送或清空它", "There's a draft in the message box. Send or clear it first."],
        ["完成互相认识", "Finish getting acquainted"],
        ["更早的聊天 · {0}", "Earlier conversation · {0}"],
        ["更早的聊天 · {0} 条", "Earlier conversation · {0} messages"],
        ["更早的聊天", "Earlier conversation"],
        ["再往前看", "Show even earlier"],
        ["更早的聊天只能在这里回看", "Earlier conversation can only be read here"],
        ["嗨，我是新来的伙伴，还没有名字。", "Hi, I'm your new companion. I don't have a name yet."],
        ["{0} 已经知道你的这些事，要我也记住吗？不想让我知道的可以取消勾选。", "{0} already knows these things about you. Shall I remember them too? Untick anything you'd rather I didn't know."],
        ["从哪个伙伴", "From which Buddy"],
        ["记住这 {0} 条", "Remember these {0}"],
        ["不用，重新认识", "No, let's start fresh"],
        ["内容刚刚有变化，请再选一次", "This just changed. Please choose again."],
        ["谢谢，这些我都记下了。我还没有名字，再花两三分钟互相认识一下？随时可以说“先跳过”。", "Thanks, I've noted all that. I still don't have a name. Two or three more minutes to get acquainted? Say “Skip for now” any time."],
        ["放手", "Hands-off"],
        ["几乎所有事直接办好，相当于完全权限。只有 sudo、递归删除、关机或停服务、git push／重置、发布、发邮件、设定时任务和改 OhMyBuddy 自身运行目录时会先问你。", "Gets almost everything done directly, like full access. Asks you first only for sudo, recursive deletes, shutting down or stopping services, git push/reset, publishing, sending mail, scheduled jobs, or changes to OhMyBuddy's own runtime."],
        ["创建失败", "Could not create it"],
        ["稳妥", "Careful"],
        ["查资料、记东西、在工作目录里写文件直接做；运行命令、改工作目录以外的文件、交给别的助手前，会弹出确认等你允许。", "Looks things up, takes notes and writes files in its workspace directly; before running a command, changing files outside its workspace or handing work to another assistant, it shows an approval card and waits for you."],
        ["每次都问", "Ask every time"],
        ["除了看和回答，每一步动手前都会弹出确认，等你允许。", "Apart from reading and answering, every step shows an approval card and waits for you."],
        ["还有修改没保存。再关一次就放弃这些修改。", "You have unsaved changes. Close again to discard them."],
        ["跟随默认", "Use the default"],
        ["比如：帮我安排生活琐事、陪我练英语", "For example: sort out everyday chores, practise English with me"],
        ["比如：说话简短直接，偶尔开个玩笑。", "For example: short and direct, with the occasional joke."],
        ["跟随默认（{0}）", "Use the default ({0})"],
        ["{0}（现在不可用）", "{0} (unavailable right now)"],
        ["思考程度", "Thinking"],
        ["只影响 {0}，不改其他伙伴和工作台。", "Only affects {0}, not your other Buddies or Workspace."],
        ["暂时读不到模型列表，现在的选择会保留。", "The model list can't be read right now; the current choice is kept."],
        ["“稳妥”和“每次都问”会在动手前弹出确认；“放手”靠 {0} 自觉先问。这些都不是安全隔离：它能使用这台电脑上的工具。密码、密钥这类东西它一律不碰。", "“Careful” and “Ask every time” show an approval card before acting; in “Hands-off”, {0} decides when to ask. None of these is a security sandbox: it can use the tools on this computer. It never touches passwords, keys and the like."],
        ["记忆和关于你", "Memory and about you"],
        ["重新互相认识", "Get acquainted again"],
        ["再点一次确认：在主聊天里重新认识", "Tap again to confirm: start over in the main chat"],
        ["名字和样子", "Name and face"],
        ["主要帮你做什么", "What it mainly helps with"],
        ["用哪个模型", "Model"],
        ["做事方式", "How it works"],
        ["更多", "More"],
        ["设置刚刚在别处改过。你的修改还在，检查后再保存一次。", "These settings just changed elsewhere. Your edits are still here; check them and save again."],
        ["保存失败", "Couldn't save"],
        ["我们重新认识一下吧", "Let's get acquainted again"],
        ["名字不能为空", "The name can't be empty"],
        ["还没有可用的聊天模型。伙伴要接入一个模型才能和你说话。", "There's no chat model yet. A Buddy needs one before it can talk to you."],
        ["{0} 用的模型现在登录失效了。请在“供应商与模型”里重新登录。", "The model {0} uses is signed out. Sign in again under Providers and models."],
        ["{0} 选的模型现在用不了。可以在 {0} 的设置里换一个。", "The model {0} picked isn't available right now. Choose another in {0}'s settings."],
        ["还没有可用的聊天模型。{0} 要接入一个模型才能回复你。", "There's no chat model yet. {0} needs one before it can reply."],
        ["正在打开最新的聊天", "Opening the latest chat"],
        ["这段聊天正在换到新的记录文件，请稍后再试", "This chat is moving to a new conversation file. Try again in a moment."],
        ["这段聊天已经换到新的记录文件", "This chat has moved to a new conversation file."],
        ["伙伴的主线程就是它的主聊天，不能在这里更改", "A Buddy's main thread is its main chat and can't be changed here."],
        ["伙伴的主线程就是它的主聊天，定时任务会进入它当前的聊天。", "A Buddy's main thread is its main chat. Scheduled tasks go to its current chat."],
        ["打开主聊天", "Open main chat"],
        ["{0} 想运行一条命令", "{0} wants to run a command"],
        ["{0} 想把这件事交给另一个助手", "{0} wants to hand this to another assistant"],
        ["{0} 想改工作目录以外的文件", "{0} wants to change a file outside its workspace"],
        ["{0} 想写入文件", "{0} wants to write a file"],
        ["{0} 想记下这件事", "{0} wants to remember this"],
        ["{0} 想做这一步", "{0} wants to take this step"],
        ["后面还有 {0} 步等你确认", "{0} more steps waiting for you"],
        ["不要", "Don't"],
        ["{0} 记下了", "{0} noted"],
        ["过程", "Steps"],
        ["{0} 个步骤", "{0} steps"],
        ["{0} 步没成功", "{0} steps failed"],
        ["连接不太顺，正在重试（第 {0} 次）", "Connection hiccup, retrying (attempt {0})"],
        ["正在处理", "Working on it"],
        ["把文件交给你", "Hand files over to you"],
        ["取出你上传的附件原件", "Take out the original of your upload"],
        ["生成图片、视频或语音", "Generate an image, video or speech"],
        ["答应的事", "Promises"],
        ["等回答的问题", "Open questions"],
        ["已经定下的", "Decided"],
        ["偏好和要求", "Preferences"],
        ["要记牢的信息", "Things to keep in mind"],
        ["不需要了", "No longer needed"],
        ["已被新的取代", "Replaced by a newer note"],
        ["我记着的事", "What I'm keeping in mind"],
        ["{0} 在聊天里会自己记，也会照这里的修改来做。", "{0} keeps these notes while you chat and follows any changes you make here."],
        ["{0} 正在回复，等它说完再改。", "{0} is replying. Make the change once it's done."],
        ["刚刚有新的变化，已刷新，请再试一次。", "Something just changed, so the list was refreshed. Please try again."],
        ["你说：“{0}”", "You said: \"{0}\""],
        ["{0} 说：“{1}”", "{0} said: \"{1}\""],
        ["查到的：“{0}”", "Found: \"{0}\""],
        ["出处", "Source"],
        ["内容", "Text"],
        ["截止日期", "Due date"],
        ["截止 {0}", "Due {0}"],
        ["{0} 改过", "Edited {0}"],
        ["{0} 记下", "Noted {0}"],
        ["删掉这条？{0} 就不会再记得它。", "Delete this? {0} will no longer remember it."],
        ["修改", "Edit"],
        ["还没有记下的事。", "Nothing noted yet."],
        ["聊天里定下的事、答应你的事和还在等答案的问题，{0} 会记在这里。", "Decisions, promises and open questions from your chats will show up here as {0} notes them."],
        ["已完成或不需要了（{0}）", "Done or no longer needed ({0})"],
        ["内容不能为空", "Text can't be empty"],
        ["记下了 · {0}", "Noted · {0}"],
        ["改了记下的事 · {0}", "Updated a note · {0}"],
        ["标为完成 · {0}", "Marked done · {0}"],
        ["标为不需要了 · {0}", "Marked no longer needed · {0}"],
        ["重新打开 · {0}", "Reopened · {0}"],
        ["记事本", "Notebook"],
        ["翻找之前的聊天 · {0}", "Searching earlier chats · {0}"],
        ["翻找之前的聊天", "Searching earlier chats"],
        ["查看之前的聊天", "Reading an earlier chat"],
        ["记下 {0} 件事", "{0} noted"],
        ["重新打开", "Reopen"],
        ["已有答案", "Answered"]
    );
    // Subagent run panel (2026-10-25).
    rows.push(
        ["CI", "CI"],
        ["检查", "Check"],
        ["通过", "Passed"],
        ["未通过", "Failed"],
        ["无结论", "Inconclusive"],
        ["工作流 · {0} 个子任务", "Workflow · {0} tasks", "Workflow · {0} task"],
        ["{0} · {1} 个子任务", "{0} · {1} tasks"],
        ["{0} 分钟", "{0} min"],
        ["{0} 小时", "{0} h"],
        ["运行中工作流的子任务：已完成 {0} / 共 {1}", "Tasks in running workflows: {0} of {1} complete"],
        ["已结束 {0}", "Finished {0}"],
        ["另有 {0} 个子任务未显示。", "{0} more tasks are not shown.", "{0} more task is not shown."],
        ["需要关注", "Needs attention"],
        ["{0}无活动", "No activity for {0}"],
        ["长时间运行", "Long-running"],
        ["正在 {0} · {1}", "Running {0} · {1}"],
        ["结果已过期", "Result is stale"],
        ["继续自 {0}", "Continued from {0}"],
        ["子 Agent 至少 {0}", "Subagents at least {0}"],
        ["子 Agent 约 {0}", "Subagents ≈ {0}"],
        ["停止“{0}”？", "Stop “{0}”?"],
        ["已完成的步骤会保留，进行中的工作会被中断。", "Completed steps are kept; work in progress is interrupted."],
        ["引导已排队，尚未确认送达子 Agent", "Guidance is queued; delivery to the subagent is not confirmed yet"],
        ["引导已提交，未收到送达确认；可刷新状态核对", "Guidance submitted without a delivery receipt; refresh the status to check"],
        ["已继续运行，新运行 {0}", "Continued as run {0}"]
    );
    rows.push(
        ["请选择不超过 6 MiB 的 PNG、JPEG、WebP 或 GIF 图片", "Choose a PNG, JPEG, WebP or GIF image up to 6 MiB"],
        ["图片太大了，请换一张小一点的", "That image is too large; please choose a smaller one"],
        ["新头像图片", "New face picture"],
        ["改用表情", "Use an emoji instead"],
        ["换一张", "Choose another"],
        ["现在：", "Now:"],
        ["改成上面的", "Change to the above"],
        ["这些已经是现在的设置了", "These are already the current settings"],
        ["图片会在保存时上传", "The picture is uploaded when you save"],
        ["好", "OK"],
        ["设置刚刚有变化，你的修改还在，请再点一次保存", "Settings just changed. Your edits are still here; press Save again"],
        ["{0} 正在回复，你的修改还在，等它说完再保存。", "{0} is replying. Your edit is still here; save once it is done."],
        ["刚刚有新的变化，已刷新；你的修改还在，请再保存一次。", "Something just changed and was reloaded. Your edit is still here; save it again."],
        ["没保存成功，你的修改还在：{0}", "Not saved, your edit is still here: {0}"],
        ["截止时间（可不填）", "Due time (optional)"],
        ["截止", "Due"],
        ["还有修改没保存。再点一次就放弃这些修改并离开。", "There are unsaved changes. Click again to discard them and leave."],
        ["伙伴聊天里没有侧聊，直接在这里问就好", "Buddy chats have no side chat; just ask here"],
        ["伙伴聊天不能分叉；以后可以为伙伴另开话题", "Buddy chats cannot be forked; separate topics for a Buddy will come later"],
        ["这个时间在这台设备的时区里不存在（夏令时调整），请换一个时间", "That time does not exist in this device's time zone (a daylight saving change); choose another time"],
        ["上传的图片已经是头像了；要换回可以在设置里改。", "The uploaded picture is already the face; you can change it back in settings."],
        ["头像图片没有保存成功，请再试一次", "The picture was not saved; please try again"],
        ["头像刚刚在别处被换掉了；你的修改还在，再点保存会重新上传这张图片", "The face was just changed elsewhere. Your edits are still here; press Save to upload this picture again"]
    );
    rows.push(
        ["不用这张图片", "Use another avatar"],
        ["专业严谨", "Professional"],
        ["专业严谨，用词准确，说清依据和不确定的地方。", "Be precise and professional; explain the evidence and what is uncertain."],
        ["以后再说", "Decide later"],
        ["干脆利落", "Direct"],
        ["幽默一点", "Playful"],
        ["快速选一种性格", "Choose a personality"],
        ["想让它更放手，可以在设置里改。", "You can give it more freedom in settings."],
        ["打开关于你", "Open About you"],
        ["换一张图片", "Choose another picture"],
        ["没有要保存的内容，可以选“{0}”", "There is nothing to save; choose “{0}”."],
        ["温柔耐心", "Warm and patient"],
        ["温柔耐心，慢慢解释，多鼓励。", "Be warm and patient, explain at an easy pace, and offer encouragement."],
        ["称呼、目标、习惯这类关于你的事，{0} 记在“关于你”里，每个聊天都用得上；这里只放这段聊天的事。", "{0} keeps your name, goals and habits in “About you” for every chat. This list holds notes for this chat."],
        ["自己输入一个表情", "Type an emoji"],
        ["记到“我记着的事” · {0}", "Saved to notebook · {0}"],
        ["说话干脆利落，先给结论，少说客套话。", "Be direct and concise. Lead with the answer and skip formalities."],
        ["轻松幽默，偶尔开个玩笑，但正事不含糊。", "Keep things light and playful, with an occasional joke, while taking the work seriously."],
        ["选一个表情", "Choose an emoji"],
        ["{0} 记到了“关于你”", "{0} saved to “About you”"],
        ["{0} 记到了长期记忆", "{0} saved to long-term memory"],
        ["预设形象", "Built-in characters"],
        ["小石", "Pebble"],
        ["豆豆", "Bean"],
        ["方方", "Tile"],
        ["{0} 想安排或取消定时任务", "{0} wants to schedule or cancel a task"],
        ["安排：", "Schedule: "],
        ["取消：", "Cancel: "],
        ["打开 {0} 的设置", "Open settings for {0}"],
        ["重复 · {0}", "Repeats · {0}"],
        ["已安排 · {0}", "Scheduled · {0}"],
        ["查看 / 修改", "View / edit"],
        ["取消任务", "Cancel task"],
        ["取消这项定时任务？", "Cancel this scheduled task?"],
        ["保留", "Keep"],
        ["还没有定时任务。", "No scheduled tasks yet."]
    );
    rows.push(["这轮回复未完成", "This reply could not finish"], ["这轮回复结束", "This reply has finished"]);
    // Bot onboarding closure, "always allow" grants, moving a Bot to the trash, and topics.
    rows.push(
        ["帮我学点东西", "Help me learn something"],
        ["我想先从学习开始：帮我定一个小目标，再一步步陪我学。", "Let's start with learning: help me set a small goal, then learn it with me step by step."],
        ["理一理接下来的安排", "Sort out what's coming up"],
        ["帮我理一理接下来要做的事，排一个轻松可行的计划。", "Help me sort out what I need to do next and make an easy, doable plan."],
        ["帮我写点东西", "Help me write something"],
        ["我想请你帮我写点东西，先问问我要写什么吧。", "I'd like your help writing something. Start by asking me what it is."],
        ["随便聊聊", "Just chat"],
        ["我们先随便聊聊吧。", "Let's just chat for a bit."],
        ["现在的做事方式是“放手”：几乎所有事我直接办好，只有少数危险操作会先问你。", "My way of working is now “Hands-off”: I get almost everything done directly and ask you first only about a few dangerous actions."],
        ["现在的做事方式是“稳妥”：运行命令、改工作目录以外的文件之前，会弹出确认等你允许。", "My way of working is now “Careful”: before running commands or changing files outside my folder, I show a confirmation and wait for you."],
        ["现在的做事方式是“每次都问”：除了看和回答，每一步动手前都会弹出确认。", "My way of working is now “Always ask”: apart from reading and answering, every step shows a confirmation first."],
        ["认识好啦", "We're all set"],
        ["说话用的模型（可以不改）", "Model I talk with (optional)"],
        ["用 {0} 说话，以后可以在设置里改。", "Talking with {0}. You can change this in settings any time."],
        ["正在读取模型列表…", "Loading models…"],
        ["模型列表没读到。", "Couldn't load the models."],
        ["暂时读不到模型列表，之后可以在设置里选。", "The model list is unavailable right now. You can choose one in settings later."],
        ["说话用的模型", "Model I talk with"],
        ["就用这个", "Use this"],
        ["设置刚刚有变化，你的选择还在，请再点一次", "Settings just changed. Your choice is still here; click again."],
        ["模型没有保存：{0}", "The model was not saved: {0}"],
        ["设置刚刚有变化，请再选一次", "Settings just changed. Please choose again."],
        ["好的，想到要做什么，随时跟我说。", "Sure. Whenever something comes up, just tell me."],
        ["认识好啦！先说说我平时怎么做事", "We're all set! Here's how I work"],
        ["聊天、记忆和我做的文件都保存在运行 OhMyBuddy 的这台电脑上；回复时，需要的内容会发给下面选的模型服务。", "Our chats, my memory and the files I make are kept on the computer running OhMyBuddy. To reply, the content I need is sent to the model service chosen below."],
        ["关于你的事记在“关于你”，这段聊天定下的事记在“我记着的事”，都能随时查看和修改。", "Things about you go to “About you”, and what we settle in this chat goes to my chat notes. You can view and edit both any time."],
        ["这些确认在 OhMyBuddy 的工具层进行，不是系统沙箱；可以在设置里改。", "These confirmations happen in OhMyBuddy's tool layer, not an OS sandbox. You can change them in settings."],
        ["想先做点什么？点一下就会发给 {0}。", "What would you like to start with? Clicking one sends it to {0}."],
        ["我自己说", "I'll say it myself"],
        ["运行这条命令", "Run this command"],
        ["运行这条 PowerShell 命令", "Run this PowerShell command"],
        ["写入这个文件", "Write this file"],
        ["修改这个文件", "Edit this file"],
        ["在 {0} 中", "In {0}"],
        ["以后 {0} 在同一个目录里运行完全相同的这条命令时，不再问你；命令有任何不同都照常询问。", "From now on {0} won't ask when running exactly this command in the same folder. Any different command is still asked about."],
        ["以后 {0} {1}时不再问你；其他文件照常询问。", "From now on {0} won't ask for: {1}. Other files are still asked about."],
        ["一直允许的事", "Always allowed"],
        ["有 {0} 条一直允许的规则，暂时读不到详情。", "There are {0} always-allow rules; their details can't be read right now."],
        ["还没有一直允许的事。", "Nothing is always allowed yet."],
        ["还没有一直允许的事。在确认卡上选“以后都允许”，会加到这里。", "Nothing is always allowed yet. Choosing “Always allow” on a confirmation card adds it here."],
        ["保存后撤销", "Revoked when you save"],
        ["不撤销了", "Keep it"],
        ["不撤销：{0}", "Keep: {0}"],
        ["撤销：{0}", "Revoke: {0}"],
        ["另有 {0} 条这个版本看不懂的规则，会原样保留。", "{0} more rules aren't understood by this version and are kept as they are."],
        ["一直允许只对完全相同的命令（同一个目录）或同一个文件跳过确认，其他照常询问。它只在 OhMyBuddy 的工具层生效，不是系统沙箱：允许的命令以 OhMyBuddy 服务的权限运行。", "Always allow skips the confirmation only for exactly the same command (in the same folder) or the same file; everything else is still asked about. It works in OhMyBuddy's tool layer and is not an OS sandbox: allowed commands run with the OhMyBuddy service's permissions."],
        ["还有修改没保存。再点一次就放弃这些修改，接着移到回收站。", "You have unsaved changes. Click again to discard them and move to the trash."],
        ["把 {0} 移到回收站？", "Move {0} to the trash?"],
        ["{0} 会从伙伴列表里移走。它的名字、性格、记忆、聊天记录和工作目录里的文件都会保留，之后可以在“身份”页的回收站恢复。", "{0} will leave the Buddy list. Its name, personality, memory, chat history and the files in its folder are all kept, and you can restore it later from the trash on the Buddy Identities page."],
        ["正在移到回收站…", "Moving to the trash…"],
        ["{0} 已移到回收站，可以在“身份”页的回收站恢复。", "{0} was moved to the trash. You can restore it from the trash on the Buddy Identities page."],
        ["设置刚刚在别处改过，还没有移到回收站。检查后可以再试一次。", "Settings were just changed elsewhere, so nothing was moved to the trash. Check and try again."],
        ["没有移到回收站：{0}", "Not moved to the trash: {0}"],
        ["还有定时任务发到这个话题。先在“定时”页改掉或取消它，再归档。", "Scheduled tasks still post to this topic. Change or cancel them on the Scheduled page first, then archive."],
        ["这个话题还在忙或有排队的消息，等它停下再归档。", "This topic is still busy or has queued messages. Archive it once it has stopped."],
        ["新话题", "New topic"],
        ["编辑话题", "Edit topic"],
        ["比如：英语考试", "For example: English exam"],
        ["这个话题专心聊什么，比如：准备 12 月的英语考试，每天练一点听力。", "What this topic focuses on, for example: preparing for the December English exam with a little listening practice every day."],
        ["表情（可不填）", "Emoji (optional)"],
        ["话题名", "Topic name"],
        ["话题是单独的聊天：{0} 在里面只专心聊这件事，“我记着的事”也分开记。主聊天不受影响。", "A topic is a separate chat where {0} stays focused on one thing, with its own chat notes. The main chat is not affected."],
        ["专注什么", "Focus"],
        ["最多 {0} 字，可以以后再改。", "Up to {0} characters. You can change it later."],
        ["归档这个话题", "Archive this topic"],
        ["归档", "Archive"],
        ["归档后它从列表里收起，聊天记录都保留，随时可以在“已归档”里恢复。正在忙、有排队消息或有定时任务发到这里时不能归档。", "Archiving tucks it away from the list and keeps all its chat history; you can restore it from Archived any time. A topic that is busy, has queued messages or receives scheduled tasks can't be archived."],
        ["所选分组已删除，请重新选择分组。", "The selected group was deleted. Choose a group again."],
        ["话题分组", "Topic group"],
        ["选择话题分组", "Choose topic group"],
        ["话题分组，当前：{0}", "Topic group, current: {0}"],
        ["开始这个话题", "Start this topic"],
        ["这个话题已经被归档或移走了。", "This topic has been archived or removed."],
        ["内容太长了", "This is too long"],
        ["请给话题起个名字", "Give the topic a name"],
        ["话题刚刚在别处改过。你的修改还在，检查后再保存一次。", "The topic was just changed elsewhere. Your edits are still here; check them and save again."],
        ["再点一次确认归档", "Click again to archive"],
        ["还有修改没保存。再点一次就放弃这些修改并归档。", "You have unsaved changes. Click again to discard them and archive."],
        ["正在归档…", "Archiving…"],
        ["话题刚刚在别处改过，还没有归档。检查后可以再归档一次。", "The topic was just changed elsewhere and was not archived. Check it and archive again."],
        ["打开话题", "Open topic"],
        ["找不到这个伙伴了。", "This Buddy can no longer be found."],
        ["这个话题已经不在了。", "This topic no longer exists."],
        ["这个话题已归档，可以在话题列表的“已归档”里恢复。", "This topic is archived. You can restore it from Archived in the topic list."],
        ["这个话题暂时打不开，请稍后再试。", "This topic can't be opened right now. Try again shortly."],
        ["服务暂时不能记住规则，这次可以先只允许一次", "The service can't remember rules right now. You can allow just this once."],
        ["一直允许的规则已经满了，先在设置里撤销几条", "The list of always-allow rules is full. Revoke some in settings first."],
        ["话题已归档，聊天记录都保留着", "Topic archived. Its chat history is kept."],
        ["话题已恢复", "Topic restored"],
        ["话题列表刚刚有变化，请再点一次恢复", "The topic list just changed. Click Restore again."],
        ["想专心聊某件事时，可以单独开一个话题。", "To focus on one thing, open a separate topic."],
        ["{0} 件没办完", "{0} open items", "{0} open item"],
        ["编辑话题“{0}”", "Edit topic “{0}”"],
        ["已归档（{0}）", "Archived ({0})"],
        ["恢复话题“{0}”", "Restore topic “{0}”"],
        ["这个话题专心聊：{0}", "This topic focuses on: {0}"],
        ["{0} 想开一个新话题", "{0} wants to open a new topic"],
        ["允许这次", "Allow this time"],
        ["确认以后都允许", "Confirm: always allow"],
        ["以后都允许", "Always allow"],
        ["这条规则只在 OhMyBuddy 的工具层生效，不是系统沙箱：允许的命令以 OhMyBuddy 服务的权限运行。可以随时在设置的“做事方式”里撤销。", "This rule works only in OhMyBuddy's tool layer and is not an OS sandbox: allowed commands run with the OhMyBuddy service's permissions. You can revoke it any time under Way of working in settings."],
        ["设置刚刚在别处改过，规则还没保存；可以再点一次，或者只允许这次", "Settings were just changed elsewhere and the rule was not saved. Click again, or allow just this time."],
        ["规则没有保存：{0}", "The rule was not saved: {0}"],
        ["规则已保存；那一步已经不在等待，没有替你回答。", "The rule was saved. That step is no longer waiting, so it was not answered for you."],
        ["规则已保存，但聊天刚刚切换了；这一步没有替你回答", "The rule was saved, but the chat just changed, so this step was not answered for you."],
        ["还有定时任务发给 {0}。先在“定时”页改掉或取消它们。", "Scheduled tasks still post to {0}. Change or cancel them on the Scheduled page first."],
        ["{0} 还有等着稍后发送的消息。等它们发出或取消后再试。", "{0} still has messages waiting to be sent later. Try again once they are sent or cancelled."],
        ["{0} 还在忙（回复、排队或后台工作）。等它停下再试。", "{0} is still busy (a reply, queued messages or background work). Try again once it has stopped."],
        ["{0} 的聊天里还有等待取回的排队内容。先在聊天里处理它们。", "{0}'s chat still has queued content waiting to be taken back. Handle it in the chat first."],
        ["这个话题还有等着稍后发送的消息。等它们发出或取消后再归档。", "This topic still has messages waiting to be sent later. Archive it once they are sent or cancelled."],
        ["这个话题正在忙", "This topic is busy"],
        ["这个话题正在接续到新的会话文件，稍等一下再试。", "This topic is moving to a new conversation file. Try again in a moment."]
    );
    rows.push(
        ["学点东西", "Learn something"],
        ["理一理安排", "Sort out plans"],
        ["写点东西", "Write something"],
        ["东西存在哪、动手前怎么问你", "Where things are kept and when I ask first"],
        ["这个模型现在用不了，你的选择还在。可以换一个，或者先跟随默认。", "This model is not available right now. Your choice is still here: pick another one, or follow the default for now."],
        ["用默认模型（{0}）说话，以后可以在设置里改。", "Talking with the default model ({0}). You can change it later in settings."],
        ["用默认模型说话，以后可以在设置里改。", "Talking with the default model. You can change it later in settings."],
        ["已记下你的选择，但输入框里有草稿，这条建议没有发出；草稿原样保留。", "Your choice was saved, but the message box has a draft, so the suggestion was not sent. Your draft is unchanged."],
        ["这个话题已在别处归档，聊天记录都保留着；已回到主聊天。", "This topic was archived elsewhere. Its history is kept; you are back in the main chat."],
        ["这个聊天已经不在了，已回到主聊天。", "This chat is no longer here; you are back in the main chat."],
        ["找不到 {0} 了，可能已在别处移到回收站。", "{0} can no longer be found; it may have been moved to the trash elsewhere."],
        ["话题已经到上限了（已归档的也算在内），可以先接着用已有的话题。", "The topic limit has been reached (archived topics count too). You can keep using the topics you have."],
        ["内容没有通过检查：话题名不能为空，最多 {0} 字；“专注什么”最多 {1} 字；表情最多 {2} 个字符。", "This could not be saved: the topic name cannot be empty and can have at most {0} characters; the focus at most {1}; the emoji at most {2}."],
        ["找不到这个话题了，可能已经在别处移走。", "This topic can no longer be found; it may have been removed elsewhere."],
        ["{0} 的聊天正在接续到新的会话文件，稍等一下再试。", "{0}'s chat is moving to a new conversation file. Try again in a moment."],
        ["{0} 的聊天刚刚有变化，和记录对不上。稍等一下再试；一直这样可以刷新页面。", "{0}'s chat just changed and no longer matches its records. Try again in a moment; if this keeps happening, reload the page."],
        ["回收站前的检查暂时还没准备好，稍后再试。", "The checks before moving to the trash are not ready yet. Try again shortly."],
        ["定时任务的检查暂时还没准备好，稍后再试。", "The scheduled task checks are not ready yet. Try again shortly."]
    );
    rows.push(
        ["比如：功能开发", "For example: Feature development"],
        ["围绕这项功能讨论需求、实现思路和待解决的问题。", "Discuss the requirements, implementation approach and open questions for this feature."]
    );
    rows.push(
        ["所有伙伴", "All Buddies"],
        ["所有伙伴，另有 {0} 个伙伴有新回复或等你确认", "All Buddies. {0} other Buddies have new replies or are waiting for you", "All Buddies. {0} other Buddy has new replies or is waiting for you"],
        ["另有 {0} 个有动静", "{0} others with news", "{0} other with news"],
        ["回到聊天", "Back to the chat"],
        ["{0} 个", "{0}"],
        ["找伙伴或话题", "Find a Buddy or topic"],
        ["筛选", "Filter"],
        ["有新回复", "New replies"],
        ["没有新回复", "No new replies"],
        ["现在没有等你确认的事", "Nothing is waiting for you right now"],
        ["没有找到“{0}”", "Nothing found for “{0}”"],
        ["试试伙伴的名字或话题名。", "Try a Buddy's name or a topic name."],
        ["有新的动静时会出现在这里。", "Buddies with news will show up here."],
        ["清除筛选", "Clear filters"],
        ["伙伴列表", "Buddies"],
        ["{0} 个聊天有新回复", "{0} chats have new replies", "{0} chat has new replies"],
        ["等你确认 · {0}", "Waiting for you · {0}"],
        ["正在忙 · {0}", "Working · {0}"],
        ["正在忙", "Working"],
        ["话题“{0}”", "Topic “{0}”"],
        ["话题“{0}”，{1}", "Topic “{0}”, {1}"],
        ["暂时看不到它在做什么", "Its status can't be read right now"],
        ["{0} 的话题", "{0}'s topics"],
        ["{0} 的聊天和话题（{1} 个话题）", "{0}'s chats and topics ({1} topics)"],
        ["话题 {0}", "Topics {0}"]
    );
    rows.push(
        ["主动找你", "Reaching out to you"],
        ["让 {0} 主动找我", "Let {0} reach out to me"],
        ["记下的事到期时，它会来提醒你、问问进展，也可能约好过几天回来看看。它只发消息，不会自己动手。你要它设的提醒不受这里影响。", "When something it noted falls due, it reminds you and asks how it is going, and it may arrange to check back in a few days. It only sends a message and does not act on its own. Reminders you ask for are not affected by this."],
        ["安静时段", "Quiet hours"],
        ["安静时段开始", "Quiet hours start"],
        ["安静时段结束", "Quiet hours end"],
        ["到", "to"],
        ["这段时间它主动发的消息不推送，结束时合成一条提醒。", "Messages it starts during this time are not pushed; you get one combined notification when quiet hours end."],
        ["每天最多 {0} 条", "Up to {0} a day"],
        ["不限", "No limit"],
        ["推送上限", "Notification limit"],
        ["只算它主动发的推送；超出后消息照样留在聊天里，只是不再推送。聊天、设置和你要的提醒都不算。", "Counts only notifications for messages it starts itself. Past the limit, messages still appear in the chat without a notification. Conversations, setup and reminders you ask for never count."],
        ["准备跟进的事", "Planned follow-ups"],
        ["暂时读不到准备跟进的事。", "Planned follow-ups can't be read right now."],
        ["现在没有准备跟进的事。", "No follow-ups are planned right now."],
        ["到期提醒 · {0}", "Due reminder · {0}"],
        ["回来看看 · {0}", "Check-in · {0}"],
        ["取消跟进：{0}", "Cancel follow-up: {0}"],
        ["已取消这次跟进", "Follow-up cancelled"],
        ["没有取消：{0}", "Not cancelled: {0}"],
        ["安静时段的开始和结束要是两个不同的时间", "Quiet hours need different start and end times"],
        ["主动跟进", "Follow-up"]
    );
    rows.push(
        ["变成伙伴", "Make it a Buddy"],
        ["把“{0}”变成伙伴？", "Make “{0}” a Buddy?"],
        ["保留原有设定与对话", "Keep existing settings and chats"],
        ["定时任务自动承接", "Scheduled tasks move to Buddy"],
        ["首次引导与不可逆说明", "First chat & one-way conversion"],
        ["使用全局默认模型", "Use global default model"],
        ["{0} 会保留名字、头像、性格、记忆和技能，并有自己的主聊天和工作目录，出现在伙伴页面。以前用它进行的对话保留在工作台的线程列表里。", "{0} keeps its name, avatar, personality, memory and skills, and gets its own main chat and working folder on the Buddy page. Earlier conversations with it stay in the Workspace thread list."],
        ["以它为目标的 {0} 个定时任务以后会发到伙伴的主聊天。", "{0} scheduled tasks aimed at it will go to the Buddy's main chat from now on.", "{0} scheduled task aimed at it will go to the Buddy's main chat from now on."],
        ["第一次打开时它会问问想让它主要帮你做什么、怎么做事。变成伙伴后不能再变回普通身份，可以像其他伙伴一样移到回收站。", "The first time you open it, it asks what you mainly want help with and how it should work. A Buddy can't become a plain identity again; like other Buddies, it can be moved to the trash."],
        ["“{0}”已变成伙伴", "“{0}” is now a Buddy"],
        ["它已经是伙伴了。", "It is already a Buddy."],
        ["找不到这个身份了，请刷新核对。", "This identity can't be found anymore. Refresh to check."],
        ["没有变成伙伴：{0}", "Not made a Buddy: {0}"],
        ["以身份新建…", "New thread as an identity…"],
        ["以身份新建线程", "New thread as an identity"],
        ["在“{0}”里新开一个普通 Pi 线程，用所选身份的性格、记忆和技能。工具和权限与工作台相同，不受伙伴的做事方式限制；它不会出现在伙伴的聊天里。", "Start an ordinary Pi thread in “{0}” that uses the chosen identity's personality, memory and skills. Tools and permissions are the same as in Workspace, not limited by a Buddy's way of working, and it doesn't appear in the Buddy's chats."],
        ["去身份页", "Go to Buddy Identities"],
        ["还没有可用的身份。可以在“身份”页新建，或先建一个伙伴。", "No identity is available yet. Create one on the Buddy Identities page, or create a Buddy first."],
        ["读取身份失败：{0}", "Couldn't read identities: {0}"],
        ["请先在工作台选择一个项目", "Choose a project in Workspace first"],
        ["没有新建线程：{0}", "No thread was created: {0}"],
        ["没有完成：{0}", "Not done: {0}"],
        ["打开消息渠道设置", "Open messaging channel settings"],
        ["暂时读不到微信连接。", "WeChat connections can't be read right now."],
        ["正在和 {0} 聊", "Chatting with {0}"],
        ["正在和别的伙伴聊；{0} 的提醒和消息也会发到这里", "Chatting with another Buddy; {0}'s reminders and messages arrive here too"],
        ["断开", "Disconnect"],
        ["断开微信：{0}", "Disconnect WeChat: {0}"],
        ["断开这个微信聊天？", "Disconnect this WeChat chat?"],
        ["{0} 不会再收到 {1} 的消息和提醒。聊天记录都保留，之后可以再连接。", "{0} will no longer get messages and reminders from {1}. All chat history is kept, and you can connect again later."],
        ["已断开", "Disconnected"],
        ["还没有连接微信。连上后可以在微信里直接和 {0} 聊，它的提醒也会发到微信。", "Not connected to WeChat yet. Once connected you can chat with {0} in WeChat, and its reminders arrive there too."],
        ["先在消息渠道设置里扫码连接微信，并加入允许的微信用户。", "First connect WeChat by scanning the QR code in messaging channel settings, and add an allowed WeChat user."],
        ["选择微信用户", "Choose a WeChat user"],
        ["连接", "Connect"],
        ["让这个微信聊天改和 {0} 聊？", "Have this WeChat chat talk to {0} instead?"],
        ["它现在在和“{0}”聊。连接后改和 {1} 聊，原来的伙伴仍然连着，在微信里发 /切换 可以换回去。", "It is chatting with “{0}” now. After connecting it talks to {1}; the previous Buddy stays connected, and /切换 in WeChat switches back."],
        ["它现在绑定在线程“{0}”。连接后改为和 {1} 聊，线程和记录都保留。", "It is bound to the thread “{0}” now. After connecting it talks to {1}; the thread and its history are kept."],
        ["已连接微信", "Connected to WeChat"],
        ["在微信里发 /切换 换一个伙伴，发 /话题 换话题，发 /help 看全部。", "In WeChat, send /切换 to switch Buddies, /话题 to switch topics, and /help for everything."],
        ["在工作台项目菜单中选“新聊天 → 使用身份新建…”，就能在那个项目里用此身份。", "Choose “New chat → New as identity…” in a Workspace project menu to use this identity there."],
        ["我是{0}，现在有了自己的主聊天和工作目录，记得的事都还在。花一两分钟说说想让我主要帮你做什么？随时可以说“先跳过”。", "I'm {0}. I now have my own main chat and workspace, and I still remember what I knew. Take a minute or two to tell me what you mainly want my help with? You can say “skip for now” any time."],
        ["话题指令（可不填）", "Topic instructions (optional)"],
        ["比如：先给结论再展开；改代码前先说明思路和影响。", "For example: give the conclusion first, then the details; explain the approach and its impact before changing code."],
        ["在这个话题里它要一直遵守的做法，比如回答格式、资料来源。最多 {0} KB（约 {1} 个汉字），可以以后再改。", "What it should always do in this topic, such as the answer format or which sources to use. Up to {0} KB (about {1} Chinese characters, or three times as many English letters). You can change it later."],
        ["话题指令太长了，最多 {0} KB（约 {1} 个汉字）。", "The topic instructions are too long: up to {0} KB (about {1} Chinese characters, or three times as many English letters)."],
        ["内容没有通过检查：话题名不能为空，最多 {0} 字；“专注什么”最多 {1} 字；话题指令最多 {2} KB；表情最多 {3} 个字符。", "This could not be saved: the topic name cannot be empty and can have at most {0} characters; the focus at most {1}; the topic instructions at most {2} KB; the emoji at most {3}."],
        ["自己学习", "Learning on its own"],
        ["让它从聊天里学习", "Let it learn from chats"],
        ["聊完以后，它会用辅助模型把你的纠正和偏好记到记忆里；复盘和技能草稿可在“更多学习设置”里打开，技能草稿要你看过才会启用。", "After chats, it uses an auxiliary model to save your corrections and preferences to its memory; reviews and skill drafts can be turned on in More learning settings, and skill drafts need your review before they are used."],
        ["会额外调用模型（每天最多 {0} 次）。", "Uses extra model calls (up to {0} times a day)."],
        ["还没有配置学习用的辅助模型。", "Auxiliary models for learning aren't configured yet."],
        ["配置辅助模型", "Configure auxiliary models"],
        ["今天的学习次数或额度已经用完，明天会自动恢复。", "Today's learning limit is used up; it resets automatically tomorrow."],
        ["最近几次学习没成功，可以打开更多学习设置看看。", "Recent learning runs failed; open More learning settings to check."],
        ["暂时不能用学习功能。可以先打开“记忆和关于你”开启长期记忆。", "Learning isn't available right now. Open “Memory and about you” to turn on long-term memory first."],
        ["更多学习设置", "More learning settings"],
        ["已开启学习", "Learning turned on"],
        ["已关闭学习", "Learning turned off"],
        ["学习设置刚刚在别处改过，已刷新。", "Learning settings were just changed elsewhere and have been refreshed."],
        ["没能确认刚才是否已改好。请重新打开设置看看，不要直接再试。", "Couldn't confirm whether that change went through. Reopen settings to check instead of trying again right away."]
    );
    rows.push(
        ["大多数事直接办，少数高风险操作先问你","Does most things directly; asks first only for a few high-risk actions"],
        ["读写文件","Read and write files"],
        ["运行命令和脚本","Run commands and scripts"],
        ["安装依赖","Install dependencies"],
        ["上网查资料","Search the web"],
        ["记忆和 OhMyBuddy 定时任务","Memory and OhMyBuddy scheduled tasks"],
        ["交给其他助手","Hand off to other assistants"],
        ["读写 OhMyBuddy 的设置和记录","Read and write OhMyBuddy settings and records"],
        ["sudo 等提权","sudo and other privilege elevation"],
        ["递归删除","Recursive deletes"],
        ["关机、结束进程、启停服务","Shutting down, ending processes, starting or stopping services"],
        ["git push、强制重置","git push and hard resets"],
        ["发布包或版本","Publishing packages or releases"],
        ["发邮件","Sending email"],
        ["系统定时（cron 等）和开机自启","System schedules (cron etc.) and startup items"],
        ["密码和密钥文件","Password and key files"],
        ["OhMyBuddy 正在运行的程序目录","OhMyBuddy's running program directory"],
        ["工作目录里直接做，运行命令前先问你","Works directly in its working directory; asks before running commands"],
        ["读文件","Read files"],
        ["在工作目录里写文件","Write files in its working directory"],
        ["图片与语音","Images and speech"],
        ["运行任何命令","Running any command"],
        ["写工作目录以外的文件","Writing files outside its working directory"],
        ["设定或取消 OhMyBuddy 定时任务","Setting or cancelling OhMyBuddy scheduled tasks"],
        ["除了看和回答，每一步都先问你","Asks before every step except reading and answering"],
        ["阅读文件","Read files"],
        ["查资料和回答","Look things up and answer"],
        ["写文件，包括工作目录里","Writing files, including in its working directory"],
        ["记下关于你的事","Noting things about you"],
        ["其他每一步","Every other step"]
    );
    rows.push(
        ["资料","Profile"],
        ["主动联系","Reaching out"],
        ["学习与记忆","Learning & memory"],
        ["不需要点保存","No need to press Save"],
        ["名字、头像、职责和性格","Name, face, job and personality"],
        ["{0} · 思考{1}","{0} · thinking {1}"],
        ["关","Off"],
        ["开 · {0}–{1} 安静","On · quiet {0}–{1}"],
        ["开","On"],
        ["暂时读不到","Unavailable right now"],
        ["已连接 {0} 个聊天","{0} chats connected"],
        ["学习已开启","Learning on"],
        ["重新认识、回收站","Meet again, trash"],
        ["未保存：{0}","Not saved: {0}"],
        ["、",", "],
        ["图片支持 PNG、JPEG、WebP 或 GIF，最多 6 MiB；保存后才换上。","Pictures can be PNG, JPEG, WebP or GIF, up to 6 MiB; they take effect after you save."],
        ["{0} 的名字和样子，主要帮你做什么，以及怎么说话。","{0}'s name and look, what it mainly helps with, and how it talks."],
        ["它会把这当作主要职责。","It treats this as its main job."],
        ["说话方式和个性，下一条回复起生效。","How it talks and its personality; applies from the next reply."],
        ["越高越仔细，也越慢。","Higher is more careful, and slower."],
        ["{0} 用哪个模型思考和回答。","Which model {0} uses to think and answer."],
        ["所选模型暂时不可用时，设置会保留，并继续使用现在的模型。","If the chosen model is unavailable, the setting is kept and the current model stays in use."],
        ["选“{0}”时","With “{0}”"],
        ["直接做","Does directly"],
        ["先问你","Asks you first"],
        ["：直接拒绝，不会弹出确认",": refused outright, no approval card"],
        ["安全边界","Safety boundary"],
        ["这是工具层的检查，不是系统沙箱","These are tool-level checks, not a system sandbox"],
        ["允许执行的命令以 OhMyBuddy 服务的权限运行，不会被隔离。","Allowed commands run with the OhMyBuddy service's permissions and are not isolated."],
        ["“放手”只认得上面列出的常见高风险操作，藏在复杂脚本里的不一定认得出。","“Hands-off” recognizes only the common high-risk actions listed above; ones hidden in complex scripts may not be caught."],
        ["对外发消息、明显花钱：靠 {0} 按指令先问你和对应功能自己的确认，工具层不一定识别得出。","Sending messages out or spending money: {0} is instructed to ask first and those features have their own confirmations, but the tool checks may not recognize them."],
        ["任何方式下都不会列出全部环境变量。","It never lists all environment variables, in any mode."],
        ["在确认卡上选过“以后都允许”的操作","Actions you chose “Always allow” for on an approval card"],
        ["只对完全相同的命令（同一个目录）或同一个文件跳过确认，其他照常问你。","Skips approval only for the exact same command (in the same directory) or the same file; everything else still asks."],
        ["决定 {0} 什么时候直接动手，什么时候先停下来问你。","Decides when {0} acts directly and when it stops to ask you first."],
        ["要先问时，聊天输入框上方会出现确认卡：点“允许”才执行这一次，选“不要”或 30 分钟没回答就不做。","When it needs to ask, an approval card appears above the message box: “Allow” runs it this once; “No”, or no answer within 30 minutes, means it doesn't."],
        ["记下的事到期时来提醒你、问问进展。你让它设的提醒不受这里影响。","When something it noted comes due, it reminds you and checks in. Reminders you ask for are not affected."],
        ["按这台设备的时区","In this device's time zone"],
        ["每天推送上限","Daily push limit"],
        ["{0} 条","{0}"],
        ["只算它主动发的推送；超出后消息照样留在聊天里，只是不再推送。","Counts only pushes it starts; past the limit, messages still arrive in the chat but are not pushed."],
        ["打扰程度","Interruptions"],
        ["{0} 自己发起的消息：到期提醒、问问进展、过几天回来看看。它只发消息，不会因此自己动手。","Messages {0} starts itself: due reminders, check-ins, coming back in a few days. It only sends messages; it does not act on its own because of them."],
        ["还没有连接微信","WeChat isn't connected yet"],
        ["已连接","Connected"],
        ["连接新的聊天","Connect a chat"],
        ["在微信里和 {0} 聊天、收它的提醒。连接和断开都立即生效。","Chat with {0} and get its reminders in WeChat. Connecting and disconnecting apply at once."],
        ["复盘、技能草稿和学习用的辅助模型","Reviews, skill drafts and the auxiliary model for learning"],
        ["看看、改改它记下的关于你的事","See and edit what it has noted about you"],
        ["{0} 怎样从聊天里慢慢了解你。","How {0} gets to know you from your chats."],
        ["回到主聊天重新访谈；名字和头像会保留","Restart the interview in the main chat; name and face are kept"],
        ["重新互相认识？","Get acquainted again?"],
        ["会回到主聊天重新访谈。名字和头像保留，其他设置聊到时再改。","The interview starts again in the main chat. Name and face are kept; other settings change only if you decide so in the chat."],
        ["学习暂不可用", "Learning unavailable"],
        ["还有修改没保存，继续会放弃这些修改。","You have unsaved changes; continuing discards them."],
        ["回到主聊天","Go to main chat"],
        ["先不了","Not now"],
        ["从伙伴列表移走；聊天、记忆和文件都保留，可在“身份”页的回收站恢复。","Removes it from the Buddy list; chats, memory and files are kept and can be restored from the trash on the Buddy Identities page."],
        ["不常用、但需要时找得到的操作。","Things you rarely need but can find when you do."],
        ["重新开始","Start over"],
        ["设置分区","Settings sections"],
        ["有没保存的修改","Has unsaved changes"]
    );
    // Bot process lines and state-change receipts.
    rows.push(
        ["本轮更新","Updates this turn"],
        ["想了想","Thought it through"],
        ["连接不太顺，正在重试","Connection is patchy, retrying"],
        ["运行命令 · {0}","Run command · {0}"],
        ["读取 {0}","Read {0}"],
        ["写入 {0}","Write {0}"],
        ["修改 {0}","Edit {0}"],
        ["搜索“{0}”","Search “{0}”"],
        ["查看文件夹 {0}","Look in folder {0}"],
        ["上网搜索 · {0}","Search the web · {0}"],
        ["打开网页 · {0}","Open webpage · {0}"],
        ["记到“关于你”","Note in “About you”"],
        ["记到长期记忆","Note in long-term memory"],
        ["删掉一条记忆","Remove a memory"],
        ["整理技能 · {0}","Manage skill · {0}"],
        ["定时任务 · {0}","Scheduled task · {0}"],
        ["运行一段脚本","Run a script"],
        ["使用工具 · {0}","Use tool · {0}"],
        ["没有执行（你没有允许）","Did not run (not allowed)"],
        ["更新了设置 · {0}","Updated settings · {0}"],
        ["查看","View"],
        ["查看这件事","View this note"],
        ["查看这些事项","View these notes"],
        ["打开记事本","Open notebook"],
        ["查看这条记忆","View this memory"],
        ["打开长期记忆","Open long-term memory"],
        ["另有 {0} 条记忆","{0} more memories"],
        ["本次回执中的事项","Notes in this receipt"],
        ["查看全部事项","View all notes"],
        ["有 {0} 件事项已无法定位，可能已被删除。","{0} referenced notes could not be found. They may have been deleted."],
        ["这条回执对应的条目已无法定位。","The entry for this receipt could not be found."],
        ["条目暂时无法读取，请稍后重试。","This entry is temporarily unavailable. Try again later."],
        ["记在“我记着的事” · {0} 件","Noted in “What I’m keeping in mind” · {0}"],
        ["新增关于你","Added to About you"],
        ["更新了关于你","Updated About you"],
        ["删掉了关于你","Removed from About you"],
        ["新增长期记忆","Added long-term memory"],
        ["更新了长期记忆","Updated long-term memory"],
        ["删掉了长期记忆","Removed long-term memory"],
        ["删掉技能","Removed skill"],
        ["改了设置","Changed settings"]
    );
    rows.push(
        ["{0}（当前模型未提供）", "{0} (not offered by the current model)"],
        ["当前模型未提供这个思考等级；保存前请选择支持的等级或跟随默认。", "The current model does not offer this thinking level. Choose a supported level or follow the default before saving."],
        ["独立于模型保存；跟随默认模型时也能选择。越高通常越慢。", "Saved independently of the model, including when following the default model. Higher is usually slower."],
        ["用于 {0} 后续的回复；进行中的回复和已开始的定时任务保持原选择。", "Used for future replies from {0}. Active replies and admitted scheduled runs keep their original selection."],
        ["模型和思考程度分别跟随默认。微信里的 /model 和 /thinking 也会更新这里。", "Model and thinking each follow their own default. /model and /thinking in WeChat update these settings too."],
        ["已完成，静默", "Completed silently"],
        ["状态未提供", "State not provided"],
        ["无需投递", "No delivery needed"],
        ["安静时段暂存", "Held during quiet hours"],
        ["正在投递", "Sending"],
        ["部分投递", "Partially delivered"],
        ["已人工核对", "Reviewed by user"],
        ["用户已取消或停止", "Cancelled or stopped by the user"],
        ["主动联系已关闭", "Proactive messages are off"],
        ["聊天或连接已变化", "The chat or connection has changed"],
        ["已错过执行时间", "The execution window was missed"],
        ["微信回复条件不足，请先在微信发消息", "WeChat reply context is missing. Send a message in WeChat first."],
        ["微信登录已过期", "WeChat login has expired"],
        ["微信限流，等待渠道处理", "WeChat rate limit reached; waiting for channel handling"],
        ["结果未确认，请先核对，勿重复发送", "Result unconfirmed. Check it before sending again."],
        ["部分附件未能送达", "Some attachments did not arrive"],
        ["未完成，打开相关页面核对", "Unfinished. Open the related page to check."],
        ["微信消息", "WeChat message"],
        ["暂时读不到活动，不能据此判断没有任务。", "Activity is unavailable. This does not mean there are no tasks."],
        ["今日主动推送用量未知。", "Today's proactive push usage is unknown."],
        ["部分来源暂不可用，下面只显示已知活动。", "Some sources are unavailable. Only known activity is shown below."],
        ["这次有限范围内没有活动记录；这不是完整历史。", "No activity found in this bounded view. This is not the full history."],
        ["时间未知", "Time unknown"],
        ["执行：{0} · 通知/投递：{1}", "Execution: {0} · Notification/delivery: {1}"],
        ["打开聊天", "Open chat"],
        ["查看任务", "View task"],
        ["查看渠道", "View channels"],
        ["只读最近的有限记录（全局最近 {0} 次定时运行、{1} 条渠道记录），最多显示 {2} 项；聊天打开当前一代。", "Reads the latest {0} scheduled runs and {1} channel records globally; only matching Buddy records are shown, up to {2} items. This is a bounded view, not the full history. Chat links open the current generation."],
        ["此伙伴今日主动推送：{0} / {1}（{2}，{3}）；安静时段暂存 {4} 条。", "This Buddy's proactive pushes today: {0} / {1} ({2}, {3}); {4} messages held during quiet hours."],
        ["全部用户定时任务今日共用额度（UTC）：运行 {0}/{1}，tokens {2}/{3}。不含伙伴主动跟进和后台学习。", "Today's shared allowance for all user scheduled tasks (UTC): runs {0}/{1}, tokens {2}/{3}. Excludes Buddy follow-ups and background learning."],
        ["定时任务费用估算未知。", "Scheduled-task cost estimate is unknown."],
        ["定时任务费用估算：${0}；费用上限：{1}。", "Scheduled-task cost estimate: ${0}; cost limit: {1}."],
        ["未设置", "Not set"],
        ["定时任务共用额度暂不可用。", "The shared scheduled-task allowance is unavailable."],
        ["刷新活动", "Refresh activity"],
        ["最近活动与结果", "Recent activity & results"],
        ["模型调用与费用", "Model calls & costs"],
        ["推送条数不是费用上限", "Push counts are not spending limits"],
        ["聊天和定时任务使用对话模型；空闲整理摘要也会调用这个伙伴的模型，可能收费。", "Chat and scheduled tasks use the conversation model. Idle summaries also call this Buddy's model and may incur charges."],
        ["后台学习另外调用辅助模型；关闭学习只暂停学习，不会停止聊天、空闲摘要或定时任务。", "Background learning separately calls an auxiliary model. Turning learning off only pauses learning; chat, idle summaries and scheduled tasks continue."],
        ["关闭主动联系会暂停伙伴自己的跟进和推送；你设置的定时任务仍按计划执行。安静时段和推送上限只控制通知，不限制模型花费。", "Turning proactive messages off pauses the Buddy's own follow-ups and pushes. Tasks you scheduled still run. Quiet hours and push limits only control notifications, not model spending."],
        ["查看运行预算，暂停或取消你设置的任务", "See execution budgets, pause or cancel tasks you scheduled"],
        ["查看用量统计", "View usage statistics"],
        ["按现有统计范围查看模型用量；未报告的费用仍未知", "View model usage within the existing statistics scope. Unreported costs remain unknown."],
        ["此身份今日学习（UTC）：运行 {0}/{1}，预留 tokens {2}/{3}；实际 tokens：{4}。", "Today's learning for this identity (UTC): runs {0}/{1}, reserved tokens {2}/{3}; actual tokens: {4}."],
        ["暂无报告", "Not reported"],
        ["今日学习用量未知。", "Today's learning usage is unknown."],
        ["关闭学习只暂停辅助模型的后台学习；聊天、空闲摘要和定时任务继续。次数与预留 tokens 额度不是整个伙伴的费用上限。", "Turning learning off only pauses background learning by the auxiliary model; chat, idle summaries and scheduled tasks continue. Run and reserved-token allowances are not a spending limit for the whole Buddy."],
        ["当前：{0} · 数据、权限与备份", "Current: {0} · Data, permissions & backup"],
        ["“以身份新建线程”使用普通 Pi 的工具和权限，不受伙伴的做事方式限制。", "“New thread as identity” uses ordinary Pi tools and permissions, outside Buddy work-style limits."],
        ["完整备份需要在空闲停机时保存实际 Pi 身份目录、伙伴工作目录及关联媒体/配置；聊天里的 /export 仅导出当前会话范围，不是整个伙伴的备份。", "A full backup needs the actual Pi identity directory, Buddy working directories and associated media/configuration, saved while idle and stopped. /export in chat only exports the current session scope, not the whole Buddy."],
        ["查看备份与恢复指南", "Read the backup & recovery guide"]
    );
    rows.push(["聊天、记忆和工作文件保存在运行 OhMyBuddy 的服务机器上；回复时，相关上下文会发送给已配置的外部模型服务。", "Chats, memory and work files are stored on the machine running OhMyBuddy. Relevant context is sent to the configured external model service when replying."]);
    rows.push(
        ["思考程度：{0}", "Thinking level: {0}"],
        ["已达到本次运行的用量或时间限制", "This run reached its usage or time limit"],
        ["用户正在聊天，已跳过这次任务", "The user is chatting; this run was skipped"],
        ["执行实例已退出，结果待核对", "The worker exited; check the outcome"],
        ["学习调用上限暂不可用。", "The learning call limit is unavailable."],
        ["只读最近的有限记录（全局最近 {0} 次定时运行、{1} 条渠道记录），最多显示 {2} 项；每个聊天核对最近 {3} 代，链接打开当前一代。", "Reads the latest {0} scheduled runs and {1} channel records globally; only matching Buddy records are shown, up to {2} items. This is a bounded view, not the full history. Checks the last {3} generations per chat; links open the current generation."]
    );
    rows.push(
        ["这个话题已归档。设置和修改仍保留，请先在聊天列表恢复话题。", "This topic is archived. Your settings and edits are kept. Restore the topic from the chat list first."],
        ["暂时不能确认这个聊天仍可打开。设置和修改仍保留，请先查看聊天列表。", "This chat cannot be confirmed as available. Your settings and edits are kept. Check the chat list first."],
        ["查看聊天列表", "View chat list"]
    );
    rows.push(
        ["伙伴", "Buddy"],
        ["工作台", "Workspace"],
        ["OhMyBuddy 自带的 Agent 工作台，由 Pi Coding Agent 驱动", "OhMyBuddy's agent workspace, powered by the Pi coding agent"],
        ["：", ": "]
    );
    rows.push(
        ["石形","Pebble"],
        ["豆形","Bean"],
        ["圆角方","Rounded square"],
        ["水滴","Droplet"],
        ["柔团","Puff"],
        ["胶囊","Capsule"],
        ["蛋形","Egg"],
        ["幽灵","Ghost"],
        ["饭团","Onigiri"],
        ["麻薯","Mochi"],
        ["奶黄","Butter"],
        ["蜜橘","Tangerine"],
        ["珊瑚","Coral"],
        ["泡泡粉","Bubblegum"],
        ["葡萄紫","Grape"],
        ["晴空蓝","Sky"],
        ["湖青","Teal"],
        ["青柠","Lime"],
        ["可可","Cocoa"],
        ["雪白","Snow"],
        ["墨夜","Ink"],
        ["苔绿","Moss"],
        ["暖杏","Apricot"],
        ["莓桃","Peach"],
        ["浅紫","Lilac"],
        ["原版小石","Original Pebble"],
        ["原版豆豆","Original Bean"],
        ["原版方方","Original Tile"],
        ["圆点眼","Dot eyes"],
        ["椭圆眼","Oval eyes"],
        ["胶囊眼","Capsule eyes"],
        ["短屏眼","Display eyes"],
        ["闪亮眼","Sparkle eyes"],
        ["圆睁眼","Wide eyes"],
        ["弯弯眼","Joyful eyes"],
        ["慵懒眼","Sleepy eyes"],
        ["无嘴","No mouth"],
        ["小微笑","Small smile"],
        ["咧嘴笑","Grin"],
        ["开心笑","Open smile"],
        ["猫猫嘴","Cat mouth"],
        ["小圆嘴","Tiny mouth"],
        ["无装饰","No decoration"],
        ["小芽","Sprout"],
        ["小天线","Antenna"],
        ["腮红","Blush"],
        ["猫耳","Cat ears"],
        ["熊耳","Bear ears"],
        ["兔耳","Bunny ears"],
        ["蝴蝶结","Bow"],
        ["小花","Flower"],
        ["小皇冠","Crown"],
        ["光环","Halo"],
        ["耳机","Headphones"],
        ["圆眼镜","Round glasses"],
        ["滴滴","Droplet"],
        ["团团","Puff"],
        ["软糖","Candy"],
        ["奶团","Oat Puff"],
        ["果冻","Jelly"],
        ["信号","Signal"],
        ["小桃","Peach"],
        ["阳阳","Sunny"],
        ["小熊","Kuma"],
        ["兔兔","Bunny"],
        ["小幽","Boo"],
        ["节拍","Beat"],
        ["博士","Sage"],
        ["珊珊","Coral"],
        ["天天","Angel"],
        ["王子","Prince"],
        ["形象来源","Avatar source"],
        ["预览形象状态","Preview avatar state"],
        ["待机","Idle"],
        ["干活","Working"],
        ["等你","Waiting"],
        ["招呼","Greeting"],
        ["睡觉","Sleeping"],
        ["打招呼","Greeting"],
        ["播放动作","Play motion"],
        ["暂停动作","Pause motion"],
        ["播放形象动画","Animate avatars"],
        ["锁定","Lock"],
        ["锁定{0}","Lock {0}"],
        ["形状","Shape"],
        ["配色","Palette"],
        ["眼睛","Eyes"],
        ["嘴部","Mouth"],
        ["装饰","Decoration"],
        ["帮我搭一个","Make a combination"],
        ["自己搭","Customize"],
        ["随机时保持不变","Keep unchanged when randomizing"],
        ["{0}（这个形状戴不了）","{0} (not compatible with this shape)"],
        ["恢复已保存形象","Restore saved avatar"],
        ["调整这个形象","Customize this avatar"],
        ["组合","Combine"],
        ["自己的图片","Your image"],
        ["等你回复","Waiting for your reply"],
        ["等你处理","Needs your attention"],
        ["打盹中","Dozing"]
    );
    rows.push(
        ["还有定时任务发到这个话题。先在“定时”页调整或取消它，再继续。", "Scheduled tasks still target this topic. Change or cancel them on the Schedule page first."],
        ["这个话题还有进行中或结果待核实的媒体任务，请先在媒体卡片中处理。", "This topic has media tasks running or awaiting verification. Resolve them on their media cards first."],
        ["伙伴正在整理学到的内容，等它结束后再试。", "Your Buddy is organizing what it learned. Try again when it finishes."],
        ["未分组", "Ungrouped"],
        ["选择图标", "Choose an icon"],
        ["使用图标 {0}", "Use icon {0}"],
        ["不使用图标", "No icon"],
        ["也可以在图标输入框里粘贴表情。", "You can also paste an emoji into the icon field."],
        ["分组", "Group"],
        ["仅用来整理话题，不影响聊天方式。在话题列表的“整理话题”里管理分组。", "Groups only organize topics. Manage them under Organize topics in the topic list."],
        ["删除话题", "Delete topic"],
        ["整个话题（包括更早的聊天和记事本）会移到回收站，可以恢复。伙伴记忆、技能和单独保存的成果保留。", "The entire topic, including earlier chats and its notebook, moves to trash and can be restored. Buddy memories, skills and separately saved work are kept."],
        ["再点一次移到回收站", "Click again to move to trash"],
        ["未保存的修改会放弃，完整聊天和记事本会保留在回收站。", "Unsaved edits will be discarded. All chats and the notebook will be kept in trash."],
        ["完整聊天和记事本会保留在回收站，可以恢复。", "All chats and the notebook will be kept in trash and can be restored."],
        ["话题刚刚在别处改过，请检查后重新确认。", "This topic changed elsewhere. Review it and confirm again."],
        ["已有同名分组，请换一个名称。", "A group with that name already exists. Choose another name."],
        ["分组已到上限（50 个）。", "The group limit has been reached (50)."],
        ["话题已到上限，请先整理已有话题再恢复。", "The topic limit has been reached. Make room before restoring this topic."],
        ["回收站已满，请先彻底删除不需要的话题。", "Topic trash is full. Permanently delete topics you no longer need first."],
        ["这个话题还在忙或有未完成的任务，请先处理后再试。", "This topic is busy or has unfinished tasks. Resolve them first."],
        ["这个话题已开始彻底删除，不能恢复；可以继续完成删除。", "Permanent deletion has started. This topic cannot be restored; you can finish deleting it."],
        ["整理话题", "Organize topics"],
        ["搜索话题", "Search topics"],
        ["全部话题", "All topics"],
        ["筛选话题分组", "Filter topic groups"],
        ["没有匹配的话题", "No matching topics"],
        ["话题列表刚刚有变化，请检查后重新确认。", "The topic list changed. Review it and confirm again."],
        ["移动话题", "Move topics"],
        ["管理分组", "Manage groups"],
        ["新建分组", "Create group"],
        ["选择要管理的分组", "Select a group to manage"],
        ["分组名称", "Group name"],
        ["保存名称", "Save name"],
        ["分组只用来整理话题。每个伙伴独立管理，一个话题最多属于一个分组。", "Groups only organize topics within each Buddy. A topic can belong to one group."],
        ["最多 60 字。", "Up to 60 characters."],
        ["上移", "Move up"],
        ["下移", "Move down"],
        ["确认删除分组", "Confirm group deletion"],
        ["删除分组", "Delete group"],
        ["其中的话题会移到“未分组”，聊天记录不会删除。", "Its topics will become ungrouped. Their chat history will be kept."],
        ["删除分组会将其中所有话题移到“未分组”，包括已归档和回收站里的话题。", "Deleting a group ungroups all its topics, including archived topics and those in trash."],
        ["新建分组…", "Create a group…"],
        ["移动到分组", "Move to group"],
        ["新分组名称", "New group name"],
        ["移动", "Move"],
        ["已选择 {0} 个话题", "{0} topics selected"],
        ["请先选择话题并填写分组名称。", "Select topics and enter a group name first."],
        ["选择当前结果", "Select these results"],
        ["回收站不会自动清空，也不占正常话题额度。恢复后保持原来的分组和归档状态。", "Trash is never emptied automatically and does not count toward the topic limit. Restoring keeps the topic’s group and archive status."],
        ["删除尚未完成，不能恢复；请继续完成删除。", "Deletion is incomplete. This topic cannot be restored; finish deleting it."],
        ["保留 {0} 段聊天及话题记事本。", "Keeping {0} chat generations and the topic notebook."],
        ["继续彻底删除", "Finish deleting"],
        ["彻底删除", "Delete permanently"],
        ["输入话题名称确认删除", "Enter the topic name to confirm deletion"],
        ["确认彻底删除", "Confirm permanent deletion"],
        ["将永久删除整个话题、全部更早的聊天和记事本，无法恢复。伙伴记忆、技能和单独保存的文件或媒体仍在各自入口管理。", "This permanently deletes the entire topic, all earlier chats and its notebook. It cannot be undone. Manage Buddy memories, skills and separately saved files or media in their own sections."],
        ["话题已移到回收站", "Topic moved to trash"],
        ["回收站（{0}）", "Trash ({0})"],
        ["删除话题“{0}”", "Delete topic “{0}”"]
    );
    rows.push(
        ["这个话题还有等着稍后发送的消息。等它们发出或取消后再继续。", "This topic has messages waiting to be sent. Wait for them or cancel them first."],
        ["这个话题还在忙或有排队的消息，等它停下再继续。", "This topic is busy or has queued messages. Wait for it to become idle first."]

    );
    rows.push(
        ["清除搜索","Clear search"],
        ["整理","Organize"],
        ["话题整理方式","Topic organization"],
        ["你的分组","Your groups"],
        ["直接改名、调整顺序或删除，话题和聊天记录都会保留。","Rename, reorder or remove groups here. Topics and chat history are kept."],
        ["还没有分组","No groups yet"],
        ["先起个名字，再把相关话题放在一起。","Give a group a name, then bring related topics together."],
        ["{0} 个话题","Topics · {0}"],
        ["改名","Rename"],
        ["改名分组“{0}”","Rename group “{0}”"],
        ["{0}分组“{1}”","{0} group “{1}”"],
        ["删除分组“{0}”","Delete group “{0}”"],
        ["删除“{0}”分组？其中的话题会回到未分组，聊天不会删除。","Delete group “{0}”? Its topics will become ungrouped. Chats will be kept."],
        ["选择要移动的话题","Choose topics to move"],
        ["先选择话题，再在底部选择目标分组。","Select topics, then choose their destination below."],
        ["查看分组","View a group"],
        ["清除选择","Clear selection"],
        ["选择目标分组","Choose a destination"],
        ["请选择话题","Select topics"],
        ["取消选择当前结果","Deselect these results"],
        ["回收站暂时无法读取，请重试。","Trash could not be loaded. Please try again."],
        ["这里是应用内回收站，可以恢复话题。彻底删除才会移除全部聊天文件，无法恢复。","This is the app’s trash, where you can restore topics. Permanent deletion removes all chat files and cannot be undone."]
    );
    rows.push(
        ["会话图片与 Buddy 图片","Session and Buddy images"],
        ["删除后的图片会先检查共享引用。回收站中的会话和 Buddy 仍受保护；无引用图片先隔离保留 30 天，再由你确认永久清理。","Shared references are checked before cleanup. Sessions and Buddies in trash stay protected. Unreferenced images are quarantined for 30 days before you can confirm permanent cleanup."],
        ["查询图片清理结果","Check image cleanup result"],
        ["检查会话图片用量","Check session image storage"],
        ["请先退出各线程的运行实例，再检查并清理会话图片。","Quit the running instances in all threads before checking and cleaning up session images."],
        ["图片清理结果待核对","Image cleanup result needs checking"],
        ["图片占用：","Images: "],
        ["隔离区：","Quarantine: "],
        ["隔离无引用图片","Quarantine unreferenced images"],
        ["永久清理到期图片","Permanently delete expired images"],
        ["已删除会话","Deleted session"],
        ["放弃该会话的图片恢复保护","Release image recovery protection for this session"],
        ["当前没有可回收的图片。Buddy 回收站、归档和其他分支仍在使用的图片会保留。","No images can be reclaimed right now. Images used by Buddy trash, archives or other branches are kept."],
        ["放弃图片恢复保护","Release image recovery protection"],
        ["确认永久清理图片","Confirm permanent image cleanup"],
        ["确认隔离无引用图片","Confirm image quarantine"],
        ["这会放弃已删除会话的图片恢复保护，不会删除其他仍在使用这些图片的会话。","This releases image recovery protection for the deleted session. Other sessions using these images are kept."],
        ["这些图片已隔离至少 30 天。永久清理后，只有外部备份才能恢复图片。","These images have been quarantined for at least 30 days. After permanent cleanup, only an external backup can restore them."],
        ["这些图片没有找到保存引用。隔离期间仍可供恢复的会话读取；至少保留 30 天，不会立即释放磁盘空间。","No saved references were found for these images. Restored sessions can still read them during quarantine. They are kept for at least 30 days; disk space is not freed immediately."],
        ["我已检查系统回收站及外部会话备份，确认没有需要保留的额外图片引用，并已停止使用同一身份目录的外部 Pi 进程。","I checked system trash and external session backups for additional image references that need to be kept, and stopped external Pi processes using this identity directory."],
        ["确认执行图片清理","Confirm image cleanup"],
        ["图片清理操作已完成。隔离中的图片仍会保留，永久清理后才释放对应空间。","Image cleanup completed. Quarantined images are kept; their disk space is freed only after permanent cleanup."],
        ["图片清理操作已完成。","Image cleanup completed."],
        ["图片清理结果仍不确定，相关图片已保留，请联系管理员核对。","The image cleanup result is still uncertain. Related images are preserved; ask an administrator to check."]
    );
    rows.push(
        ["图片恢复保护已保留，其他会话共享的图片不会删除。","Image recovery protection is kept. Images shared by other sessions are preserved."],
        ["图片已登记待核对，可在附件管理中检查并回收无引用图片。","Images are registered for reference checks. You can review and reclaim unreferenced images in attachment management."],
        ["话题已删除，图片已登记待核对；其他会话仍使用的图片会保留，可在附件管理中检查。","The topic was deleted and its images were registered for reference checks. Images used by other sessions are preserved. Review them in attachment management."],
        ["会话已移除，图片删除记录待核对；相关图片继续保留","The session was removed, but its image deletion record needs checking. Related images are preserved."],
        ["话题已删除，图片删除记录待核对；相关图片继续保留","The topic was deleted, but its image deletion record needs checking. Related images are preserved."]
    );
    rows.push(
        ["临时侧聊 · 刷新后不保留", "Temporary chat · cleared on refresh"],
        ["添加附件（随侧聊结束释放）", "Add attachments (released when side chat ends)"],
        ["闲置 12 小时后结束运行。记录和上传附件仅留在当前侧聊，结束、刷新或关页后自动释放。", "Ends after 12 hours of inactivity. Messages and uploaded attachments stay only in this side chat and are automatically released when it ends, refreshes, or closes."],
        ["临时附件 · 待随消息发送", "Temporary attachment · ready to send"],
        ["临时附件 · 随侧聊结束释放", "Temporary attachment · released when side chat ends"],
        ["临时附件 · 已随侧聊释放", "Temporary attachment · released with side chat"],
        ["临时文本附件", "Temporary text attachment"],
        ["正在上传临时附件…", "Uploading temporary attachment…"],
        ["已确认临时附件上传成功", "Temporary attachment upload confirmed"],
        ["请等待当前侧聊操作完成后再添加附件", "Wait for the current side-chat action to finish before adding attachments"],
        ["当前无工具侧聊仅支持图片与文本文件", "Tool-free side chat supports only images and text files"],
        ["侧聊状态已变化，附件未加入当前草稿", "Side chat changed; attachment was not added to the draft"],
        ["当前侧聊未启用文件上传", "File uploads are not enabled for this side chat"],
        ["当前任务", "Current task"],
        ["尚未提供分步计划，当前状态会随主任务更新。", "No step-by-step plan has been provided. Status follows the main task."],
        ["和 {0} 侧聊", "Side chat with {0}"],
        ["正在等待回复…", "Waiting for a reply…"],
        ["未发送，草稿已保留", "Not sent · draft kept"],
        ["发送结果待核对", "Delivery needs checking"],
        ["助手身份详情", "Assistant identity details"],
    );
    rows.push(
        ["周期", "Recurring"],
        ["单次", "One-off"],
        ["周期任务", "Recurring task"],
        ["单次任务", "One-off task"],
        ["周期 · {0}", "Recurring · {0}"],
        ["单次 · {0}", "One-off · {0}"],
        ["已结束的单次任务（{0}）", "Finished one-off tasks ({0})"],
        ["已结束单次任务不再自动执行，保留记录供核对或重新安排。", "Finished one-off tasks no longer run automatically; kept for review or rescheduling."],
        ["单次已完成", "Finished (once)"],
        ["单次已结束", "Ended (once)"],
        ["执行于 {0}", "Ran {0}"],
        ["计划于 {0}", "Scheduled {0}"],
        ["重新安排", "Reschedule"],
        ["常用项目", "Pinned projects"],
        ["输入或选择项目路径…", "Type or choose a project path…"],
        ["浏览服务器目录", "Browse server folders"],
        ["使用此目录", "Use this folder"],
        ["没有可显示的子目录，可直接选择当前位置。", "No subfolders to show. You can use the current location directly."],
        ["搜索线程标题、首条消息或身份…", "Search thread title, first message or profile…"],
        ["搜索或选择目标线程…", "Search or choose a target thread…"],
        ["正在读取线程列表…", "Loading threads…"],
        ["此目录下还没有可用线程", "No eligible threads in this folder yet"],
        ["没有匹配的线程", "No matching threads"],
        ["在此目录新建线程", "New thread in this folder"],
        ["仅当前身份", "Current profile"],
        ["每周", "Weekly"],
        ["星期", "Weekday"],
        ["周一", "Mon"],
        ["周二", "Tue"],
        ["周三", "Wed"],
        ["周四", "Thu"],
        ["周五", "Fri"],
        ["周六", "Sat"],
        ["周日", "Sun"],
        ["每 4 小时", "Every 4 hours"],
        ["每天 {0}", "Daily {0}"],
        ["工作日 {0}", "Weekdays {0}"],
        ["每周{0} {1}", "Every {0} {1}"],
        ["常用时区", "Common time zones"],
        ["当前设备时区", "Device time zone"],
        ["所选单次执行时间已过，请选择未来的日期与时间。", "The chosen one-time date is in the past. Pick a future date and time."],
        ["没有符合筛选条件的定时任务。", "No scheduled tasks match this filter."],
        ["已选项目", "Selected project"],
        ["搜索项目名称或路径…", "Search project name or path…"],
        ["还没有项目记录，可直接输入绝对路径或浏览服务器目录。", "No saved projects yet. Type an absolute path or browse server folders."]
    );
    rows.push(
        ['选择任务，查看安排与结果', 'Select a task to view its schedule and results'],
        ['在列表中选择任务，或到历史任务查看已结束的单次安排。', 'Select a task from the list, or review finished one-time tasks in Past tasks.'],
        ['重复任务', 'Recurring tasks'],
        ['单次安排', 'One-time tasks'],
        ['计划中', 'Scheduled'],
        ['任务视图', 'Task views'],
        ['历史任务', 'Past tasks'],
        ['正在进行', 'In progress'],
        ['上次', 'Last run'],
        ['搜索包含当前任务与历史任务。', 'Search includes current and past tasks.'],
        ['已结束的单次安排保留在这里，包括失败记录。', 'Finished one-time tasks stay here, including failed runs.'],
        ['重复任务与待执行的单次安排。', 'Recurring tasks and upcoming one-time tasks.'],
        ['没有匹配的任务，试试其他关键词。', 'No matching tasks. Try other keywords.'],
        ['还没有已结束的单次任务。', 'No finished one-time tasks yet.'],
        ['暂无当前任务。创建新安排，或到历史任务查看以往结果。', 'No current tasks. Create a schedule or review past tasks.'],
        ['这次单次安排已结束，记录与线程会保留。重新安排需选择新的时间。', 'This one-time task has ended. Its history and thread are kept. Choose a new time to reschedule.'],
        ['本次运行结束或核对后可操作。', 'Available after this run finishes or is reviewed.'],
        ['执行时间预览', 'Scheduled time preview'],
        ['保存与通知', 'Activation and notifications'],
        ['保存为暂停，稍后可启用。', 'Saved as paused. You can enable it later.'],
        ['请选择一个可用的目标线程。', 'Choose an available target thread.'],
        ['正在读取线程…', 'Loading threads…'],
        ['线程读取失败，请重试。', 'Threads could not be loaded. Try again.'],
        ['{0} 个线程，可按名称、身份或 ID 搜索。', '{0} threads. Search by name, profile or ID.'],
        ['此目录没有可用线程，请更换目录或在工作台新建线程。', 'No available threads here. Choose another folder or create a thread in the workspace.'],
        ['选择目标线程', 'Choose target thread'],
        ['搜索名称、身份或线程 ID，选择后回到任务。', 'Search by name, profile or thread ID, then select to return to the task.'],
        ['搜索线程', 'Search threads'],
        ['{0} 个匹配线程', '{0} matching threads'],
        ['没有匹配的线程，试试其他关键词。', 'No matching threads. Try other keywords.'],
        ['选择工作目录', 'Choose working directory'],
        ['选择现有项目，或浏览服务器上的目录。', 'Choose an existing project or browse folders on the server.'],
        ['现有项目', 'Existing projects'],
        ['正在读取项目…', 'Loading projects…'],
        ['搜索项目名称或路径', 'Search project name or path'],
        ['没有匹配的项目，可切换到浏览目录。', 'No matching projects. Try browsing folders.'],
        ['目录路径', 'Folder path'],
        ['筛选子目录', 'Filter subfolders'],
        ['没有可显示的子目录，可选择当前目录。', 'No subfolders to show. You can use the current folder.'],
        ['选择工作位置', 'Choose where to work'],
        ['不选项目，直接开始', 'Start without a project'],
        ['创建独立会话，自动保存对话和工作文件', 'Start an independent chat with saved conversations and work files'],
        ['常用位置', 'Quick access'],
        ['文件夹路径', 'Folder path'],
        ['选择', 'Select'],
        ['浏览文件夹后，点击此处开始工作', 'Browse to a folder, then start working here'],
        ['在此文件夹开始', 'Start in this folder'],
        ['独立会话', 'Independent chats'],
        ['新建独立会话', 'New independent chat'],
        ['直接开始', 'Start a chat'],
        ['打开项目文件夹', 'Open project folder'],
        ['直接开始一项任务，也可以打开文件夹，在已有项目中工作。', 'Start a task right away, or open a folder to work on an existing project.'],
        ['无需先选文件夹。每个独立会话都有自己的工作目录，文件和对话会持续保存。', 'No folder needed. Each independent chat has its own working folder, with files and conversation history kept.'],
        ['独立会话已创建，请从会话列表打开', 'Independent chat created. Open it from the chat list.'],
        ['尚未配置模型', 'Set up a model'],
        ['配置供应商与模型', 'Set up a provider and model'],
        ['重新连接模型', 'Reconnect your model'],
        ['选择聊天模型', 'Choose a chat model'],
        ['连接你的第一个模型', 'Connect your first model'],
        ['请选择本会话使用的模型。选择后即可发送，输入框中的草稿会保留。', 'Choose a model for this chat, then send your message. Your draft is kept.'],
        ['还没有可用的聊天模型。添加供应商并登录或填写 API Key，完成后会自动更新这里的模型列表。', 'No chat models are available yet. Add a provider and sign in or enter an API key. The model list updates when you finish.'],
        ['桌面', 'Desktop'],
        ['文稿', 'Documents'],
        ['没有可用的工作目录，请先配置项目范围', 'No working directory is available. Configure the project roots first.'],
        ['独立会话目录不可用，请检查目录位置', 'The independent chat directory is unavailable. Check its location.'],
        ['独立会话不能同时指定项目目录', 'An independent chat cannot also specify a project folder.'],
        ['整理资料', 'Organize material'],
        ['提炼要点、总结或对比', 'Extract key points, summarize or compare'],
        ['请帮我整理这些资料：（粘贴内容或添加附件）\n请先提炼要点，再给出清晰的总结。', 'Help me organize this material: (paste content or add attachments)\nExtract the key points, then provide a clear summary.']
    );
    rows.push(
        ['新任务', 'New task'],
        ['打开文件夹', 'Open folder'],
        ['独立工作文件夹', 'Task working folder'],
        ['上一级', 'Up one level'],
        ['位置', 'Locations'],
        ['用系统窗口选择文件夹', 'Choose a folder in the system dialog'],
        ['选择窗口会出现在运行 OhMyBuddy 的电脑上。', 'The dialog opens on the computer running OhMyBuddy.'],
        ['输入或粘贴文件夹路径', 'Type or paste a folder path'],
        ['筛选当前文件夹', 'Filter folders here'],
        ['选择要使用的项目文件夹', 'Choose a folder for your project'],
        ['点击文件夹进入，点击路径中的任意一级返回。', 'Open a folder to enter it. Click any part of the path to go back.'],
        ['浏览运行 OhMyBuddy 的电脑上的文件夹；点击路径可返回。', 'Browse folders on the computer running OhMyBuddy. Click the path to go back.'],
        ['没有匹配的文件夹', 'No matching folders'],
        ['文件夹较多，请输入名称筛选。', 'There are more folders. Type a name to filter them.'],
        ['会话保存在任务专区，安装范围仍由上方选项决定。', 'The chat is saved under Tasks. The options above determine the installation scope.'],
        ['不需要选择项目，直接创建任务。', 'Create a task without choosing a project.'],
        ['{0} 个任务 · {1} 个项目', '{0} tasks · {1} projects'],
        ['还没有项目文件夹', 'No project folders yet'],
        ['系统选择窗口返回的数据过大', 'The system dialog returned too much data'],
        ['系统选择窗口已超时，请重新打开', 'The system dialog timed out. Open it again.'],
        ['系统选择窗口未能打开，请在下方浏览文件夹', 'The system dialog could not open. Browse the folders below.'],
        ['所选文件夹路径包含不支持的字符', 'The selected folder path contains unsupported characters'],
        ['系统选择窗口已打开，请先完成当前选择', 'A system dialog is already open. Finish that selection first.'],
        ['当前电脑没有可用的系统文件夹选择器', 'No system folder dialog is available on this computer'],
        ['系统选择器只供本机访问使用，请在下方浏览服务器文件夹', 'The system dialog is available for local access. Browse server folders below.']
    );
    rows.push(
        ['展开{0}', 'Expand {0}'],
        ['折叠{0}', 'Collapse {0}'],
        ['再显示 {0} 个任务', 'Show {0} more tasks'],
        ['已显示 {0} / {1}', '{0} of {1} shown'],
        ['选择项目，当前：{0}', 'Choose project, current: {0}'],
        ['使用此项目', 'Use this project'],
        ['会话已开始，不能再从输入框更换项目', 'This conversation has started. Its project can no longer be changed from the composer.'],
        ['{0}。请先核对项目与会话列表，原请求不会自动重试。', '{0}. Check the project and conversation lists first. The original request will not be retried automatically.']
    );
    rows.push(
        ['费用（USD）', 'Cost (USD)'],
        ['费用 USD', 'Cost USD'],
        ['其中实报 USD', 'Provider-reported USD'],
        ['供应商实报 {0}（{1} 条）；其余 {2} 为目录价或档位估算。', 'Provider-reported: {0} ({1} records); the remaining {2} is estimated from catalog prices or service tiers.'],
        ['更新说明', 'Release notes'],
        ['正在读取已安装包的更新说明…', 'Reading release notes from the installed package…'],
        ['包作者关闭了更新说明。', 'The package author disabled release notes.'],
        ['此安装包没有提供更新说明。', 'This installed package does not include release notes.'],
        ['无法读取更新说明，请刷新列表后重试。', 'Could not read release notes. Refresh the list and try again.'],
        ['已更新 {0} → {1}；可从包菜单查看更新说明，空闲时重新加载资源。', 'Updated {0} → {1}. Read release notes from the package menu, then reload resources when idle.']
    );
    // Custom chat providers: one-step setup and model discovery.
    rows.push(
        ["对话模型", "Chat models"],
        ["语音合成", "Speech synthesis"],
        ["语音识别", "Speech recognition"],
        ["其他", "Other"],
        ["图像生成", "Image generation"],
        ["视频生成", "Video generation"],
        ["向量", "Embedding"],
        ["重排序", "Reranking"],
        ["内容审核", "Moderation"],
        ["实时音频", "Realtime audio"],
        ["服务商提供", "From the provider"],
        ["参考内置目录", "From the built-in catalog"],
        ["默认值，请核对", "Default values; please check"],
        ["已手动修改", "Edited manually"],
        ["服务商拒绝了这个 API Key（HTTP {0}）。请检查 Key 是否正确。", "The provider rejected this API key (HTTP {0}). Check that the key is correct."],
        ["这个地址没有提供模型列表（HTTP {0}）。请核对 API 地址和接口协议，或手动输入模型 ID。", "This address does not provide a model list (HTTP {0}). Check the API address and protocol, or enter model IDs manually."],
        ["服务商返回了重定向（HTTP {0}），为保护 Key 未继续请求。请填写最终的 API 地址。", "The provider returned a redirect (HTTP {0}). To protect the key, it was not followed. Enter the final API address."],
        ["获取模型列表超时。请检查网络或代理设置，或手动输入模型 ID。", "Fetching the model list timed out. Check network or proxy settings, or enter model IDs manually."],
        ["无法连接到服务商。请检查 API 地址和网络代理设置。", "Could not connect to the provider. Check the API address and network proxy settings."],
        ["模型列表过大，无法读取。请手动输入模型 ID。", "The model list is too large to read. Enter model IDs manually."],
        ["服务商返回的不是可识别的模型列表。请手动输入模型 ID。", "The provider did not return a recognizable model list. Enter model IDs manually."],
        ["服务商返回错误（HTTP {0}）。请稍后重试，或手动输入模型 ID。", "The provider returned an error (HTTP {0}). Try again later, or enter model IDs manually."],
        ["获取模型列表失败。请手动输入模型 ID。", "Could not fetch the model list. Enter model IDs manually."],
        ["服务商说明：{0}", "Provider message: {0}"],
        ["上下文 {0}", "Context {0}"],
        ["最大输出 {0}", "Max output {0}"],
        ["图片输入", "Image input"],
        ["推理", "Reasoning"],
        ["选择要添加的模型", "Choose models to add"],
        ["从 {0} 获取到 {1} 个模型。默认都不勾选，只添加你需要的。", "Found {1} models at {0}. None are selected by default; add only the ones you need."],
        ["列表过长，只显示前 {0} 个。", "The list is long; only the first {0} are shown."],
        ["搜索模型 ID 或名称", "Search model ID or name"],
        ["模型类型", "Model type"],
        ["类型依据服务商返回的信息、内置目录或模型名称判断，可能不准确；分错时可改为对话模型。", "Types are inferred from provider data, the built-in catalog or model names and may be wrong. Move a misclassified model to chat if needed."],
        ["取消全选当前结果", "Deselect current results"],
        ["全选当前结果（{0}）", "Select current results ({0})"],
        ["已选 {0} 个", "{0} selected"],
        ["添加所选（{0}）", "Add selected ({0})"],
        ["已添加", "Added"],
        ["改为对话模型", "Use as chat model"],
        ["把 {0} 改为对话模型", "Use {0} as a chat model"],
        ["勾选要加入聊天模型列表的模型。已添加的模型不会重复添加。", "Check the models to add to the chat model list. Models already added are not duplicated."],
        ["决策、向量、重排序、内容审核和实时音频模型不会加入聊天模型列表。", "Decision, embedding, reranking, moderation and realtime audio models are excluded from the chat list."],
        ["请在“服务商与模型 → 媒体模型”中添加图像、视频和语音模型。", "Add image, video and speech models under Providers and models → Media models."],
        ["没有匹配的模型。", "No matching models."],
        ["这一类没有模型。", "No models in this category."],
        ["获取可用模型", "Fetch available models"],
        ["从列表选择", "Choose from list"],
        ["手动输入模型 ID", "Enter a model ID manually"],
        ["添加", "Add"],
        ["默认使用模型 ID", "Defaults to the model ID"],
        ["上下文窗口", "Context window"],
        ["支持推理", "Supports reasoning"],
        ["移除 {0}", "Remove {0}"],
        ["模型 ID 不能包含空格或控制字符，且不超过 500 个字符。", "Model IDs cannot contain spaces or control characters and must be at most 500 characters."],
        ["“{0}”已在此服务商中。", "“{0}” is already in this provider."],
        ["已选择 {0} 个模型。展开模型可核对上下文和能力。", "{0} models selected. Expand a model to check its context and capabilities.", "{0} model selected. Expand it to check its context and capabilities."],
        ["获取中", "Fetching"],
        ["正在获取模型列表…", "Fetching the model list…"],
        ["服务商没有返回任何模型。请手动输入模型 ID。", "The provider returned no models. Enter model IDs manually."],
        ["已获取 {0} 个模型。", "Found {0} models.", "Found {0} model."],
        ["添加自定义服务商", "Add custom provider"],
        ["连接中转站、自部署服务，或兼容 OpenAI / Anthropic / Gemini 协议的接口。Key 由 Pi 保存，不会回显。", "Connect a relay, a self-hosted service, or any API compatible with OpenAI, Anthropic or Gemini. Pi stores the key and never displays it again."],
        ["例如：我的中转站", "For example: My relay"],
        ["API 地址", "API address"],
        ["填写服务商文档中的 Base URL，OpenAI 兼容接口通常以 /v1 结尾。", "Enter the base URL from the provider's documentation. OpenAI-compatible APIs usually end with /v1."],
        ["接口协议", "API protocol"],
        ["无需认证的本地服务可留空", "Leave empty for local services without authentication"],
        ["还没有添加模型。填好地址和 Key 后点击“获取可用模型”，或在下方手动输入模型 ID。", "No models added yet. After entering the address and key, click Fetch available models, or enter a model ID below."],
        ["服务商 ID", "Provider ID"],
        ["留空时按名称自动生成", "Generated from the name when empty"],
        ["在配置文件和模型名称中标识此服务商，只能用字母、数字、点、下划线和连字符，创建后不能修改。", "Identifies this provider in configuration and model names. Use letters, numbers, dots, underscores and hyphens. It cannot be changed later."],
        ["额外添加 Authorization: Bearer 请求头", "Also send an Authorization: Bearer header"],
        ["仅在服务商文档要求时开启。", "Turn this on only if the provider's documentation requires it."],
        ["创建服务商", "Create provider"],
        ["请至少添加一个模型：点击“获取可用模型”，或手动输入模型 ID。", "Add at least one model: click Fetch available models, or enter a model ID manually."],
        ["创建中", "Creating"],
        ["服务商和模型已保存，但 API Key 保存失败：{0}。请在服务商列表中重新配置 API Key。", "The provider and models were saved, but the API key could not be saved: {0}. Configure the API key again in the provider list."],
        ["已添加服务商“{0}”和 {1} 个模型，新会话可以直接选择。", "Added provider “{0}” with {1} models. New conversations can use them."],
        ["已添加服务商“{0}”和 {1} 个模型。未填写 API Key；如需认证，请在服务商列表中配置。", "Added provider “{0}” with {1} models. No API key was entered; configure one in the provider list if authentication is required."],
        ["{0}。请刷新服务商列表核对是否已创建；不会自动重试。", "{0}. Refresh the provider list to check whether it was created. The request will not be retried automatically."],
        ["为“{0}”添加模型", "Add models to “{0}”"],
        ["从服务商获取可用模型后勾选，或手动输入模型 ID。获取列表使用此服务商已保存的 API Key。", "Fetch the provider's available models and check the ones you want, or enter a model ID manually. Fetching uses this provider's saved API key."],
        ["还没有选择模型。点击“获取可用模型”，或在下方手动输入模型 ID。", "No models selected yet. Click Fetch available models, or enter a model ID below."],
        ["使用详细表单添加单个模型", "Add a single model with the detailed form"],
        ["请至少选择一个模型：点击“获取可用模型”，或手动输入模型 ID。", "Select at least one model: click Fetch available models, or enter a model ID manually."],
        ["已为“{0}”添加 {1} 个模型，新会话可以直接选择。", "Added {1} models to “{0}”. New conversations can use them."],
        ["{0}。请刷新服务商列表核对是否已保存；不会自动重试。", "{0}. Refresh the provider list to check whether it was saved. The request will not be retried automatically."],
        ["正在读取服务商", "Loading providers"],
        ["服务商配置", "Provider configuration"],
        ["编辑服务商", "Edit provider"],
        ["全部服务商", "All providers"],
        ["{0} 个服务商 · {1} 个模型", "{0} providers · {1} models"],
        ["移除 Pi credential store 中这个服务商的凭据？环境变量或 models.json 中的配置不会被删除。", "Remove this provider's credentials from the Pi credential store? Environment variables and models.json configuration will be kept."],
        ["已移除存储凭据；服务商仍由 {0} 配置", "Stored credentials removed; the provider is still configured through {0}"],
        ["保存服务商", "Save provider"],
        ["服务商设置已保存；新会话或重新加载后生效。", "Provider settings saved. They apply to new conversations or after reloading."],
        ["删除自定义服务商“{0}”及其全部模型配置？", "Delete custom provider “{0}” and all of its model configuration?"],
        ["自定义服务商已删除", "Custom provider deleted"],
        ["请核对 models.json 中的生图 API。使用 /images 的模型保留 openrouter-images，使用 /chat/completions 的模型填写 openrouter-chat-images。", "Check the image API in models.json. Keep openrouter-images for /images and use openrouter-chat-images for /chat/completions."],
        ["请先添加自定义服务商", "Add a custom provider first"],
        ["服务商", "Provider"],
        ["目录已刷新，{0} 个服务商失败", "Catalog refreshed; {0} providers failed", "Catalog refreshed; {0} provider failed"],
        ["展开服务商，登录 Pi 内置服务商，或添加中转站等自定义服务商，并管理其模型。测试会发送少量付费请求。", "Expand a provider to sign in to a Pi built-in provider, or add a custom provider such as a relay, and manage its models. Tests send small billable requests."],
        ["搜索服务商", "Search providers"],
        ["刷新服务商", "Refresh providers"],
        ["搜索模型或服务商", "Search models or providers"],
        ["服务商 ID 已被使用，请换一个", "This provider ID is already in use. Choose another one."],
        ["无法读取此服务商已保存的 API Key，请重新配置 Key", "Could not read this provider's saved API key. Configure the key again."],
        ["请填写服务商名称", "Enter a provider name"],
        ["服务商名称不能超过 200 个字符", "The provider name must be at most 200 characters"],
        ["请至少添加一个模型", "Add at least one model"],
        ["一次最多添加 200 个模型", "You can add at most 200 models at once"],
        ["模型条目无效", "Invalid model entry"],
        ["模型 ID 重复", "Duplicate model ID"],
        ["API Key 过长", "The API key is too long"]
    );
    // “服务商” replaces “供应商” in the interface; the original rows still translate saved text.
    rows.push(
        ["请先在服务商与模型设置中完成接入；草稿已保留", "Connect a provider in Providers and models first. Your draft is kept."],
        ["尚无可用模型。请先完成服务商设置；旧后端需在空闲时退出并重开线程后读取新配置。", "No models available. Configure a provider first. On an older backend, exit and reopen the thread when idle to load new configuration."],
        ["当前没有可用的聊天模型。请先在“服务商与模型”中登录并检查模型配置，再返回选择。", "No chat models are available. Sign in under Providers and models, check the configuration, then return to select one."],
        ["当前模型的认证不可用。请重新登录服务商，或选择其他已接入模型。", "The current model's authentication is unavailable. Sign in again or choose another connected model."],
        ["按服务商", "By provider"],
        ["服务商参数值", "Provider parameter value"],
        ["仅按实际服务能力修改。禁用的等级将从 Pi 选择器隐藏；映射值会传给服务商。保存能力后重新打开窗口选择默认值。", "Change only to match actual service capabilities. Disabled levels are hidden from Pi's picker; mapped values go to the provider. Reopen after saving capabilities to choose the default."],
        ["此服务商暂无匹配模型。完成连接后可点击“刷新目录”。", "No matching models for this provider yet. Click Refresh catalog after connecting."],
        ["没有匹配的服务商或模型；可以关闭“仅可用 / 仅已配置”筛选。", "No matching providers or models. Try turning off Available only / Configured only."],
        ["服务商与模型设置", "Providers and models settings"],
        ["服务商与模型", "Providers and models"],
        ["展开服务商，连接 Pi 内置服务或自定义服务，并管理其模型。测试会发送少量付费请求。", "Expand a provider to connect a Pi built-in or custom service and manage its models. Tests send small billable requests."],
        ["配置模块 Agent、回复朗读和系统通知；聊天默认模型和思考等级在服务商的模型列表中设置。", "Configure the feature Agent, read aloud and notifications. Set chat defaults and thinking levels in each provider's model list."],
        ["请先完成或取消当前服务商登录", "Finish or cancel the current provider login first"],
        ["凭据已保存，但模型状态同步失败。请刷新服务商状态，不要重复登录。", "Credentials saved, but model state synchronization failed. Refresh provider status; do not log in again."],
        ["Pi 登录未完成。请检查授权页面及服务商配置；核对凭据状态后可重新发起。", "Pi login did not finish. Check the authorization page and provider configuration. Check credential status before starting again."],
        ["当前会话没有可用的模型认证。请在“服务商与模型”中登录，再为本会话选择已接入的模型", "This session has no usable model authentication. Sign in under Providers and models, then select a connected model for this session."],
        ["服务商或配置正在处理，请完成后再刷新模型", "A provider or configuration operation is in progress. Finish it before refreshing models."],
        ["此处为 Pi 当前提示快照。扩展可逐轮修改提示，服务商请求改写不包含在此视图中。", "This is Pi's current prompt snapshot. Extensions can change prompts for each turn. Provider payload rewrites are not included."],
        ["标题模型需要同时指定服务商和模型", "Specify both a provider and a model for title generation"],
        ["自动验证只覆盖启动、SDK、RPC 和会话格式，第三方扩展与真实服务商仍需更新后核对。旧依赖目录会保留。", "Automatic checks cover startup, SDK, RPC and session format. Verify third-party extensions and actual providers after updating. The old dependency directory is retained."],
        ["{0} · 服务商", "{0} · provider"],
        ["此处显示本层保存值。恢复继承会移除本层覆盖；角色定义、服务商覆盖和单次运行参数仍可能优先。", "These are saved values for this scope. Restore inheritance removes the local override. Role definitions, provider overrides and per-run parameters may still take precedence."],
        ["自动选择表示不覆盖本层配置，沿用插件的默认规则；角色定义、服务商设置或单次任务可能优先。", "Automatic removes the override for this scope and uses the plugin’s defaults. Role definitions, provider settings or per-task choices may take precedence."],
        ["搜索模型名称、ID 或服务商", "Search model name, ID or provider"],
        ["筛选服务商", "Filter by provider"],
        ["没有匹配的模型，试试其他关键词或服务商。", "No matching models. Try another search or provider."],
        ["搜索模型或服务商…", "Search models or providers…"],
        ["没有匹配的模型，请尝试其他名称或服务商。", "No matching models. Try another name or provider."],
        ["每次运行最多预留 {0} tokens；费用仅按服务商回报显示，未知费用不代表免费。", "Up to {0} tokens reserved per run. Cost is shown only when reported by the provider; unknown does not mean free."],
        ["服务商报告费用：${0}", "Provider-reported cost: ${0}"],
        ["累计 Token 包含重复输入与缓存。费用限额按模型价格估算，不能保证服务商扣款绝不超额。", "Total tokens include repeated input and cache reads. Spending limits use estimated model prices and cannot guarantee a provider billing cap."],
        ["检查服务商与工具连接，必要时调整停滞时长。", "Check provider and tool connections, and adjust the inactivity timeout if needed."],
        ["跟随服务商", "Follow provider"],
        ["没有可用的转录模型，请先配置 MiMo 或 OpenAI 兼容语音服务商。", "No transcription model is available. Configure a MiMo or OpenAI compatible speech provider first."],
        ["无法读取语音模型，请检查服务商与认证配置", "Could not read speech models. Check provider and authentication settings"],
        ["服务商报告的实际用量：暂无报告", "Provider-reported usage: no report yet"],
        ["服务商报告的实际用量：约 {0} tokens（今天）", "Provider-reported usage: about {0} tokens today"],
        ["每次运行开始前最多预留 6,000 tokens（整理合并另加读取字数），防止意外超支；实际消耗通常更少，以服务商报告为准。剩余额度不足一次预留时，当天暂停。", "Each run reserves up to 6,000 tokens before it starts (consolidation adds its read size) to prevent unexpected overspending. Actual use is usually lower; the provider’s report is authoritative. When less than one reservation remains, learning pauses for the day."],
        ["{0} 用的模型现在登录失效了。请在“服务商与模型”里重新登录。", "The model {0} uses is signed out. Sign in again under Providers and models."],
        ["配置服务商与模型", "Set up a provider and model"],
        ["还没有可用的聊天模型。添加服务商并登录或填写 API Key，完成后会自动更新这里的模型列表。", "No chat models are available yet. Add a provider and sign in or enter an API key. The model list updates when you finish."],
        ["服务商实报 {0}（{1} 条）；其余 {2} 为目录价或档位估算。", "Provider-reported: {0} ({1} records); the remaining {2} is estimated from catalog prices or service tiers."]
    );
    rows.push(
        ['粘贴其他表情', 'Paste another emoji'],
        ['自定义图标', 'Custom icon'],
        ['给话题起个名字', 'Name this topic'],
        ['{0} 在这里只聊这件事，记事本单独记。', '{0} sticks to this subject here and keeps a separate notebook.'],
        ['比如：讨论需求、实现思路和待解决的问题', 'For example: requirements, approach and open questions'],
        ['伙伴据此把握聊天重点，可以随时修改。', 'Your Buddy uses this to stay on track. You can change it anytime.'],
        ['话题指令', 'Topic instructions'],
        ['可选', 'Optional'],
        ['这个话题里一直遵守的做法，比如回答格式、资料来源。', 'Standing rules for this topic, such as answer format or sources.'],
        ['整个话题连同更早的聊天和记事本会进入回收站，可以恢复。', 'The whole topic, its earlier chats and notebook go to the trash and can be restored.'],
        ['归档会收起话题并保留记录；移到回收站可在整理话题里恢复。', 'Archiving tucks the topic away and keeps its history. Trashed topics can be restored from Organize topics.'],
        ['更换图标（当前 {0}）', 'Change icon (now {0})'],
        ['添加图标', 'Add icon'],
        ['归档后话题从列表收起，记录都保留，可以在“已归档”里恢复。', 'Archiving hides the topic from the list and keeps its history. Restore it from Archived.']
    );
    rows.push(
        ["分组只用来整理话题列表，不改变聊天方式。", "Groups only organize the topic list. They don't change how chats work."],
        ["勾选话题后，在这里选择要移到的分组。", "Select topics, then choose a group for them here."],
        ["回收站里的话题可以恢复；彻底删除后无法找回。", "Topics in the trash can be restored. Permanent deletion cannot be undone."],
        ["移到回收站的话题会出现在这里。", "Topics you move to the trash appear here."],
        ["{0} 段聊天", "{0} chat sessions", "{0} chat session"]
    );
    rows.push(
        ["草稿线程已变化，请重新预约", "The draft's thread changed. Schedule it again."],
        ["会话不属于当前项目，请重新选择", "This thread is not in the current project. Choose it again."],
        ["未确认", "Unconfirmed"],
        ["图片暂时无法读取", "The image can't be loaded right now"],
        ["选择目录", "Choose folder"],
        ["已发送", "Sent"],
        ["已结束", "Ended"],
        ["一次最多添加 8 个原件附件", "You can add up to 8 original-file attachments at a time"]
    );
    rows.push(
        ["和工作台 Agent 一样完全放手，直接执行不拦截", "Unrestricted like the workspace Agent; runs directly without tool-layer gates"],
        ["读写任意文件", "Read and write any file"],
        ["运行任何命令和脚本", "Run any command and script"],
        ["安装依赖与管理服务", "Install dependencies and manage services"],
        ["建议新建话题", "Propose a new topic"],
        ["现在的做事方式是“放手”：和工作台 Agent 一样完全放手，直接执行不设工具层拦截。", "My way of working is now “Hands-off”: unrestricted like the workspace Agent, running directly without tool-layer approval cards."],
        ["现在的做事方式是“稳妥”：几乎所有事我直接办好，只有少数危险操作会先问你。", "My way of working is now “Careful”: I get almost everything done directly and ask you first only about a few dangerous actions."],
        ["“放手”与工作台 Agent 一样不做工具层拦截；“稳妥”只认得上面列出的常见高风险操作，藏在复杂脚本里的不一定认得出。", "“Hands-off” applies no tool-layer gate, just like the workspace Agent; “Careful” recognizes only the common high-risk actions listed above, so ones hidden in complex scripts may not be caught."],
        ["“稳妥”和“每次都问”下不会列出全部环境变量。", "It never lists all environment variables in “Careful” or “Ask every time” mode."]
    );
    rows.push(
        ["伙伴身份", "Buddy identities"],
        ["伙伴身份详情", "Buddy identity details"],
        ["刷新伙伴身份", "Refresh Buddy identities"],
        ["尚无伙伴身份。", "No Buddy identities yet."],
        ["此服务暂不支持伙伴身份，未保存草稿仍保留。", "Buddy identities are unavailable on this server. Your unsaved draft is kept."],
        ["让伙伴更懂你的工作方式", "Make your Buddy feel familiar"],
        ["这个伙伴擅长什么，与你如何协作？", "What does this Buddy do, and how do you work together?"],
        ["让伙伴读取并积累 USER / MEMORY 里的内容", "Let the Buddy read and build on USER / MEMORY"],
        ["开启后，伙伴每轮对话前会读取此身份的 USER.md 与 MEMORY.md，并可以把新的事实写进去。关闭后已有内容保留，USER 仍可手动编辑。", "When enabled, the Buddy reads this identity’s USER.md and MEMORY.md before each turn and can add new facts. Turning it off preserves existing content. You can still edit USER manually."],
        ["让伙伴使用此身份积累的技能", "Let the Buddy use skills this identity has learned"],
        ["描述伙伴的角色、语气和协作原则，支持 Markdown。", "Describe the Buddy’s role, tone, and working principles. Markdown is supported."],
        ["让伙伴按你的方式协作。", "Shape how your Buddy works with you."],
        ["伙伴跨对话记住的信息", "What the Buddy remembers across conversations"],
        ["伙伴跨对话记住的信息。关于你的内容保存在 USER.md，其他长期信息保存在 MEMORY.md。", "Information your Buddy remembers across conversations. Your preferences live in USER.md; other lasting information lives in MEMORY.md."],
        ["长期记忆未启用：伙伴不会读取或写入这些内容。", "Long-term memory is off: the Buddy will not read or write this content."],
        ["已学习技能未启用：伙伴暂时不会使用这些技能。", "Learned skills are off: the Buddy will not use these skills for now."],
        ["记忆搜索找到这条 {0} 次，最近一次 {1}。USER／MEMORY 全文每轮都会提供给伙伴，这里只统计伙伴主动搜索找到它的次数；内容修改后重新计数。", "Memory search found this entry {0} times, most recently on {1}. The full USER/MEMORY documents are given to the Buddy every turn; this only counts the times the Buddy searched and found it. Editing the content restarts the count.", "Memory search found this entry {0} time, most recently on {1}. The full USER/MEMORY documents are given to the Buddy every turn; this only counts the times the Buddy searched and found it. Editing the content restarts the count."],
        ["伙伴下一轮会读到什么", "What your Buddy will read next"],
        ["请选择伙伴范围；项目范围写入须由服务端提供已验证的项目标识。", "Select Buddy identity scope. Project writes require a server-verified project identity."],
        ["开启后，伙伴会在对话之后用辅助模型回顾聊天，把你的纠正、偏好和值得复用的做法整理成记忆或技能草稿。它不会修改对话内容；新技能只作为草稿，需要你审核后才会启用。", "When enabled, the Buddy uses auxiliary models to review conversations and turn your corrections, preferences and useful approaches into memories or draft skills. Your conversations stay unchanged. New skills remain drafts until you review and enable them."],
        ["你纠正伙伴或说“以后都这样”时，立即记下来。", "Remember your corrections and requests for the Buddy to do things a certain way from now on."],
        ["手动纠错属于当前伙伴范围，不会伪造聊天来源；仅经服务端核实的线程回执在此显示。", "Manual corrections belong to this Buddy identity and do not claim chat provenance. Only server-verified thread receipts appear here."]
    );
    rows.push(
        ["此任务工作文件夹仍有其他线程共用，文件夹将保留。", "This task’s working folder is still shared with other threads and will be kept."],
        ["同时将此任务的工作文件夹移入回收站（含 {0} 项文件，回收站不可用时保留原文件夹）", "Also move this task’s working folder to trash ({0} items; kept if trash is unavailable)", "Also move this task’s working folder to trash ({0} item; kept if trash is unavailable)"],
        ["此任务工作文件夹为空，删除后将自动清理。", "This task’s working folder is empty and will be cleaned up automatically."],
        ["空的任务工作文件夹已自动清理", "Empty task working folder was cleaned up automatically"],
        ["任务工作文件夹已移入回收站", "Task working folder moved to trash"],
        ["工作文件夹未能移入回收站，已原位保留", "Task working folder could not be moved to trash and was kept in place"],
        ["此任务工作文件夹或子目录仍有其他线程使用，文件夹将保留。", "Another thread still uses this working folder or a subfolder. The folder will be kept."],
        ["同时将此任务的工作文件夹移入回收站（含 {0} 项；失败时保留文件并提示恢复位置）", "Also move this task’s working folder to trash ({0} items; files are preserved with a recovery location on failure)", "Also move this task’s working folder to trash ({0} item; files are preserved with a recovery location on failure)"],
        ["工作文件位置：{0}", "Working files: {0}"],
        ["待核对位置：{0}", "Location to verify: {0}"],
        ["任务恢复目录不能作为工作目录，请先核对并复制文件到普通目录", "Recovery folders cannot be used as working folders. Verify the files, then copy them to a normal folder"],
        ["处理编号：{0}", "Operation ID: {0}"],
        ["工作目录仍有文件操作，已保留", "Working folder kept because file operations are still in progress"],
        ["无法完整核对工作目录引用，已保留", "Working folder kept because its references could not be fully checked"],
        ["工作目录或子目录仍有其他会话使用，已保留", "Working folder kept because another session uses it or a subfolder"],
        ["工作目录内容已变化，工作文件已保留", "Working files kept because the folder changed"],
        ["当前平台无法安全移入回收站，工作文件已保留", "Working files kept because safe trash is unavailable on this platform"],
        ["回收站未完成，工作文件保存在恢复目录", "Trash did not complete. Working files are preserved in the recovery folder"],
        ["清理未完成，工作文件保存在恢复目录", "Cleanup did not complete. Working files are preserved in the recovery folder"],
        ["回收站未移走工作文件，文件保存在恢复目录", "Trash did not move the working files. They are preserved in the recovery folder"],
        ["工作目录回收结果不确定，请核对回收站和处理记录", "Working folder trash result is unconfirmed. Check the trash and operation record"],
        ["工作目录清理未完成，原目录已保留", "Working folder cleanup did not complete. The original folder was kept"],
        ["工作目录身份或处理结果已变化，请核对处理记录", "Working folder identity or outcome changed. Check the operation record"],
        ["工作目录处理记录待核对，请保留相关文件", "The working folder operation record needs verification. Keep the related files"],
        ["任务工作目录正在清理，请稍后再试", "The task working folder is being cleaned up. Try again later"],
        ["工作目录已变化或缺少确认版本，请重新打开删除窗口", "The working folder changed or has no confirmed revision. Reopen the delete dialog"]
    );
    rows.push(
        ["{0} 的记事本", "{0}’s notebook"],
        ["所有聊天里的重要约定，都在这里。", "Important agreements from every chat, together."],
        ["事项分类", "Note categories"],
        ["待跟进", "Follow up"],
        ["约定与资料", "Reference"],
        ["搜索事项、约定或关键词", "Search notes, agreements or keywords"],
        ["搜索记事本", "Search notebook"],
        ["相关事情", "Related work"],
        ["记一件事", "Add a note"],
        ["在任何聊天里，都能接着记、接着办。", "Pick things up in any chat."],
        ["修改还没保存，再点一次将放弃修改。", "You have unsaved changes. Select again to discard them."],
        ["已保存，所有聊天都会使用最新记录。", "Saved. Every chat will use the updated note."],
        ["这条事项已被删除。你的文字仍保留，可另存为新事项。", "This note was deleted. Your text is kept so you can save it as a new note."],
        ["写下想记住的事…", "What would you like to remember?"],
        ["例如：论文修改、东京旅行", "For example: paper revisions, Tokyo trip"],
        ["相关事情（可不填）", "Related work (optional)"],
        ["截止日期（可不填）", "Due date (optional)"],
        ["原聊天已移除", "Original chat removed"],
        ["从 {0} 的记事本删除这条？所有聊天都将不再使用它。", "Delete this from {0}’s notebook? It will no longer be used in any chat."],
        ["共 {0} 件", "{0} notes"],
        ["没有找到相关事项", "No matching notes"],
        ["暂时没有要跟进的事", "Nothing to follow up right now"],
        ["完成的事，会收在这里", "Finished items will appear here"],
        ["重要约定，慢慢积累", "A place for the things that matter"],
        ["换个关键词，或清除筛选再看看。", "Try another keyword or clear the filters."],
        ["和 {0} 聊天时说“记住这件事”，也可以直接在这里添加。", "Tell {0} to remember something in any chat, or add a note here."],
        ["再显示 {0} 件", "Show {0} more"],
        ["所有事情", "All work"],
        ["{0} 在这里专注这件事，重要事项在所有聊天中共享。", "{0} focuses on this subject here, with important notes shared across chats."],
        ["整个话题连同更早的聊天会进入回收站，可以恢复。记事本中的事项继续保留。", "The whole topic and its earlier chats move to trash and can be restored. Notebook items are kept."],
        ["未保存的修改会放弃，完整聊天会保留在回收站，记事本中的事项不变。", "Unsaved edits will be discarded. All chats stay in trash, and notebook items are unchanged."],
        ["完整聊天会保留在回收站，可以恢复。记事本中的事项不变。", "All chats stay in trash and can be restored. Notebook items are unchanged."],
        ["将永久删除整个话题及全部更早的聊天，无法恢复。记事本中的事项和已保存的出处引文仍保留，可在“我记着的事”中单独删除。伙伴记忆、技能和文件或媒体仍在各自入口管理。", "This permanently deletes the topic and all earlier chats. Notebook items and saved source quotations are kept; delete them separately in the notebook. Manage Buddy memory, skills, files and media in their own sections."],
        ["关于你的事记在“关于你”，重要约定记在“我记着的事”，所有聊天都能接着用，也能随时查看和修改。", "Personal details go to About you; important agreements go to my notebook. Both are available across chats and can be reviewed or edited any time."],
        ["原聊天暂时无法打开，仍可在记事本查看出处。", "The original chat is unavailable. You can still review its source in the notebook."]
    );
    rows.push(
        ["查找记着的事 · {0}", "Find remembered notes · {0}"],
        ["查看记着的事", "Review remembered notes"]
    );
    rows.push(
        ["所有事项中的搜索结果（{0}）", "Results across all notes ({0})"],
        ["所有事项中的搜索结果", "Results across all notes"]
    );
    rows.push(
        ["提示缓存保温", "Prompt cache warming"],
        ["保温会发送额外模型请求并计费；仅在 Pi 预期节省费用时执行。默认仅运行中，空闲保温需明确开启，最长 30 分钟。", "Warming sends additional billable model requests only when Pi expects a saving. The default is during runs only; idle warming requires an explicit choice and lasts up to 30 minutes."],
        ["OhMyBuddy 默认（仅运行中）", "OhMyBuddy default (during runs only)"],
        ["OhMyBuddy 默认", "OhMyBuddy default"],
        ["仅运行中", "During runs only"],
        ["运行中与空闲（最长 30 分钟）", "During runs and idle (up to 30 minutes)"],
        ["等待下一次判断", "Waiting for the next decision"],
        ["正在保温", "Warming cache"],
        ["缓存保温：{0} · {1}。保温费用计入用量统计。", "Cache warming: {0} · {1}. Warming costs are included in usage statistics."],
        ["其中缓存保温 {0}（{1} 次），已包含在总费用中。", "Includes {0} for cache warming ({1} refreshes), already counted in the total cost."]
    );
    rows.push(
        ["实时语音对话","Realtime voice"],
        ["实时对话","Realtime"],
        ["刷新实时语音模型","Refresh realtime voice models"],
        ["复用语音服务和凭据，配置双工语音对话模型。","Reuse a speech service and credentials to configure duplex voice models."],
        ["朗读、转录与实时对话","Read aloud, transcription and realtime voice"],
        ["千问原生语音识别","Qwen native speech recognition"],
        ["千问实时语音对话（WebSocket）","Qwen realtime voice (WebSocket)"],
        ["智能语义轮次 v2（推荐）","Smart turn v2 (recommended)"],
        ["智能语义轮次 v1","Smart turn v1"],
        ["声学检测（Server VAD）","Server VAD"],
        ["按键说话（手动提交）","Push to talk (manual commit)"],
        ["双工低延迟语音交流 · 通话记录可选择性加入草稿","Live duplex voice · Add selected transcripts to your draft"],
        ["语音与模型设置","Speech and model settings"],
        ["关闭窗口","Close window"],
        ["实时语音模型","Realtime voice model"],
        ["对话模式","Conversation mode"],
        ["智能轮次 v2","Smart turn v2"],
        ["智能轮次 v1","Smart turn v1"],
        ["自动检测 VAD","Automatic VAD"],
        ["手动发送语音","Send audio manually"],
        ["准备就绪，点击下方开始通话。建议使用耳机避免回声打断。","Ready. Start a call below. Headphones help prevent echo interruptions."],
        ["通话中也可输入文字补充…","Add a text message during the call…"],
        ["发送文字到实时语音对话","Send text to the voice conversation"],
        ["将记录加入主草稿","Add transcript to main draft"],
        ["清空记录","Clear transcript"],
        ["说完发送","Send audio"],
        ["打断播报","Interrupt"],
        ["没有可用的实时语音模型","No realtime voice model available"],
        ["尚未配置可用的实时语音模型，请点击右上角设置按钮添加。","No realtime voice model is configured. Use settings at the top right to add one."],
        ["实时语音通话中（点击查看）","Voice call active (open call)"],
        ["取消静音","Unmute"],
        ["静音","Mute"],
        ["结束通话","End call"],
        ["开始通话","Start call"],
        ["实时语音需要 HTTPS 或 localhost 以及浏览器麦克风支持。","Realtime voice requires HTTPS or localhost and browser microphone support."],
        ["正在请求麦克风并建立实时语音连接…","Requesting microphone access and connecting…"],
        ["没有可用的实时语音模型，请先在语音设置中配置。","No realtime voice model available. Configure one in speech settings."],
        ["实时语音通话已结束。","Voice call ended."],
        ["实时语音连接异常中断。","The voice connection was interrupted."],
        ["无法建立实时语音通道","Could not open the voice connection"],
        ["实时语音通道连接被拒绝","Voice connection rejected"],
        ["已连接（手动模式）：说话后点击“说完发送”。","Connected in manual mode. Speak, then select Send audio."],
        ["正在聆听，请直接说话…","Listening. You can speak now…"],
        ["网络发送积压过多，语音输入已暂停。请重新开始通话后再说。","Too much audio is waiting to be sent. Voice input is paused. Start a new call to speak again."],
        ["实时语音通道未连接","Voice channel is disconnected"],
        ["实时语音操作超时","Voice operation timed out"],
        ["实时语音服务返回错误","The voice service returned an error"],
        ["检测到你正在说话…","You are speaking…"],
        ["继续聆听中…","Still listening…"],
        ["语音已接收，正在思考…","Audio received. Thinking…"],
        ["AI 正在回复…","AI is responding…"],
        ["AI 正在播报语音…","AI is speaking…"],
        ["等待下一轮发言（说完点“说完发送”）","Ready for your next turn. Select Send audio when finished."],
        ["通话字幕已达上限，较早的字幕已移除。","The transcript limit was reached. Older captions were removed."],
        ["字幕已截断","Caption truncated"],
        ["这段播报超出播放缓冲上限，已停止播放。通话仍在进行。","This reply exceeded the playback buffer and was stopped. The call is still active."],
        ["已提交本轮语音，等待回复…","Audio submitted. Waiting for a response…"],
        ["已打断播报，请继续说话…","Playback interrupted. You can continue speaking…"],
        ["文字已发送，等待 AI 回复…","Text sent. Waiting for AI…"],
        ["已加入主对话草稿","Added to the main draft"],
        ["当前会话未连接或正在提交，无法加入草稿","Cannot add to the draft while the thread is disconnected or submitting"],
        ["我","Me"],
        ["通话开始后，你的语音识别字幕与 AI 回复会实时显示在这里。需要保留的内容可加入主草稿。","Your speech transcript and AI replies appear here during the call. Add anything you want to keep to your main draft."],
        ["加入草稿","Add to draft"],
        ["通话已结束","Call ended"],
        ["实时语音通话已挂断。","Voice call hung up."],
        ["正在读取实时语音模型…","Loading realtime voice models…"],
        ["没有可用的实时语音模型。","No realtime voice model available."],
        ["添加实时语音模型后，点击输入框右侧通话按钮即可开始双工语音对话。","Add a realtime voice model, then use the call button beside the input."],
        ["选择后自动保存到当前浏览器；语音通话由服务端安全桥接，不暴露 API Key。","The selection is saved in this browser. The server bridges calls and keeps the API key private."],
        ["添加实时语音模型","Add realtime voice model"],
        ["实时语音模型 ID","Realtime voice model ID"],
        ["默认音色 ID","Default voice ID"],
        ["轮次检测模式","Turn detection mode"],
        ["语速（0.5–2.0）","Speech rate (0.5–2.0)"],
        ["默认系统指令（可选）","Default instructions (optional)"],
        ["例如：你是语音助手，回答简洁自然。","For example: You are a voice assistant. Respond briefly and naturally."],
        ["协议、联网与认证","Protocol, search and authentication"],
        ["实时语音协议","Realtime voice protocol"],
        ["开启模型内置联网搜索","Enable built-in web search"],
        ["3.0 系列支持音色：longanqian、longanlingxin、longanlingxi、longanxiaoxin、longanlufeng；保存不会建立连接。","3.0 voices: longanqian, longanlingxin, longanlingxi, longanxiaoxin, longanlufeng. Saving does not start a connection."],
        ["复用此服务已保存的地址和凭据；3.0 音色可选 longanqian、longanlingxin、longanlingxi、longanxiaoxin、longanlufeng。","Reuse this service’s URL and credentials. 3.0 voices: longanqian, longanlingxin, longanlingxi, longanxiaoxin, longanlufeng."],
        ["保存实时语音模型","Save realtime voice model"],
        ["实时语音模型已保存，可以开始语音对话。","Realtime voice model saved. You can start a call."],
        ["删除此实时语音模型？共享服务和凭据会保留。","Delete this realtime voice model? Shared services and credentials are retained."],
        ["正在进行的实时语音通话","Active voice call"]
    );
    // Model metadata references and editable channel pricing.
    rows.push(
        ["同系列参考", "Same-family reference"],
        ["参考 {0}，尚未经此渠道确认", "Based on {0}; not yet confirmed for this channel"],
        ["输入单价", "Input price"],
        ["输出单价", "Output price"],
        ["缓存读取单价", "Cache read price"],
        ["缓存写入单价", "Cache write price"],
        ["已有阶梯计价保留；此处只修改基础单价。", "Existing pricing tiers are kept; only base rates are edited here."],
        ["模型价格 · USD / 百万 tokens", "Model prices · USD / million tokens"],
        ["用于费用估算，请填写此渠道的实际单价；留空保留原值，0 表示免费。历史费用不重新计算。", "For cost estimates. Enter this channel’s actual prices; leave blank to keep existing values, or enter 0 for free. Historical costs are not recalculated."],
        ["请填写有效的模型价格", "Enter a valid model price"],
        ["图片能力未知", "Image capability unknown"],
        ["推理能力未知", "Reasoning capability unknown"],
        ["参数与价格", "Parameters & pricing"],
        ["读取参考参数", "Read reference parameters"],
        ["应用参考参数", "Apply reference parameters"],
        ["上下文 {0} · 最大输出 {1}", "Context {0} · Max output {1}"],
        ["参考参数已填入，价格保持原值；保存后生效。", "Reference parameters applied. Prices were kept unchanged. Save to take effect."],
        ["请提供 1–200 个模型 ID", "Provide 1–200 model IDs"]
    );
    rows.push(['上下文使用默认值；能力参考 {0}，请核对渠道限制', 'Context uses the default; capabilities reference {0}. Check the channel limits.']);
    rows.push(
        ['运行提示 · {0}', 'Runtime notices · {0}'],
        ['{0} 未沿用 {1} 段历史思考', '{0} did not reuse {1} historical reasoning items'],
        ['{0} 新增未沿用 {1} 段历史思考（累计 {2} 段）', '{0} did not reuse {1} more historical reasoning items ({2} total)'],
        ['服务商未将这些思考内容用于本次请求，原始记录仍保留。', 'The provider excluded this reasoning from this request. The original records are retained.'],
        ['原因：{0}', 'Reasons: {0}'],
        ['图片未输入', 'Image not sent'],
        ['读取时的模型 {0} 不支持图片，本次收到的是占位提示；原图保留。', 'The model selected when reading, {0}, does not support images and received a placeholder. The original image is retained.'],
        ['自动压缩、缓存与思考提示', 'Auto-compaction, caching and reasoning notices'],
        ['历史思考未沿用提示', 'Reasoning drop notices'],
        ['OpenAI／Anthropic 未在请求中沿用历史思考时，在消息下方显示提示卡片；默认跟随 Pi 关闭，原始记录始终保留。', 'Show a notice below messages when OpenAI or Anthropic excludes historical reasoning from a request; off by default to match Pi. Original records are always retained.']
    );
    rows.push(
        ['从这里另开话题', 'Continue in a new topic'],
        ['当前服务尚不支持从伙伴聊天另开话题', 'This server does not support branching Buddy chats yet'],
        ['分支', 'Branch'],
        ['新话题保留到所选位置的上下文，共用这个伙伴的记忆和文件。', 'The new topic keeps context up to the selected point and shares this Buddy’s memory and files.'],
        ['收录为伙伴话题', 'Add as a Buddy topic'],
        ['收录为伙伴话题…', 'Add as a Buddy topic…'],
        ['收录并打开', 'Add and open'],
        ['来源聊天', 'Source chat'],
        ['收录到 {0} 的话题列表，继续使用这个伙伴的做事方式。', 'Add to {0}’s topics and continue with this Buddy’s working style.'],
        ['创建话题', 'Create topic'],
        ['复制为新话题', 'Copy to a new topic'],
        ['正在收录…', 'Adding topic…'],
        ['已收录为伙伴话题', 'Added as a Buddy topic'],
        ['已创建新话题', 'New topic created'],
        ['来源聊天不可用，请先在话题列表中核对或恢复', 'The source chat is unavailable. Check or restore it in the topic list first.'],
        ['从「{0}」继续，查看来源', 'Continued from “{0}”. View source'],
        ['从「{0}」继续', 'Continued from “{0}”'],
        ['在伙伴中打开', 'Open in Buddy']
    );
    rows.push(
        ['切换语音转录模型与设置', 'Switch speech transcription model and settings'],
        ['语音模型与设置', 'Speech models & settings'],
        ['千问原生', 'Qwen native'],
        ['音频消息', 'Audio message'],
        ['音频转录', 'Audio transcription'],
        ['语音设置', 'Voice settings'],
        ['当前模型：{0}', 'Current model: {0}'],
        ['选择语音转录模型', 'Select transcription model'],
        ['用此模型转录', 'Transcribe with this model'],
        ['默认配置已失效', 'Default configuration is invalid'],
        ['未配置默认朗读模型', 'No default speech model configured'],
        ['尚未配置默认朗读模型', 'No default speech model configured'],
        ['尚未配置默认回复朗读模型', 'No default reply speech model configured'],
        ['尚未配置可用的语音转录模型。', 'No speech transcription model is configured yet.'],
        ['对话服务商', 'Chat provider'],
        ['配置默认朗读模型与音色', 'Configure default speech model and voice'],
        ['管理语音模型与服务', 'Manage speech models & services'],
        ['新增、编辑或隐藏 TTS / ASR 模型', 'Add, edit, or hide TTS / ASR models'],
        ['开始录音（{0}）', 'Start recording ({0})'],
        ['语音模型配置已变化，已刷新可用模型。请确认模型后重新转录（刚才的录音已保留）。', 'Speech model settings changed. Available models have been refreshed — confirm a model to transcribe your saved recording.'],
        ['语音模型配置已变化，当前没有可用的转录模型。', 'Speech model settings changed, and no transcription model is currently available.'],
        ['管理朗读模型', 'Manage TTS models'],
        ['管理转录模型', 'Manage ASR models'],
        ['选择输入框麦克风默认使用的转录模型；保存后跨设备同步。', 'Choose the default transcription model for the composer microphone; synced across devices.'],
        ['默认语音转录模型', 'Default speech transcription model'],
        ['当前默认：{0}（音色 {1}）', 'Current default: {0} (voice {1})'],
        ['当前默认：{0}', 'Current default: {0}'],
        ['当前默认回复朗读：{0}（音色 {1}）', 'Default reply speech: {0} (voice {1})'],
        ['当前默认回复朗读：{0}', 'Default reply speech: {0}'],
        ['当前默认', 'Default'],
        ['添加转录模型后，即可在输入框一键录音转文字。', 'Add a transcription model to record and transcribe directly from the composer.'],
        ['无法读取转录模型', 'Unable to load transcription models'],
        ['默认转录模型已保存，所有设备生效。', 'Default transcription model saved for all devices.'],
        ['默认转录模型已保存到当前浏览器。', 'Default transcription model saved to this browser.'],
        ['选择后保存到此实例，所有设备生效；录音结束后，文字会加入草稿。', 'Saved to this instance for all devices; finished transcripts are added to your draft.'],
        ['手动接入的转录模型', 'Configured transcription models'],
        ['还没有手动添加的转录模型；可以复用已有语音服务，或接入新服务。', 'No manually added transcription models yet. Reuse a speech service or connect a new one.'],
        ['缺少 Key', 'Key required'],
        ['来自对话服务商的自动发现模型', 'Auto-discovered from chat providers'],
        ['这些模型来自“服务商与模型”中已配置的对话服务商；隐藏后不会出现在输入框转录列表中，不影响聊天模型。', 'Discovered from configured chat providers. Hiding a model removes it from transcription choices without affecting chat models.'],
        ['已隐藏', 'Hidden'],
        ['自动发现', 'Auto-discovered'],
        ['恢复显示', 'Show again'],
        ['已隐藏该转录模型，聊天模型不受影响。', 'Transcription model hidden. Chat models are unaffected.'],
        ['已恢复显示该转录模型。', 'Transcription model restored.'],
        ['转录模型已删除。', 'Transcription model deleted.'],
        ['语音转录偏好参数无效', 'Invalid transcription preference parameters'],
        ['默认转录模型参数无效', 'Invalid default transcription model'],
        ['隐藏转录模型参数无效', 'Invalid hidden transcription model list'],
        ['语音转录偏好已变化，请刷新后再保存', 'Transcription preferences changed. Refresh before saving.'],
        ['语音转录偏好暂不可用', 'Transcription preferences are currently unavailable'],
        ['语音转录偏好正在保存，请稍候', 'Saving transcription preferences; please wait'],
        ['请选择已启用且可用的语音转录模型', 'Select an enabled and available transcription model'],
        ['已发现可用转录模型（{0}），再点一次麦克风即可录音。', 'Found available transcription model ({0}). Click the microphone again to start recording.']
    );
    rows.push(
        ['点它互动', 'Tap to interact'],
        ['搭配部位', 'Avatar parts'],
        ['灰色装饰暂不适合当前轮廓', 'Dimmed accessories do not fit this shape'],
        ['已锁定', 'Locked'],
        ['正在思考…', 'Thinking…'],
        ['等待执行确认', 'Waiting for approval'],
        ['准备中', 'Preparing'],
        ['读取', 'Read'],
        ['写入', 'Write'],
        ['查找文件', 'Find files'],
        ['查看目录', 'List directory'],
        ['读取文档', 'Read document'],
        ['取用附件', 'Get attachment'],
        ['参数', 'Parameters'],
        ['复制消息', 'Copy message'],
        ['支持引用正文、临时附件与独立切换模型', 'Supports quotes, temporary attachments, and independent model switching']
    );
    rows.push(
        ['通话对象', 'Call with'],
        ['和当前 Agent 通话', 'Call current Agent'],
        ['独立聊天', 'Standalone chat'],
        ['当前线程：{0}', 'Current thread: {0}'],
        ['线程状态：{0}', 'Thread status: {0}'],
        ['对当前 Agent 说的完整有效发言默认按转写原话提交到此线程。语音服务会收到 Pi 回复的节选用于播报。', 'By default, complete, valid speech addressed to the current Agent is submitted to this thread exactly as transcribed. The voice service receives excerpts of Pi’s replies for playback.'],
        ['返回线程处理确认', 'Review in original thread'],
        ['打开原线程的确认入口，通话将结束', 'End the call and review the confirmation in the original thread'],
        ['打断播报或挂断不会停止任务。确认与停止任务仍在原线程操作。', 'Interrupting playback or hanging up leaves Agent tasks running. Use the original thread to review confirmations or stop a task.'],
        ['当前线程的通话动态', 'Current thread activity during the call'],
        ['通话期间，这里会显示当前线程的进度、结果、提醒和回执。', 'Thread progress, results, alerts and receipts appear here during the call.'],
        ['任务进度', 'Task progress'],
        ['任务结果', 'Task result'],
        ['请求回执', 'Request receipt'],
        ['通话票据与当前线程不匹配，请重新开始通话。', 'The call ticket does not match the current thread. Start a new call.']
    );
    rows.push(
        ['发送到主线程', 'Send to thread'],
        ['引导当前任务', 'Steer current task'],
        ['排入后续队列', 'Queue follow-up'],
        ['查询进度', 'Check progress'],
        ['已接收', 'Accepted'],
        ['已排队', 'Queued'],
        ['已查询', 'Checked'],
        ['重听结果', 'Replay result'],
        ['播报诊断', 'Playback diagnostics'],
        ['扩展已处理', 'Handled by extension'],
        ['已确认停止', 'Stop confirmed'],
        ['线程忙碌', 'Thread busy'],
        ['已拒绝', 'Rejected'],
        ['结果待核对', 'Outcome unconfirmed'],
        ['通话控制', 'Call controls'],
        ['展开通话详情', 'Open call details'],
        ['查看通话动态', 'View call activity'],
        ['查看通话提示', 'View call notices'],
        ['正在连接', 'Connecting'],
        ['已静音', 'Muted'],
        ['通话中', 'On call'],
        ['收起通话', 'Minimize call']
    );
    rows.push(['正在等待语音转录…', 'Waiting for the speech transcript…'],
        ['千问未启用输入转录，无法开始 Agent 通话。', 'Qwen did not enable input transcription for the Agent call.']);
    rows.push(
        ["模型、音色与轮次", "Model, voice and turn detection"],
        ["通话信息", "Call information"],
        ["改用文字", "Use text instead"],
        ["去处理确认", "Review request"],
        ["可以说话", "Mic ready"],
        ["语音输入已暂停", "Voice input paused"],
        ["你正在说话", "You’re speaking"],
        ["已压低播报音量", "Playback volume lowered"],
        ["准备播报", "Preparing audio"],
        ["正在播报", "Playing audio"],
        ["通话详情", "Call details"],
        ["语音服务 · {0}", "Voice service · {0}"],
        ["工作模型 · {0}", "Thread model · {0}"],
        ["系统默认麦克风", "System default microphone"],
        ["麦克风 · {0}", "Microphone · {0}"],
        ["正在准备通话…", "Preparing the call…"],
        ["等待麦克风授权…", "Waiting for microphone access…"],
        ["正在连接语音服务…", "Connecting to the voice service…"],
        ["麦克风权限被拒绝。请在浏览器的网站设置中允许麦克风，或改用文字。", "Microphone access was denied. Allow it in your browser’s site settings or use text instead."],
        ["没有找到麦克风。请接入设备后重新开始通话。", "No microphone found. Connect a device and start a new call."],
        ["查看原线程", "View original thread"],
        ["正在转写", "Transcribing"],
        ["核对完整发言", "Checking the full utterance"],
        ["等待线程回执", "Awaiting thread receipt"],
        ["等待播报", "Queued for playback"],
        ["已收到语音", "Audio received"],
        ["本段已排播", "Passage scheduled for playback"],
        ["本段已播完", "Passage playback finished"],
        ["本段已打断", "Passage interrupted"],
        ["本段播放已截短", "Passage playback cut short"],
        ["本次播报已结束", "Playback ended"],
        ["本段播报未完成", "Passage playback incomplete"],
        ["配置实时语音", "Set up realtime voice"],
        ["连接已断开。可重新开始通话。", "Disconnected. You can start a new call."],
        ["当前任务补充已排队", "Update queued for the current task"],
        ["已排到本轮之后", "Queued for after this turn"],
        ["原线程已接单", "Thread accepted the request"]
    );
    rows.push(
        ["第 {0}/{1} 段", "Passage {0} of {1}"],
        ["跳到下一段", "Skip to next passage"],
        ["本机朗读暂不可用，可在这里阅读本段。", "Device speech is unavailable. You can read this passage here."],
        ["当前通话未启用连续播报", "Continuous reading is unavailable in this call"],
        ["刚才没听清，能再说一遍吗？", "I missed that. Could you say it again?"],
        ["两边的声音重叠了。这是你想发的话吗？", "The voices overlapped. Is this what you want to send?"],
        ["当前通话没有待确认的发言", "There is no utterance awaiting confirmation in this call"],
        ["先校对文字再发给伙伴", "Review the transcript before sending"],
        ["收到你的话了", "Got it"],
        ["好，我来看看。", "Okay, I’ll take a look."],
        ["记下了，会把这个要求补进当前任务。", "Got it, I’ll fold that into the current task."],
        ["好，做完手上这件事就接着处理。", "Okay, I’ll do that next."],
        ["校对这句话", "Review this utterance"],
        ["确认并发送", "Confirm and send"],
        ["放弃这句话", "Discard this utterance"],
        ["按住说话", "Hold to talk"],
        ["按住说话，松开发送", "Hold to talk, release to send"],
        ["松开发送", "Release to send"],
        ["点按开始发言", "Tap to start speaking"],
        ["点按发送", "Tap to send"],
        ["正在识别这句话…", "Transcribing this utterance…"],
        ["这句话已丢弃", "Utterance discarded"],
        ["这条转写已失效，请再说一次。", "This transcript expired. Please say it again."],
        ["请更新语音服务后使用这项功能。", "Update the voice service to use this feature."],
        ["读下一段", "Read next passage"],
        ["细节 {0}/{1}", "Passage {0} of {1}"],
        ["摘要 · {0} 段细节", "Summary · {0} passages"],
        ["输入设备", "Input device"],
        ["试麦三秒", "Test mic for 3 seconds"],
        ["结束试麦", "Stop mic test"],
        ["麦克风电平", "Microphone level"],
        ["麦克风 {0}", "Microphone {0}"],
        ["所选麦克风已断开", "Selected microphone disconnected"],
        ["浏览器无法打开麦克风", "Browser microphone unavailable"],
        ["说句话，看看电平", "Say something to check the level"],
        ["能听到声音，麦克风已释放。", "Sound detected. Microphone released."],
        ["电平很低，可以换一个麦克风再试。", "Low input level. Try another microphone."],
        ["请检查麦克风和浏览器权限后重试。", "Check your microphone and browser permissions, then try again."],
        ["麦克风已断开。选择输入设备，再开始通话。", "Microphone disconnected. Choose an input device and start a new call."],
        ["收句到转写", "End of turn to transcript"],
        ["提交到回执", "Submission to receipt"],
        ["结果到首次排播", "Result to first scheduled playback"],
        ["压低音量到裁决", "Volume duck to floor decision"],
        ["符合预期", "As expected"],
        ["误打断", "False interruption"],
        ["应停未停", "Missed interruption"],
        ["句中截断", "Cut off mid-sentence"],
        ["实听记录", "Listening test"],
        ["收听方式", "Listening setup"],
        ["外放", "Speaker"],
        ["复制本次统计", "Copy listening statistics"],
        ["已标记 {0} 轮", "Observations: {0}"],
        ["恢复音量", "Volume restored"],
        ["让出话轮", "Yielded the floor"],
        ["发言已变化，请重新按住说话。", "The speaking turn changed. Hold again to speak."],
        ["发言已结束。", "This speaking turn has ended."],
        ["上一句还在生成，请稍等或先打断播报。", "The previous reply is still being generated. Wait or interrupt it first."],
        ["请先完成当前发言。", "Finish the current speaking turn first."],
        ["本次按住发言过长，请分段重说。", "This utterance is too long. Please split it into shorter turns."],
        ["这条转写已结束，请查看通话记录。", "This transcript is closed. Check the call history."],
        ["请检查要发送的文字。", "Check the text before sending."],
        ["朗读位置已变化，请查看结果卡。", "The reading position changed. Check the result card."],
        ["正在等待本轮转录，请查看通话回执。", "Waiting for this transcript. Check the call activity."],
        ['OpenAI 语义轮次', 'OpenAI semantic turn detection'],
        ['支持独立聊天和当前 Agent 通话。推荐音色 marin 或 cedar。保存不会建立连接。', 'Supports independent calls and current Agent calls. Recommended voices: marin or cedar. Saving does not open a connection.'],
        ['语速（0.5–1.5）', 'Speech speed (0.5–1.5)'],
        ['OpenAI Realtime 适用于独立聊天，请切换通话对象。', 'Choose independent chat to use OpenAI Realtime.'],
        ['AssemblyAI 录音文件转写', 'AssemblyAI recording transcription'],
        ['转写录音', 'Transcribe recording'],
        ['正在提交录音', 'Submitting recording'],
        ['查看转写', 'View transcript'],
        ['转写失败', 'Transcription failed'],
        ['提交待核对', 'Submission unconfirmed'],
        ['原录音', 'Original recording'],
        ['此浏览器无法播放原录音，可下载原件回听。', 'This browser cannot play the recording. Download the original to listen.'],
        ['跳到 {0}', 'Jump to {0}'],
        ['说话人 {0}', 'Speaker {0}'],
        ['已复制转写全文', 'Transcript copied'],
        ['复制失败，可以下载全文', 'Copy failed. Download the transcript instead.'],
        ['下载全文', 'Download transcript'],
        ['用转写做纪要', 'Draft minutes'],
        ['提交结果待核对。请先到转写服务查询这次任务。', 'Submission is unconfirmed. Check this job with the transcription provider.'],
        ['暂时查不到转写状态，稍后会继续查询。', 'Status is temporarily unavailable. Checking again shortly.'],
        ['正在转写，可以关闭此窗口，稍后回来查看。', 'Transcribing. You can close this window and check back later.'],
        ['请先在语音设置添加录音文件转写模型。', 'Add a recording transcription model in Speech settings first.'],
        ['打开语音设置', 'Open Speech settings'],
        ['转写失败，可以手动重新提交。', 'Transcription failed. You can submit it again manually.'],
        ['转写准备就绪。', 'Ready to transcribe.'],
        ['将录音发送至 {0}（{1}）。', 'Send this recording to {0} ({1}).'],
        ['开始转写', 'Start transcription'],
        ['请读取所附录音的转写全文，整理结论、待办和待确认项。关键条目附上已有的原文时间戳。', 'Read the full transcript of the attached recording. Summarize decisions, action items, and open questions. Include available source timestamps for key points.']
    );
    rows.push(
        ['使用身份新建…', 'New as identity…'], ['普通聊天', 'Regular chat'], ['选择身份', 'Choose identity'],
        ['使用工作台的工具和权限', 'Workspace tools and permissions apply'],
        ['沿用所选身份的性格、记忆和技能，不受伙伴的做事方式限制。此聊天只保存在工作台。', 'Uses the chosen identity’s personality, memory and skills without Buddy work-style restrictions. This chat stays in the workspace.'],
        ['没有匹配的身份', 'No matching identities'], ['暂无可用身份', 'No identities available'],
        ['复制线程名称', 'Copy thread name'], ['复制会话 ID', 'Copy session ID'], ['复制工作目录路径', 'Copy working folder path'],
        ['在资源管理器中打开', 'Open in File Explorer'], ['在 Finder 中打开', 'Open in Finder'],
        ['在文件管理器中打开', 'Open in file manager'], ['在文件夹中显示', 'Show in folder'], ['导入会话…', 'Import session…'],
        ['管理微信连接', 'Manage WeChat connection'], ['当前线程已绑定微信', 'WeChat is linked to this thread'],
        ['在微信中继续当前对话', 'Continue this conversation in WeChat']
    );
    rows.push(
        ['聊天模型', 'Chat models'], ['图片模型', 'Image models'], ['决策模型', 'Decision models'], ['按用途', 'By purpose'],
        ['默认聊天模型', 'Default chat model'], ['自动', 'Automatic'],
        ['OMB 图片生成与编辑', 'OMB image generation and editing'],
        ['聊天和媒体实验室使用这里的连接，不会自动导入 Pi 目录。', 'Chat and Media Lab use these connections. Pi models are not imported automatically.'],
        ['管理图片服务', 'Manage image services'], ['可执行 {0} / {1} 个图片模型', 'Ready to run: {0} of {1} image models'],
        ['可执行', 'Ready'], ['不可执行', 'Not ready'], ['还没有配置图片模型。', 'No image models configured yet.'],
        ['图片服务读取失败，重试', 'Could not load image services. Retry'], ['模型目录不可用', 'Model catalog unavailable'],
        ['Pi 原生图片模型', 'Pi image models'], ['Pi 原生决策模型', 'Pi decision models'],
        ['这里管理 Pi 的图片声明，不会生成图片，也不会绕过 OMB 的媒体确认。', 'These definitions are for Pi. Editing them does not generate images or bypass OMB media confirmation.'],
        ['决策模型用于分类、评分和判断，不参与聊天。保存不会启用自动路由或发起请求。', 'Decision models classify, score and judge rather than chat. Saving does not enable automatic routing or call a model.'],
        ['仅自定义', 'Custom only'], ['可直接添加专用服务商，无需先创建聊天模型。', 'Add a dedicated provider without creating a chat model first.'],
        ['服务商与凭据', 'Provider and credentials'], ['新建专用服务商', 'New dedicated provider'], ['不设置聊天协议', 'No chat protocol'],
        ['仅保存服务地址。添加后可通过“服务商与凭据”配置 API Key。', 'Only the service address is saved. Set the API key afterward under Provider and credentials.'],
        ['{0} 个模型 · 目录不代表已认证', '{0} models · Authentication not verified'], ['没有匹配的模型', 'No matching models'],
        ['同类型 ID 重复，请检查 models.json', 'Duplicate ID within this type. Check models.json.'],
        ['修改显示名称', 'Edit display name'], ['恢复名称', 'Reset name'], ['模型 ID', 'Model ID'],
        ['选择接口协议', 'Select API protocol'], ['同时支持文本输出', 'Also supports text output'],
        ['已确认共用此配置的 Pi 均为 1.11 或更高版本。旧版可能把该模型当作聊天模型。', 'All Pi instances sharing this configuration use 1.11 or later. Earlier versions may treat this as a chat model.'],
        ['仅删除这一类型的自定义声明，保留同名的其他类型和专用覆盖项。', 'Remove only this custom definition. Other types with this ID and separate overrides are preserved.'],
        ['仅移除显示名称覆盖，保留其他参数。', 'Remove only the display name override. Other parameters are preserved.'],
        ['已保存，重新加载 Pi 或新建会话后生效。', 'Saved. Reload Pi or start a new session to apply.'],
        ['模型配置已变化，请刷新后再保存', 'The model configuration changed. Reload before saving.'],
        ['请先为服务商设置聊天协议', 'Configure a chat protocol for the provider first'],
        ['请在对应的模型分类中添加非聊天模型', 'Add non-chat models in their own category'],
        ['该类型和 ID 已有模型或覆盖项，请核对 models.json', 'This type and ID already have a model or override. Check models.json.'],
        ['图片或决策模型参数无效', 'Invalid image or decision model parameters'],
        ['请先在 models.json 中核对服务商的其余配置', 'Review the remaining provider settings in models.json first'],
        ['请先配置服务商的 API 地址', 'Configure the provider API URL first'],
        ['Pi 无法加载模型配置，请先检查 models.json', 'Pi could not load the model configuration. Check models.json first.']
    );
    rows.push(['当前 Pi 版本无法加载旧版生图配置。请先备份 models.json，核对以下服务商的生图条目：在模型上明确填写 type: "image" 和原生图 API，不要更换端点。所有共用实例升级后再修改：{0}', 'This version of Pi cannot load legacy image declarations. Back up models.json and set type: "image" and the original image API on each affected image model. Keep the endpoint. Update all shared instances before editing: {0}']);
    rows.push(
        ["全部状态","All states"],
        ["日程","Agenda"],
        ["异常与停止","Issues & stops"],
        ["每项仅显示下次执行 · {0}","Next occurrence per task · {0}"],
        ["没有即将执行的安排。","No upcoming runs."],
        ["本机 {0}","Local {0}"],
        ["最近 {0} 次","Last {0} runs"],
        ["筛选任务状态","Filter task status"],
        ["筛选运行记录","Filter run history"],
        ["全部结果","All results"],
        ["跳过与取消","Skipped & cancelled"],
        ["没有符合条件的运行记录。","No matching runs."],
        ["选择星期","Choose days"],
        ["每周多天","Multiple weekdays"],
        ["请至少选择一天。","Choose at least one day."],
        ["请选择执行日期与时间。","Choose a date and time."],
        ["从模板开始","Start from a template"],
        ["项目晨报","Project briefing"],
        ["周五回顾","Friday recap"],
        ["晚间提醒","Evening reminder"],
        ["只读检查当前项目最近一天的提交和未提交变更，列出进展、风险和今天的优先事项。不要修改文件或对外发送。","Review the past day’s commits and local changes. List progress, risks and priorities for today. Do not modify files or send anything externally."],
        ["根据本线程过去一周的讨论，总结已完成事项、待确认问题和下周计划。缺少依据的地方请明确标出。","Summarize completed work, open questions and next week’s plans from the past week in this thread. Flag anything unclear."],
        ["用一句简短的问候提醒我回顾今天的待办，并问我明天最想完成哪件事。","Remind me to review today’s tasks and ask which one I most want to finish tomorrow."],
        ["套用任务模板","Use task template"],
        ["替换名称、时间、执行方式和提示词？目标和其他设置会保留。","Replace the name, schedule, mode and prompt? The target and remaining settings will stay unchanged."],
        ["套用模板","Use template"],
        ["任务编辑导航","Task editor sections"]
    );
    rows.push(
        ["成果库","Artifact library"],
        ["回到编辑","Back to editor"],
        ["重置当前草稿","Reset draft"],
        ["已恢复模型默认值","Restored model defaults"],
        ["已复用参数，请重新选择参考素材。","Parameters applied. Choose reference files again."],
        ["已复用参数","Parameters applied"],
        ["用作参考素材","Use as reference"],
        ["选择模型和输入位置。单个素材会替换原值，多选素材按顺序追加。","Choose a model and input. Single inputs are replaced. Multiple inputs append in order."],
        ["已添加参考素材","Reference added"],
        ["已复用文本，其他参数保持不变。","Text applied. Other settings are unchanged."],
        ["仅复用文本","Use text only"],
        ["已应用生成方案","Plan applied"],
        ["已应用预设","Preset applied"],
        ["筛选作品模型","Filter by model"],
        ["作品排序","Sort creations"],
        ["最新在前","Newest first"],
        ["最早在前","Oldest first"],
        ["列表视图","List view"],
        ["生成后可在这里预览、下载或复用作品。","Preview, download or reuse your work here after generation."],
        ["所有模型","All models"],
        ["本次生成结果","New result"],
        ["上一件作品","Previous item"],
        ["下一件作品","Next item"],
        ["退出对比","Exit comparison"],
        ["对比图片","Compare"],
        ["下方操作仅应用于 B。","Actions below apply to B only."],
        ["已固定 A。用方向键或从下方选择另一张图片。","A is pinned. Use arrow keys or choose a second image below."],
        ["查看原始参数","View saved parameters"],
        ["该模型没有可用的文本输入。","This model has no editable text input."]
    );
    rows.push(
        ["立即运行“{0}”？","Run “{0}” now?"],
        ["确认运行","Confirm run"],
        ["将立即调用模型并使用目标线程的工具与权限，可能产生费用。原定计划不变。","This calls the model now with the target thread’s tools and permissions. Charges may apply. The schedule stays unchanged."],
        ["将立即调用模型生成文字，可能产生费用。原定计划不变。","This calls the model now to write a reply. Charges may apply. The schedule stays unchanged."],
        ["最近 {0} 次中有 {1} 次异常或停止","{1} issues or stops in the last {0} runs"],
        ["最新在右侧","Newest on the right"]
    );
    rows.push(
        ["参数差异 · {0}","Parameter differences · {0}"],
        ["两条记录保存的参数相同。","Both records have the same saved parameters."]
    );
    rows.push(
        ["查看结果","View result"]
    );
    rows.push(
        ["OhMyBuddy {0}", "OhMyBuddy {0}"],
        ["聊天、创作和媒体任务统一使用这里的模型配置。", "Chat, creation and media tasks use the models configured here."],
        ["添加{0}", "Add {0}"],
        ["可执行 {0} / {1} 个{2}", "Ready to run: {0} of {1} {2}"],
        ["还没有配置{0}。", "No {0} configured yet."],
        ["{0}读取失败，重试", "Could not read {0}. Retry"],
        ["Pi 原生图片声明", "Pi native image declaration"],
        ["Pi 原生图片声明（高级）", "Pi native image declaration (advanced)"],
        ["供 Pi 1.11 原生运行时识别。它不会直接生成图片，也不会替代上面的 OhMyBuddy 媒体配置。", "Used by Pi 1.11 native runtimes. It does not generate images or replace the OhMyBuddy media configuration above."],
        ["快速配置只需要填写模型 ID 并选择协议模板。高级设置只在服务商文档明确要求时使用。", "Quick setup only needs a model ID and protocol template. Use advanced settings only when the provider requires them."],
        ["从常用服务开始", "Start with a common service"],
        ["使用 {0}", "Use {0}"],
        ["统一模型入口", "One model entry point"],
        ["图像、视频和语音模型统一在“服务商与模型”中管理。", "Image, video and speech models are managed together under Providers and models."],
        ["服务地址、模型、Key 和连接测试都集中到同一个模型中心，避免在两个页面重复配置。", "Service URLs, models, keys and connection tests are kept in one model center instead of two pages."],
        ["打开模型中心", "Open model center"],
        ["{0}/{1} 测试成功", "{0}/{1} test succeeded"],
        ["{0}/{1} 测试失败", "{0}/{1} test failed"],
        ["正在测试…", "Testing…"]
    );
    rows.push(
        ["Agent 能力", "Agent capabilities"],
        ["设置对话中的自动生成规则和子 Agent 的工作方式。", "Control automatic media generation in chat and configure subagents."],
        ["测试模型会发送请求，可能产生费用。", "Model tests send requests and may incur charges."],
        ["媒体模型读取失败", "Could not load media models"],
        ["语音合成与回复朗读", "Speech synthesis and read-aloud"],
        ["{0} / {1} 就绪", "{0} / {1} ready"],
        ["查看全部 {0} 个模型", "View all {0} models"],
        ["还没有语音合成模型", "No speech synthesis models yet"],
        ["管理服务", "Manage services"],
        ["{0} 个服务商", "{0} providers", "{0} provider"],
        ["GET 连接测试通过；未提交生成，也未验证生成权限。", "The GET check passed. Generation and permissions were not tested."],
        ["服务可达，但拒绝了当前 Key。", "The service is reachable but rejected the current key."],
        ["服务返回错误；请检查 GET 路径，或手动填写模型 ID。", "The service returned an error. Check the GET path or enter the model ID manually."],
        ["已读取模型列表；请选择适用于当前媒体协议的模型。", "Choose a model that supports this media protocol."],
        ["服务连接失败或超时", "The connection failed or timed out"],
        ["这里只修改 Pi 的图片目录。聊天和创作使用上方的图像模型。", "This only changes the Pi image catalog. Chat and Create use the image models above."]
    );
    globalThis.PiI18nCatalog = Object.freeze(rows.map(row => Object.freeze(row)));
})();
