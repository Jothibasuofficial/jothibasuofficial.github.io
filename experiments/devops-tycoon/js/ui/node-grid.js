/**
 * NodeGrid: one card per region. Click (or 1-4) to target a node. Each card shows
 * a tweened CPU meter, a live demand sparkline, state colour (ok / warm / hot / down),
 * a status dot that pulses faster under load, effect badges, and hover/focus
 * telemetry. Incidents shake and flash the card.
 */
JB.module('pg.devopsTycoon.NodeGrid', (JB) => {
  const { qs, replay } = JB.require('dom');
  const { cardHTML } = JB.require('pg.devopsTycoon.parts.NodeGridCard');
  const NodeGridLive = JB.require('pg.devopsTycoon.parts.NodeGridLive');

  class NodeGrid extends NodeGridLive {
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
  }
  return NodeGrid;
});
