/**
 * CommsBar: one inline channel above the chart (it never covers controls).
 *   1. HQ comms link: scripted scenario hints; stay until acknowledged (button or K).
 *   2. SRE advisor: live recommendation from core/advisor.js, refreshed twice a second.
 *   3. Nominal: nothing to do.
 * Swaps animate in; a new HQ message flashes the bar.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.devopsTycoon.CommsBar', function (JB) {
    const Component = JB.require('core.Component');
    const { qs, replay } = JB.require('dom');

    const MODES = {
      hq: { label: 'HQ comms link', icon: 'fa-headset' },
      advisor: { label: 'SRE advisor recommendation', icon: 'fa-robot' },
      nominal: { label: 'SRE advisor', icon: 'fa-circle-check' },
      idle: { label: 'SRE advisor', icon: 'fa-satellite-dish' },
      paused: { label: 'Simulation paused', icon: 'fa-pause' },
      ended: { label: 'Run complete', icon: 'fa-flag-checkered' },
    };

    class CommsBar extends Component {
      static defaults = { sim: null, advise: null, every: 0.5 };

      init() {
        const sim = this.opts.sim;
        this.$ = { icon: qs('.dt-comms-icon i', this.el), label: qs('[data-comms-label]', this.el), text: qs('[data-comms-text]', this.el), ack: qs('[data-ack]', this.el) };
        this.hq = null;
        this.key = '';
        this._t = 0;
        this.listen(this.$.ack, 'click', () => this.acknowledge());
        this.subscribe(sim, 'hint', (hint) => { this.hq = hint; this.refresh(true); replay(this.el, 'dt-flash'); });
        this.subscribe(sim, 'reset', () => { this.hq = null; this.refresh(true); });
        this.subscribe(sim, 'phase', () => this.refresh(true));
        this.refresh(true);
      }

      get message() { return this.hq; }

      acknowledge() {
        if (!this.hq) return false;
        this.hq = null;
        this.refresh(true);
        return true;
      }

      frame(dt) {
        this._t += dt;
        if (this._t >= this.opts.every) { this._t = 0; this.refresh(false); }
      }

      refresh(force) {
        const sim = this.opts.sim;
        let mode, text, tone = '';
        if (this.hq) { mode = 'hq'; text = this.hq.text; }
        else if (sim.phase === 'briefing') { mode = 'idle'; text = 'Standing by. Start the simulation to receive guidance.'; }
        else if (sim.phase === 'paused') { mode = 'paused'; text = 'Time is frozen. Resume (Space) when you are ready.'; }
        else if (sim.ended) { mode = 'ended'; text = sim.result && sim.result.won ? 'Stability achieved. Reboot the matrix to try another scenario.' : 'Post-incident review: watch which region failed first and what it needed.'; }
        else {
          const a = this.opts.advise(sim);
          if (a) { mode = 'advisor'; text = a.text; tone = a.tone; this.advice = a; }
          else { mode = 'nominal'; text = 'All regions within capacity. Bank credits and pre-provision before the next crest.'; this.advice = null; }
        }
        const key = mode + '|' + (this.hq ? this.hq.id : this.advice && mode === 'advisor' ? this.advice.id : '');
        if (!force && key === this.key && this.$.text.textContent === text) return;
        const changed = key !== this.key;
        this.key = key;
        const m = MODES[mode];
        this.el.dataset.mode = mode;
        this.el.dataset.tone = tone;
        this.$.icon.className = 'fa-solid ' + m.icon;
        this.$.label.textContent = m.label;
        this.$.text.textContent = text;
        this.$.ack.hidden = mode !== 'hq';
        if (changed) replay(this.$.text, 'dt-rise');
      }
    }
    return CommsBar;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
