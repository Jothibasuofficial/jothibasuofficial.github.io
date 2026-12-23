/** The "?" help sheet. */
JB.module('.parts.ShortcutsSheet', (JB) => {
  const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  const pretty = (combo) => combo.split('+').map((p) => ({ mod: isMac ? '⌘' : 'Ctrl', shift: '⇧', alt: isMac ? '⌥' : 'Alt', space: 'Space', escape: 'Esc', arrowleft: '←', arrowright: '→', arrowup: '↑', arrowdown: '↓', enter: '↵' }[p] || p.toUpperCase()));

  class ShortcutsSheet {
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

  return { ShortcutsSheet, pretty };
});
