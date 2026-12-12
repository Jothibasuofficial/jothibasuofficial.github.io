/**
 * Minimal, zero-dependency Chrome DevTools Protocol driver for e2e tests.
 * Launches headless Chrome, speaks CDP over a hand-rolled WebSocket client
 * (Node 20 has no global WebSocket) and exposes a small Page API.
 *
 *   const browser = await Browser.launch();
 *   const page = await browser.newPage({ width: 1440, height: 900 });
 *   await page.goto(url); await page.click('#go'); await page.eval('document.title');
 */
import { spawn } from 'node:child_process';
import { request } from 'node:http';
import { randomBytes } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
  '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser',
].filter(Boolean);

/* ------------------------------------------------------------ WebSocket */
class Socket {
  static connect(wsUrl) {
    const u = new URL(wsUrl);
    return new Promise((resolve, reject) => {
      const req = request({ host: u.hostname, port: u.port, path: u.pathname + u.search, headers: { Connection: 'Upgrade', Upgrade: 'websocket', 'Sec-WebSocket-Version': '13', 'Sec-WebSocket-Key': randomBytes(16).toString('base64') } });
      req.on('upgrade', (res, sock) => resolve(new Socket(sock)));
      req.on('error', reject);
      req.end();
    });
  }
  constructor(sock) {
    this.sock = sock; this.buf = Buffer.alloc(0); this.frags = []; this.onmessage = null; this.onclose = null;
    sock.setNoDelay(true);
    sock.on('data', (d) => { this.buf = Buffer.concat([this.buf, d]); this.parse(); });
    sock.on('close', () => this.onclose && this.onclose());
    sock.on('error', () => {});
  }
  parse() {
    for (;;) {
      if (this.buf.length < 2) return;
      const b0 = this.buf[0], b1 = this.buf[1];
      let len = b1 & 0x7f, off = 2;
      if (len === 126) { if (this.buf.length < 4) return; len = this.buf.readUInt16BE(2); off = 4; }
      else if (len === 127) { if (this.buf.length < 10) return; len = Number(this.buf.readBigUInt64BE(2)); off = 10; }
      if (this.buf.length < off + len) return;
      const payload = this.buf.subarray(off, off + len);
      this.buf = this.buf.subarray(off + len);
      const op = b0 & 0x0f, fin = b0 & 0x80;
      if (op === 0x8) { this.sock.end(); return; }
      if (op === 0x9) { this.frame(0xa, payload); continue; }
      if (op === 0x1 || op === 0x0) {
        this.frags.push(Buffer.from(payload));
        if (fin) { const msg = Buffer.concat(this.frags).toString('utf8'); this.frags = []; this.onmessage && this.onmessage(msg); }
      }
    }
  }
  frame(op, data) {
    const payload = Buffer.isBuffer(data) ? data : Buffer.from(data);
    const len = payload.length;
    const head = len < 126 ? Buffer.from([0x80 | op, 0x80 | len]) : len < 65536 ? Buffer.from([0x80 | op, 0x80 | 126, len >> 8, len & 255]) : (() => { const b = Buffer.alloc(10); b[0] = 0x80 | op; b[1] = 0x80 | 127; b.writeBigUInt64BE(BigInt(len), 2); return b; })();
    const mask = randomBytes(4);
    const body = Buffer.alloc(len);
    for (let i = 0; i < len; i++) body[i] = payload[i] ^ mask[i & 3];
    this.sock.write(Buffer.concat([head, mask, body]));
  }
  send(text) { this.frame(0x1, text); }
  close() { try { this.frame(0x8, Buffer.alloc(0)); this.sock.end(); } catch (e) { /* ignore */ } }
}

/* ------------------------------------------------------------ CDP session */
class Session {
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

/* ------------------------------------------------------------ Page */
export class Page {
  constructor(session, info) {
    this.s = session; this.info = info; this.errors = []; this.logs = [];
    session.on('Runtime.exceptionThrown', (p) => this.errors.push('Uncaught: ' + ((p.exceptionDetails.exception && p.exceptionDetails.exception.description) || p.exceptionDetails.text).split('\n').slice(0, 3).join(' | ')));
    session.on('Runtime.consoleAPICalled', (p) => {
      const text = p.args.map((a) => a.value !== undefined ? a.value : a.description || a.type).join(' ');
      this.logs.push(p.type + ': ' + text);
      if (p.type === 'error' || p.type === 'assert') this.errors.push('console.' + p.type + ': ' + text);
    });
    session.on('Log.entryAdded', (p) => { if (p.entry.level === 'error' && !/favicon/.test(p.entry.url || '')) this.errors.push('log: ' + p.entry.text + (p.entry.url ? ' (' + p.entry.url + ')' : '')); });
    session.on('Network.responseReceived', (p) => { const r = p.response; if (r.status >= 400 && /^https?:\/\/(127\.0\.0\.1|localhost)/.test(r.url)) this.errors.push('HTTP ' + r.status + ' ' + r.url); });
    session.on('Network.loadingFailed', (p) => { if (!p.canceled && p.type !== 'Ping') this.errors.push('Failed to load (' + p.errorText + ') ' + (this._reqs.get(p.requestId) || p.requestId)); });
    this._reqs = new Map();
    session.on('Network.requestWillBeSent', (p) => this._reqs.set(p.requestId, p.request.url));
  }

