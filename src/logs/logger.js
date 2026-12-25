export class Logger {
  constructor(onEntry = () => {}) {
    this.entries = [];
    this.onEntry = onEntry;
  }
  write(level, message, detail = null) {
    const entry = {
      id: globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`,
      time: new Date().toISOString(),
      level,
      message: String(message).slice(0, 500),
      detail
    };
    this.entries.unshift(entry);
    if (this.entries.length > 300) this.entries.length = 300;
    this.onEntry(entry);
    return entry;
  }
  clear() { this.entries = []; }
}
