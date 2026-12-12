/**
 * Earth Axis Explorer: magnetic pole drift over time.
 *   - pure functions over a yearly pole series (data/poles.js): position at any (fractional)
 *     year, trail, drift speed, distance to the geographic pole
 *   - Timeline: a DOM-free playback engine (Emitter) the UI drives with a frame clock
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.earthAxis.drift', function (JB) {
    const Emitter = JB.require('core.Emitter');
    const geo = JB.require('pg.earthAxis.geo');

    const clampYear = (s, y) => Math.max(s.from, Math.min(s.to, y));
    const sample = (s, i) => ({ lat: s.lat[i], lng: s.lng[i] });

    /** Interpolated pole position for a (fractional) year, clamped to the series range. */
    function poleAt(series, year) {
      const y = clampYear(series, year);
      const f = (y - series.from) / series.step;
      const i = Math.min(Math.floor(f), series.lat.length - 1);
      const t = f - i;
      const p = i >= series.lat.length - 1 || t < 1e-9 ? sample(series, i) : geo.slerp(sample(series, i), sample(series, i + 1), t);
      return { lat: p.lat, lng: p.lng, year: y };
    }

    /** Positions from `from` to `to` inclusive at every sample year, plus exact fractional end points. */
    function trail(series, from, to, everyYears) {
      const a = clampYear(series, Math.min(from, to)), b = clampYear(series, Math.max(from, to));
      const every = Math.max(series.step, everyYears || series.step);
      const out = [poleAt(series, a)];
      for (let y = Math.ceil(a / every) * every; y < b; y += every) if (y > a) out.push(poleAt(series, y));
      if (b > a) out.push(poleAt(series, b));
      return out;
    }

    /** Length of the drift path between two years, km. */
    function pathLengthKm(series, from, to, radiusKm) {
      const pts = trail(series, from, to, series.step);
      let d = 0;
      for (let i = 1; i < pts.length; i++) d += geo.greatCircleKm(pts[i - 1], pts[i], radiusKm);
      return d;
    }

    /** Drift speed around a year (km/year): distance covered over the one-year window centred on it. */
    function speedKmPerYear(series, year, radiusKm) {
      let a = year - 0.5, b = year + 0.5;
      if (a < series.from) { a = series.from; b = a + 1; }
      if (b > series.to) { b = series.to; a = b - 1; }
      return pathLengthKm(series, a, b, radiusKm) / (b - a);
    }

    /** Average speed over a span, km/year. */
    const averageSpeedKmPerYear = (series, from, to, radiusKm) => (to === from ? 0 : pathLengthKm(series, from, to, radiusKm) / Math.abs(to - from));

    /** Distance from the pole of `series` (in `year`) to the geographic pole of the same hemisphere. */
    function offsetFromGeoKm(series, year, radiusKm) {
      const p = poleAt(series, year);
      return geo.greatCircleKm(p, { lat: p.lat >= 0 ? 90 : -90, lng: 0 }, radiusKm);
    }

    /** Year (within the series) at which a series came closest to its geographic pole. */
    function closestApproach(series, radiusKm) {
      let best = { year: series.from, km: Infinity };
      for (let y = series.from; y <= series.to; y += series.step) { const km = offsetFromGeoKm(series, y, radiusKm); if (km < best.km) best = { year: y, km }; }
      return best;
    }

    /** Speeds for every sample year (for sparklines). */
    const speedSeries = (series, from, to, radiusKm) => {
      const out = [];
      for (let y = Math.max(series.from, from); y <= Math.min(series.to, to); y += series.step) out.push({ year: y, v: speedKmPerYear(series, y, radiusKm) });
      return out;
    };

    /**
     * Timeline: year playback engine.
     *   const tl = new Timeline({ from: 1900, to: 2025, year: 2025, speed: 15 });
     *   tl.on('change', ({ year }) => ...); tl.play(); tl.tick(dt);
     * Events: change {year, playing}, play, pause, end, span {from, to}
     */
    class Timeline extends Emitter {
      constructor(opts) {
        super();
        const o = Object.assign({ from: 1900, to: 2025, speed: 10 }, opts);
        this.from = o.from; this.to = o.to; this.speed = o.speed;
        this.year = this._clamp(o.year == null ? o.to : o.year);
        this.playing = false;
      }
      _clamp(y) { return Math.max(this.from, Math.min(this.to, y)); }
      get progress() { return this.to === this.from ? 1 : (this.year - this.from) / (this.to - this.from); }
      get atEnd() { return this.year >= this.to - 1e-9; }

      setYear(y) {
        const v = this._clamp(Number(y));
        if (!Number.isFinite(v) || Math.abs(v - this.year) < 1e-9) return false;
        this.year = v;
        this.emit('change', { year: v, playing: this.playing });
        return true;
      }
      /** Move by whole years from the current (rounded) year. */
      step(delta) { return this.setYear(Math.round(this.year) + delta); }
      setSpeed(yps) { if (yps > 0) this.speed = yps; return this.speed; }

      setSpan(from, to) {
        if (!(to > from)) throw new RangeError('Timeline span must have to > from');
        this.from = from; this.to = to;
        this.emit('span', { from, to });
        const y = this._clamp(this.year);
        if (y !== this.year) { this.year = y; this.emit('change', { year: y, playing: this.playing }); }
      }

      play() {
        if (this.playing) return false;
        if (this.atEnd) this.setYear(this.from);
        this.playing = true;
        this.emit('play', { year: this.year });
        return true;
      }
      pause() {
        if (!this.playing) return false;
        this.playing = false;
        this.emit('pause', { year: this.year });
        return true;
      }
      toggle() { return this.playing ? (this.pause(), false) : (this.play(), true); }

      /** Advance playback by dt seconds. Stops (and emits 'end') at the last year. */
      tick(dt) {
        if (!this.playing || !(dt > 0)) return this.year;
        const next = Math.min(this.to, this.year + this.speed * dt);
        this.setYear(next);
        if (next >= this.to) { this.playing = false; this.emit('pause', { year: this.year }); this.emit('end', { year: this.year }); }
        return this.year;
      }
    }

    return { poleAt, trail, pathLengthKm, speedKmPerYear, averageSpeedKmPerYear, offsetFromGeoKm, closestApproach, speedSeries, Timeline };
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
