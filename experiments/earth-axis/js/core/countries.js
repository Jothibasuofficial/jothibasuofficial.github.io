/**
 * Earth Axis Explorer: country index over Natural Earth admin-0 GeoJSON features.
 * Pure: normalises feature properties, computes a label point for "fly to", ranks search hits.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.earthAxis.CountryIndex', function (JB) {
    const geo = JB.require('pg.earthAxis.geo');
    const valid = (v) => v && v !== '-99' && v !== -99;

    /** Plain record for one GeoJSON feature. */
    function normalise(feature) {
      const p = (feature && feature.properties) || {};
      const name = p.ADMIN || p.NAME || p.name || 'Unknown';
      const iso = [p.ISO_A3, p.ISO_A3_EH, p.ADM0_A3, p.iso_a3].find(valid) || 'N/A';
      const c = (Number.isFinite(p.LABEL_Y) && Number.isFinite(p.LABEL_X)) ? { lat: p.LABEL_Y, lng: p.LABEL_X } : geo.geometryCentroid(feature && feature.geometry);
      return {
        name, iso,
        continent: p.CONTINENT || null,
        subregion: p.SUBREGION || null,
        population: Number.isFinite(p.POP_EST) ? p.POP_EST : null,
        center: c || { lat: 0, lng: 0 },
        feature,
      };
    }

    class CountryIndex {
      constructor(features) {
        this.items = (features || []).map(normalise).sort((a, b) => a.name.localeCompare(b.name));
        this._byIso = new Map(this.items.map((c) => [c.iso, c]));
      }
      get size() { return this.items.length; }
      byIso(iso) { return this._byIso.get(String(iso || '').toUpperCase()) || null; }
      byFeature(feature) { return this.items.find((c) => c.feature === feature) || null; }

      /** Ranked matches on name or ISO code: exact ISO, name prefix, word prefix, then substring. */
      search(query, limit) {
        const q = String(query || '').trim().toLowerCase();
        if (!q) return [];
        const scored = [];
        this.items.forEach((c) => {
          const n = c.name.toLowerCase(), iso = c.iso.toLowerCase();
          let s = -1;
          if (iso === q) s = 0;
          else if (n === q) s = 0;
          else if (n.startsWith(q)) s = 1;
          else if (n.split(/[\s\-().,']+/).some((w) => w.startsWith(q))) s = 2;
          else if (iso.startsWith(q)) s = 3;
          else if (n.includes(q)) s = 4;
          if (s >= 0) scored.push({ c, s });
        });
        scored.sort((a, b) => a.s - b.s || a.c.name.localeCompare(b.c.name));
        return scored.slice(0, limit || 8).map((x) => x.c);
      }
    }
    CountryIndex.normalise = normalise;
    return CountryIndex;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
