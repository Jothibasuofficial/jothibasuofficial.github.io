/** Volume at each stage. */
JB.module('pg.mongoArchitect.parts.ChartsBars', (JB) => {
  const Component = JB.require('core.Component');
  const { compact } = JB.require('pg.mongoArchitect.cost');

  class VolumeBars extends Component {
    static defaults = { width: 150, height: 112, pad: { t: 16, r: 6, b: 18, l: 30 } };
    init() {
      const d3 = globalThis.d3;
      if (!d3) return;
      const { width: W, height: H } = this.opts;
      this.svg = d3.select(this.el).append('svg').attr('viewBox', '0 0 ' + W + ' ' + H).attr('class', 'ma-bars').attr('role', 'img');
      this.gGrid = this.svg.append('g').attr('class', 'ma-bars-grid');
      this.gBars = this.svg.append('g');
      this.last = null;
    }
    render(m) {
      if (!this.svg) return;
      this.last = m;
      const d3 = globalThis.d3;
      const { width: W, height: H, pad } = this.opts;
      const data = [{ k: 'scanned', label: 'Examined', v: m.examined }, { k: 'returned', label: 'Returned', v: m.nReturned }];
      const top = Math.pow(10, Math.max(1, Math.ceil(Math.log10(Math.max(10, m.examined, m.nReturned) + 1))));
      const y = d3.scaleLog().domain([1, top]).range([H - pad.b, pad.t]).clamp(true);
      const x = d3.scaleBand().domain(data.map((d) => d.k)).range([pad.l, W - pad.r]).padding(0.3);
      const yv = (v) => y(Math.max(1, v));
      const ticks = d3.range(0, Math.log10(top) + 1, Math.log10(top) > 4 ? 2 : 1).map((p) => Math.pow(10, p));
      const reduce = JB.dom.prefersReducedMotion();
      const T = reduce ? 0 : 700;
      const gt = this.gGrid.selectAll('g').data(ticks, (d) => d);
      gt.exit().remove();
      const ge = gt.enter().append('g');
      ge.append('line').attr('x1', pad.l).attr('x2', W - pad.r);
      ge.append('text').attr('x', pad.l - 4).attr('text-anchor', 'end').attr('dy', '0.32em');
      ge.merge(gt).attr('transform', (d) => 'translate(0,' + y(d) + ')').select('text').text((d) => compact(d));
      const bars = this.gBars.selectAll('g.ma-bar').data(data, (d) => d.k);
      const be = bars.enter().append('g').attr('class', (d) => 'ma-bar ' + d.k);
      be.append('path');
      be.append('text').attr('class', 'ma-bar-val').attr('text-anchor', 'middle');
      be.append('text').attr('class', 'ma-bar-lab').attr('text-anchor', 'middle').attr('y', H - 4);
      be.append('title');
      const all = be.merge(bars);
      const bw = x.bandwidth();
      const shape = (d, yy) => { const x0 = x(d.k), h = H - pad.b - yy, r = Math.min(4, h); return 'M' + x0 + ',' + (H - pad.b) + 'V' + (yy + r) + 'Q' + x0 + ',' + yy + ' ' + (x0 + r) + ',' + yy + 'H' + (x0 + bw - r) + 'Q' + (x0 + bw) + ',' + yy + ' ' + (x0 + bw) + ',' + (yy + r) + 'V' + (H - pad.b) + 'Z'; };
      all.select('path').interrupt().transition().duration(T).ease(d3.easeCubicOut).attrTween('d', function (d) {
        const prev = this.__y != null ? this.__y : H - pad.b;
        const to = yv(d.v);
        this.__y = to;
        const i = d3.interpolate(prev, to);
        return (t) => shape(d, i(t));
      });
      all.select('.ma-bar-val').text((d) => compact(d.v)).transition().duration(T).ease(d3.easeCubicOut).attr('x', (d) => x(d.k) + bw / 2).attr('y', (d) => yv(d.v) - 4);
      all.select('.ma-bar-lab').attr('x', (d) => x(d.k) + bw / 2).text((d) => d.label);
      all.select('title').text((d) => d.label + ': ' + JB.math.formatNumber(d.v));
      this.svg.attr('aria-label', 'Examined ' + compact(m.examined) + ' versus returned ' + compact(m.nReturned) + ' (log scale)');
    }
    retheme() { if (this.last) this.render(this.last); }
  }

  return { VolumeBars };
});
