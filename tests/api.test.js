import test from 'node:test';
import assert from 'node:assert/strict';
import { ModelClient, normalizeEndpoint } from '../src/api.js';

const response = payload => ({ ok: true, status: 200, text: async () => JSON.stringify(payload) });
test('normalizes base URL without duplicating endpoint', () => {
  assert.equal(normalizeEndpoint('https://example.test/v1/'), 'https://example.test/v1/chat/completions');
  assert.equal(normalizeEndpoint('https://example.test/v1/chat/completions'), 'https://example.test/v1/chat/completions');
});
test('model autonomously calls tool, receives result, then answers', async () => {
  const requests = [];
  const fetchImpl = async (_url, options) => {
    const body = JSON.parse(options.body); requests.push(body);
    if (requests.length === 1) return response({ choices: [{ message: { role: 'assistant', content: null, tool_calls: [{ id: 'call_1', type: 'function', function: { name: 'calculator', arguments: '{"expression":"(128 * 37) + 945"}' } }] } }] });
    assert.equal(body.messages.at(-1).role, 'tool');
    assert.equal(body.messages.at(-1).tool_call_id, 'call_1');
    assert.equal(JSON.parse(body.messages.at(-1).content).result, 5681);
    return response({ choices: [{ message: { role: 'assistant', content: '结果是 5681。' } }] });
  };
  const events = [];
  const client = new ModelClient({ baseUrl: 'https://example.test/v1', model: 'test-model', apiKey: 'test-key', fetchImpl, onEvent: e => events.push(e) });
  assert.equal(await client.run('帮我计算 (128 * 37) + 945'), '结果是 5681。');
  assert.equal(requests.length, 2);
  assert.equal(requests[0].tool_choice, 'auto');
  assert.ok(events.some(e => e.type === 'decision'));
  assert.ok(events.some(e => e.type === 'tool_result'));
});
test('rejects empty prompt', async () => {
  const client = new ModelClient({ baseUrl: 'https://example.test/v1', model: 'm', apiKey: 'k', fetchImpl: async () => response({}) });
  await assert.rejects(() => client.run('  '), /任务内容不能为空/);
});
test('returns tool error to model instead of crashing loop', async () => {
  let n = 0;
  const fetchImpl = async (_url, options) => {
    n++;
    if (n === 1) return response({ choices: [{ message: { role: 'assistant', tool_calls: [{ id: 'bad_1', type: 'function', function: { name: 'unknown_tool', arguments: '{}' } }] } }] });
    const body = JSON.parse(options.body);
    assert.match(body.messages.at(-1).content, /白名单/);
    return response({ choices: [{ message: { role: 'assistant', content: '工具不可用。' } }] });
  };
  const client = new ModelClient({ baseUrl: 'https://example.test/v1', model: 'm', apiKey: 'k', fetchImpl });
  assert.equal(await client.run('执行任务'), '工具不可用。');
});
