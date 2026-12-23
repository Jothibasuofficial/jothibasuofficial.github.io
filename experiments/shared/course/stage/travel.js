/** Things on the road. */
JB.module('course.parts.StageTravel', (JB) => {
  const StagePlaces = JB.require('course.parts.StagePlaces');

  const CARRY = { ask: 'fa-magnifying-glass', note: 'fa-comment-dots', bin: 'fa-trash-can', box: 'fa-box', say: 'fa-comment', act: 'fa-hand-pointer', done: 'fa-check', bad: 'fa-xmark', job: 'fa-briefcase', link: 'fa-link' };
  const CROWD = 14; // most tokens drawn for one trip

  class StageTravel extends StagePlaces {
    /** Everything a beat leaves behind, without the movement. */
    settle(beat) { this.apply(beat.snap); this.land(beat); if (beat.result) this.addTrip(beat.result); }

    wait(ms) { return new Promise((r) => { this.timers.add(setTimeout(r, ms)); }); }

    async travel(beat) {
      const [from, to] = beat.move, a = this.centre(from), b = this.centre(to);
      this.nodes[from].classList.add('open');
      if (JB.dom.prefersReducedMotion()) { await this.wait(200); this.nodes[from].classList.remove('open'); return; }
      const width = this.scene.clientWidth, dist = Math.abs(b.x - a.x) / width;
      const total = beat.n || 1, count = Math.min(total, CROWD), duration = 260 + 1350 * dist;
      const icon = beat.carry === 'item' ? beat.icon : CARRY[beat.carry] || beat.icon;
      const runs = [];
      for (let k = 0; k < count; k++) {
        const el = JB.dom.h('div', { class: 'cx-token ' + beat.carry + (count > 4 ? ' many' : '') }, JB.dom.h('i', { class: 'fa-solid ' + icon, 'aria-hidden': 'true' }));
        if (k === 0 && total > 1) el.append(JB.dom.h('span', null, String(total)));
        this.scene.append(el); this.moving.push(el);
        const spread = count > 1 ? ((k * 7) % count) / count - 0.5 : 0, lift = Math.min(74, 26 + dist * 90) + spread * 44;
        const frames = Array.from({ length: 13 }, (_, i) => {
          const u = i / 12, e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
          return { transform: 'translate(' + (a.x + (b.x - a.x) * e) + 'px,' + (a.y + (b.y - a.y) * e - Math.sin(Math.PI * e) * lift + spread * 16) + 'px) translate(-50%,-50%) scale(' + (0.35 + 0.65 * Math.min(1, Math.min(u, 1 - u) * 7)) + ')', opacity: u === 0 || u === 1 ? 0 : 1 };
        });
        runs.push(el.animate(frames, { duration, delay: k * 34, fill: 'both' }).finished.catch(() => {}).then(() => el.remove()));
      }
      // A timer, not the animation, moves the story on: it also works when frames are throttled.
      await Promise.race([Promise.all(runs), this.wait(duration + count * 34 + 80)]);
      this.nodes[from].classList.remove('open');
    }
  }

  return StageTravel;
});
