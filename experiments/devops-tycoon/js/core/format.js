/**
 * Formatting helpers shared by the engine's log lines and the UI readouts. Pure.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.devopsTycoon.format', function (JB) {
    const { pad, formatNumber } = JB.require('math');

    /** Seconds -> "HH:MM:SS" (the original showed a fixed "00:" hour column; this one counts hours too). */
    function clock(seconds) {
      const s = Math.max(0, Math.floor(seconds || 0));
      return pad(Math.floor(s / 3600)) + ':' + pad(Math.floor((s % 3600) / 60)) + ':' + pad(s % 60);
    }
    /** Seconds -> "M:SS" for compact labels. */
    const short = (seconds) => { const s = Math.max(0, Math.floor(seconds || 0)); return Math.floor(s / 60) + ':' + pad(s % 60); };
    const money = (n) => (n < 0 ? '-$' : '$') + formatNumber(Math.floor(Math.abs(n)));
    const int = (n) => formatNumber(Math.round(n));
    const pct = (ratio, dp) => formatNumber(ratio * 100, dp || 0) + '%';
    const ms = (n) => formatNumber(Math.round(n)) + 'ms';

    return { clock, short, money, int, pct, ms };
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
