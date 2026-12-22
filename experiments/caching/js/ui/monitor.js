/** LiveView: the last lesson. A running system in 3D, one choice, one slider and three numbers. */
(function (JB) {
  'use strict';
  var api = JB.module('pg.caching.LiveView', function (JB) {
    const Component = JB.require('core.Component');
    const PLANS = [['off', 'No cache'], ['none', 'Cache'], ['lock', 'One goes, others wait'], ['early', 'Renew early']];
    const p95 = (b) => (b.ms.length ? b.ms.slice().sort((a, c) => a - c)[Math.floor(b.ms.length * 0.95)] : 0);
    const TILES = [
      { id: 'hit', name: 'Found in the cache', unit: '%', color: '--jb-success', max: 100, of: (b) => (b.requests ? (b.hits / b.requests) * 100 : 0) },
      { id: 'p95', name: 'Slowest visits', unit: ' ms', color: '--jb-warning', of: p95 },
      { id: 'source', name: 'Trips to the database', unit: ' a second', color: '--jb-pink', of: (b) => b.source },
    ];

    class LiveView extends Component {
      init() {
        const M = JB.pg.caching, qs = (s) => this.el.querySelector(s);
        this.el.innerHTML = '<div class="jb-seg cx-modes" role="group" aria-label="Plan">' + PLANS.map(([v, t]) => '<button type="button" data-plan="' + v + '" aria-pressed="' + (v === 'off') + '">' + t + '</button>').join('') + '</div>' +
          '<div class="cx-load"><label for="cx-load">Visits a second</label><input class="jb-range" id="cx-load" type="range" min="20" max="200" step="20" value="60"><output for="cx-load">60</output><button type="button" class="jb-btn sm" data-pause aria-pressed="false">Pause</button></div>' +
          '<div class="cx-live3d" data-webgl="loading"><div class="cx-canvas" aria-hidden="true"></div><p>The 3D view could not load. The numbers below still show what happens.</p></div>' +
          '<dl class="cx-tiles">' + TILES.map((t) => '<div data-tile="' + t.id + '"><dt>' + t.name + '</dt><dd>0</dd><canvas aria-hidden="true"></canvas></div>').join('') + '</dl>';
        this.traffic = new M.Traffic('stampede', 'off', { rate: 60 });
        for (let i = 0; i < 31; i++) this.traffic.step(2);
        this.live = true; this.since = 0; this.met = 0;

        this.scene = new M.Scene(qs('.cx-canvas')).mount();
        this.scene.cdnUsed = true; this.scene.ui = false;
        this.scene.load().then((ok) => { if (!this.mounted) return; qs('.cx-live3d').dataset.webgl = ok ? 'on' : 'off'; if (ok) this.paint(); });
        this.addCleanup(() => this.scene.destroy());

        this.listen(this.el, 'click', (e) => {
          const plan = e.target.closest('[data-plan]'), pause = e.target.closest('[data-pause]');
          if (plan) { this.traffic.mode = plan.dataset.plan; this.met = 0; JB.dom.qsa('[data-plan]', this.el).forEach((b) => b.setAttribute('aria-pressed', String(b === plan))); }
          if (pause) { this.live = !this.live; pause.textContent = this.live ? 'Pause' : 'Resume'; pause.setAttribute('aria-pressed', String(!this.live)); }
        });
        this.listen(qs('#cx-load'), 'input', (e) => { this.traffic.rate = Number(e.target.value); qs('output').textContent = e.target.value; this.met = 0; });

        this.every((dt) => {
          if (!this.live) return;
          const events = this.traffic.step(dt);
          if (!JB.dom.prefersReducedMotion()) this.scene.stream(events);
          this.since += dt;
          if (this.since < 0.3) return;
          const m = this.traffic.metrics(4);
          this.met = this.traffic.rate >= 120 && m.p95 < 50 ? this.met + this.since : 0;
          this.since = 0;
          this.paint();
          if (this.met > 2) this.emit('goal');
        });
        this.paint();
      }

      paint() {
        const t = this.traffic, m = t.metrics(4), css = getComputedStyle(document.documentElement);
        TILES.forEach((s) => {
          const tile = this.el.querySelector('[data-tile="' + s.id + '"]');
          tile.querySelector('dd').textContent = m[s.id] + s.unit;
          spark(tile.querySelector('canvas'), t.history.map(s.of), s.max, css.getPropertyValue(s.color).trim());
        });
        const entries = t.mode === 'off' ? [] : t.contents();
        this.scene.update(['Your app', 'Cache', 'Database'], [
          [m.rps + ' visits/s', 'slowest ' + m.p95 + ' ms'],
          t.mode === 'off' ? ['switched off', ''] : ['found ' + m.hit + '%', entries.filter((e) => e.fresh).length + ' fresh copies'],
          [m.source + ' trips/s', t.inflight.length + ' at once'],
        ], { entries, stale: false, hot: m.source > t.rate * 0.5 || t.inflight.length > 6 ? 2 : -1 });
      }
    }

    function spark(canvas, values, fixedMax, color) {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || values.length < 2) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.round(w * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
      const c = canvas.getContext('2d');
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
      const max = fixedMax || Math.max(10, ...values) * 1.15, x = (i) => w - (values.length - 1 - i) * (w / 59), y = (v) => h - 2 - (v / max) * (h - 4);
      c.beginPath(); values.forEach((v, i) => c.lineTo(x(i), y(v)));
      c.strokeStyle = c.fillStyle = color; c.lineWidth = 2; c.lineJoin = 'round'; c.stroke();
      c.lineTo(w, h); c.lineTo(x(0), h); c.globalAlpha = 0.12; c.fill(); c.globalAlpha = 1;
    }
    return LiveView;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
