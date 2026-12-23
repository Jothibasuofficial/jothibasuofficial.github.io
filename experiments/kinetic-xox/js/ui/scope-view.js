/**
 * ScopeView: the "Arena synth" panel's live oscilloscope (the real waveform from
 * the Synth's AnalyserNode), the stream of floating swara labels, and the FX
 * mode badge. Idle (flat, breathing line) until audio is unlocked.
 */
JB.module('pg.kineticXox.ScopeView', (JB) => {
  const palette = JB.require('pg.kineticXox.palette');
  const ScopeViewDraw = JB.require('pg.kineticXox.parts.ScopeViewDraw');

  class ScopeView extends ScopeViewDraw {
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
  }
  return ScopeView;
});
