/**
 * ContinueStrip: "Pick up where you left off": the visitor's recent playgrounds.
 * Courses show lesson progress and lead to the next lesson. Renders nothing for first-time visitors.
 */
(function (JB) {
  'use strict';
  var api = JB.module('home.ContinueStrip', function (JB) {
    const Component = JB.require('core.Component');
    const { esc } = JB.require('dom');

    const ago = (ms) => {
      const s = Math.max(0, Math.round(ms / 1000));
      if (s < 60) return 'just now';
      const m = Math.round(s / 60); if (m < 60) return m + ' min ago';
      const h = Math.round(m / 60); if (h < 24) return h + ' h ago';
      const d = Math.round(h / 24); return d === 1 ? 'yesterday' : d + ' days ago';
    };

    class ContinueStrip extends Component {
      static ago = ago;

      init() { this.render(); this.listen(this.el, 'click', '[data-forget]', () => { this.opts.visits.clear(); this.render(); this.emit('cleared'); }); }

      render() {
        const { catalog, visits, courses } = this.opts;
        const items = visits.recent(4).map((v) => Object.assign({ at: v.at }, catalog.byId(v.id))).filter((e) => e.id && e.status === 'live');
        this.el.hidden = !items.length;
        if (!items.length) { this.el.innerHTML = ''; return; }
        const now = Date.now();
        const course = (e) => { const p = courses && courses.of(e.id); return p && p.state !== 'new' ? p : null; };
        const detail = (e) => { const p = course(e); return p ? (p.state === 'finished' ? 'All lessons done' : p.done + ' of ' + p.total + ' lessons') : ago(now - e.at); };
        this.el.innerHTML = '<div class="home-continue-in"><span class="home-continue-label"><i class="fa-solid fa-clock-rotate-left" aria-hidden="true"></i> Continue</span>' +
          items.map((e, i) => '<a class="home-continue-item" href="' + esc(course(e) ? course(e).href : e.path) + '" style="--c:' + esc(e.color) + ';--d:' + (i * 60) + 'ms" data-magnetic="0.12"><span class="pg-ic sm"><i class="fa-solid ' + esc(e.icon) + '" aria-hidden="true"></i></span><span><b>' + esc(e.name) + '</b><small>' + detail(e) + '</small></span></a>').join('') +
          '<button type="button" class="jb-btn ghost sm" data-forget><i class="fa-solid fa-eraser" aria-hidden="true"></i> Clear</button></div>';
        JB.motion.refresh(this.el);
      }
    }
    return ContinueStrip;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
