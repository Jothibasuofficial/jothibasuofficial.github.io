/**
 * LabBench: hover animation behind the catalogue hero. Small single-colour
 * diagrams of the playgrounds (event loop, stack vs heap, query plan, OSI
 * layers, attention, Earth's axis) sit beside the headline. CSS reveals the
 * canvas while the hero is hovered, and it only animates during that time.
 *   new JB.home.LabBench(canvas).mount()
 */
JB.module('home.LabBench', (JB) => {
  const Component = JB.require('core.Component');
  const { DIAGRAMS } = JB.require('home.parts.LabBenchDiagrams');

  class LabBench extends Component {
    init() {
      this.ctx = this.el.getContext('2d');
      this.t = 0;
      this.hovered = false;
      this.color = '';
      this.paintColors();
      this.resize();

      const ro = this.observe(new ResizeObserver(() => { this.resize(); this.draw(); }));
      ro.observe(this.el);
      this.addCleanup(JB.theme.onChange(() => { this.paintColors(); this.draw(); }));

      if (JB.dom.prefersReducedMotion()) return; // CSS still reveals the still diagrams
      const band = this.el.parentElement;
      this.listen(band, 'pointerenter', () => { this.hovered = true; });
      this.listen(band, 'pointerleave', () => { this.hovered = false; });
      this.every((dt) => { if (this.hovered) { this.t += dt; this.draw(); } });
    }

    paintColors() {
      this.color = getComputedStyle(document.documentElement).getPropertyValue('--jb-blue').trim();
    }

    resize() {
      const w = this.el.clientWidth, h = this.el.clientHeight;
      if (!w || !h || (w === this.w && h === this.h)) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.w = w; this.h = h;
      this.el.width = Math.round(w * dpr); this.el.height = Math.round(h * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    /** Three diagrams down each side; narrow screens have no room beside the text. */
    draw() {
      const c = this.ctx, { w, h } = this;
      if (!w) return;
      c.clearRect(0, 0, w, h);
      if (w < 1180) return;
      const side = (w - 880) / 2;
      c.strokeStyle = c.fillStyle = this.color;
      c.font = '500 10px "JetBrains Mono", monospace';
      c.textAlign = 'center';
      Object.entries(DIAGRAMS).forEach(([label, paint], i) => {
        c.save();
        c.translate(i < 3 ? side * 0.5 : w - side * 0.5, h * (0.18 + (i % 3) * 0.31));
        c.lineWidth = 1;
        c.globalAlpha = 0.34;
        paint(c, this.t);
        c.globalAlpha = 0.6;
        c.fillText(label, 0, 56);
        c.restore();
      });
    }
  }
  return LabBench;
});
