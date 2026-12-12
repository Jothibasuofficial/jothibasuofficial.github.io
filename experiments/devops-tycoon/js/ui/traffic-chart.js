/**
 * TrafficChart: canvas line chart of inbound, dropped and capacity req/s over the
 * last 30 s. DPR-aware, resizes with its container, scrolls smoothly between
 * engine samples, and re-reads its colours from the design tokens on theme change.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.devopsTycoon.TrafficChart', function (JB) {
    const Component = JB.require('core.Component');
    const { prefersReducedMotion } = JB.require('dom');

    /** Round a maximum up to a "nice" axis value (1, 2, 2.5, 5 x 10^n). */
    function niceMax(v) {
      const p = Math.pow(10, Math.floor(Math.log10(Math.max(1, v))));
      const m = v / p;
      return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p;
    }
    const kfmt = (v) => (v >= 1000 ? (v / 1000).toFixed(v % 1000 ? 1 : 0) + 'k' : String(Math.round(v)));

    class TrafficChart extends Component {
      static defaults = { sim: null, minMax: 6000 };
      static niceMax = niceMax;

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

      draw(progress) {
        const { ctx, colors: c, dpr } = this;
        const sim = this.opts.sim;
        const W = this.w, Hh = this.h;
        if (!W || !Hh) return;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, W, Hh);
        const pad = { l: 40, r: 12, t: 10, b: 22 };
        const pw = W - pad.l - pad.r, ph = Hh - pad.t - pad.b;
        if (pw <= 0 || ph <= 0) return;
        const max = this.max || this.opts.minMax;
        const y = (v) => pad.t + ph - (Math.min(v, max) / max) * ph;

        // Grid + y labels
        ctx.font = '600 10px ' + c.mono;
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'right';
        ctx.lineWidth = 1;
        for (let i = 0; i <= 4; i++) {
          const gy = Math.round(pad.t + (ph / 4) * i) + 0.5;
          ctx.strokeStyle = c.grid;
          ctx.beginPath(); ctx.moveTo(pad.l, gy); ctx.lineTo(W - pad.r, gy); ctx.stroke();
          ctx.fillStyle = c.text;
          ctx.fillText(kfmt(max - (max / 4) * i), pad.l - 8, gy);
        }
        // x labels
        ctx.textAlign = 'center';
        ctx.textBaseline = 'alphabetic';
        const span = sim.rules.historySize * sim.rules.sampleEvery;
        [[0, '-' + span + 's'], [0.5, '-' + span / 2 + 's'], [1, 'now']].forEach(([f, label]) => {
          ctx.textAlign = f === 0 ? 'left' : f === 1 ? 'right' : 'center';
          ctx.fillText(label, pad.l + pw * f, Hh - 6);
        });

        const n = sim.rules.historySize;
        const dx = pw / (n - 1);
        const shift = (1 - (progress == null ? 1 : progress)) * dx;
        const xs = (len, i) => pad.l + pw - (len - 1 - i) * dx + shift;

        ctx.save();
        ctx.beginPath(); ctx.rect(pad.l, 0, pw, Hh); ctx.clip();
        const series = (data, color, opts) => {
          if (data.length < 2) return;
          const len = data.length;
          ctx.beginPath();
          data.forEach((v, i) => { const px = xs(len, i), py = y(v); if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); });
          if (opts.fill) {
            ctx.save();
            ctx.lineTo(xs(len, len - 1), pad.t + ph); ctx.lineTo(xs(len, 0), pad.t + ph); ctx.closePath();
            ctx.globalAlpha = opts.fill; ctx.fillStyle = color; ctx.fill();
            ctx.restore();
            ctx.beginPath();
            data.forEach((v, i) => { const px = xs(len, i), py = y(v); if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); });
          }
          ctx.setLineDash(opts.dash || []);
          ctx.lineWidth = opts.width || 2; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
          ctx.strokeStyle = color; ctx.stroke();
          ctx.setLineDash([]);
          if (opts.head) {
            const px = xs(len, len - 1), py = y(data[len - 1]);
            ctx.save(); ctx.globalAlpha = 0.18; ctx.fillStyle = color; ctx.beginPath(); ctx.arc(px, py, 7, 0, Math.PI * 2); ctx.fill(); ctx.restore();
            ctx.fillStyle = color; ctx.beginPath(); ctx.arc(px, py, 3, 0, Math.PI * 2); ctx.fill();
          }
        };
        const H = sim.history;
        series(H.capacity, c.capacity, { dash: [5, 5], width: 1.5 });
        series(H.traffic, c.traffic, { fill: 0.1, head: true });
        series(H.dropped, c.dropped, { fill: 0.16, head: H.dropped.length && H.dropped[H.dropped.length - 1] > 1 });
        ctx.restore();

        if (H.traffic.length < 2) {
          ctx.fillStyle = c.text;
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.font = '600 12px ' + c.mono;
          ctx.fillText(sim.phase === 'briefing' ? 'Awaiting traffic: start the simulation' : 'Collecting samples…', pad.l + pw / 2, pad.t + ph / 2);
        }
      }
    }
    return TrafficChart;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
