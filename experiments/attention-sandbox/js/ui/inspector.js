/**
 * Inspector: live readouts for the whole matrix (token count, dimensions,
 * mean entropy, sharpest weight) and, when a token is focused, its top keys,
 * focus entropy, row sum and context vector z = Σ a·v.
 * Changed numbers pop via JB.dom.replay.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.attentionSandbox.Inspector', function (JB) {
    const Component = JB.require('core.Component');
    const { esc, replay } = JB.require('dom');
    const ui = JB.require('pg.attentionSandbox.ui');

    class Inspector extends Component {
      init() {
        this.el.innerHTML =
          '<div class="as-kpis">' +
            '<div><b data-k="tokens">0</b><span>Tokens</span></div>' +
            '<div><b data-k="dims">16·8</b><span>Model · head dims</span></div>' +
            '<div><b data-k="entropy">0</b><span>Mean entropy</span></div>' +
            '<div><b data-k="peak">0</b><span>Peak weight</span></div>' +
          '</div>' +
          '<div class="as-focus" data-focus></div>';
        this.kpi = {};
        this.el.querySelectorAll('[data-k]').forEach((b) => { this.kpi[b.dataset.k] = b; });
        this.focusEl = this.el.querySelector('[data-focus]');
        this.lastKey = '';
      }

      setValue(key, text) {
        const el = this.kpi[key];
        if (el.textContent === text) return;
        el.textContent = text;
        replay(el, 'as-pop');
      }

      /** Matrix-level numbers. */
      summary(result, meanEntropy, dims) {
        const peak = result.weights.reduce((m, row) => Math.max(m, ...row), 0);
        this.setValue('tokens', String(result.tokens.length) + (result.truncated ? '+' : ''));
        this.setValue('dims', dims.dModel + '·' + dims.dK);
        this.setValue('entropy', result.tokens.length ? meanEntropy.toFixed(2) + ' bits' : '–');
        this.setValue('peak', result.tokens.length ? ui.pct(peak, 0) : '–');
      }

      /** Focused-token detail; `stats` from AttentionModel#rowStats or null. */
      show(stats, result) {
        if (!stats) {
          this.lastKey = '';
          this.focusEl.innerHTML = '<div class="jb-empty as-focus-empty"><i class="fa-regular fa-hand-pointer" aria-hidden="true"></i>' +
            '<span>Hover or tap a token, or press <kbd class="jb-kbd">←</kbd> <kbd class="jb-kbd">→</kbd>, to see where it looks.</span></div>';
          return;
        }
        const t = stats.token;
        const sim = result.similarity[stats.i] || [];
        let near = -1;
        sim.forEach((s, j) => { if (j !== stats.i && (near < 0 || s > sim[near])) near = j; });
        const sharp = stats.maxEntropy > 0 ? 1 - stats.entropy / stats.maxEntropy : 1;
        const bars = stats.output.map((v) => {
          const hgt = Math.min(1, Math.abs(v) / 2);
          return '<i class="' + (v < 0 ? 'neg' : '') + '" style="--h:' + hgt.toFixed(3) + '" title="' + v.toFixed(3) + '"></i>';
        }).join('');
        const key = stats.i + '|' + t.text;
        this.focusEl.innerHTML =
          '<div class="as-focus-head"><span class="as-token is-static"><b>' + stats.i + '</b><span>' + esc(t.text) + '</span></span>' +
            '<span class="jb-tag">' + esc(t.pos) + '</span><span class="jb-tag">id ' + t.id + '</span></div>' +
          '<p class="as-focus-sub">As a query, it attends to:</p>' +
          '<ol class="as-top" role="list">' + stats.top.map((k) =>
            '<li><span class="as-top-t">' + esc(k.token.text) + '<small>#' + k.j + '</small></span>' +
            '<span class="jb-meter"><i style="--v:' + (k.w * 100).toFixed(1) + '%"></i></span>' +
            '<b class="jb-mono">' + ui.pct(k.w) + '</b></li>').join('') + '</ol>' +
          '<dl class="as-facts">' +
            '<div><dt>Focus</dt><dd><b class="jb-mono">' + Math.round(sharp * 100) + '%</b> sharp · ' + stats.entropy.toFixed(2) + ' of ' + stats.maxEntropy.toFixed(2) + ' bits</dd></div>' +
            '<div><dt>Row sum</dt><dd class="jb-mono" data-sum>Σ = ' + stats.sum.toFixed(3) + '</dd></div>' +
            (near >= 0 ? '<div><dt>Nearest meaning</dt><dd>' + esc(result.tokens[near].text) + ' <span class="jb-mono">cos ' + sim[near].toFixed(2) + '</span></dd></div>' : '') +
          '</dl>' +
          '<div class="as-z"><span>Context vector z = Σ a·v</span><div class="as-z-bars" aria-hidden="true">' + bars + '</div></div>';
        if (key !== this.lastKey) replay(this.focusEl, 'as-swap');
        this.lastKey = key;
      }
    }
    return Inspector;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
