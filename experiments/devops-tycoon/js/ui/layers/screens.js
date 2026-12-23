/** The screens on top of the board. */
JB.module('pg.devopsTycoon.parts.LayersScreens', (JB) => {
  const Component = JB.require('core.Component');
  const { qs, esc, prefersReducedMotion } = JB.require('dom');

  class LayersScreens extends Component {
    _show(el) {
      if (!el.hidden && el.classList.contains('open')) return;
      clearTimeout(el._t);
      el.hidden = false;
      requestAnimationFrame(() => { el.classList.add('open'); this.moveThumb(); });
    }

    _hide(el) {
      if (el.hidden) return;
      el.classList.remove('open');
      clearTimeout(el._t);
      el._t = setTimeout(() => { el.hidden = true; }, prefersReducedMotion() ? 0 : 260);
    }

    get open() { return !this.$.briefing.hidden || !this.$.result.hidden; }

    showBriefing() { this._hide(this.$.result); this._show(this.$.briefing); this.later(() => qs('#btn-start', this.el).focus({ preventScroll: true }), 50); }

    showResult(result, rank) {
      const F = JB.require('pg.devopsTycoon.format');
      const $ = this.$;
      const card = $.result.firstElementChild;
      card.dataset.won = String(result.won);
      $.title.textContent = result.title;
      $.body.textContent = result.body;
      $.icon.innerHTML = '<i class="fa-solid ' + (result.won ? 'fa-circle-check' : 'fa-circle-xmark') + '"></i>';
      const s = result.stats;
      const served = s.servedTotal + s.droppedTotal;
      const rows = [
        ['Uptime', F.clock(result.uptime)],
        ['Lowest health', Math.round(s.minHealth) + '%'],
        ['Peak traffic', F.int(s.peakTraffic) + ' req/s'],
        ['Requests dropped', F.int(s.droppedTotal) + (served > 0 ? ' (' + (s.droppedTotal / served * 100).toFixed(2) + '%)' : '')],
        ['Credits earned', F.money(s.earned)],
        ['Commands run', String(s.commands)],
      ];
      $.stats.innerHTML = rows.map(([k, v], i) => '<div style="--d:' + (i * 60 + 120) + 'ms"><dt>' + esc(k) + '</dt><dd class="jb-mono">' + esc(v) + '</dd></div>').join('');
      $.rank.hidden = !(rank >= 0);
      if (rank >= 0) $.rank.innerHTML = '<i class="fa-solid fa-trophy" aria-hidden="true"></i> ' + (rank === 0 ? 'New personal best!' : 'Ranked #' + (rank + 1) + ' in your archives.');
      this._hide($.briefing);
      this._show($.result);
      this.later(() => qs('#btn-reboot', this.el).focus({ preventScroll: true }), 80);
    }

    hideAll() { this._hide(this.$.briefing); this._hide(this.$.result); }
  }

  return LayersScreens;
});
