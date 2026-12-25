/**
 * HoodSim: the tiny playground under the hood. One tick is read from the data (layer 2), worked on by the
 * engine (1) and drawn on the screen (0). Pure state: step(dt) moves time on, the view reads the rest.
 */
JB.module('home.HoodSim', () => {
  const DATA = [0.35, 0.8, 0.5, 0.95, 0.2, 0.65];
  const KEEP = 8; // values the screen can show

  class HoodSim {
    constructor() { this.row = 0; this.phase = 0; this.turn = 0; this.shown = [0.5, 0.3, 0.6, 0.4, 0.7, 0.45, 0.6, 0.35]; }

    /** Which layer has the tick now: 2 data, 1 engine, 0 screen. */
    get layer() { return 2 - Math.min(2, Math.floor(this.phase * 3)); }
    /** How far the tick has risen: 0 at the data, 1 at the screen. It rests at each layer before it moves on. */
    get height() { const p = Math.min(1, this.phase * 1.5), a = p * 2, i = Math.min(1, Math.floor(a)), f = Math.min(1, a - i); return (i + f * f * (3 - 2 * f)) / 2; }
    /** How much of the newest value is drawn, 0 to 1. */
    get drawn() { return Math.max(0, Math.min(1, this.phase * 3 - 2)); }
    get value() { return DATA[this.row]; }

    step(dt) {
      this.phase += dt;
      if (this.layer === 1) this.turn += dt * 540;
      while (this.phase >= 1) { this.phase -= 1; this.shown = this.shown.concat(this.value).slice(-KEEP); this.row = (this.row + 1) % DATA.length; }
      return this;
    }
  }
  HoodSim.DATA = DATA; HoodSim.KEEP = KEEP;
  return HoodSim;
});
