/** Boxes of the map. */
JB.module('pg.mernLifecycleMap.parts.MapViewPlaces', (JB) => {
  const Component = JB.require('core.Component');
  const { NODES, SERVER_ROWS } = JB.require('pg.mernLifecycleMap.nodes');
  const { s, text } = JB.require('pg.mernLifecycleMap.parts.MapViewKit');

  class MapViewPlaces extends Component {
    buildNode(id, box, labelPos, sc) {
      const meta = NODES[id];
      const g = s('g', { class: 'mlm-node t-' + meta.tone, 'data-node': id, transform: 'translate(' + box.x + ',' + box.y + ')', tabindex: '0', role: 'button', 'aria-label': meta.label + ': ' + meta.tip + ' Activate to jump to its first step.' });
      const inner = s('g', { class: 'inner' });
      g.appendChild(s('rect', { class: 'ring', x: -6, y: -6, width: box.w + 12, height: box.h + 12, rx: id === 'network' ? (box.h + 12) / 2 : 16 }));
      g.appendChild(inner);
      const ref = this.refs.nodes[id] = { g, inner, box };
      if (id === 'browser') this.drawBrowser(inner, box, sc, ref);
      else if (id === 'network') this.drawNetwork(inner, box, ref);
      else if (id === 'server') this.drawServer(inner, box, ref);
      else this.drawDatabase(inner, box, sc, ref);
      const ly = labelPos === 'above' ? -30 : box.h + 22;
      g.appendChild(text({ class: 'nlabel', x: box.w / 2, y: ly, 'text-anchor': 'middle' }, meta.label));
      ref.sub = text({ class: 'nsub', x: box.w / 2, y: ly + 14, 'text-anchor': 'middle' }, meta.tech);
      g.appendChild(ref.sub);
      return g;
    }

    drawNetwork(g, b, ref) {
      const cx = b.w / 2 + 9;
      g.append(
        s('rect', { class: 'pipe', width: b.w, height: b.h, rx: b.h / 2 }),
        s('path', { class: 'shackle', d: 'M 17 27 v -4 a 5 5 0 0 1 10 0 v 4' }),
        s('rect', { class: 'lock', x: 14, y: 27, width: 16, height: 12, rx: 3 }),
        text({ class: 'n-t', x: cx, y: 28, 'text-anchor': 'middle' }, 'HTTPS'),
        text({ class: 'n-s', x: cx, y: 42, 'text-anchor': 'middle' }, 'TLS 1.3'));
      ref.pipe = g.firstChild;
    }

    drawServer(g, b, ref) {
      g.append(
        s('rect', { class: 'frame', width: b.w, height: b.h, rx: 12 }),
        text({ class: 's-h', x: 14, y: 23 }, 'express()'));
      [0, 1, 2].forEach((i) => g.appendChild(s('circle', { class: 'led', cx: b.w - 34 + i * 9, cy: 19, r: 2.6, style: 'animation-delay:' + i * 0.4 + 's' })));
      ref.rows = {};
      SERVER_ROWS.forEach((row, i) => {
        const y = 36 + i * 40;
        const rg = s('g', { class: 'row', transform: 'translate(10,' + y + ')' });
        rg.append(
          s('rect', { class: 'row-bg', width: b.w - 20, height: 32, rx: 7 }),
          text({ class: 'row-t', x: 12, y: 20 }, row.label),
          s('circle', { class: 'row-led', cx: b.w - 34, cy: 16, r: 3.5 }));
        g.appendChild(rg);
        ref.rows[row.id] = rg;
      });
      ref.floatY = b.h - 6;
    }

    drawDatabase(g, b, sc, ref) {
      const w = b.w, h = b.h, ry = 13;
      g.append(
        s('path', { class: 'can', d: 'M0 ' + ry + ' V' + (h - ry) + ' A' + w / 2 + ' ' + ry + ' 0 0 0 ' + w + ' ' + (h - ry) + ' V' + ry }),
        s('ellipse', { class: 'lid', cx: w / 2, cy: ry, rx: w / 2, ry }),
        text({ class: 'coll', x: w / 2, y: 44, 'text-anchor': 'middle' }, 'db.' + sc.db.collection));
      ref.docs = [];
      for (let i = 0; i < 4; i++) {
        const d = s('rect', { class: 'doc', x: 22, y: 52 + i * 12, width: w - 44, height: 8, rx: 3 });
        g.appendChild(d);
        ref.docs.push(d);
      }
    }
  }

  return MapViewPlaces;
});
