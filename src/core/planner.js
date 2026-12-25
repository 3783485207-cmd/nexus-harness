import { getTool } from "../tools/registry.js";
import { assertSafePayload } from "./guard.js";

export function parsePlan(input, { maxSteps = 5 } = {}) {
  let parsed;
  try { parsed = typeof input === "string" ? JSON.parse(input) : input; }
  catch { throw new Error("计划不是有效 JSON"); }
  const plan = Array.isArray(parsed) ? parsed : parsed?.steps;
  if (!Array.isArray(plan) || plan.length < 1 || plan.length > maxSteps) {
    throw new Error(`计划必须包含 1 至 ${maxSteps} 个步骤`);
  }
  return plan.map((step, index) => {
    if (!step || typeof step.tool !== "string" || !step.args || typeof step.args !== "object" || Array.isArray(step.args)) {
      throw new Error(`第 ${index + 1} 步格式错误`);
    }
    assertSafePayload(step.args);
    const tool = getTool(step.tool);
    if (!tool) throw new Error(`第 ${index + 1} 步使用未授权工具：${step.tool}`);
    if (!tool.validate(step.args)) throw new Error(`第 ${index + 1} 步参数验证失败：${step.tool}`);
    return { tool: step.tool, args: step.args };
  });
}
