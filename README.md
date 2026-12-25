# Nexus Harness 2.2.0

一个纯前端、可静态部署的自主工具调用 Harness。用户只需输入自然语言目标；模型自行判断是否需要工具并发起调用，宿主程序自动执行并回传结果。与早期仅返回固定演示内容的版本不同，本版本通过 OpenAI-compatible Chat Completions API 发起真实模型请求，并实现模型发起工具调用、浏览器执行白名单工具、工具结果回传模型、模型继续决策/最终回答的闭环。

## 功能
- 可配置 API Base URL、模型名称、API Key。
- 真实 `POST /chat/completions` 请求，携带 `tools` 与 `tool_choice: auto`。
- 用户不需要手动扮演 AI 或选择工具：模型自主产生 `tool_calls`，宿主程序自动执行白名单工具，再以 `role: tool` 和 `tool_call_id` 回传结果，模型继续决策并输出最终答复。
- 工具白名单：`calculator`、`get_current_time`、`text_stats`。
- 计算器使用受限解析器，不使用 `eval`；限制表达式长度、运算字符和结果范围。
- 请求超时、手动停止、HTTP/API/JSON 错误处理、工具循环轮数上限。
- 执行轨迹展示请求轮次、工具参数、工具结果、错误和最终回答。
- 只在 localStorage 保存 Base URL 与模型名；API Key 仅驻留当前页面内存，不写入存储。

## 运行
需要现代浏览器。ES Modules 应通过 HTTP(S) 服务运行，不要直接双击 `index.html`。

```bash
python3 -m http.server 8080
```
打开 `http://localhost:8080`。也可部署到任意静态网站托管服务。

## 接口要求
服务端须兼容 OpenAI Chat Completions：`POST {Base URL}/chat/completions`，支持 `Authorization: Bearer ...`、`tools`、`tool_calls` 和 `role: tool` 消息。若服务端不支持工具调用，本项目会显示 API 错误或无法完成工具闭环。浏览器直连还要求接口允许当前网站来源的 CORS 请求。

## 安全边界
**不要将含真实密钥的页面公开部署。** 纯前端应用无法对用户隐藏 API Key；任何访问页面的人都可能检查运行环境或网络请求。当前输入的 Key 不持久化，但仍会被发送到所配置的 API 服务。公开演示建议增加自有服务端代理、身份验证、速率限制、额度限制与日志脱敏。不要把 Key 写进源码、仓库、截图或提交材料。

本项目不连接微连正式站点、数据库、账号体系或真实聊天记录。所有工具均为本地、只读/纯计算操作。

## 测试
```bash
npm test
```
测试覆盖计算器优先级、括号、指数、注入字符拒绝、除零拒绝、文本统计、未知工具拒绝和时间工具格式。真实 API 联调需使用你有权使用的接口与密钥，属于环境相关测试；未配置接口时不宣称真实模型链路已通过。

## 已知限制
- 只支持 OpenAI-compatible Chat Completions 的工具调用协议，不保证兼容 Responses API 或各厂商非标准协议。
- 真实 API 联调依赖网络、有效模型权限、服务端 CORS 与工具调用支持。
- 纯前端直连不适合公开场景保管密钥；生产部署应使用服务端代理。
- 页面刷新会清空内存中的 API Key；执行历史仅保留在当前页面内存中，不做自动持久化。
- 浏览器时间工具使用访问者设备时间，不代表可信服务器时间。

## 来源与许可证
核心代码为本项目原创实现；未引入第三方运行时库。使用 MIT License，见 `LICENSE`。
