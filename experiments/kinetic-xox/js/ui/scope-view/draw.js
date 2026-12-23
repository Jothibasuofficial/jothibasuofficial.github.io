/** Painting the scope. */
JB.module('pg.kineticXox.parts.ScopeViewDraw', (JB) => {
  const Component = JB.require('core.Component');
  const palette = JB.require('pg.kineticXox.palette');
  const rgba = palette.rgba;

  class ScopeViewDraw extends Component {
    _resize() {
      const r = this.canvas.getBoundingClientRect();
      this.dpr = Math.min(2, window.devicePixelRatio || 1);
      this.w = r.width; this.h = r.height;
      this.canvas.width = Math.max(1, Math.round(r.width * this.dpr));
      this.canvas.height = Math.max(1, Math.round(r.height * this.dpr));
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

  return ScopeViewDraw;
});
