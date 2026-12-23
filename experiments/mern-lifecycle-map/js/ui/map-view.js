/**
 * MapView: draws the four tiers, their request/response lanes and the travelling
 * packet as SVG, and repaints from a `world` snapshot (see core/world.js).
 * It owns no simulation state: render(world) is idempotent, so play, step and
 * scrub all look identical. Colours come from CSS classes bound to --jb-* tokens;
 * the packet gradient is re-read from tokens on every theme change.
 *
 * Events: 'node' (id) when a tier is clicked or activated with Enter/Space.
 */
JB.module('pg.mernLifecycleMap.MapView', (JB) => {
  const { ORDER } = JB.require('pg.mernLifecycleMap.nodes');
  const { toggle } = JB.require('pg.mernLifecycleMap.parts.MapViewKit');
  const MapViewPacket = JB.require('pg.mernLifecycleMap.parts.MapViewPacket');

  class MapView extends MapViewPacket {
    static defaults = { reduced: false };

    init() {
      this.svg = this.el.querySelector('svg');
      this.tipEl = this.el.querySelector('.mlm-tip');
      this.layout = null;
      this.scenario = null;
      this.world = null;
      this.refs = {};
      this.observe(new ResizeObserver(() => this.fit())).observe(this.el);
      this.listen(this.svg, 'click', '[data-node]', (e, g) => this.emit('node', g.dataset.node));
      this.listen(this.svg, 'keydown', '[data-node]', (e, g) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault(); e.stopPropagation();
        this.emit('node', g.dataset.node);
      });
      this.listen(this.svg, 'pointerover', '[data-node]', (e, g) => this.showTip(g));
      this.listen(this.svg, 'pointerout', '[data-node]', (e, g) => { if (!g.contains(e.relatedTarget)) this.hideTip(); });
      this.listen(this.svg, 'focusin', '[data-node]', (e, g) => this.showTip(g));
      this.listen(this.svg, 'focusout', '[data-node]', () => this.hideTip());
      this.addCleanup(JB.require('theme').onChange(() => this.paint()));
    }

    setScenario(sc) {
      this.scenario = sc;
      this.layout = this.layout || this.pickLayout();
      this.build();
    }

    /* ------------------------------------------------------------ theme */
    /** Re-read token colours for the parts SVG cannot inherit from CSS (gradient stops), then repaint. */
    paint() {
      const cs = getComputedStyle(document.documentElement);
      const tok = (n) => cs.getPropertyValue(n).trim();
      const stops = this.refs.gradStops;
      if (stops && stops.length === 2) {
        stops[0].setAttribute('stop-color', tok('--jb-accent'));
        stops[1].setAttribute('stop-color', tok('--jb-accent-2'));
      }
      this.palette = { accent: tok('--jb-accent'), accent2: tok('--jb-accent-2'), success: tok('--jb-success'), danger: tok('--jb-danger') };
      if (this.world) this.render(this.world, true);
    }

    /* ------------------------------------------------------------ render */
    render(w, force) {
      this.world = w;
      const R = this.refs;
      if (!R.nodes || !R.nodes.browser) return;
      ORDER.forEach((id) => {
        const n = R.nodes[id];
        toggle(n.g, 'is-active', w.active === id);
        toggle(n.g, 'is-sending', w.sending === id);
        toggle(n.g, 'is-visited', w.visited.includes(id));
      });
      this.renderBrowser(w);
      this.renderServer(w);
      this.renderDatabase(w);
      this.renderPacket(w);
      toggle(this.svg, 'is-complete', w.complete);
      toggle(this.svg, 'is-error', w.outcome === 'error' && w.complete);
      if (force) this.svg.dataset.theme = JB.require('theme').get();
    }
  }
  return MapView;
});
