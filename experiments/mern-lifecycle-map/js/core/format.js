/**
 * Formatting helpers that produce escaped HTML strings (no DOM access), so the
 * highlighting rules are unit-testable. Every piece of text goes through `esc`.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.mernLifecycleMap.format', function (JB) {
    const { esc } = JB.require('dom');

    /** Pretty-printed JSON with token classes: k (key), s (string), n (number), b (boolean / null). */
    function jsonHtml(value) {
      const src = JSON.stringify(value, null, 2);
      if (src === undefined) return '';
      const RE = /("(?:\\u[a-fA-F0-9]{4}|\\[^u]|[^\\"])*")(\s*:)?|\b(?:true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g;
      let out = '', last = 0, m;
      while ((m = RE.exec(src))) {
        out += esc(src.slice(last, m.index));
        if (m[1]) out += m[2] ? '<span class="k">' + esc(m[1]) + '</span>' + esc(m[2]) : '<span class="s">' + esc(m[1]) + '</span>';
        else if (/^[tfn]/.test(m[0])) out += '<span class="b">' + m[0] + '</span>';
        else out += '<span class="n">' + m[0] + '</span>';
        last = RE.lastIndex;
      }
      return out + esc(src.slice(last));
    }

    const KEYWORDS = 'const|let|var|async|await|return|try|catch|if|else|new|throw|function';

    /** Minimal JS line highlighter: comments (c), strings (s), keywords (kw), numbers (n). */
    function jsHtml(line) {
      const RE = new RegExp('(\\/\\/.*$)|(\'(?:\\\\.|[^\'\\\\])*\'|`(?:\\\\.|[^`\\\\])*`|"(?:\\\\.|[^"\\\\])*")|\\b(' + KEYWORDS + ')\\b|\\b(\\d+)\\b', 'g');
      let out = '', last = 0, m;
      while ((m = RE.exec(line))) {
        out += esc(line.slice(last, m.index));
        const cls = m[1] ? 'c' : m[2] ? 's' : m[3] ? 'kw' : 'n';
        out += '<span class="' + cls + '">' + esc(m[0]) + '</span>';
        last = RE.lastIndex;
        if (m[0] === '') RE.lastIndex++;
      }
      return out + esc(line.slice(last));
    }

    /** Simulated clock: 1234 → "+1.23s". */
    const clock = (ms) => '+' + (Math.max(0, ms) / 1000).toFixed(2) + 's';

    /** Readout: 1234 → "1.2s". */
    const secs = (ms) => (Math.max(0, ms) / 1000).toFixed(1) + 's';

    return { jsonHtml, jsHtml, clock, secs };
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
