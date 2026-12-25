const tools = new Map();

export function registerTool(name, definition) {
  if (typeof name !== "string" || !/^[a-z][a-z0-9_]{0,31}$/.test(name)) {
    throw new Error("工具名称不合法");
  }
  if (tools.has(name)) throw new Error(`工具已注册：${name}`);
  if (!definition || typeof definition.execute !== "function") {
    throw new Error("工具必须提供 execute 函数");
  }
  tools.set(name, Object.freeze({
    description: String(definition.description || ""),
    validate: typeof definition.validate === "function" ? definition.validate : () => true,
    execute: definition.execute
  }));
}

export function getTool(name) {
  return tools.get(name);
}

export function listTools() {
  return [...tools.entries()].map(([name, tool]) => ({
    name, description: tool.description
  }));
}
