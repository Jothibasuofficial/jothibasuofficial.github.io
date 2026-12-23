/** Pulses of light. */
JB.module('pg.osiModel.parts.FiberLinkLight', (JB) => {
  const Component = JB.require('core.Component');
  const dwdm = JB.require('pg.osiModel.dwdm');
  const { svg } = JB.require('pg.osiModel.parts.FiberLinkKit');

  class FiberLinkLight extends Component {
    /** Fire one DWDM burst across the link. */
    burst(dir, speed, seed) {
      if (JB.dom.prefersReducedMotion()) return;
      const plan = dwdm.plan({ seed: seed || 1 });
      const s = speed || 1, w = this.w, h = this.h, core = h - 8;
      plan.forEach((p) => {
        const len = Math.round((p.jumbo ? 0.34 : 0.15) * w) + 8;
        const thick = p.jumbo ? 2.6 : 1.4;
        const r = svg('rect', { x: 0, y: 4 + p.lane * (core - thick), width: len, height: thick, rx: thick / 2, fill: 'url(#osi-wl-' + p.channel + '-' + dir + ')' });
        this.pulses.append(r);
        const from = dir === 'fwd' ? -len : w, to = dir === 'fwd' ? w : -len;
        const a = r.animate([{ transform: 'translateX(' + from + 'px)' }, { transform: 'translateX(' + to + 'px)' }],
          { duration: p.duration / s, delay: p.delay / s, easing: 'cubic-bezier(0.47, 0, 0.745, 0.715)', fill: 'both' });
        this.anims.push(a);
        a.onfinish = () => { r.remove(); this.anims = this.anims.filter((x) => x !== a); };
      });
    }

    pause() { this.anims.forEach((a) => a.pause()); }
    resume() { this.anims.forEach((a) => a.play()); }
    clear() { this.anims.forEach((a) => a.cancel()); this.anims = []; this.pulses.replaceChildren(); }
    get pulseCount() { return this.pulses.childElementCount; }
  }

  return FiberLinkLight;
});
