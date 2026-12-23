/**
 * course.Stage: draws one lesson picture and plays beats from the Sim. Places stand on
 * a road, near ones close together and the source far away, so distance reads as
 * waiting time. Starting a new play always finishes the previous one first.
 */
JB.module('course.Stage', (JB) => {
  const StageTravel = JB.require('course.parts.StageTravel');

  class Stage extends StageTravel {
    init() {
      const h = JB.dom.h;
      this.el.classList.add('cx-stagebox');
      this.scene = h('div', { class: 'cx-scene' });
      this.caption = h('p', { class: 'cx-caption', 'aria-live': 'polite' });
      this.trips = h('ol', { class: 'cx-trips', role: 'list', 'aria-label': 'Latest results' });
      this.el.append(this.scene, this.caption, this.trips);
      this.token = 0; this.pending = null; this.moving = []; this.timers = new Set();
      this.addCleanup(() => this.stop());
    }

    /** Play beats in order. `pace` 1 is reading speed; smaller is quicker. Resolves false if interrupted. */
    async play(beats, pace) {
      this.finish();
      const run = ++this.token;
      this.pending = beats.slice();
      this.el.classList.add('playing');
      while (this.pending && this.pending.length) {
        const b = this.pending[0];
        if (b.say) this.say(b.say);
        if (b.wrong) JB.dom.replay(this.scene, 'shake');
        if (b.moves) await Promise.all(b.moves.map((move) => this.travel(Object.assign({}, b, { move }))));
        else if (b.move) await this.travel(b);
        if (run !== this.token) return false;
        this.pending.shift();
        this.settle(b);
        const words = b.say ? b.say.split(' ').length : 0;
        await this.wait((b.say ? 350 + words * 130 : 150) * (pace || 1));
        if (run !== this.token) return false;
      }
      this.pending = null;
      this.el.classList.remove('playing');
      return true;
    }

    /** Jump to the end of whatever is playing. */
    finish() {
      const rest = this.pending;
      this.stop();
      if (rest) rest.forEach((b) => { this.apply(b.snap); if (b.result) this.addTrip(b.result); });
    }

    stop() {
      this.token++;
      this.timers.forEach(clearTimeout); this.timers.clear();
      this.pending = null;
      (this.moving || []).splice(0).forEach((m) => m.remove());
      if (this.nodes) this.nodes.forEach((n) => n.classList.remove('open'));
      this.el.classList.remove('playing');
    }
  }
  return Stage;
});
