export class ContextStore {
  constructor({ maxItems = 40, maxChars = 12000 } = {}) {
    this.maxItems = maxItems; this.maxChars = maxChars; this.items = [];
  }
  add(role, content) {
    if (!['system','user','assistant','tool'].includes(role)) throw new Error('上下文角色非法');
    const item = { role, content: String(content).slice(0, this.maxChars), at: Date.now() };
    this.items.push(item);
    while (this.items.length > this.maxItems || this.size() > this.maxChars) this.items.shift();
    return item;
  }
  size() { return this.items.reduce((n, x) => n + x.content.length, 0); }
  snapshot() { return this.items.map(x => ({ ...x })); }
  clear() { this.items = []; }
}
