/**
 * CommandPalette: ⌘K / Ctrl+K quick switcher across playgrounds and actions.
 * Fuzzy-ranked, fully keyboard driven, focus-trapped, and closes on Esc / backdrop.
 */
JB.module('home.CommandPalette', (JB) => {
  const CommandPaletteList = JB.require('home.parts.CommandPaletteList');

  class CommandPalette extends CommandPaletteList {
    /** @param {{commands: Array<{id,title,sub,icon,color,run}>}} opts */
    init() {
      this.isOpen = false;
      this.active = 0;
      this.results = [];
    }

    open() {
      if (this.isOpen) return;
      this.isOpen = true;
      this.lastFocus = document.activeElement;
      const d = document.createElement('div');
      d.className = 'jb-dialog cp';
      d.setAttribute('role', 'dialog');
      d.setAttribute('aria-modal', 'true');
      d.setAttribute('aria-label', 'Jump to a playground');
      d.innerHTML = '<div class="jb-dialog-box cp-box">' +
        '<label class="cp-search"><i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i><span class="jb-sr">Search</span>' +
        '<input type="text" role="combobox" aria-expanded="true" aria-controls="cp-list" aria-autocomplete="list" placeholder="Jump to a playground or action…" autocomplete="off" spellcheck="false"><kbd class="jb-kbd">Esc</kbd></label>' +
        '<ul class="cp-list" id="cp-list" role="listbox"></ul>' +
        '<div class="cp-foot"><span><kbd class="jb-kbd">↑</kbd><kbd class="jb-kbd">↓</kbd> navigate</span><span><kbd class="jb-kbd">↵</kbd> open</span></div></div>';
      document.body.appendChild(d);
      this.dialog = d;
      this.input = d.querySelector('input');
      this.list = d.querySelector('.cp-list');
      this.offs = [
        JB.dom.on(this.input, 'input', () => { this.active = 0; this.render(); }),
        JB.dom.on(d, 'keydown', (e) => this.onKey(e)),
        JB.dom.on(d, 'click', (e) => { if (e.target === d) this.close(); }),
        JB.dom.on(this.list, 'click', 'li[data-i]', (e, li) => this.run(+li.dataset.i)),
        JB.dom.on(this.list, 'pointermove', 'li[data-i]', (e, li) => { if (this.active !== +li.dataset.i) { this.active = +li.dataset.i; this.paintActive(); } }),
      ];
      this.render();
      requestAnimationFrame(() => { d.classList.add('open'); this.input.focus(); });
      this.emit('open');
    }

    close() {
      if (!this.isOpen) return;
      this.isOpen = false;
      this.offs.forEach((off) => off());
      const d = this.dialog;
      d.classList.remove('open');
      setTimeout(() => d.remove(), 250);
      if (this.lastFocus && this.lastFocus.focus) this.lastFocus.focus();
      this.emit('close');
    }

    toggle() { this.isOpen ? this.close() : this.open(); }
  }
  return CommandPalette;
});
