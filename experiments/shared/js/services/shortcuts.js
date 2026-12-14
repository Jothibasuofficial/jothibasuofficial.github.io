/**
 * Keyboard shortcut registry with a built-in "?" help sheet.
 * Every playground registers its keys here instead of adding raw keydown
 * listeners, so keys never collide and are always discoverable.
 *
 *   JB.shortcuts.register({ key: 'space', label: 'Play / pause', run: () => sim.toggle() });
 *   JB.shortcuts.register({ key: 'mod+k', label: 'Command palette', run, allowInInputs: true });
 */
(function (JB) {
  'use strict';
  var api = JB.module('shortcuts', function (JB) {
    const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

    /** Normalise a KeyboardEvent (or a combo string) to "mod+shift+k" form. */
    function comboOf(e) {
      const parts = [];
      if (e.metaKey || e.ctrlKey) parts.push('mod');
      if (e.altKey) parts.push('alt');
      if (e.shiftKey && (e.key.length > 1 || /^[a-z]$/i.test(e.key))) parts.push('shift');
      let k = e.key === ' ' ? 'space' : e.key.toLowerCase();
      if (k === 'esc') k = 'escape';
      parts.push(k);
      return parts.join('+');
    }
    const normalise = (s) => s.toLowerCase().split('+').map((p) => (p === 'cmd' || p === 'ctrl' ? 'mod' : p === 'esc' ? 'escape' : p)).join('+');
    const pretty = (combo) => combo.split('+').map((p) => ({ mod: isMac ? '⌘' : 'Ctrl', shift: '⇧', alt: isMac ? '⌥' : 'Alt', space: 'Space', escape: 'Esc', arrowleft: '←', arrowright: '→', arrowup: '↑', arrowdown: '↓', enter: '↵' }[p] || p.toUpperCase()));

    class Shortcuts {
      constructor() { this.items = []; this._bound = false; this.dialog = null; }

      register(def) {
        const list = [].concat(def.key).map(normalise);
        const item = Object.assign({ group: 'This playground', allowInInputs: false, hidden: false }, def, { keys: list });
        this.items.push(item);
        this._bind();
        return () => { this.items = this.items.filter((i) => i !== item); };
      }

      handle(e) {
        const combo = comboOf(e);
        const typing = JB.dom.isTyping(e.target);
        for (let i = this.items.length - 1; i >= 0; i--) {
          const it = this.items[i];
          if (!it.keys.includes(combo)) continue;
          if (typing && !it.allowInInputs) continue;
          if (it.when && !it.when()) continue;
          e.preventDefault();
          it.run(e);
          return true;
        }
        return false;
      }

      _bind() {
        if (this._bound || typeof document === 'undefined') return;
        this._bound = true;
        document.addEventListener('keydown', (e) => this.handle(e));
        this.items.push({ keys: ['?', 'shift+?'], label: 'Show keyboard shortcuts', group: 'General', run: () => this.toggleHelp() });
      }

      toggleHelp(force) {
        const open = force != null ? force : !this.dialog;
        if (!open) { this._close(); return; }
        if (this.dialog) return;
        const groups = {};
        this.items.filter((i) => !i.hidden && i.label).forEach((i) => { (groups[i.group] = groups[i.group] || []).push(i); });
        const esc = JB.dom.esc;
        const body = Object.keys(groups).map((g) => '<div class="jb-label" style="padding:10px 10px 4px">' + esc(g) + '</div>' +
          groups[g].map((i) => '<div><span>' + esc(i.label) + '</span><span>' + pretty(i.keys[0]).map((k) => '<kbd class="jb-kbd">' + esc(k) + '</kbd>').join('') + '</span></div>').join('')).join('');
        const d = document.createElement('div');
        d.className = 'jb-dialog';
        d.setAttribute('role', 'dialog');
        d.setAttribute('aria-modal', 'true');
        d.setAttribute('aria-label', 'Keyboard shortcuts');
        d.innerHTML = '<div class="jb-dialog-box"><div class="jb-dialog-head"><i class="fa-regular fa-keyboard" aria-hidden="true"></i> Keyboard shortcuts<button class="jb-icon-btn sm" data-close aria-label="Close"><i class="fa-solid fa-xmark"></i></button></div><div class="jb-keys">' + body + '</div></div>';
        d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-close]')) this._close(); });
        this._esc = (e) => { if (e.key === 'Escape') { e.stopPropagation(); this._close(); } };
        document.addEventListener('keydown', this._esc, true);
        document.body.appendChild(d);
        this._lastFocus = document.activeElement;
        requestAnimationFrame(() => { d.classList.add('open'); d.querySelector('[data-close]').focus(); });
        this.dialog = d;
      }

      _close() {
        const d = this.dialog;
        if (!d) return;
        this.dialog = null;
        document.removeEventListener('keydown', this._esc, true);
        d.classList.remove('open');
        setTimeout(() => d.remove(), 250);
        if (this._lastFocus && this._lastFocus.focus) this._lastFocus.focus();
      }
    }

    const shortcuts = new Shortcuts();
    shortcuts.Shortcuts = Shortcuts;
    shortcuts.comboOf = comboOf;
    shortcuts.normalise = normalise;
    shortcuts.pretty = pretty;
    return shortcuts;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
