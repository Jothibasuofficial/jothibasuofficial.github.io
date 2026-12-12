/**
 * NodeGrid: one card per region. Click (or 1-4) to target a node. Each card shows
 * a tweened CPU meter, a live demand sparkline, state colour (ok / warm / hot / down),
 * a status dot that pulses faster under load, effect badges, and hover/focus
 * telemetry. Incidents shake and flash the card.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.devopsTycoon.NodeGrid', function (JB) {
    const Component = JB.require('core.Component');
    const { esc, qs, replay, prefersReducedMotion } = JB.require('dom');
    const { damp, clamp } = JB.require('math');

    const fmt = (v) => Math.round(v).toLocaleString('en-US');

    function cardHTML(n, i) {
      const r = n.region;
      return '<button type="button" class="dt-node" data-node="' + esc(n.id) + '" data-state="ok" aria-pressed="false" style="--d:' + i * 70 + 'ms">' +
        '<span class="dt-node-flag" aria-hidden="true">Targeted</span>' +
        '<span class="dt-node-top">' +
          '<span class="dt-node-name"><b>' + esc(r.name) + '</b><small>' + esc(n.id) + ' cluster · ' + esc(r.role) + '</small></span>' +
          '<span class="dt-dot" aria-hidden="true"></span>' +
        '</span>' +
        '<span class="dt-node-tags">' +
          '<kbd class="jb-kbd">' + (i + 1) + '</kbd>' +
          '<span class="jb-tag" data-f="cap">' + fmt(n.capacity) + ' rps</span>' +
          (r.multiplier !== 1 ? '<span class="jb-tag">' + r.multiplier + '× demand</span>' : '') +
          (r.vault ? '<span class="jb-tag">standby</span>' : '') +
          '<span class="jb-badge accent dt-b" data-b="cache" hidden><i class="fa-solid fa-bolt" aria-hidden="true"></i><span></span></span>' +
          '<span class="jb-badge dt-b dt-b-vault" data-b="vault" hidden><i class="fa-solid fa-shield-halved" aria-hidden="true"></i><span>Absorbing</span></span>' +
          '<span class="jb-badge danger dt-b" data-b="degraded" hidden><i class="fa-solid fa-temperature-arrow-up" aria-hidden="true"></i><span></span></span>' +
        '</span>' +
        '<span class="dt-node-load"><span>CPU load</span><b class="jb-mono" data-f="util">0%</b></span>' +
        '<span class="jb-meter" aria-hidden="true"><i data-f="bar"></i></span>' +
        '<svg class="dt-spark" viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true"><path class="area" d=""/><polyline class="line" points=""/><line class="limit" x1="0" x2="100" y1="8" y2="8"/></svg>' +
        '<span class="dt-tel">' +
          '<span><span>Ingress</span><b class="jb-mono dt-c-accent" data-f="in">0</b></span>' +
          '<span><span>Local dropped</span><b class="jb-mono dt-c-danger" data-f="drop">0</b></span>' +
          '<span><span>Queue wait</span><b class="jb-mono" data-f="wait">0ms</b></span>' +
          '<span><span>Demand</span><b class="jb-mono" data-f="demand">0%</b></span>' +
        '</span>' +
      '</button>';
    }

    class NodeGrid extends Component {
      static defaults = { sim: null };

      init() {
        const sim = this.opts.sim;
        this.listen(this.el, 'click', '[data-node]', (e, btn) => this.emit('select', btn.dataset.node));
        this.subscribe(sim, 'target', () => this.syncTarget());
        this.subscribe(sim, 'reset', () => this.render());
        this.subscribe(sim, 'sample', () => this.spark());
        this.subscribe(sim, 'incident', (p) => { if (p.on) this.alarm(p.node); });
        this.subscribe(sim, 'command', (c) => { if (c.node) this.flash(c.node, c.id); });
        this.render();
      }

      render() {
        const sim = this.opts.sim;
        this.el.innerHTML = sim.nodes.map(cardHTML).join('');
        this.cards = sim.nodes.map((n) => {
          const el = qs('[data-node="' + n.id + '"]', this.el);
          const f = {};
          el.querySelectorAll('[data-f]').forEach((x) => { f[x.dataset.f] = x; });
          const b = {};
          el.querySelectorAll('[data-b]').forEach((x) => { b[x.dataset.b] = x; });
          return { n, el, f, b, util: 0, state: 'ok', text: {}, line: qs('.line', el), area: qs('.area', el) };
        });
        this.syncTarget();
        this.spark();
        this.frame(0, true);
      }

      card(id) { return this.cards.find((c) => c.n.id === id); }

      syncTarget() {
        const t = this.opts.sim.target;
        this.cards.forEach((c) => c.el.setAttribute('aria-pressed', String(c.n.id === t)));
      }

      /** Shake + flash a card when it starts dropping traffic. */
      alarm(id) {
        const c = this.card(id);
        if (!c) return;
        replay(c.el, 'dt-shake');
      }

      /** Brief confirmation glow when a command lands on a node. */
      flash(id, cmd) {
        const c = this.card(id);
        if (!c) return;
        c.el.dataset.flash = cmd;
        replay(c.el, 'dt-flash');
      }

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
    return NodeGrid;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
