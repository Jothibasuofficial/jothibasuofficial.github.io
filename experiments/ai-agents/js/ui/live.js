/** LiveTeam: the last lesson. One choice, one slider, a running team and three numbers. */
(function (JB) {
  'use strict';
  var api = JB.module('pg.aiAgents.LiveTeam', function (JB) {
    const Component = JB.require('core.Component');
    const PLANS = [['coders', 'Coders only'], ['tester', 'Add a tester'], ['full', 'Add a critic too']];
    const TILES = [['waiting', 'Bugs waiting', (m) => String(m.waiting)], ['broken', 'Broken fixes', (m) => m.broken + '%'], ['cost', 'Cost of a fix', (m) => '$' + m.cost.toFixed(2)]];
    const SPEED = 3; // simulated seconds in a real one

    class LiveTeam extends Component {
      init() {
        const M = JB.pg.aiAgents, qs = (s) => this.el.querySelector(s);
        this.el.innerHTML = '<div class="jb-seg cx-modes" role="group" aria-label="Who is on the team">' + PLANS.map(([v, t], i) => '<button type="button" data-plan="' + v + '" aria-pressed="' + (i === 0) + '">' + t + '</button>').join('') + '</div>' +
          '<div class="cx-load"><label for="cx-size">Team size</label><input class="jb-range" id="cx-size" type="range" min="3" max="12" step="1" value="4"><output for="cx-size">4</output><button type="button" class="jb-btn sm" data-pause aria-pressed="false">Pause</button></div>' +
          '<div class="cx-live3d" data-webgl="loading"><div class="cx-canvas" aria-hidden="true"></div><p>The 3D view could not load. The numbers below still show what happens.</p></div>' +
          '<dl class="cx-tiles">' + TILES.map(([id, name]) => '<div data-tile="' + id + '"><dt>' + name + '</dt><dd>0</dd></div>').join('') + '</dl>';
        this.swarm = new M.Swarm({ plan: 'coders', size: 4 });
        for (let i = 0; i < 24; i++) this.swarm.step(5);
        this.live = true; this.since = 0; this.met = 0;

        this.scene = new M.TeamScene(qs('.cx-canvas')).mount();
        this.scene.swarm = this.swarm;
        this.scene.load().then((ok) => { if (this.mounted) qs('.cx-live3d').dataset.webgl = ok ? 'on' : 'off'; });
        this.addCleanup(() => this.scene.destroy());

        this.listen(this.el, 'click', (e) => {
          const plan = e.target.closest('[data-plan]'), pause = e.target.closest('[data-pause]');
          if (plan) { this.team(plan.dataset.plan, this.swarm.size); JB.dom.qsa('[data-plan]', this.el).forEach((b) => b.setAttribute('aria-pressed', String(b === plan))); }
          if (pause) { this.live = !this.live; pause.textContent = this.live ? 'Pause' : 'Resume'; pause.setAttribute('aria-pressed', String(!this.live)); }
        });
        this.listen(qs('#cx-size'), 'input', (e) => { qs('output').textContent = e.target.value; this.team(this.swarm.plan, Number(e.target.value)); });
        this.every((dt) => {
          if (!this.live) return;
          this.swarm.step(dt * SPEED);
          this.since += dt;
          if (this.since < 0.3) return;
          const m = this.paint();
          this.met = m.waiting < 5 && m.broken < 5 ? this.met + this.since : 0;
          this.since = 0;
          if (this.met > 1.5) this.emit('goal');
        });
        this.paint();
      }

      /** A new team starts with a clean record, so old mistakes do not count against it. */
      team(plan, size) {
        if (plan !== this.swarm.plan) this.swarm.shipped = [];
        this.swarm.setTeam(plan, size);
        this.met = 0;
      }

      paint() {
        const m = this.swarm.metrics(), enough = this.swarm.shipped.length >= 12;
        TILES.forEach(([id, , show]) => { this.el.querySelector('[data-tile="' + id + '"] dd').textContent = id !== 'waiting' && !enough ? '…' : show(m); });
        return enough ? m : Object.assign(m, { broken: 100 });
      }
    }
    return LiveTeam;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
