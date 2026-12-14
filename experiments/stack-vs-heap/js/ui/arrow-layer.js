/**
 * ArrowLayer: draws reference pointers as SVG curves over the arena.
 * Geometry is read from the DOM (port dot -> target card), so it works for any
 * layout (side by side on desktop, stacked on mobile) and while cards move.
 * New pointers draw themselves in; follow(ms) re-routes every frame while CSS
 * transitions run or a card is dragged. Colours come from CSS tokens
 * (var(--jb-accent) ...), and draw() is re-run on theme change.
 *
 *   arrows.set(links, (link) => ({ from: portEl, to: cardEl }));  arrows.follow(700);
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.stackVsHeap.ArrowLayer', function (JB) {
    const Component = JB.require('core.Component');
    const NS = 'http://www.w3.org/2000/svg';

    /** Pure: cubic path + arrowhead for a pointer from point `a` to box `b` (exported for tests). */
    function route(a, b, srcBox) {
      const headY = b.top + Math.min(17, b.height / 2);
      let x2, y2, c1, c2;
      if (srcBox && srcBox.left === b.left && srcBox.top === b.top) {           // self reference
        x2 = b.right; y2 = b.top + 12;
        c1 = [a.x + 46, a.y]; c2 = [x2 + 46, y2];
      } else if (b.left >= a.x + 12) {                                          // target to the right
        x2 = b.left; y2 = headY;
        const dx = Math.max(28, (x2 - a.x) / 2);
        c1 = [a.x + dx, a.y]; c2 = [x2 - dx, y2];
      } else if (srcBox && b.right <= srcBox.left + 4) {                        // target to the left: leave from the left edge
        const sx = srcBox.left;
        x2 = b.right; y2 = headY;
        const dx = Math.max(28, (sx - x2) / 2);
        return finish([sx, a.y], [sx - dx, a.y], [x2 + dx, y2], [x2, y2]);
      } else if (!srcBox && b.top > a.y + 8) {                                  // stack slot above the heap (stacked mobile layout)
        x2 = Math.min(Math.max(a.x - 10, b.left + 18), b.right - 18); y2 = b.top;
        const dy = Math.max(30, (y2 - a.y) / 2);
        c1 = [a.x + 36, a.y + 4]; c2 = [x2, y2 - dy];
      } else {                                                                  // above / overlapping: loop round the right
        x2 = b.right; y2 = headY;
        const out = Math.max(a.x, b.right) + 52;
        c1 = [out, a.y]; c2 = [out, y2];
      }
      return finish([a.x, a.y], c1, c2, [x2, y2]);
    }

    function finish(p0, c1, c2, p3) {
      const r = (n) => Math.round(n * 10) / 10;
      const d = 'M' + r(p0[0]) + ' ' + r(p0[1]) + ' C' + r(c1[0]) + ' ' + r(c1[1]) + ' ' + r(c2[0]) + ' ' + r(c2[1]) + ' ' + r(p3[0]) + ' ' + r(p3[1]);
      let ux = p3[0] - c2[0], uy = p3[1] - c2[1];
      const len = Math.hypot(ux, uy) || 1; ux /= len; uy /= len;
      const s = 7, w = 4.2;
      const bx = p3[0] - ux * s, by = p3[1] - uy * s;
      const head = 'M' + r(p3[0]) + ' ' + r(p3[1]) + ' L' + r(bx - uy * w) + ' ' + r(by + ux * w) + ' L' + r(bx + uy * w) + ' ' + r(by - ux * w) + ' Z';
      return { d, head, end: p3 };
    }

    class ArrowLayer extends Component {
      static defaults = { content: null };

      init() {
        this.content = this.opts.content || this.el.parentElement;
        this.links = [];
        this.resolve = () => null;
        this.items = new Map();
        this.hl = null;
        this.stopFollow = null;
        this.addCleanup(() => this.stopFollow && this.stopFollow());
      }

      set(links, resolve) { this.links = links; this.resolve = resolve; this.draw(); }

      draw() {
        const c = this.content.getBoundingClientRect();
        const w = this.content.clientWidth, hgt = this.content.scrollHeight;   // clientWidth: never feed the svg's own width back
        this.el.setAttribute('width', w); this.el.setAttribute('height', hgt);
        this.el.setAttribute('viewBox', '0 0 ' + w + ' ' + hgt);
        const rel = (r) => ({ left: r.left - c.left, top: r.top - c.top, right: r.right - c.left, bottom: r.bottom - c.top, width: r.width, height: r.height });
        const seen = new Set();
        const reduce = JB.dom.prefersReducedMotion();
        this.links.forEach((link) => {
          const ends = this.resolve(link);
          if (!ends || !ends.from || !ends.to) return;
          const pr = ends.from.getBoundingClientRect();
          if (!pr.width && !pr.height) return;
          const a = { x: pr.left + pr.width / 2 - c.left, y: pr.top + pr.height / 2 - c.top };
          const geo = route(a, rel(ends.to.getBoundingClientRect()), ends.src ? rel(ends.src.getBoundingClientRect()) : null);
          let it = this.items.get(link.key);
          if (!it) {
            const g = document.createElementNS(NS, 'g');
            const path = document.createElementNS(NS, 'path');
            const head = document.createElementNS(NS, 'path');
            path.setAttribute('class', 'svh-ptr-line'); head.setAttribute('class', 'svh-ptr-head');
            g.append(path, head);
            this.el.appendChild(g);
            it = { g, path, head, fresh: !reduce };
            this.items.set(link.key, it);
          }
          seen.add(link.key);
          it.g.setAttribute('class', 'svh-ptr k-' + link.kind + (this.hl && this.hl.has(link.key) ? ' is-hl' : '') + (this.hl && !this.hl.has(link.key) ? ' is-dim' : ''));
          it.g.dataset.key = link.key;
          it.path.setAttribute('d', geo.d);
          it.head.setAttribute('d', geo.head);
          if (it.fresh) {
            it.fresh = false;
            const len = it.path.getTotalLength ? it.path.getTotalLength() : 200;
            it.path.style.strokeDasharray = len + ' ' + len;
            it.path.style.strokeDashoffset = String(len);
            it.head.style.opacity = '0';
            void it.path.getBoundingClientRect();
            it.g.classList.add('is-drawing');
            requestAnimationFrame(() => { it.path.style.strokeDashoffset = '0'; it.head.style.opacity = ''; });
            setTimeout(() => { it.path.style.strokeDasharray = ''; it.path.style.strokeDashoffset = ''; it.g.classList.remove('is-drawing'); }, 720);
          }
        });
        this.items.forEach((it, key) => {
          if (seen.has(key)) return;
          this.items.delete(key);
          if (reduce) { it.g.remove(); return; }
          it.g.classList.add('is-leaving');
          setTimeout(() => it.g.remove(), 320);
        });
      }

      /** Re-route every frame for `ms` (while cards / frames animate). */
      follow(ms) {
        const until = performance.now() + (JB.dom.prefersReducedMotion() ? 0 : ms || 700);
        if (this.stopFollow) { this.until = Math.max(this.until, until); return; }
        this.until = until;
        this.stopFollow = JB.core.ticker.add(() => {
          this.draw();
          if (performance.now() > this.until) { this.stopFollow(); this.stopFollow = null; }
        });
        this.draw();
      }

      /** Emphasise a set of link keys (others dim); null clears. */
      highlight(keys) { this.hl = keys && keys.size ? keys : null; this.draw(); }

      count() { return this.items.size; }
    }
    ArrowLayer.route = route;
    return ArrowLayer;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
