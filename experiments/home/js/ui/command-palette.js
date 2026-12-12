/**
 * CommandPalette: ⌘K / Ctrl+K quick switcher across playgrounds and actions.
 * Fuzzy-ranked, fully keyboard driven, focus-trapped, and closes on Esc / backdrop.
 */
(function (JB) {
  'use strict';
  var api = JB.module('home.CommandPalette', function (JB) {
    const Component = JB.require('core.Component');
    const fuzzy = JB.require('home.fuzzy');
    const { esc } = JB.require('dom');

    class CommandPalette extends Component {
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

      render() {
        const cmds = this.opts.commands();
        this.results = fuzzy.rank(cmds, this.input.value, (c) => [c.title, c.sub || '', (c.keywords || '')]);
        if (!this.results.length) { this.list.innerHTML = '<li class="cp-empty">No matches. Try “memory” or “network”.</li>'; return; }
        let group = null;
        this.list.innerHTML = this.results.map((r, i) => {
          const c = r.item;
          const head = c.group !== group ? (group = c.group, '<li class="cp-group" role="presentation">' + esc(c.group) + '</li>') : '';
          return head + '<li role="option" id="cp-o' + i + '" data-i="' + i + '" style="--c:' + esc(c.color || 'var(--jb-accent)') + '">' +
            '<span class="cp-ic"><i class="fa-solid ' + esc(c.icon) + '" aria-hidden="true"></i></span>' +
            '<span class="cp-t"><b>' + fuzzy.highlight(c.title, r.hits, esc) + '</b>' + (c.sub ? '<small>' + esc(c.sub) + '</small>' : '') + '</span>' +
            '<i class="fa-solid fa-arrow-turn-down cp-go" aria-hidden="true"></i></li>';
        }).join('');
        this.paintActive();
      }

      paintActive() {
        this.list.querySelectorAll('li[data-i]').forEach((li) => li.setAttribute('aria-selected', String(+li.dataset.i === this.active)));
        const cur = this.list.querySelector('#cp-o' + this.active);
        if (cur) { this.input.setAttribute('aria-activedescendant', cur.id); cur.scrollIntoView({ block: 'nearest' }); }
      }

      onKey(e) {
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); this.close(); return; }
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault();
          const n = this.results.length;
          if (!n) return;
          this.active = (this.active + (e.key === 'ArrowDown' ? 1 : -1) + n) % n;
          this.paintActive();
        } else if (e.key === 'Enter') { e.preventDefault(); this.run(this.active); }
        else if (e.key === 'Tab') { e.preventDefault(); this.input.focus(); }
      }

      run(i) {
        const r = this.results[i];
        if (!r) return;
        this.close();
        r.item.run();
      }
    }
    return CommandPalette;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
