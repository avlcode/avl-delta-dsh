# 澜砥 AVL Delta 协议适配器

`avl-delta-dsh` 为 DeepSeek Harness（DSH）添加 **antiy-landi** 模型提供商，并在自定义模型 API 的协议列表中加入 **AVL Delta**。使用澜砥服务时，只需填写 Token，即可获取账号可用的模型并开始对话。

多轮对话中，系统提示词和历史消息往往会随每次请求重复上传。AVL Delta 允许插件分别引用服务端已缓存的系统提示词和消息前缀，后续请求只需发送引用和未缓存的内容，从而减少上行流量。如果服务端返回 `409 delta_blocks_missing`，插件会向同一个端点完整重发一次。

## 快速开始

插件版本 **0.3.0**，适配 **DeepSeek Harness 0.2.2-rc.5**。任选以下一种方式安装。

### 通过插件管理器安装（桌面端推荐）

1. **优先搜索安装。** 打开 DSH 的 **插件 → 发现**，搜索 `avl-delta-dsh`。如果当前选中的索引源已收录本插件，选择 **澜砥 AVL Delta 协议适配器** 并点击 **安装**。
2. **搜不到时，通过 Git 仓库地址安装。** 如果没有搜索结果，或插件页面没有 **发现** 标签，选择 **添加插件**，粘贴 `https://github.com/avlcode/avl-delta-dsh.git` 并确认安装。

任选一种方式安装后，启用插件并重启 DSH 一次。打开插件详情，确认组件显示 **运行中**。

![插件详情页：澜砥 AVL Delta 协议适配器已启用，组件状态为运行中](images/001.png)

### 通过命令行安装（Web 等 profile）

在终端中执行以下命令，直接从 [GitHub 仓库](https://github.com/avlcode/avl-delta-dsh) 安装：



```sh
dsh plugin --profile web add git+https://github.com/avlcode/avl-delta-dsh.git
```

将 `web` 替换为实际使用的 profile 名称，安装后重启对应的 DSH 应用。桌面端（Electron）请使用上面的插件管理器安装。

### 让 AI 帮你安装

将下面这句话发给有权操作你本机 DSH 的 AI：

> 请帮我在当前使用的 DeepSeek Harness 中安装并启用「澜砥 AVL Delta 协议适配器」（包名 `avl-delta-dsh`，仓库 `https://github.com/avlcode/avl-delta-dsh.git`），桌面端请通过插件管理器安装，其他环境请使用当前 profile 的 `dsh plugin` 命令，完成后确认插件已启用并告诉我结果。

## 使用澜砥提供商

1. 打开 **设置 → 模型 → 添加模型提供商**。
2. 在 **第三方模型提供商** 下拉框中选择 **antiy-landi**。
3. 在 **API 密钥** 栏填写 Token 并保存，然后在会话的模型选择器中选择模型。

![第三方模型提供商下拉列表中的 antiy-landi](images/002.png)

预设地址为 `https://zapi.avlcode.cn/v1`。首次保存 Token 时，如果未手动指定模型，插件会从 `GET /v1/models` 获取该账号的可用模型。列表包含 **澜砥 N2.7-Preview** 时优先将它设为默认，否则使用服务端返回的第一个模型。推理请求直接发送至 `POST /v1/delta`。

## 使用自定义 AVL Delta 服务

如果你有自己的 AVL Delta 服务，可在 **设置 → 模型 → 添加模型提供商 → 自定义模型 API** 中配置；已有的自定义提供商也可以直接编辑。

填写提供商 ID、显示名称和 API 地址，在 **API 协议** 下拉框中选择 **AVL Delta**，填写服务所需的密钥。点击 **获取可用模型** 或手动添加模型 ID，保存后即可在会话中使用。服务端需支持 AVL Delta 的 Chat 格式 JSON 响应；当前版本在一轮生成结束后显示回答。

![自定义模型设置：API 地址、AVL Delta 协议选项和模型目录](images/003.png)

## 许可证

本项目使用 [MIT 许可证](LICENSE)，包含基于 DeepSeek Harness 模型适配器实现的代码。
