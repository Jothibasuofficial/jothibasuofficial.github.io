/** A tab: opening pages, reading them, waiting, screenshots, and every error the page reports. */
import { writeFileSync } from 'node:fs';

export class PageBase {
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
    // the phone note would cover every page; ?note=1 brings it back for the check that needs it
    await this.s.send('Page.addScriptToEvaluateOnNewDocument', { source: `try { if (/note=1/.test(location.search)) localStorage.removeItem('jb-small-screen'); else localStorage.setItem('jb-small-screen', 'ok'); } catch (e) {}` });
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
