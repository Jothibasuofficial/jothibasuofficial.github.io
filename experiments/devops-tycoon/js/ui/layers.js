/**
 * Layers: the two in-workspace overlays.
 *   briefing  SRE Command Briefing + scenario picker (segmented control) + start
 *   result    victory / outage card with run stats, rank, reboot and leaderboard actions
 * They cover only the workspace (never the shared header), so the page stays navigable.
 * Events: 'scenario' (id), 'start', 'reboot', 'scenarios', 'board'.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.devopsTycoon.Layers', function (JB) {
    const Component = JB.require('core.Component');
    const { qs, qsa, esc, prefersReducedMotion } = JB.require('dom');

    class Layers extends Component {
      static defaults = { sim: null };

      init() {
        const sim = this.opts.sim;
        const root = this.el;
        this.$ = {
          briefing: qs('#briefing', root), result: qs('#result', root), seg: qs('#scenario-seg', root), blurb: qs('#scenario-blurb', root),
          title: qs('#status-title', root), body: qs('#status-body', root), icon: qs('#status-icon', root), stats: qs('#status-stats', root), rank: qs('#status-rank', root),
        };
        this.$.seg.innerHTML = '<span class="jb-seg-thumb" aria-hidden="true"></span>' + sim.scenarios.map((s) =>
          '<button type="button" data-scenario="' + esc(s.id) + '" aria-pressed="false"><i class="fa-solid ' + esc(s.icon) + '" aria-hidden="true"></i>' + esc(s.name) + '</button>').join('');
        this.thumb = qs('.jb-seg-thumb', this.$.seg);
        this.listen(this.$.seg, 'click', '[data-scenario]', (e, b) => this.emit('scenario', b.dataset.scenario));
        this.listen(qs('#btn-start', root), 'click', () => this.emit('start'));
        this.listen(qs('#btn-reboot', root), 'click', () => this.emit('reboot'));
        this.listen(qs('#btn-scenarios', root), 'click', () => this.emit('scenarios'));
        this.listen(qs('#btn-result-board', root), 'click', () => this.emit('board'));
        this.listen(window, 'resize', () => this.moveThumb(), { passive: true });
        this.selectScenario(sim.scenario.id);
      }

      selectScenario(id) {
        const sim = this.opts.sim;
        const s = sim.scenarios.find((x) => x.id === id) || sim.scenario;
        qsa('[data-scenario]', this.$.seg).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.scenario === s.id)));
        this.$.blurb.textContent = s.blurb;
        qs('#brief-goal', this.el).textContent = s.goal
          ? 'Survive ' + s.goal + ' seconds of peak traffic to achieve "System Stability".'
          : 'No clock: stay online as long as you can. Your uptime is archived when cluster health runs out.';
        this.moveThumb();
      }

      moveThumb() {
        const on = qs('[data-scenario][aria-pressed="true"]', this.$.seg);
        if (!on || !on.offsetWidth) return;
        this.thumb.style.width = on.offsetWidth + 'px';
        this.thumb.style.transform = 'translateX(' + (on.offsetLeft - 3) + 'px)';
      }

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
    return Layers;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
