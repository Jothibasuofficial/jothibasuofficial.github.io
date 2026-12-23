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
import { mkdtempSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Socket } from './socket.mjs';
import { Session } from './session.mjs';
import { Page } from './page.mjs';

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
  '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser',
].filter(Boolean);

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
