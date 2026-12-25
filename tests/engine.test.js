import test from "node:test";
import assert from "node:assert/strict";
import { registerTool } from "../src/tools/registry.js";
import { Logger } from "../src/logs/logger.js";
import { HarnessEngine } from "../src/core/engine.js";
import "../src/tools/builtin.js";

function makeEngine(options = {}) {
  const logger = new Logger();
  const engine = new HarnessEngine({
    logger,
    persist: async () => true,
    maxCalls: 3,
    timeoutMs: 100,
    ...options
  });
  return { engine, logger };
}

test("runs a registered local echo tool and records result", async () => {
  const { engine } = makeEngine();
  await engine.run([{ tool: "echo", args: { text: "hello" } }]);
  assert.equal(engine.state.status, "completed");
  assert.deepEqual(engine.state.results[0].result, { text: "hello" });
  assert.equal(engine.state.executionCount, 1);
});

test("rejects an unknown tool", async () => {
  const { engine } = makeEngine();
  await assert.rejects(
    engine.run([{ tool: "not_registered", args: {} }]),
    /未注册的工具/
  );
  assert.equal(engine.state.status, "idle");
});

test("rejects invalid tool arguments", async () => {
  const { engine } = makeEngine();
  await assert.rejects(
    engine.run([{ tool: "echo", args: { text: 123 } }]),
    /参数验证失败/
  );
});

test("rejects a plan above the configured call limit", async () => {
  const { engine } = makeEngine({ maxCalls: 2 });
  await assert.rejects(
    engine.run([
      { tool: "time", args: {} },
      { tool: "time", args: {} },
      { tool: "time", args: {} }
    ]),
    /任务步骤必须为/
  );
});

test("marks a task as failed when a tool times out", async () => {
  registerTool("test_slow", {
    description: "test timeout",
    validate: () => true,
    execute: () => new Promise(() => {})
  });
  const { engine } = makeEngine({ timeoutMs: 10 });
  await assert.rejects(
    engine.run([{ tool: "test_slow", args: {} }]),
    /工具执行超时/
  );
  assert.equal(engine.state.status, "error");
});

test("restores an interrupted snapshot without auto-running it", () => {
  const { engine } = makeEngine();
  const restored = engine.restore({
    taskId: "snapshot-1",
    status: "running",
    currentStep: 1,
    totalSteps: 2,
    executionCount: 1
  });
  assert.equal(restored.status, "interrupted");
  assert.equal(engine.running, false);
});
