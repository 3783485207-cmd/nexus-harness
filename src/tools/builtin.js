import { registerTool } from "./registry.js";

registerTool("echo", {
  description: "原样返回文本（本地演示）",
  validate: args => typeof args.text === "string" && args.text.length <= 1000,
  execute: async args => ({ text: args.text })
});

registerTool("count", {
  description: "统计文本字符数（本地演示）",
  validate: args => typeof args.text === "string" && args.text.length <= 1000,
  execute: async args => ({ characters: [...args.text].length })
});

registerTool("time", {
  description: "读取浏览器本地时间",
  validate: args => Object.keys(args).length === 0,
  execute: async () => ({ localTime: new Date().toLocaleString() })
});
