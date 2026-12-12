/**
 * Palette: reads the design tokens the canvas renderers need, so canvas colours
 * always match the CSS (and the current light/dark theme). Re-read on JB.theme.onChange.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.kineticXox.palette', function () {
    const TOKENS = { x: '--jb-pink', o: '--jb-blue', text: '--jb-text', muted: '--jb-muted', subtle: '--jb-subtle', line: '--jb-line', lineStrong: '--jb-line-strong', bg: '--jb-bg', surface: '--jb-surface', accent: '--jb-accent', success: '--jb-success', warning: '--jb-warning', danger: '--jb-danger' };

    function read() {
      const root = getComputedStyle(document.documentElement);
      const out = {};
      Object.keys(TOKENS).forEach((k) => { out[k] = root.getPropertyValue(TOKENS[k]).trim() || '#888888'; });
      out.pg = getComputedStyle(document.body).getPropertyValue('--pg-color').trim() || out.accent;
      out.dark = document.documentElement.classList.contains('dark');
      return out;
    }

    const cache = new Map();
    /** Any CSS colour (#rgb, #rrggbb, rgb()) with a new alpha, as an rgba() string. */
    function rgba(color, a) {
      let rgb = cache.get(color);
      if (!rgb) {
        const c = String(color).trim();
        let m;
        if ((m = c.match(/^#([0-9a-f]{3})$/i))) rgb = m[1].split('').map((h) => parseInt(h + h, 16));
        else if ((m = c.match(/^#([0-9a-f]{6})/i))) rgb = [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16));
        else if ((m = c.match(/rgba?\(([^)]+)\)/i))) rgb = m[1].split(/[ ,/]+/).slice(0, 3).map(Number);
        else rgb = [128, 128, 128];
        cache.set(color, rgb);
      }
      return 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + Math.max(0, Math.min(1, a)).toFixed(3) + ')';
    }

    return { read, rgba, TOKENS };
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
