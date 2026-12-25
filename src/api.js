import { getToolSchemas, executeTool } from './tools.js';

const SYSTEM_PROMPT = `你是 Nexus Harness 的自主任务助手。用户只需要用自然语言描述目标，不需要知道工具名称，也不需要手动选择或编写工具调用。
你应自行判断是否需要工具：需要计算时调用 calculator，需要当前时间时调用 get_current_time，需要统计文本时调用 text_stats。工具调用由你发起，宿主程序会自动执行白名单工具并把结果回传给你，然后你继续推理并给出最终答复。
不得声称执行了未实际调用的工具；必须以工具返回结果为准。工具失败时说明失败原因，不得伪造结果。简单闲聊可直接回答。`;

function normalizeEndpoint(baseUrl) {
  const value = String(baseUrl || '').trim().replace(/\/+$/, '');
  if (!/^https?:\/\//i.test(value)) throw new Error('API Base URL 必须以 http:// 或 https:// 开头');
  return value.endsWith('/chat/completions') ? value : `${value}/chat/completions`;
}

export class ModelClient {
  constructor({ baseUrl, model, apiKey, timeoutMs = 45000, maxRounds = 8, onEvent = () => {}, signal, fetchImpl = (input, init) => globalThis.fetch(input, init) }) {
    this.endpoint = normalizeEndpoint(baseUrl);
    this.model = String(model || '').trim();
    this.apiKey = String(apiKey || '').trim();
    this.timeoutMs = timeoutMs;
    this.maxRounds = maxRounds;
    this.onEvent = onEvent;
    this.signal = signal;
    this.fetchImpl = fetchImpl;
    this.messages = [];
    if (!this.model) throw new Error('模型名称不能为空');
    if (!this.apiKey) throw new Error('API Key 不能为空');
    if (typeof this.fetchImpl !== 'function') throw new Error('当前环境不支持 fetch');
  }

  async request(round) {
    if (this.signal?.aborted) throw this.signal.reason || new Error('任务已停止');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(new Error(`第 ${round} 轮请求超时`)), this.timeoutMs);
    const abort = () => controller.abort(this.signal.reason || new Error('用户停止任务'));
    this.signal?.addEventListener('abort', abort, { once: true });
    try {
      const response = await this.fetchImpl(this.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${this.apiKey}` },
        body: JSON.stringify({
          model: this.model,
          messages: this.messages,
          tools: getToolSchemas(),
          tool_choice: 'auto'
        }),
        signal: controller.signal
      });
      const raw = await response.text();
      let data;
      try { data = JSON.parse(raw); }
      catch { throw new Error(`接口返回非 JSON（HTTP ${response.status}）：${raw.slice(0, 300)}`); }
      if (!response.ok) throw new Error(`API HTTP ${response.status}：${data?.error?.message || raw.slice(0, 300)}`);
      const message = data?.choices?.[0]?.message;
      if (!message || typeof message !== 'object') throw new Error('API 响应缺少 choices[0].message');
      return message;
    } catch (error) {
      if (controller.signal.aborted) {
        if (this.signal?.aborted) throw this.signal.reason || new Error('用户停止任务');
        throw new Error(`第 ${round} 轮请求超时（${this.timeoutMs}ms）`);
      }
      throw error;
    } finally {
      clearTimeout(timer);
      this.signal?.removeEventListener('abort', abort);
    }
  }

  async run(prompt) {
    const task = String(prompt || '').trim();
    if (!task) throw new Error('任务内容不能为空');
    this.messages = [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: task }
    ];

    for (let round = 1; round <= this.maxRounds; round++) {
      if (this.signal?.aborted) throw this.signal.reason || new Error('任务已停止');
      this.onEvent({ type: 'request', round, messages: this.messages.length });
      const message = await this.request(round);
      this.messages.push(message);

      const calls = message.tool_calls;
      if (!Array.isArray(calls) || calls.length === 0) {
        const answer = typeof message.content === 'string' && message.content.trim()
          ? message.content
          : '模型没有返回文字答复。';
        this.onEvent({ type: 'final', answer, round });
        return answer;
      }

      this.onEvent({ type: 'decision', round, count: calls.length, message: '模型已自主决定调用工具' });
      for (const call of calls) {
        if (this.signal?.aborted) throw this.signal.reason || new Error('任务已停止');
        const id = call?.id;
        const name = call?.function?.name;
        if (typeof id !== 'string' || !id || typeof name !== 'string' || !name) {
          throw new Error('模型返回的工具调用缺少有效 id 或工具名称');
        }
        let args;
        let result;
        try {
          args = JSON.parse(call.function.arguments || '{}');
          if (!args || typeof args !== 'object' || Array.isArray(args)) throw new Error('工具参数必须是 JSON 对象');
          this.onEvent({ type: 'tool_start', name, args, id, round });
          result = await executeTool(name, args);
          this.onEvent({ type: 'tool_result', name, result, id, round });
        } catch (error) {
          result = { error: String(error?.message || error) };
          this.onEvent({ type: 'tool_error', name, error: result.error, id, round });
        }
        this.messages.push({ role: 'tool', tool_call_id: id, name, content: JSON.stringify(result) });
      }
    }
    throw new Error(`超过最大模型决策轮数（${this.maxRounds}），为防止无限循环已停止。`);
  }
}

export { normalizeEndpoint };
