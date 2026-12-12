/**
 * Sequencer: turns the track data into timed note events. Pure and clock-free:
 * the caller passes the start time (the audio clock in the browser, any number
 * in tests) and gets back exactly what to play and when.
 *
 *   const seq = new Sequencer(tracks); seq.setTempo(1.5);
 *   const phrase = seq.next(ctx.currentTime);  // { notes: [{ time, dur, freq, swara }], drones, end }
 * Tempo is a speed multiplier: 2 plays twice as fast, 0.5 half as fast.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.kineticXox.Sequencer', function (JB) {
    const { clamp } = JB.require('math');

    class Sequencer {
      constructor(tracks, opts) {
        if (!Array.isArray(tracks) || !tracks.length) throw new TypeError('Sequencer needs at least one track');
        const o = Object.assign({ minTempo: 0.5, maxTempo: 2 }, opts);
        this.tracks = tracks;
        this.min = o.minTempo; this.max = o.maxTempo;
        this.track = 0; this.phrase = 0; this.tempo = 1;
      }

      setTrack(i) {
        const n = this.tracks.length;
        this.track = ((Math.floor(Number(i) || 0) % n) + n) % n;
        this.phrase = 0;
        return this.track;
      }

      setTempo(t) { this.tempo = clamp(Number(t) || 1, this.min, this.max); return this.tempo; }

      get current() { return this.tracks[this.track]; }

      /** Events for the next phrase starting at `start`; advances (and wraps) the phrase pointer. */
      next(start) {
        const tr = this.current;
        if (this.phrase >= tr.phrases.length) this.phrase = 0;
        const index = this.phrase;
        const ph = tr.phrases[index];
        const dur = ph.speed / this.tempo;
        const notes = ph.notes.map((freq, i) => ({ time: start + i * dur, dur, freq, swara: ph.swaras[i], index: i }));
        const length = notes.length * dur;
        const drones = [ph.notes[0] / 2, ph.notes[ph.notes.length - 1] / 2]
          .filter((f) => Number.isFinite(f))
          .map((freq) => ({ freq, start, end: start + length }));
        this.phrase = (index + 1) % tr.phrases.length;
        return { track: this.track, phrase: index, voice: tr.voice, tone: tr.tone, notes, drones, start, length, end: start + length };
      }
    }
    return Sequencer;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
