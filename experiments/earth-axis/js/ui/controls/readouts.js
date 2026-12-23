/** Numbers that glide to their next value. */
JB.module('pg.earthAxis.parts.ControlsReadouts', (JB) => {
  const Component = JB.require('core.Component');
  const { ease } = JB.require('math');

  /**
   * Readouts: <b data-out="distN"></b> elements inside `el`.
   *   new Readouts(el, { formats: { distN: (v) => fmt.int(v) + ' km' } })
   *   readouts.update({ distN: 4321 }, { animate: true, pop: true })
   */
  class Readouts extends Component {
    static defaults = { formats: {}, duration: 520, reduced: false };
    init() {
      this.cells = {};
      this.el.querySelectorAll('[data-out]').forEach((n) => { this.cells[n.dataset.out] = { el: n, v: null, from: 0, to: 0, t0: 0, run: false }; });
      this.every(() => this.frame());
    }
    text(key, v) { const f = this.opts.formats[key]; return f ? f(v) : String(v); }
    update(values, o) {
      const opts = o || {};
      const now = performance.now();
      Object.keys(values).forEach((k) => {
        const c = this.cells[k];
        if (!c) return;
        const v = values[k];
        const numeric = typeof v === 'number' && Number.isFinite(v) && typeof c.v === 'number';
        const shown = c.el.textContent;
        if (opts.animate && numeric && !this.opts.reduced && c.v !== v) {
          c.from = c.run ? c.cur : c.v; c.to = v; c.t0 = now; c.run = true;
        } else {
          c.run = false;
          c.el.textContent = this.text(k, v);
        }
        c.v = v;
        if (opts.pop && shown !== this.text(k, v)) JB.dom.replay(c.el, 'ea-pop');
      });
    }
    frame() {
      const now = performance.now();
      Object.keys(this.cells).forEach((k) => {
        const c = this.cells[k];
        if (!c.run) return;
        const t = Math.min(1, (now - c.t0) / this.opts.duration);
        c.cur = c.from + (c.to - c.from) * ease.outCubic(t);
        c.el.textContent = this.text(k, t >= 1 ? c.to : c.cur);
        if (t >= 1) c.run = false;
      });
    }
    value(key) { return this.cells[key] ? this.cells[key].v : undefined; }
  }

  return { Readouts };
});
