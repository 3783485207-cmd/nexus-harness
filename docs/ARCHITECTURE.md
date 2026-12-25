# Architecture v2.0

- UI：输入本地指令或 JSON 计划，展示任务状态、进度和日志。
- Planner：解析 JSON 并在执行前校验步骤数、工具白名单和参数。
- Guard：对常见密钥/令牌模式做启发式拦截。
- Engine：串行执行、单任务锁、超时、停止信号、逐步快照。
- Recovery：恢复快照时将 running 标记为 interrupted，不自动重放。
- Registry：显式工具白名单。
- Persistence：IndexedDB 保存最近任务快照。

信任边界：所有代码都在用户浏览器内运行；页面脚本可访问用户输入。不要在此原型中输入任何秘密。
