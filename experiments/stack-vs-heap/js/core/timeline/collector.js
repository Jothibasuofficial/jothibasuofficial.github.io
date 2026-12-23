/** Which objects are reachable. */
JB.module('pg.stackVsHeap.parts.TimelineCollector', (JB) => {
  const Emitter = JB.require('core.Emitter');

  class TimelineCollector extends Emitter {
    setAutoGC(on) {
      if (this.autoGC === !!on) return false;
      this.autoGC = !!on;
      this._cache.clear();
      this.emit('change', { index: this.index, prev: this.index, reason: 'policy' });
      return true;
    }

    /** Reclaim every unreachable object visible at the current step. Returns the reclaimed objects. */
    sweep() {
      const v = this.view(this.index);
      if (!v.garbage.length) return [];
      this.sweeps.push(this.index);
      this._cache.clear();
      this.emit('sweep', { index: this.index, objects: v.garbage });
      this.emit('change', { index: this.index, prev: this.index, reason: 'sweep' });
      return v.garbage;
    }

    /** Last step before `i` where object `id` was reachable (or -1). */
    lastReach(id, i) {
      const r = this._reach.get(id) || [];
      let best = -1;
      for (let k = 0; k < r.length && r[k] < i; k++) best = r[k];
      return best;
    }

    isSwept(since, i) {
      if (this.autoGC && i > since) return true;
      return this.sweeps.some((p) => p >= since && p <= i);
    }

    /** Largest live heap over the whole trace (used to scale meters). */
    peakHeap() {
      let peak = 0;
      for (let i = 0; i < this.size; i++) { const v = this.view(i); peak = Math.max(peak, v.stats.heapBytes + v.stats.garbageBytes); }
      return peak;
    }
  }

  return TimelineCollector;
});
