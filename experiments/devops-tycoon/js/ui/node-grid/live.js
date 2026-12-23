/** Values that change every frame. */
JB.module('pg.devopsTycoon.parts.NodeGridLive', (JB) => {
  const Component = JB.require('core.Component');
  const { prefersReducedMotion } = JB.require('dom');
  const { damp, clamp } = JB.require('math');
  const { fmt } = JB.require('pg.devopsTycoon.parts.NodeGridKit');

  class NodeGridLive extends Component {
    /** Write a custom property only when its value changed (avoids per-frame style invalidation). */
    _style(c, el, prop, v) { const k = 's' + prop; if (c.text[k] !== v) { c.text[k] = v; el.style.setProperty(prop, v); } }

    _badge(c, key, on, text) {
      const el = c.b[key];
      if (el.hidden === on) el.hidden = !on;
      if (on && el.lastChild.textContent !== text) el.lastChild.textContent = text;
    }

    _set(c, key, text) { if (c.text[key] !== text) { c.text[key] = text; c.f[key].textContent = text; } }

    frame(dt, snap) {
      const sim = this.opts.sim;
      const still = snap || prefersReducedMotion();
      const vaultOn = sim.effects.routeDharmapuri > 0;
      this.cards.forEach((c) => {
        const n = c.n;
        c.util = still ? n.utilization : damp(c.util, n.utilization, 9, dt);
        const pct = clamp(c.util, 0, 1) * 100;
        this._set(c, 'util', Math.round(pct) + '%');
        this._style(c, c.f.bar.parentNode, '--v', pct.toFixed(1) + '%');
        this._set(c, 'in', fmt(n.inflow));
        this._set(c, 'drop', fmt(n.overflow));
        this._set(c, 'wait', fmt(n.latency - n.region.rtt) + 'ms');
        this._set(c, 'demand', Math.round(n.demand * 100) + '%');
        this._set(c, 'cap', fmt(sim.effective(n)) + ' rps');

        const state = n.dropping ? 'down' : n.utilization > 0.9 ? 'hot' : n.utilization > 0.7 ? 'warm' : n.inflow > 0 ? 'ok' : 'idle';
        if (state !== c.state) { c.state = state; c.el.dataset.state = state; }
        // Pulse period: 2.4s idle-ish down to 0.5s when saturated.
        this._style(c, c.el, '--pulse', (2.4 - 1.9 * clamp(n.demand, 0, 1)).toFixed(1) + 's');

        const cache = n.cachedFor > 0;
        this._badge(c, 'cache', cache, cache ? 'Cached ' + Math.ceil(n.cachedFor) + 's' : '');
        this._badge(c, 'vault', n.region.vault && vaultOn, 'Absorbing');
        const deg = n.degradation > 0.04;
        this._badge(c, 'degraded', deg, deg ? '-' + Math.round(n.degradation * 100) + '% throughput' : '');
      });
    }

    /** Redraw sparklines (on each engine sample, 4 Hz). The dashed line marks 100% of capacity. */
    spark() {
      const max = 1.5;
      const size = this.opts.sim.rules.sparkSize;
      this.cards.forEach((c) => {
        const s = c.n.spark;
        if (!s.length) { c.line.setAttribute('points', ''); c.area.setAttribute('d', ''); return; }
        const x0 = 100 - ((s.length - 1) / Math.max(1, size - 1)) * 100;
        const pts = s.map((v, i) => (x0 + (i / Math.max(1, size - 1)) * 100).toFixed(1) + ',' + (24 - (clamp(v, 0, max) / max) * 22 - 1).toFixed(1));
        c.line.setAttribute('points', pts.join(' '));
        c.area.setAttribute('d', 'M' + pts[0].split(',')[0] + ',24 L' + pts.join(' L') + ' L100,24 Z');
      });
    }
  }

  return NodeGridLive;
});
