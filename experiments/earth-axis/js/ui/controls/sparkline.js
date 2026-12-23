/** A small line chart with a marker. */
JB.module('pg.earthAxis.parts.ControlsSparkline', (JB) => {
  const Component = JB.require('core.Component');

  const NS = 'http://www.w3.org/2000/svg';

  class Sparkline extends Component {
    static defaults = { width: 240, height: 56, pad: 4 };
    init() {
      const { width: W, height: H } = this.opts;
      this.svg = document.createElementNS(NS, 'svg');
      this.svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      this.svg.setAttribute('preserveAspectRatio', 'none');
      this.svg.setAttribute('class', 'ea-spark-svg');
      this.svg.setAttribute('aria-hidden', 'true');
      this.svg.innerHTML = '<path class="area"/><path class="line"/><line class="cursor" y1="0" y2="' + H + '"/>';
      this.plot = JB.dom.h('div', { class: 'ea-spark-plot' });
      this.plot.appendChild(this.svg);
      this.dot = JB.dom.h('i', { class: 'ea-spark-dot', 'aria-hidden': 'true' });
      this.plot.appendChild(this.dot);
      this.el.prepend(this.plot);
    }
    /** @param points [{ year, v }] */
    set(points) {
      const { width: W, height: H, pad } = this.opts;
      this.points = points;
      this.x0 = points[0].year; this.x1 = points[points.length - 1].year;
      this.max = Math.max.apply(null, points.map((p) => p.v)) * 1.1 || 1;
      const X = (y) => ((y - this.x0) / (this.x1 - this.x0 || 1)) * W;
      const Y = (v) => H - pad - (v / this.max) * (H - pad * 2);
      this.X = X; this.Y = Y;
      const d = points.map((p, i) => (i ? 'L' : 'M') + X(p.year).toFixed(1) + ' ' + Y(p.v).toFixed(1)).join('');
      this.svg.querySelector('.line').setAttribute('d', d);
      this.svg.querySelector('.area').setAttribute('d', d + 'L' + W + ' ' + H + 'L0 ' + H + 'Z');
    }
    mark(year, v) {
      if (!this.points) return;
      const { width: W, height: H } = this.opts;
      const x = this.X(Math.max(this.x0, Math.min(this.x1, year)));
      const c = this.svg.querySelector('.cursor');
      c.setAttribute('x1', x); c.setAttribute('x2', x);
      this.dot.style.left = (x / W) * 100 + '%';
      this.dot.style.top = (this.Y(v) / H) * 100 + '%';
    }
  }

  return { Sparkline };
});
