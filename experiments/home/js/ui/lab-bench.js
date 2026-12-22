/**
 * LabBench: hover animation behind the catalogue hero. Small single-colour
 * diagrams of the playgrounds (event loop, stack vs heap, query plan, OSI
 * layers, attention, Earth's axis) sit beside the headline. CSS reveals the
 * canvas while the hero is hovered, and it only animates during that time.
 *   new JB.home.LabBench(canvas).mount()
 */
(function (JB) {
  'use strict';
  var api = JB.module('home.LabBench', function (JB) {
    const Component = JB.require('core.Component');
    const TAU = Math.PI * 2;

    const line = (c, x1, y1, x2, y2) => { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
    const ring = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); };
    const dot = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
    const tint = (c, alpha, paint) => { const a = c.globalAlpha; c.globalAlpha = a * alpha; paint(); c.globalAlpha = a; };

    /* Each diagram draws around (0, 0) in a box of roughly 100 x 80. */
    const DIAGRAMS = {
      'event loop'(c, t) {
        ring(c, 0, -10, 28);
        const a = t * 0.9, x = Math.cos(a) * 28, y = -10 + Math.sin(a) * 28;
        dot(c, x, y, 3.5);
        c.lineWidth = 2.5; c.beginPath(); c.arc(0, -10, 28, a - 1.1, a); c.stroke(); c.lineWidth = 1;
        [-24, -6, 12].forEach((bx) => c.strokeRect(bx, 27, 12, 9));
      },
      'stack / heap'(c, t) {
        [-30, -12, 6].forEach((y) => c.strokeRect(-48, y, 34, 15));
        const objects = [[30, -20], [36, 14]];
        objects.forEach(([x, y], i) => {
          const fromY = -22 + i * 18, p = (t * 0.35 + i * 0.5) % 1;
          ring(c, x, y, 11);
          line(c, -14, fromY, x - 11, y);
          dot(c, -14 + (x + 3) * p, fromY + (y - fromY) * p, 2.5);
        });
      },
      'query plan'(c, t) {
        const node = (x, y) => c.strokeRect(x - 13, y - 7, 26, 14);
        [[0, -28, -26, 0], [0, -28, 26, 0], [-26, 0, -26, 28]].forEach(([x1, y1, x2, y2]) => line(c, x1, y1 + 7, x2, y2 - 7));
        node(0, -28); node(-26, 0); node(26, 0); node(-26, 28);
        const p = (t * 0.4) % 2; // a result travels up the winning branch
        if (p < 1) dot(c, -26, 21 - 14 * p, 2.5); else dot(c, -26 + 26 * (p - 1), -7 - 14 * (p - 1), 2.5);
      },
      'OSI layers'(c, t) {
        const active = Math.floor(t * 2) % 7;
        for (let i = 0; i < 7; i++) {
          const y = -36 + i * 11;
          c.strokeRect(-32, y, 64, 7);
          if (i === active) tint(c, 0.6, () => c.fillRect(-32, y, 64, 7));
        }
      },
      'attention'(c, t) {
        const xs = [-36, -12, 12, 36];
        xs.forEach((a, i) => xs.forEach((b, j) => tint(c, 0.15 + 0.85 * Math.max(0, Math.sin(t * 0.8 + i * 2.1 + j * 1.3)) ** 3, () => line(c, a, -18, b, 18))));
        xs.forEach((x) => { c.strokeRect(x - 9, -30, 18, 12); c.strokeRect(x - 9, 18, 18, 12); });
      },
      'earth axis'(c, t) {
        c.save(); c.rotate(0.41); // 23.5 degrees
        ring(c, 0, 0, 27);
        line(c, 0, -40, 0, 40);
        [0, 1, 2].forEach((i) => { c.beginPath(); c.ellipse(0, 0, Math.abs(Math.cos(t * 0.5 + i * TAU / 6)) * 27, 27, 0, 0, TAU); tint(c, 0.6, () => c.stroke()); });
        c.restore();
      },
    };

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
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
