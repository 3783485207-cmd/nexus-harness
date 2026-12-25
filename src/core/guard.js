const SECRET_PATTERNS = [
  /(?:api[_-]?key|access[_-]?token|refresh[_-]?token|password|passwd|secret)["\s]*[:=]["\s]*[^"\s,;}]+/i,
  /sk-[A-Za-z0-9_-]{16,}/,
  /Bearer\s+[A-Za-z0-9._~-]{12,}/i
];
export function inspectSensitive(value) {
  const text = typeof value === "string" ? value : JSON.stringify(value);
  return SECRET_PATTERNS.some(pattern => pattern.test(text));
}
export function assertSafePayload(value) {
  if (inspectSensitive(value)) throw new Error("输入疑似包含密钥、密码或令牌；已阻止执行");
  return true;
}
