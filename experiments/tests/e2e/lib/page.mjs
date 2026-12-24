/** What a visitor does with a page: real pointer and keyboard input. */
import { PageBase } from './page-base.mjs';

const NAMED = { Enter: [13, '\r'], Escape: [27, ''], Tab: [9, ''], Backspace: [8, ''], ArrowUp: [38, ''], ArrowDown: [40, ''], ArrowLeft: [37, ''], ArrowRight: [39, ''], Home: [36, ''], End: [35, ''], ' ': [32, ' '], Space: [32, ' '] };

export class Page extends PageBase {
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
    await this.settle();
    const { x, y } = await this.box(sel);
    await this.mouse('mouseMoved', x, y);
    await this.mouse('mousePressed', x, y, { button: 'left', clickCount: 1 });
    await this.mouse('mouseReleased', x, y, { button: 'left', clickCount: 1 });
    await this.sleep(60);
    await this.settle();
  }

  /** A theme change travels over the page for a second: wait until it is there. */
  settle() { return this.waitFor(`!document.documentElement.classList.contains('sky-change')`, 5000); }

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
    const [code, text] = NAMED[key] || [key.toUpperCase().charCodeAt(0), key];
    const k = key === 'Space' ? ' ' : key;
    const modifiers = (mods.alt ? 1 : 0) | (mods.ctrl ? 2 : 0) | (mods.meta ? 4 : 0) | (mods.shift ? 8 : 0);
    const base = { key: k, windowsVirtualKeyCode: code, modifiers, code: k.length === 1 ? (/[a-z]/i.test(k) ? 'Key' + k.toUpperCase() : '') : k };
    await this.s.send('Input.dispatchKeyEvent', Object.assign({ type: text && !modifiers ? 'keyDown' : 'rawKeyDown', text: modifiers & ~8 ? undefined : text }, base));
    await this.s.send('Input.dispatchKeyEvent', Object.assign({ type: 'keyUp' }, base));
    await this.sleep(60);
  }
}
