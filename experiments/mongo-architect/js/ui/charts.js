/**
 * Small D3/SVG charts for the golden-rule panel (they replace Chart.js):
 *   EfficiencyDonut  useful reads vs wasted work, centre % tween
 *   VolumeBars       examined vs returned on a log scale, direct labels
 * Fills are CSS classes bound to token-derived custom properties, so a theme
 * switch recolours them; retheme() re-renders to refresh computed geometry/text.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.mongoArchitect.charts', function (JB) {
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

    return { EfficiencyDonut, VolumeBars };
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
