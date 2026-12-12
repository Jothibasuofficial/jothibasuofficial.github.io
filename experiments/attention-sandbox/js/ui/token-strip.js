/**
 * TokenStrip (L1): one chip per token. Chips are diffed by index + text, so
 * only new tokens pop in while you type. While a token is focused, every chip
 * is tinted by how much attention the focused query pays to it.
 * Emits 'hover' (index | -1) and 'pick' (index).
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.attentionSandbox.TokenStrip', function (JB) {
    const Component = JB.require('core.Component');
    const { h } = JB.require('dom');

    class TokenStrip extends Component {
      init() {
        this.chips = [];
        this.empty = h('p', { class: 'as-tokens-empty' }, 'Type a sentence to see its tokens.');
        this.listen(this.el, 'pointerover', '.as-token', (e, b) => this.emit('hover', +b.dataset.i));
        this.listen(this.el, 'pointerleave', () => this.emit('hover', -1));
        this.listen(this.el, 'focusin', '.as-token', (e, b) => this.emit('hover', +b.dataset.i));
        this.listen(this.el, 'focusout', () => this.emit('hover', -1));
        this.listen(this.el, 'click', '.as-token', (e, b) => this.emit('pick', +b.dataset.i));
      }

      render(result) {
        const tokens = result.tokens;
        let fresh = 0;
        tokens.forEach((t, i) => {
          let chip = this.chips[i];
          if (!chip || chip.dataset.text !== t.text) {
            const next = h('button', {
              type: 'button', class: 'as-token is-new' + (t.piece ? ' is-piece' : ''),
              dataset: { i: String(i), text: t.text },
              'aria-label': 'Token ' + i + ': ' + t.text + ', id ' + t.id + ', ' + t.pos,
            }, h('b', null, String(i)), h('span', null, t.text));
            next.style.setProperty('--d', Math.min(fresh++ * 28, 280) + 'ms');
            next.addEventListener('animationend', () => next.classList.remove('is-new'), { once: true });
            if (chip) chip.replaceWith(next); else this.el.appendChild(next);
            this.chips[i] = chip = next;
          }
          chip.title = 'id ' + t.id + ' · ' + t.pos + (t.groups.length ? ' · ' + t.groups.join(', ') : '');
        });
        this.chips.splice(tokens.length).forEach((c) => c.remove());
        if (!tokens.length) { if (!this.empty.isConnected) this.el.appendChild(this.empty); }
        else if (this.empty.isConnected) this.empty.remove();
      }

      /** @param {number} f focused index  @param {number[]|null} row attention of f  @param {number} pinned */
      setFocus(f, row, pinned) {
        this.chips.forEach((c, j) => {
          c.classList.toggle('is-focus', j === f);
          c.setAttribute('aria-pressed', String(j === pinned));
          if (row && f >= 0) c.style.setProperty('--w', row[j].toFixed(3)); else c.style.removeProperty('--w');
        });
        this.el.classList.toggle('has-focus', f >= 0);
      }
    }
    return TokenStrip;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
