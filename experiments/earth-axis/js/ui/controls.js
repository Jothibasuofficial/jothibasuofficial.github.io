/**
 * Earth Axis Explorer: small reusable UI primitives.
 *   Seg        a .jb-seg segmented control with an animated thumb (emits 'change')
 *   Readouts   live numbers that tween to new values and "pop" on discrete changes
 *   Sparkline  an SVG line of a series with a marker that follows the current year
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.earthAxis.controls', function (JB) {
    const Component = JB.require('core.Component');
    const { ease } = JB.require('math');
    const NS = 'http://www.w3.org/2000/svg';

    class Seg extends Component {
      init() {
        this.buttons = Array.from(this.el.querySelectorAll('button[data-value]'));
        this.thumb = this.el.querySelector('.jb-seg-thumb') || JB.dom.h('span', { class: 'jb-seg-thumb', 'aria-hidden': 'true' });
        if (!this.thumb.parentNode) this.el.prepend(this.thumb);
        const on = this.buttons.find((b) => b.getAttribute('aria-pressed') === 'true') || this.buttons[0];
        this.value = on ? on.dataset.value : null;
        this.listen(this.el, 'click', 'button[data-value]', (e, b) => { if (!b.disabled) this.set(b.dataset.value); });
        if (typeof ResizeObserver !== 'undefined') this.observe(new ResizeObserver(() => this.place())).observe(this.el);
        this.set(this.value, true);
      }
      set(v, silent) {
        const b = v == null ? null : this.buttons.find((x) => x.dataset.value === String(v));
        if (!b) { // no matching option (e.g. a custom day): clear the selection
          const had = this.value != null;
          this.value = null;
          this.buttons.forEach((x) => x.setAttribute('aria-pressed', 'false'));
          this.place();
          return had;
        }
        const changed = this.value !== b.dataset.value;
        this.value = b.dataset.value;
        this.buttons.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        this.place();
        if (changed && !silent) this.emit('change', this.value);
        return changed;
      }
      place() {
        const b = this.buttons.find((x) => x.dataset.value === this.value);
        if (!b || !b.offsetWidth) { this.thumb.style.opacity = '0'; return; }
        this.thumb.style.opacity = '1';
        this.thumb.style.width = b.offsetWidth + 'px';
        this.thumb.style.transform = 'translateX(' + (b.offsetLeft - 3) + 'px)';
      }
    }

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

    return { Seg, Readouts, Sparkline };
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
