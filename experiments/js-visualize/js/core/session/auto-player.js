/** Plays a session step by step. */
JB.module('pg.jsVisualize.parts.SessionAutoPlayer', (JB) => {
  const Emitter = JB.require('core.Emitter');

  class AutoPlayer extends Emitter {
    /**
     * @param {Session} session
     * @param {{ schedule?: (fn, ms) => any, cancel?: (id) => void, base?: number }} [opts]
     */
    constructor(session, opts) {
      super();
      this.session = session;
      this.opts = Object.assign({ base: 1500, schedule: (fn, ms) => setTimeout(fn, ms), cancel: (id) => clearTimeout(id) }, opts);
      this.speed = 1; this.playing = false; this.timer = null;
    }
    get interval() { return Math.round(this.opts.base / this.speed); }

    play() {
      if (!this.session.loaded) return false;
      if (this.session.atEnd) this.session.first();
      if (this.playing) return true;
      this.playing = true;
      this.emit('play');
      this._schedule();
      return true;
    }
    pause(reason) {
      if (!this.playing) return false;
      this.playing = false;
      if (this.timer != null) this.opts.cancel(this.timer);
      this.timer = null;
      this.emit('pause', reason || 'user');
      return true;
    }
    toggle() { return this.playing ? (this.pause(), false) : this.play(); }

    setSpeed(s) {
      this.speed = s > 0 ? s : 1;
      this.emit('speed', this.speed);
      if (this.playing) { this.opts.cancel(this.timer); this._schedule(); }
    }

    _schedule() {
      this.timer = this.opts.schedule(() => this._tick(), this.interval);
    }
    _tick() {
      this.timer = null;
      if (!this.playing) return;
      if (this.session.canNext) this.session.next();
      if (this.session.canNext) this._schedule();
      else { this.pause('end'); this.emit('end'); }
    }
  }

  return { AutoPlayer };
});
