/** Drawing every pointer. */
JB.module('pg.stackVsHeap.parts.ArrowLayerDraw', (JB) => {
  const Component = JB.require('core.Component');
  const { route } = JB.require('pg.stackVsHeap.parts.ArrowLayerRoute');

  const NS = 'http://www.w3.org/2000/svg';

  class ArrowLayerDraw extends Component {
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
  }

  return ArrowLayerDraw;
});
