/** Documents returned against documents read. */
JB.module('pg.mongoArchitect.parts.ChartsDonut', (JB) => {
  const Component = JB.require('core.Component');
  const { compact } = JB.require('pg.mongoArchitect.cost');
  const tween = JB.require('pg.mongoArchitect.tween');

  class EfficiencyDonut extends Component {
    static defaults = { size: 112, thickness: 13 };
    init() {
      const d3 = globalThis.d3;
      if (!d3) return;
      const s = this.opts.size;
      this.svg = d3.select(this.el).append('svg').attr('viewBox', '0 0 ' + s + ' ' + s).attr('class', 'ma-donut').attr('role', 'img');
      this.g = this.svg.append('g').attr('transform', 'translate(' + s / 2 + ',' + s / 2 + ')');
      this.arc = d3.arc().innerRadius(s / 2 - this.opts.thickness).outerRadius(s / 2).cornerRadius(4).padAngle(0.03);
      this.g.append('path').attr('class', 'ma-donut-track').attr('d', this.arc({ startAngle: 0, endAngle: Math.PI * 2 }));
      this.fg = this.g.append('path').attr('class', 'ma-donut-arc');
      this.pct = this.el.querySelector('.ma-donut-pct');
      this.cur = 0;
    }
    render(m) {
      if (!this.svg) return;
      const d3 = globalThis.d3;
      const target = Math.max(0.012, m.ratio) * Math.PI * 2;
      const from = this.cur;
      this.cur = target;
      this.fg.attr('data-tier', m.tier);
      this.svg.attr('aria-label', 'Search efficiency ' + Math.round(m.ratio * 100) + '%: ' + compact(m.nReturned) + ' returned of ' + compact(m.examined) + ' examined');
      const reduce = JB.dom.prefersReducedMotion();
      this.fg.interrupt().transition().duration(reduce ? 0 : 750).ease(d3.easeCubicOut)
        .attrTween('d', () => { const i = d3.interpolate(from, target); return (t) => this.arc({ startAngle: 0, endAngle: i(t) }); });
      const pct = m.ratio * 100;
      tween(this.pct, pct, (v) => (v >= 10 || v === 0 ? Math.round(v) : v < 0.1 ? '<0.1' : v.toFixed(1)) + '%');
      this.el.dataset.tier = m.tier;
    }
    retheme() { if (this.fg) this.fg.attr('data-tier', this.el.dataset.tier); }
  }

  return { EfficiencyDonut };
});
