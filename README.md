# Nexus Harness v2.0.0

纯前端、本地沙盒式 AI Harness 原型。默认无需 API Key、无需后端，不连接微连正式站点、数据库或真实聊天记录。

## 运行

推荐使用 Node.js 18+：

```bash
npm test
npm run serve
```

然后访问 `http://localhost:4173`。也可用任意静态 HTTP 服务器托管项目根目录。不要直接用 `file://` 打开，因为 ES Modules 与 IndexedDB 在不同浏览器中的限制可能导致功能不可用。

## 使用

- `echo: Hello`：回显文本
- `count: hello`：统计字符
- `time`：显示浏览器本地时间
- JSON 计划：`[{"tool":"echo","args":{"text":"Hello"}},{"tool":"count","args":{"text":"Nexus"}}]`

只允许注册表中的工具。计划在执行前整体校验；每步有超时；支持停止、日志和 IndexedDB 快照。恢复运行中快照时标记为 interrupted，不自动重放步骤，以避免重复副作用。

## 安全边界

敏感字符串拦截是启发式基础防护，可能误报或漏报。不要输入 API Key、密码、令牌、个人信息或真实聊天记录。浏览器端不适合保存生产密钥。当前项目不提供在线模型连接。

## 测试与限制

运行 `npm test` 执行 Node 内置测试。浏览器兼容性、移动端布局、IndexedDB 在具体设备上的行为仍需人工验证。项目没有接入比赛正式任务；正式测试任务以主办方公告为准。

## 许可证

本项目代码以 MIT License 发布，见 `LICENSE`。
