/**
 * ScopeView: the "Arena synth" panel's live oscilloscope (the real waveform from
 * the Synth's AnalyserNode), the stream of floating swara labels, and the FX
 * mode badge. Idle (flat, breathing line) until audio is unlocked.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.kineticXox.ScopeView', function (JB) {
    const Component = JB.require('core.Component');
    const palette = JB.require('pg.kineticXox.palette');
    const rgba = palette.rgba;

    class ScopeView extends Component {
      static defaults = { synth: null, config: null, reducedMotion: false, maxChips: 18 };

      init() {
        const { qs } = JB.dom;
        this.synth = this.opts.synth;
        this.copy = this.opts.config.copy.fx;
        this.canvas = qs('canvas', this.el);
        this.ctx = this.canvas.getContext('2d');
        this.stream = qs('[data-swaras]', this.el);
        this.badge = qs('[data-fx]', this.el);
        this.colors = palette.read();
        this.buf = null;
        this.t = 0;
        this.mode = 'idle';
        this._resize();
        if (typeof ResizeObserver === 'function') this.observe(new ResizeObserver(() => this._resize())).observe(this.canvas);
        this.subscribe(JB.theme, 'change', () => { this.colors = palette.read(); });
        this.subscribe(this.synth, 'note', (n) => this.chip(n.swara, n.tone));
        this.subscribe(this.synth, 'phrase', () => { if (this.mode === 'idle' || this.mode === 'steady') this.setMode('steady'); });
        this.subscribe(this.synth, 'fx', (f) => this.fx(f));
        this.subscribe(this.synth, 'status', (s) => this.setMode(s === 'muted' ? 'muted' : s === 'online' ? 'steady' : 'idle'));
        this.every((dt) => this._draw(dt));
      }

      _resize() {
        const r = this.canvas.getBoundingClientRect();
        this.dpr = Math.min(2, window.devicePixelRatio || 1);
        this.w = r.width; this.h = r.height;
        this.canvas.width = Math.max(1, Math.round(r.width * this.dpr));
        this.canvas.height = Math.max(1, Math.round(r.height * this.dpr));
      }

      setMode(mode) {
        this.mode = mode;
        if (!this.badge) return;
        this.badge.textContent = this.copy[mode] || mode;
        this.badge.dataset.mode = mode;
        JB.dom.replay(this.badge, 'kx-tick');
        clearTimeout(this._revert);
        if (mode === 'hover' || mode === 'impact' || mode === 'win' || mode === 'draw') {
          this._revert = this.later(() => this.setMode(this.synth.muted ? 'muted' : 'steady'), 700);
        }
      }

      fx(f) {
        this.setMode(f.kind);
        this.chip(f.label, f.kind === 'hover' ? 'pink' : f.kind === 'impact' ? 'success' : 'accent', f.kind === 'impact' || f.kind === 'win');
        this.kick = 1;
      }

      /** A swara label flying across the scope. */
      chip(text, tone, strong) {
        if (!this.stream || this.opts.reducedMotion) return;
        while (this.stream.children.length >= this.opts.maxChips) this.stream.firstChild.remove();
        const el = JB.dom.h('span', { class: 'kx-swara ' + (tone || 'accent') + (strong ? ' strong' : '') }, text);
        el.style.top = (12 + Math.random() * 62).toFixed(0) + '%';
        el.addEventListener('animationend', () => el.remove(), { once: true });
        this.stream.appendChild(el);
      }

      _draw(dt) {
        const ctx = this.ctx, C = this.colors, w = this.w, h = this.h;
        if (!w || !h) return;
        this.t += dt;
        this.kick = Math.max(0, (this.kick || 0) - dt * 3);
        ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);

        // centre rule
        ctx.strokeStyle = rgba(C.accent, 0.14);
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.stroke();

        const grad = ctx.createLinearGradient(0, 0, w, 0);
        grad.addColorStop(0, C.o);
        grad.addColorStop(0.5, C.x);
        grad.addColorStop(1, C.success);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.6 + this.kick * 2.4;
        ctx.lineJoin = 'round';
        ctx.beginPath();

        const an = this.synth.analyser;
        if (an && this.synth.running && !this.synth.muted) {
          if (!this.buf || this.buf.length !== an.fftSize) this.buf = new Uint8Array(an.fftSize);
          an.getByteTimeDomainData(this.buf);
          const n = this.buf.length, gain = 2.6;
          for (let i = 0; i < n; i += 2) {
            const x = (i / (n - 1)) * w;
            const y = h / 2 + ((this.buf[i] - 128) / 128) * (h / 2) * gain;
            i ? ctx.lineTo(x, Math.max(2, Math.min(h - 2, y))) : ctx.moveTo(x, y);
          }
        } else {
          // idle: a slow, low sine so the panel never looks dead
          const amp = this.opts.reducedMotion ? 0 : 3;
          for (let x = 0; x <= w; x += 4) {
            const y = h / 2 + Math.sin(x / 26 + this.t * 2) * amp * Math.sin((x / w) * Math.PI);
            x ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
          }
        }
        ctx.stroke();
      }
    }
    return ScopeView;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
