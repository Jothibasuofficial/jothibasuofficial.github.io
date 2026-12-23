/**
 * FiberLink: the physical link between the two hosts, drawn in SVG.
 * While a frame is on the wire it fires DWDM light pulses (planned by the pure
 * pg.osiModel.dwdm planner) with the Web Animations API, plus moving direction chevrons.
 *
 * Every SVG colour is read from a design token (`data-fill` / `data-stroke` /
 * `data-stop` hold the token name) and repainted on JB.theme.onChange.
 * Reduced motion: no pulses; the core simply lights up while transmitting.
 */
JB.module('pg.osiModel.FiberLink', (JB) => {
  const { svg } = JB.require('pg.osiModel.parts.FiberLinkKit');
  const FiberLinkLight = JB.require('pg.osiModel.parts.FiberLinkLight');

  const token = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

  class FiberLink extends FiberLinkLight {
    static defaults = { wavelengths: [], height: 22 };

    init() {
      this.anims = [];
      this.root = svg('svg', { class: 'osi-fiber', 'aria-hidden': 'true', focusable: 'false' });
      const defs = svg('defs');
      this.opts.wavelengths.forEach((w, i) => {
        ['fwd', 'back'].forEach((dir) => {
          const g = svg('linearGradient', { id: 'osi-wl-' + i + '-' + dir, x1: dir === 'fwd' ? '0' : '1', x2: dir === 'fwd' ? '1' : '0', y1: '0', y2: '0' });
          g.append(svg('stop', { offset: '0', 'stop-opacity': '0', 'data-stop': w.token }), svg('stop', { offset: '0.75', 'stop-opacity': '0.85', 'data-stop': w.token }), svg('stop', { offset: '1', 'stop-opacity': '1', 'data-stop': w.token }));
          defs.append(g);
        });
      });
      this.pipe = svg('rect', { class: 'osi-fiber-pipe', 'data-fill': '--jb-bg', 'data-stroke': '--jb-line-strong' });
      this.core = svg('line', { class: 'osi-fiber-core', 'data-stroke': '--jb-accent' });
      this.chevrons = svg('path', { class: 'osi-fiber-chev', 'data-stroke': '--jb-accent', fill: 'none' });
      this.pulses = svg('g', { class: 'osi-fiber-pulses' });
      this.root.append(defs, this.pipe, this.core, this.pulses, this.chevrons);
      this.el.append(this.root);
      this.observe(new ResizeObserver(() => this.layout())).observe(this.el);
      this.subscribe(JB.theme, 'change', () => this.repaint());
      this.layout();
      this.repaint();
    }

    layout() {
      const w = Math.max(20, this.el.clientWidth), h = this.opts.height;
      this.w = w; this.h = h;
      this.root.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
      this.root.setAttribute('width', w);
      this.root.setAttribute('height', h);
      Object.entries({ x: 1, y: 1, width: w - 2, height: h - 2, rx: (h - 2) / 2 }).forEach(([k, v]) => this.pipe.setAttribute(k, v));
      Object.entries({ x1: h / 2, x2: w - h / 2, y1: h / 2, y2: h / 2 }).forEach(([k, v]) => this.core.setAttribute(k, v));
      let d = '';
      for (let x = h; x < w - h; x += 18) d += 'M' + x + ' ' + (h / 2 - 3.5) + 'l3.5 3.5l-3.5 3.5';
      this.chevrons.setAttribute('d', d);
    }

    /** Re-read every token-driven colour (called on theme change). */
    repaint() {
      this.root.querySelectorAll('[data-fill]').forEach((el) => el.setAttribute('fill', token(el.dataset.fill)));
      this.root.querySelectorAll('[data-stroke]').forEach((el) => el.setAttribute('stroke', token(el.dataset.stroke)));
      this.root.querySelectorAll('[data-stop]').forEach((el) => el.setAttribute('stop-color', token(el.dataset.stop)));
      this.palette = this.opts.wavelengths.map((w) => token(w.token));
    }

    /** Light the link for a direction ('fwd' | 'back') or switch it off (null). */
    setActive(dir) {
      this.root.classList.toggle('is-fwd', dir === 'fwd');
      this.root.classList.toggle('is-back', dir === 'back');
      this.root.classList.toggle('is-on', !!dir);
    }

    destroy() { this.clear(); super.destroy(); }
  }
  return FiberLink;
});
