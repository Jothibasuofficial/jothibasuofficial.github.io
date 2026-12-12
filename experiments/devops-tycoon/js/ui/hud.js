/**
 * Hud: the headline readouts (uptime, credits, health) and the metric strip
 * (latency, req/s, packet loss, global load). Numbers tween toward the engine's
 * values every frame; credit changes from commands float a "+$150" delta.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.devopsTycoon.Hud', function (JB) {
    const Component = JB.require('core.Component');
    const { qs, h, replay, prefersReducedMotion } = JB.require('dom');
    const { damp, clamp } = JB.require('math');

    /** A number that eases toward a target and only touches the DOM when its text changes. */
    class Readout {
      constructor(el, format, lambda) { this.el = el; this.format = format; this.lambda = lambda || 10; this.value = null; this.target = 0; this.text = ''; }
      set(v) { this.target = v; if (this.value == null) this.value = v; }
      step(dt, snap) {
        if (this.value == null) return;
        this.value = snap ? this.target : damp(this.value, this.target, this.lambda, dt);
        if (Math.abs(this.value - this.target) < 1e-3) this.value = this.target;
        const t = this.format(this.value);
        if (t !== this.text) { this.text = t; this.el.textContent = t; }
      }
    }

    class Hud extends Component {
      static defaults = { sim: null };
      static Readout = Readout;

      init() {
        const F = JB.require('pg.devopsTycoon.format');
        const root = this.el;
        this.F = F;
        this.$ = {
          uptime: qs('#uptime-display', root), goalBar: qs('#goal-bar', root), goalLabel: qs('#goal-label', root),
          budget: qs('#budget-display', root), creditsTile: qs('#credits-tile', root),
          health: qs('#health-percent', root), healthBar: qs('#health-bar', root), healthMeter: qs('#health-meter', root), healthTile: qs('#health-tile', root),
          latency: qs('#avg-latency', root), rps: qs('#req-per-sec', root), loss: qs('#packet-loss', root), load: qs('#global-load', root),
        };
        this.r = {
          budget: new Readout(this.$.budget, (v) => F.money(Math.round(v)), 9),
          health: new Readout(this.$.health, (v) => Math.round(v) + '%', 8),
          latency: new Readout(this.$.latency, (v) => F.ms(v), 6),
          rps: new Readout(this.$.rps, (v) => F.int(v), 8),
          loss: new Readout(this.$.loss, (v) => (v * 100).toFixed(1) + '%', 8),
          load: new Readout(this.$.load, (v) => Math.round(v * 100) + '%', 8),
        };
        this._band = '';
        const sim = this.opts.sim;
        this.subscribe(sim, 'command', (c) => { const d = c.reward - c.cost; if (d) this.delta(d); });
        this.subscribe(sim, 'reset', () => this.sync(true));
        this.sync(true);
      }

      /** Float a +/- credits delta above the credits tile and pop the value. */
      delta(amount) {
        const tile = this.$.creditsTile;
        const el = h('span', { class: 'dt-delta ' + (amount > 0 ? 'up' : 'down'), 'aria-hidden': 'true' }, (amount > 0 ? '+' : '-') + this.F.money(Math.abs(amount)));
        tile.appendChild(el);
        this.later(() => el.remove(), 1100);
        replay(this.$.budget, 'dt-pop');
      }

      _prop(el, prop, v) { const k = '_v' + prop; if (el[k] !== v) { el[k] = v; el.style.setProperty(prop, v); } }

      /** Read the engine and step tweens (call once per frame). */
      sync(snap, dt) {
        const sim = this.opts.sim;
        const $ = this.$;
        const still = snap || prefersReducedMotion();
        this.r.budget.set(sim.budget);
        this.r.health.set(sim.health);
        this.r.latency.set(sim.latency);
        this.r.rps.set(sim.traffic);
        this.r.loss.set(sim.loss);
        this.r.load.set(sim.load);
        Object.keys(this.r).forEach((k) => this.r[k].step(dt || 0, still));

        const up = this.F.clock(sim.elapsed);
        if ($.uptime.textContent !== up) $.uptime.textContent = up;
        const goal = sim.goal;
        this._prop($.goalBar, '--v', (goal ? clamp(sim.elapsed / goal, 0, 1) * 100 : 100).toFixed(1) + '%');
        const gl = goal ? 'Goal ' + this.F.short(goal) + ' · ' + this.F.short(Math.max(0, goal - sim.elapsed)) + ' left' : 'Endless sandbox';
        if ($.goalLabel.textContent !== gl) $.goalLabel.textContent = gl;

        const hv = this.r.health.value;
        this._prop($.healthBar, '--v', hv.toFixed(1) + '%');
        const now = String(Math.round(sim.health));
        if ($.healthMeter.getAttribute('aria-valuenow') !== now) $.healthMeter.setAttribute('aria-valuenow', now);
        const band = sim.health > 60 ? 'ok' : sim.health > 30 ? 'warn' : 'crit';
        if (band !== this._band) {
          if (this._band && band !== 'ok') replay($.health, 'dt-pop');
          this._band = band;
          $.healthTile.dataset.band = band;
        }
        const burning = sim.running && sim.dropped > sim.rules.dropThreshold;
        if ($.healthTile.classList.contains('is-burning') !== burning) $.healthTile.classList.toggle('is-burning', burning);
        const broke = sim.budget < 100;
        if ($.creditsTile.classList.contains('is-broke') !== broke) $.creditsTile.classList.toggle('is-broke', broke);
      }
    }
    return Hud;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
