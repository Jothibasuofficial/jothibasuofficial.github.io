/** A number that glides to its next value. */
JB.module('pg.devopsTycoon.parts.HudReadout', (JB) => {
  const Component = JB.require('core.Component');
  const { damp } = JB.require('math');

  /** A number that eases toward a target and only touches the DOM when its text changes. */
  class Readout {
    constructor(el, format, lambda) { this.el = el; this.format = format; this.lambda = lambda || 10; this.value = null; this.target = 0; this.text = ''; }
    set(v) { this.target = v; if (this.value == null) this.value = v; }
    step(dt, snap) {
      if (this.value == null) return;
      this.value = snap ? this.target : damp(this.value, this.target, this.lambda, dt);
      if (Math.abs(this.value - this.target) < 1e-3) this.value = this.target;
      const t = this.format(this.value);
      if (t !== this.text) { this.text = t; this.el.textContent = t; }
    }
  }

  class HudReadout extends Component {
    static Readout = Readout;
  }

  return { HudReadout, Readout };
});
