/** The results and moving through them. */
JB.module('home.parts.CommandPaletteList', (JB) => {
  const Component = JB.require('core.Component');
  const fuzzy = JB.require('home.fuzzy');
  const { esc } = JB.require('dom');

  class CommandPaletteList extends Component {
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

  return CommandPaletteList;
});
