/**
 * Small UI helpers shared by the attention views: theme colours for canvas,
 * safe *emphasis* rendering for copy, and number formatting.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.attentionSandbox.ui', function (JB) {
    /** Resolve design tokens to concrete colours (canvas cannot read var()). Call again on theme change. */
    function palette() {
      const cs = getComputedStyle(document.documentElement);
      const v = (n, fb) => (cs.getPropertyValue(n) || '').trim() || fb;
      return {
        accent: v('--jb-accent', '#1447e6'),
        accent2: v('--jb-accent-2', '#ee1e9e'),
        text: v('--jb-text', '#11111c'),
        muted: v('--jb-muted', '#5a5a70'),
        subtle: v('--jb-subtle', '#8b8ba0'),
        line: v('--jb-line', '#e7e7ef'),
        lineStrong: v('--jb-line-strong', '#d5d5e0'),
        surface: v('--jb-surface', '#f9f9fc'),
        elevated: v('--jb-elevated', '#ffffff'),
        mono: v('--jb-mono', 'monospace'),
      };
    }

    /** Escape, then turn *word* into <em>word</em>. */
    const emph = (s) => JB.dom.esc(s).replace(/\*([^*]+)\*/g, '<em>$1</em>');

    const pct = (w, dp) => (w * 100).toFixed(dp == null ? 1 : dp) + '%';

    /** Shorten a label to fit `max` characters. */
    const clip = (s, max) => (s.length <= max ? s : s.slice(0, Math.max(1, max - 1)) + '…');

    return { palette, emph, pct, clip };
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
