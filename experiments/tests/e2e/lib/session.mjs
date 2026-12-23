/** One DevTools session: commands with replies, and events. */
export class Session {
  constructor(ws) {
    this.ws = ws; this.id = 0; this.pending = new Map(); this.listeners = new Map();
    ws.onmessage = (raw) => {
      const m = JSON.parse(raw);
      if (m.id && this.pending.has(m.id)) {
        const { resolve, reject, method } = this.pending.get(m.id); this.pending.delete(m.id);
        m.error ? reject(new Error(method + ': ' + m.error.message)) : resolve(m.result);
      } else if (m.method) (this.listeners.get(m.method) || []).forEach((fn) => fn(m.params));
    };
  }
  send(method, params) {
    const id = ++this.id;
    return new Promise((resolve, reject) => { this.pending.set(id, { resolve, reject, method }); this.ws.send(JSON.stringify({ id, method, params: params || {} })); });
  }
  on(method, fn) { if (!this.listeners.has(method)) this.listeners.set(method, []); this.listeners.get(method).push(fn); }
  waitFor(method, ms) {
    return new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error('Timed out waiting for ' + method)), ms || 15000);
      const fn = (p) => { clearTimeout(t); this.listeners.set(method, (this.listeners.get(method) || []).filter((x) => x !== fn)); resolve(p); };
      this.on(method, fn);
    });
  }
}
