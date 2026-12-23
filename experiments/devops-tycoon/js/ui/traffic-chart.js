/**
 * TrafficChart: canvas line chart of inbound, dropped and capacity req/s over the
 * last 30 s. DPR-aware, resizes with its container, scrolls smoothly between
 * engine samples, and re-reads its colours from the design tokens on theme change.
 */
JB.module('pg.devopsTycoon.TrafficChart', (JB) => {
  const { prefersReducedMotion } = JB.require('dom');
  const { niceMax } = JB.require('pg.devopsTycoon.parts.TrafficChartDraw');
  const TrafficChartDraw = JB.require('pg.devopsTycoon.parts.TrafficChartDraw').TrafficChartDraw;

  class TrafficChart extends TrafficChartDraw {
    static defaults = { sim: null, minMax: 6000 };

    init() {
      this.canvas = this.el;
      this.ctx = this.canvas.getContext('2d');
      this.max = this.opts.minMax;
      this.dirty = true;
      this.readColors();
      this.addCleanup(JB.theme.onChange(() => { this.readColors(); this.dirty = true; }));
      const ro = this.observe(new ResizeObserver(() => this.resize()));
      ro.observe(this.canvas.parentElement);
      this.subscribe(this.opts.sim, 'sample', () => { this.dirty = true; });
      this.subscribe(this.opts.sim, 'reset', () => { this.max = this.opts.minMax; this.dirty = true; });
      this.resize();
    }

    readColors() {
      const cs = getComputedStyle(document.documentElement);
      const v = (n) => cs.getPropertyValue(n).trim();
      this.colors = { traffic: v('--jb-accent'), dropped: v('--jb-danger'), capacity: v('--jb-success'), grid: v('--jb-line'), text: v('--jb-subtle'), surface: v('--jb-surface'), mono: v('--jb-mono') || 'monospace' };
      this.canvas.dataset.theme = JB.theme.get();
    }

    resize() {
      const box = this.canvas.getBoundingClientRect();
      const dpr = Math.min(2, globalThis.devicePixelRatio || 1);
      const w = Math.max(1, Math.round(box.width * dpr));
      const hgt = Math.max(1, Math.round(box.height * dpr));
      if (this.canvas.width !== w || this.canvas.height !== hgt) { this.canvas.width = w; this.canvas.height = hgt; }
      this.dpr = dpr; this.w = box.width; this.h = box.height;
      this.dirty = true;
      this.draw(this.opts.sim.sampleProgress);
    }

    /** Called every frame; redraws while running (smooth scroll) or when data/theme changed. */
    frame(dt) {
      const sim = this.opts.sim;
      const smooth = sim.running && !prefersReducedMotion();
      if (!smooth && !this.dirty) return;
      // Ease the y-axis maximum so rescaling never jumps.
      const H = sim.history;
      const peak = Math.max(this.opts.minMax, ...H.traffic, ...H.capacity) * 1.08;
      const target = niceMax(peak);
      this.max = prefersReducedMotion() ? target : this.max + (target - this.max) * Math.min(1, dt * 4 || 1);
      this.draw(smooth ? sim.sampleProgress : 1);
      this.dirty = false;
    }
  }
  return TrafficChart;
});
