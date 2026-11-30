# 澜砥 AVL Delta 协议适配器

在 DeepSeek Harness（DSH）中选择 **antiy-landi**，填入 Token，即可获取账号可用的澜砥模型。插件已预设服务地址和 **AVL Delta** 协议，会话请求直接发送到澜砥服务。使用自有服务时，也可以在自定义模型设置中选择同一协议。

AVL Delta 可以减少多轮对话的上行流量。例如，第二轮提问时，如果服务端已缓存系统提示词和第一轮对话，插件只需发送缓存引用和新增内容。如果服务端返回 `409 delta_blocks_missing`，插件会向同一端点重发一次完整请求。

## 安装

机构版 npm 包为 **`@antiylabs/avl-delta-dsh`**。当前版本 **0.3.3**，适配 **DeepSeek Harness 0.2.2-rc.5**。插件启用后即可配置模型，无需重启 DSH。

### 桌面端

打开 **插件 → 添加插件**，任选一种来源，输入对应内容并确认安装。

| 安装来源 | 输入内容 |
| --- | --- |
| npm 机构包（推荐） | `@antiylabs/avl-delta-dsh` |
| GitHub 仓库 | `https://github.com/avlcode/avl-delta-dsh.git` |

安装后打开插件详情。如果组件尚未启用，打开组件开关。看到 **运行中** 后，前往 **设置 → 模型**，在第三方模型提供商中选择 **antiy-landi**。

### 命令行（Web 等 profile）

从 npm 安装到 `web` profile：

```sh
dsh plugin --profile web add @antiylabs/avl-delta-dsh
```

也可以从 GitHub 安装：

```sh
dsh plugin --profile web add git+https://github.com/avlcode/avl-delta-dsh.git
```

将 `web` 替换为实际使用的 profile 名称。桌面端请使用插件管理器安装。

### 让 AI 帮你安装

> 请在我当前使用的 DeepSeek Harness 中安装并启用「澜砥 AVL Delta 协议适配器」（npm 包名 `@antiylabs/avl-delta-dsh`）。桌面端使用插件管理器，Web 端使用当前 profile 的 `dsh plugin` 命令。如果 npm 源不可用，请从 `https://github.com/avlcode/avl-delta-dsh.git` 安装。完成后确认组件是否显示「运行中」。

![澜砥 AVL Delta 协议适配器安装后的插件页面](https://raw.githubusercontent.com/avlcode/avl-delta-dsh/main/images/001.png)

## 配置澜砥模型

1. 打开 **设置 → 模型 → 添加模型提供商**，在 **第三方模型提供商** 中选择 **antiy-landi**。
2. 在 **API 密钥** 栏填写 Token 并保存。插件会从 `GET /v1/models` 获取该账号可用的模型。
3. 打开会话即可使用默认模型，也可以在模型选择器中切换。首次保存时，如果未手动指定默认模型，插件优先选择 **澜砥 N2.7-Preview**；若该模型不在列表中，则使用服务端返回的第一个模型。

![第三方模型提供商下拉列表中的 antiy-landi](https://raw.githubusercontent.com/avlcode/avl-delta-dsh/main/images/002.png)

预设 API 地址为 `https://zapi.avlcode.cn/v1`，推理请求使用 `POST /v1/delta`。

## 配置自定义 AVL Delta 服务

1. 在 **设置 → 模型** 中编辑已有的自定义提供商，或选择 **添加模型提供商 → 自定义模型 API**。
2. 填写提供商 ID、显示名称和 API 地址，在 **API 协议** 下拉框中选择 **AVL Delta**，并填写服务所需的密钥。
3. 点击 **获取可用模型** 或手动添加模型 ID，保存后在会话中选择该模型。后续请求会自动使用 AVL Delta。

![自定义模型设置：API 地址、AVL Delta 协议选项和模型目录](https://raw.githubusercontent.com/avlcode/avl-delta-dsh/main/images/003.png)

自定义服务需支持 AVL Delta 的 Chat 格式 JSON 响应。当前版本在一轮生成完成后显示回答。

## 许可证

本项目使用 [MIT 许可证](https://github.com/avlcode/avl-delta-dsh/blob/main/LICENSE)，包含基于 DeepSeek Harness 模型适配器实现的代码。
