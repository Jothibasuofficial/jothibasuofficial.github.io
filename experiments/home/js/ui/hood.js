/**
 * Hood: draws HoodSim on three plates that can be pulled apart (slider), turned (drag) and slowed down (slider).
 * It opens by itself the first time it is seen, and only runs while it is on screen.
 *   new JB.home.Hood(element).mount()
 */
JB.module('home.Hood', (JB) => {
  const Component = JB.require('core.Component');
  const HoodSim = JB.require('home.HoodSim');
  const { DATA, KEEP } = HoodSim;
  const OPEN = 0.72;

  const gear = (x, y, r, teeth) => {
    const at = (a, d) => (x + Math.cos(a) * d).toFixed(1) + ' ' + (y + Math.sin(a) * d).toFixed(1), one = Math.PI * 2 / teeth;
    const rim = Array.from({ length: teeth }, (_, i) => [[0, r], [0.14, r + 11], [0.36, r + 11], [0.5, r]].map(([f, d]) => at((i + f) * one, d)).join('L')).join('L');
    return '<path fill-rule="evenodd" d="M' + rim + 'ZM' + (x - r * 0.36) + ' ' + y + 'a' + r * 0.36 + ' ' + r * 0.36 + ' 0 1 0 ' + r * 0.72 + ' 0a' + r * 0.36 + ' ' + r * 0.36 + ' 0 1 0 ' + -r * 0.72 + ' 0Z"/>';
  };

  class Hood extends Component {
    init() {
      const one = (s) => this.el.querySelector(s), all = (s) => Array.from(this.el.querySelectorAll(s));
      this.sim = new HoodSim(); this.car = one('.hood-car'); this.tick = one('[data-tick]'); this.line = one('[data-line]'); this.dot = one('[data-dot]');
      this.gears = all('[data-gear]'); this.gears[0].innerHTML = gear(112, 100, 50, 12); this.gears[1].innerHTML = gear(214, 100, 34, 8);
      one('[data-rows]').innerHTML = DATA.map((v, i) => '<rect x="24" y="' + (20 + i * 28) + '" width="' + (v * 252).toFixed(0) + '" height="18" rx="6"/>').join('');
      this.rows = all('[data-rows] rect'); this.parts = all('[data-plate], [data-layer]');
      this.lift = one('[data-lift]'); this.speed = one('[data-speed]');
      this.turn = -38; this.lifted = 0; this.goal = 0; this.seen = false;
      this.calm = JB.dom.prefersReducedMotion();

      this.listen(this.lift, 'input', () => { this.goal = this.lifted = this.lift.value / 100; this.touched = true; this.draw(); });
      this.listen(this.speed, 'input', () => this.fill(this.speed));
      this.drag(one('[data-stage]'));
      const io = this.observe(new IntersectionObserver((es) => {
        this.seen = es[es.length - 1].isIntersecting;
        if (this.seen && !this.touched) { this.touched = true; this.goal = OPEN; if (this.calm) { this.lifted = OPEN; this.lift.value = OPEN * 100; this.draw(); } }
      }, { threshold: 0.35 }));
      io.observe(this.el);
      if (!this.calm) this.every((dt) => { if (this.seen) this.frame(dt); });
      this.sim.step(0.8); this.draw();
    }

    drag(stage) {
      let from = null;
      this.listen(stage, 'pointerdown', (e) => { from = { x: e.clientX, turn: this.turn }; stage.setPointerCapture(e.pointerId); });
      this.listen(stage, 'pointermove', (e) => { if (from) { this.turn = from.turn - (e.clientX - from.x) * 0.45; this.draw(); } });
      ['pointerup', 'pointercancel'].forEach((t) => this.listen(stage, t, () => { from = null; }));
    }

    frame(dt) {
      const speed = this.speed.value / 100;
      if (Math.abs(this.goal - this.lifted) > 0.002) { this.lifted += (this.goal - this.lifted) * Math.min(1, dt * 3.2); this.lift.value = Math.round(this.lifted * 100); }
      this.sim.step(dt * (speed * speed * 1.6 + (speed > 0.01 ? 0.05 : 0)));
      this.draw();
    }

    /** The coloured part of a slider follows its knob. */
    fill(range) { range.style.setProperty('--fill', range.value + '%'); }

    draw() {
      if (this.filled !== this.lift.value) { this.filled = this.lift.value; this.fill(this.lift); }
      const s = this.sim, small = this.car.offsetWidth < 300, gap = small ? 112 : 150;
      this.car.style.setProperty('--lift', this.lifted.toFixed(3)); this.car.style.setProperty('--turn', this.turn.toFixed(1) + 'deg');
      this.tick.style.opacity = s.phase > 0.68 || this.calm ? 0 : 1;
      this.tick.style.transform = 'translateZ(' + ((s.height * 2 - 1) * this.lifted * gap + 5).toFixed(1) + 'px)';
      this.gears.forEach((g, i) => g.setAttribute('transform', i ? 'rotate(' + (-s.turn * 1.5 + 9) + ' 214 100)' : 'rotate(' + s.turn + ' 112 100)'));
      const pts = s.shown.map((v, i) => [24 + (i - s.drawn) * 252 / (KEEP - 1), 168 - v * 136]), last = pts[KEEP - 1], y = 168 - s.value * 136;
      const end = [last[0] + s.drawn * 252 / (KEEP - 1), last[1] + (y - last[1]) * s.drawn];
      this.line.setAttribute('points', pts.filter((p) => p[0] >= 20).concat([end]).map((p) => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' '));
      this.dot.setAttribute('cx', end[0].toFixed(1)); this.dot.setAttribute('cy', end[1].toFixed(1));
      if (this.shownLayer !== s.layer || this.shownRow !== s.row) {
        this.shownLayer = s.layer; this.shownRow = s.row;
        this.parts.forEach((p) => p.classList.toggle('on', Number(p.dataset.plate || p.dataset.layer) === s.layer));
        this.rows.forEach((r, i) => r.classList.toggle('now', i === s.row));
      }
    }
  }
  return Hood;
});
