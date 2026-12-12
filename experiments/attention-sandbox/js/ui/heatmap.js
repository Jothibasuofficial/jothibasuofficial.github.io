/**
 * Heatmap (L3): the n x n attention matrix as a CSS grid. Each cell's colour
 * is driven by a registered custom property (--w), so values ease between
 * states via CSS transitions. Rows are queries, columns are keys.
 * Emits 'cell' ({ i, j } | null) and 'pick' (row index).
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.attentionSandbox.Heatmap', function (JB) {
    const Component = JB.require('core.Component');
    const { h } = JB.require('dom');
    const ui = JB.require('pg.attentionSandbox.ui');

    class Heatmap extends Component {
      static defaults = { numbersUpTo: 9 };

      init() {
        this.grid = this.el.querySelector('.as-heat');
        this.readout = this.el.querySelector('.as-heat-readout');
        this.cells = [];
        this.rows = [];
        this.cols = [];
        this.sig = '';
        this.result = null;
        this.listen(this.grid, 'pointerover', '[data-j]', (e, c) => this.emit('cell', { i: +c.dataset.i, j: +c.dataset.j }));
        this.listen(this.grid, 'pointerleave', () => this.emit('cell', null));
        this.listen(this.grid, 'click', '[data-i]', (e, c) => this.emit('pick', +c.dataset.i));
      }

      setData(result) {
        this.result = result;
        const n = result.tokens.length;
        const sig = result.tokens.map((t) => t.text).join('\u0001');
        if (sig !== this.sig) { this.sig = sig; this.build(result.tokens); }
        const showNum = n <= this.opts.numbersUpTo;
        this.grid.classList.toggle('show-num', showNum);
        result.weights.forEach((row, i) => row.forEach((w, j) => {
          const c = this.cells[i * n + j];
          c.style.setProperty('--w', w.toFixed(4));
          c.classList.toggle('is-hot', w >= 0.5);
          c.classList.toggle('is-masked', result.state.causal && j > i);
          if (showNum) c.textContent = w >= 0.995 ? '1' : (w * 100).toFixed(0);
          else if (c.textContent) c.textContent = '';
        }));
      }

      build(tokens) {
        const n = tokens.length;
        this.grid.replaceChildren();
        this.grid.style.setProperty('--n', String(Math.max(n, 1)));
        this.cells = []; this.rows = []; this.cols = [];
        if (!n) { this.grid.appendChild(h('p', { class: 'as-heat-empty' }, 'No tokens yet.')); return; }
        this.grid.appendChild(h('span', { class: 'as-heat-corner', 'aria-hidden': 'true' }, 'q \\ k'));
        tokens.forEach((t, j) => {
          const c = h('span', { class: 'as-heat-col', title: t.text }, h('span', null, ui.clip(t.text, 9)));
          this.cols.push(c); this.grid.appendChild(c);
        });
        tokens.forEach((t, i) => {
          const r = h('span', { class: 'as-heat-row', title: t.text, dataset: { i: String(i) } }, ui.clip(t.text, 9));
          this.rows.push(r); this.grid.appendChild(r);
          tokens.forEach((u, j) => {
            const c = h('span', { class: 'as-cell', dataset: { i: String(i), j: String(j) } });
            this.cells.push(c); this.grid.appendChild(c);
          });
        });
      }

      /** Highlight a token's row and column, or a single cell's row and column. */
      setFocus(f, cell) {
        const r = this.result;
        if (!r) return;
        const n = r.tokens.length;
        const ri = cell ? cell.i : f, cj = cell ? cell.j : f;
        this.grid.classList.toggle('has-focus', ri >= 0);
        this.cells.forEach((c, idx) => {
          const i = (idx / n) | 0, j = idx % n;
          c.classList.toggle('in-row', i === ri);
          c.classList.toggle('in-col', j === cj);
          c.classList.toggle('is-cell', !!cell && i === cell.i && j === cell.j);
        });
        this.rows.forEach((el, i) => el.classList.toggle('on', i === ri));
        this.cols.forEach((el, j) => el.classList.toggle('on', j === cj));
        if (cell && r.weights[cell.i]) {
          const w = r.weights[cell.i][cell.j];
          this.readout.innerHTML = '<b>' + JB.dom.esc(r.tokens[cell.i].text) + '</b> → <b>' + JB.dom.esc(r.tokens[cell.j].text) + '</b> <span class="jb-mono">' + (r.state.causal && cell.j > cell.i ? 'masked' : ui.pct(w)) + '</span>';
        } else if (f >= 0 && r.tokens[f]) {
          this.readout.innerHTML = 'Row <b>' + JB.dom.esc(r.tokens[f].text) + '</b> (as query) · column (as key)';
        } else {
          this.readout.textContent = 'Rows are queries, columns are keys; every row sums to 1.';
        }
      }
    }
    return Heatmap;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