  async init(viewport) {
    await Promise.all(['Page.enable', 'Runtime.enable', 'Log.enable', 'Network.enable'].map((m) => this.s.send(m)));
    await this.viewport(viewport || {});
  }

  async viewport({ width = 1440, height = 900, mobile = false, reducedMotion = false } = {}) {
    this.width = width; this.height = height;
    await this.s.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
    await this.s.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: reducedMotion ? 'reduce' : 'no-preference' }] });
    if (mobile) await this.s.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  }

  async goto(url, { waitFor = 'load', timeout = 30000 } = {}) {
    this.errors = []; this.logs = [];
    const loaded = this.s.waitFor('Page.loadEventFired', timeout);
    const r = await this.s.send('Page.navigate', { url });
    if (r.errorText) throw new Error('Navigation failed: ' + r.errorText);
    await loaded;
    if (waitFor === 'jb') await this.waitFor('window.JB && JB.boot && JB.boot.booted', timeout);
    await this.sleep(150);
  }

  async eval(expression, { awaitPromise = true } = {}) {
    const fn = typeof expression === 'function' ? '(' + expression.toString() + ')()' : expression;
    const r = await this.s.send('Runtime.evaluate', { expression: fn, returnByValue: true, awaitPromise, userGesture: true });
    if (r.exceptionDetails) throw new Error('eval failed: ' + ((r.exceptionDetails.exception && r.exceptionDetails.exception.description) || r.exceptionDetails.text) + '\n  in: ' + String(fn).slice(0, 200));
    return r.result.value;
  }

  async waitFor(predicate, timeout = 10000, interval = 60) {
    const expr = typeof predicate === 'function' ? '(' + predicate.toString() + ')()' : predicate;
    const end = Date.now() + timeout;
    for (;;) {
      let ok = false;
      try { ok = await this.eval('!!(' + expr + ')'); } catch (e) { ok = false; }
      if (ok) return true;
      if (Date.now() > end) throw new Error('waitFor timed out: ' + String(expr).slice(0, 160));
      await this.sleep(interval);
    }
  }

  async exists(sel) { return this.eval(`!!document.querySelector(${JSON.stringify(sel)})`); }
  async text(sel) { return this.eval(`(document.querySelector(${JSON.stringify(sel)})||{}).textContent`); }
  async count(sel) { return this.eval(`document.querySelectorAll(${JSON.stringify(sel)}).length`); }

  /** Centre of an element after scrolling it into view and waiting until it stops moving (reveal/FLIP animations). */
  async box(sel) {
    const s = JSON.stringify(sel);
    const b = await this.eval(`(async () => {
      const el = document.querySelector(${s}); if (!el) return null;
      el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
      const rect = () => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; };
      const frame = () => new Promise((r) => requestAnimationFrame(() => r()));
      let prev = rect(), stable = 0;
      for (let i = 0; i < 90 && stable < 3; i++) { await frame(); const cur = rect(); stable = Math.abs(cur.x - prev.x) < 0.5 && Math.abs(cur.y - prev.y) < 0.5 ? stable + 1 : 0; prev = cur; }
      return prev;
    })()`);
    if (!b) throw new Error('No element matches ' + sel);
    if (!b.w || !b.h) throw new Error('Element is not visible: ' + sel);
    return b;
  }

  /** Real pointer click at the element centre (exercises hit-testing, not just .click()). */
  async click(sel) {
    const { x, y } = await this.box(sel);
    await this.mouse('mouseMoved', x, y);
    await this.mouse('mousePressed', x, y, { button: 'left', clickCount: 1 });
    await this.mouse('mouseReleased', x, y, { button: 'left', clickCount: 1 });
    await this.sleep(60);
  }

  async hover(sel) { const { x, y } = await this.box(sel); await this.mouse('mouseMoved', x, y); await this.sleep(60); }
  mouse(type, x, y, extra) { return this.s.send('Input.dispatchMouseEvent', Object.assign({ type, x, y, button: 'none', pointerType: 'mouse' }, extra)); }

  async drag(sel, dx, dy, steps = 8) {
    const { x, y } = await this.box(sel);
    await this.mouse('mouseMoved', x, y);
    await this.mouse('mousePressed', x, y, { button: 'left', buttons: 1, clickCount: 1 });
    for (let i = 1; i <= steps; i++) await this.mouse('mouseMoved', x + (dx * i) / steps, y + (dy * i) / steps, { button: 'left', buttons: 1 });
    await this.mouse('mouseReleased', x + dx, y + dy, { button: 'left', clickCount: 1 });
  }

  /** Type text into the focused element (or `sel`). */
  async type(sel, text) {
    if (sel) await this.eval(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); el.focus(); if ('value' in el) el.value = ''; })()`);
    await this.s.send('Input.insertText', { text });
    await this.sleep(60);
  }

  /** Press a key: 'Enter', 'Escape', 'ArrowDown', '/', 'k' with modifiers { meta, ctrl, shift, alt }. */
  async press(key, mods = {}) {
    const NAMED = { Enter: [13, '\r'], Escape: [27, ''], Tab: [9, ''], Backspace: [8, ''], ArrowUp: [38, ''], ArrowDown: [40, ''], ArrowLeft: [37, ''], ArrowRight: [39, ''], Home: [36, ''], End: [35, ''], ' ': [32, ' '], Space: [32, ' '] };
    const [code, text] = NAMED[key] || [key.toUpperCase().charCodeAt(0), key];
    const k = key === 'Space' ? ' ' : key;
    const modifiers = (mods.alt ? 1 : 0) | (mods.ctrl ? 2 : 0) | (mods.meta ? 4 : 0) | (mods.shift ? 8 : 0);
    const base = { key: k, windowsVirtualKeyCode: code, modifiers, code: k.length === 1 ? (/[a-z]/i.test(k) ? 'Key' + k.toUpperCase() : '') : k };
    await this.s.send('Input.dispatchKeyEvent', Object.assign({ type: text && !modifiers ? 'keyDown' : 'rawKeyDown', text: modifiers & ~8 ? undefined : text }, base));
    await this.s.send('Input.dispatchKeyEvent', Object.assign({ type: 'keyUp' }, base));
    await this.sleep(60);
  }

  async screenshot(path, { fullPage = false } = {}) {
    const params = { format: 'png', captureBeyondViewport: fullPage };
    if (fullPage) {
      const h = await this.eval('Math.min(document.documentElement.scrollHeight, 6000)');
      params.clip = { x: 0, y: 0, width: this.width, height: h, scale: 1 };
    }
    const { data } = await this.s.send('Page.captureScreenshot', params);
    writeFileSync(path, Buffer.from(data, 'base64'));
    return path;
  }

  sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }
}

/* ------------------------------------------------------------ Browser */
function http(method, port, path) {
  return new Promise((resolve, reject) => {
    const req = request({ host: '127.0.0.1', port, path, method }, (res) => { let b = ''; res.on('data', (d) => (b += d)); res.on('end', () => { try { resolve(JSON.parse(b)); } catch (e) { resolve(b); } }); });
    req.on('error', reject); req.end();
  });
}

export class Browser {
  static async launch({ headless = true } = {}) {
    const bin = CHROME_CANDIDATES.find((p) => existsSync(p));
    if (!bin) throw new Error('No Chrome/Chromium found. Set CHROME_PATH.');
    const profile = mkdtempSync(join(tmpdir(), 'jb-e2e-'));
    const args = ['--remote-debugging-port=0', '--user-data-dir=' + profile, '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--window-size=1440,900', 'about:blank'];
    if (headless) args.unshift('--headless=new');
    const proc = spawn(bin, args, { stdio: ['ignore', 'ignore', 'pipe'] });
    const port = await new Promise((resolve, reject) => {
      let err = '';
      const t = setTimeout(() => reject(new Error('Chrome did not start: ' + err.slice(-500))), 20000);
      proc.stderr.on('data', (d) => { err += d; const m = err.match(/DevTools listening on ws:\/\/[^:]+:(\d+)\//); if (m) { clearTimeout(t); resolve(+m[1]); } });
      proc.on('exit', (c) => reject(new Error('Chrome exited (' + c + '): ' + err.slice(-500))));
    });
    return new Browser(proc, port, profile);
  }
  constructor(proc, port, profile) { this.proc = proc; this.port = port; this.profile = profile; this.pages = []; }

  async newPage(viewport) {
    const info = await http('PUT', this.port, '/json/new?about:blank');
    const ws = await Socket.connect(info.webSocketDebuggerUrl);
    const page = new Page(new Session(ws), info);
    page._ws = ws;
    await page.init(viewport);
    this.pages.push(page);
    return page;
  }

  async closePage(page) { try { page._ws.close(); await http('GET', this.port, '/json/close/' + page.info.id); } catch (e) { /* ignore */ } }

  async close() {
    for (const p of this.pages) await this.closePage(p);
    this.proc.kill('SIGTERM');
    await new Promise((r) => setTimeout(r, 300));
    try { rmSync(this.profile, { recursive: true, force: true }); } catch (e) { /* ignore */ }
  }
}
