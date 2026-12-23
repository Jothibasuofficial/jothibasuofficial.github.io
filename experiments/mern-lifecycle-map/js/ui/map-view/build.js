/** Building the map for a layout. */
JB.module('pg.mernLifecycleMap.parts.MapViewBuild', (JB) => {
  const { ORDER, LINKS, LAYOUTS } = JB.require('pg.mernLifecycleMap.nodes');
  const G = JB.require('pg.mernLifecycleMap.geometry');
  const { s, text } = JB.require('pg.mernLifecycleMap.parts.MapViewKit');
  const MapViewBrowser = JB.require('pg.mernLifecycleMap.parts.MapViewBrowser');

  class MapViewBuild extends MapViewBrowser {
    /** Pick the layout that suits the stage: tall (2×2) on narrow or portrait stages. */
    pickLayout() {
      const r = this.el.getBoundingClientRect();
      if (r.width < 640) return LAYOUTS.tall;
      // Prefer the classic left-to-right flow unless the 2×2 layout would render far larger.
      const h = Math.max(1, r.height - 60), w = r.width - 24;
      const fit = (L) => Math.min(w / L.w, h / L.h);
      return fit(LAYOUTS.tall) > fit(LAYOUTS.wide) * 1.45 ? LAYOUTS.tall : LAYOUTS.wide;
    }

    fit() {
      const L = this.pickLayout();
      if (L !== this.layout && this.scenario) { this.layout = L; this.build(); }
    }

    /* ------------------------------------------------------------ build */
    build() {
      const L = this.layout, sc = this.scenario;
      const svg = this.svg;
      svg.textContent = '';
      svg.setAttribute('viewBox', '0 0 ' + L.w + ' ' + L.h);
      svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
      svg.dataset.layout = L.id;
      this.refs = { nodes: {}, lanes: {} };
      const R = this.refs;

      const defs = s('defs', null,
        s('linearGradient', { id: 'mlm-grad-req', x1: '0', y1: '0', x2: '1', y2: '0' }, s('stop', { offset: '0' }), s('stop', { offset: '1' })),
        s('pattern', { id: 'mlm-dots', width: '6', height: '6', patternUnits: 'userSpaceOnUse' }, s('circle', { cx: '1', cy: '1', r: '0.8', class: 'pat' })));
      R.gradStops = defs.querySelectorAll('stop');
      svg.appendChild(defs);

      const laneLayer = s('g', { class: 'mlm-lanes' });
      LINKS.forEach(([a, b]) => {
        [-1, 1].forEach((lane) => {
          const seg = G.route(L.nodes[a], L.nodes[b], lane);
          const line = s('line', { x1: seg.x1, y1: seg.y1, x2: seg.x2, y2: seg.y2, class: 'lane ' + (lane < 0 ? 'req' : 'res') });
          laneLayer.appendChild(line);
          R.lanes[a + '|' + b + '|' + lane] = line;
        });
      });
      svg.appendChild(laneLayer);

      R.flow = s('line', { class: 'mlm-flow' });
      svg.appendChild(s('g', { class: 'mlm-flows' }, R.flow));

      const nodeLayer = s('g', { class: 'mlm-nodes' });
      ORDER.forEach((id) => nodeLayer.appendChild(this.buildNode(id, L.nodes[id], L.labels[id], sc)));
      svg.appendChild(nodeLayer);

      R.packet = s('g', { class: 'mlm-packet', 'aria-hidden': 'true' });
      R.halo = s('circle', { r: '18', class: 'halo' });
      R.pill = s('rect', { height: '20', y: '-10', rx: '10', class: 'pill' });
      R.nose = s('path', { d: 'M -4 -5 L 4 0 L -4 5 Z', class: 'nose' });
      R.pLabel = text({ class: 'plabel', 'text-anchor': 'middle', y: '3.6' }, '');
      R.packet.append(R.halo, R.pill, R.nose, R.pLabel);
      svg.appendChild(R.packet);

      R.fx = s('g', { class: 'mlm-fx', 'aria-hidden': 'true' });
      svg.appendChild(R.fx);

      this.paint();
    }
  }

  return MapViewBuild;
});
