/**
 * Layers: the two in-workspace overlays.
 *   briefing  SRE Command Briefing + scenario picker (segmented control) + start
 *   result    victory / outage card with run stats, rank, reboot and leaderboard actions
 * They cover only the workspace (never the shared header), so the page stays navigable.
 * Events: 'scenario' (id), 'start', 'reboot', 'scenarios', 'board'.
 */
JB.module('pg.devopsTycoon.Layers', (JB) => {
  const { qs, qsa, esc } = JB.require('dom');
  const LayersScreens = JB.require('pg.devopsTycoon.parts.LayersScreens');

  class Layers extends LayersScreens {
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
  }
  return Layers;
});
