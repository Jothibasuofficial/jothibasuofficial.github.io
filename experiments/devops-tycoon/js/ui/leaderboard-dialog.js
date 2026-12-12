/**
 * LeaderboardDialog: the "SRE Leaderboard" archive (top 5 local runs).
 * Uses the shared .jb-dialog look; closes on Esc, backdrop click or either close button,
 * and returns focus to whatever opened it.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.devopsTycoon.LeaderboardDialog', function (JB) {
    const Component = JB.require('core.Component');
    const { qs, esc, prefersReducedMotion } = JB.require('dom');

    class LeaderboardDialog extends Component {
      static defaults = { board: null, scenarios: [] };

      init() {
        this.list = qs('#leaderboard-list', this.el);
        this.listen(this.el, 'click', (e) => { if (e.target === this.el || e.target.closest('[data-close]')) this.close(); });
        this.listen(document, 'keydown', (e) => { if (e.key === 'Escape' && this.isOpen) { e.stopPropagation(); this.close(); } }, true);
      }

      get isOpen() { return !this.el.hidden; }

      toggle() { return this.isOpen ? this.close() : this.open(); }

      open(highlight) {
        const F = JB.require('pg.devopsTycoon.format');
        const names = {};
        this.opts.scenarios.forEach((s) => { names[s.id] = s.name; });
        const rows = this.opts.board.all();
        this.list.innerHTML = rows.length
          ? rows.map((s, i) => '<li class="' + (i === highlight ? 'is-new' : '') + '" style="--d:' + i * 60 + 'ms">' +
              '<span class="dt-rank-n">#' + (i + 1) + '</span>' +
              '<span class="dt-rank-main"><b class="jb-mono">' + esc(F.clock(s.uptime)) + '</b><small>' + esc(names[s.scenario] || s.scenario) + '</small></span>' +
              '<span class="jb-badge ' + (s.won ? 'live' : 'danger') + '">' + (s.won ? 'Stable' : 'Outage') + '</span>' +
              '<span class="dt-rank-date">' + esc(s.date) + '</span></li>').join('')
          : '<li class="jb-empty"><i class="fa-solid fa-box-archive" aria-hidden="true"></i>No archives found.</li>';
        this._last = document.activeElement;
        clearTimeout(this._t);
        this.el.hidden = false;
        requestAnimationFrame(() => { this.el.classList.add('open'); qs('[data-close]', this.el).focus(); });
        this.emit('open');
        return true;
      }

      close() {
        if (!this.isOpen) return false;
        this.el.classList.remove('open');
        clearTimeout(this._t);
        this._t = setTimeout(() => { this.el.hidden = true; }, prefersReducedMotion() ? 0 : 250);
        if (this._last && this._last.focus) this._last.focus({ preventScroll: true });
        this.emit('close');
        return false;
      }
    }
    return LeaderboardDialog;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
