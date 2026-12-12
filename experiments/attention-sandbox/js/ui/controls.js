/**
 * Controls: the sidebar. Renders presets, tokenizer and head pickers from data,
 * reflects model state back into the inputs (sync) and turns user input into
 * intents. Never touches the model directly.
 * Emits 'text' (live, debounced), 'run', 'preset' (id), 'patch' (model patch), 'speed' (number).
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.attentionSandbox.Controls', function (JB) {
    const Component = JB.require('core.Component');
    const { h, replay } = JB.require('dom');
    const config = JB.require('pg.attentionSandbox.config');
    const headsData = JB.require('pg.attentionSandbox.heads');
    const presets = JB.require('pg.attentionSandbox.presets');

    const fill = (input) => {
      const lo = +input.min, hi = +input.max;
      input.style.setProperty('--fill', (((+input.value - lo) / (hi - lo)) * 100).toFixed(1) + '%');
    };

    class Controls extends Component {
      static defaults = { debounce: 110 };

      init() {
        const q = (s) => this.el.querySelector(s);
        this.form = q('#as-form');
        this.input = q('#as-input');
        this.chars = q('#as-chars');
        this.count = q('#as-count');
        this.temp = q('#as-temp');
        this.tempOut = q('#as-temp-out');
        this.causal = q('#as-causal');
        this.speed = q('#as-speed');
        this.speedOut = q('#as-speed-out');
        this.tokHint = q('#as-tokenizer-hint');
        this.input.maxLength = config.MAX_CHARS;

        // Data-driven pickers
        this.presetBtns = presets.map((p) => h('button', { type: 'button', class: 'jb-chip', dataset: { preset: p.id }, title: p.text }, p.label));
        q('#as-presets').append(...this.presetBtns);

        this.seg = q('#as-tokenizer');
        this.thumb = h('span', { class: 'jb-seg-thumb', 'aria-hidden': 'true' });
        this.tokBtns = config.TOKENIZERS.map((t) => h('button', { type: 'button', dataset: { tokenizer: t.id }, 'aria-pressed': 'false', 'data-tip': t.hint }, t.label));
        this.seg.append(this.thumb, ...this.tokBtns);

        this.headBtns = headsData.HEADS.map((hd) => h('button', { type: 'button', class: 'as-head', role: 'radio', 'aria-checked': 'false', dataset: { head: hd.id } },
          h('i', { class: 'fa-solid ' + hd.icon, 'aria-hidden': 'true' }),
          h('span', null, h('b', null, hd.name), h('small', null, hd.hint)),
          h('kbd', { class: 'jb-kbd', 'aria-hidden': 'true' }, hd.key)));
        q('#as-heads').append(...this.headBtns);

        [['temp', config.TEMPERATURE], ['speed', config.SPEED]].forEach(([k, r]) => { Object.assign(this[k], { min: r.min, max: r.max, step: r.step }); });

        // Intents
        let timer = 0;
        this.listen(this.form, 'submit', (e) => { e.preventDefault(); clearTimeout(timer); this.emit('run', this.input.value); });
        this.listen(this.input, 'input', () => {
          this.updateChars();
          clearTimeout(timer);
          timer = setTimeout(() => this.emit('text', this.input.value), this.opts.debounce);
        });
        this.addCleanup(() => clearTimeout(timer));
        this.listen(this.el, 'click', '[data-preset]', (e, b) => this.emit('preset', b.dataset.preset));
        this.listen(this.seg, 'click', '[data-tokenizer]', (e, b) => this.emit('patch', { tokenizer: b.dataset.tokenizer }));
        this.listen(this.el, 'click', '[data-head]', (e, b) => this.emit('patch', { head: b.dataset.head }));
        this.listen(q('#as-heads'), 'keydown', (e) => this.onHeadKey(e));
        this.listen(this.temp, 'input', () => this.emit('patch', { temperature: +this.temp.value }));
        this.listen(this.causal, 'change', () => this.emit('patch', { causal: this.causal.checked }));
        this.listen(this.speed, 'input', () => { this.paintSpeed(+this.speed.value); this.emit('speed', +this.speed.value); });
        this.observe(new ResizeObserver(() => this.moveThumb())).observe(this.seg);
      }

      onHeadKey(e) {
        const dir = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
        if (!dir) return;
        e.preventDefault();
        e.stopPropagation();
        const idx = this.headBtns.findIndex((b) => b.getAttribute('aria-checked') === 'true');
        const next = this.headBtns[(idx + dir + this.headBtns.length) % this.headBtns.length];
        next.focus();
        this.emit('patch', { head: next.dataset.head });
      }

      updateChars() { this.chars.textContent = this.input.value.length + '/' + config.MAX_CHARS; }

      moveThumb() {
        const on = this.tokBtns.find((b) => b.getAttribute('aria-pressed') === 'true') || this.tokBtns[0];
        this.thumb.style.width = on.offsetWidth + 'px';
        this.thumb.style.transform = 'translateX(' + (on.offsetLeft - 3) + 'px)';
      }

      paintSpeed(v) { fill(this.speed); this.speedOut.textContent = v.toFixed(1) + '×'; }

      /** Reflect model state (and speed) into the controls. */
      sync(state, speed) {
        if (this.input.value !== state.text && document.activeElement !== this.input) this.input.value = state.text;
        this.updateChars();
        this.tokBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tokenizer === state.tokenizer)));
        this.tokHint.textContent = config.TOKENIZERS.find((t) => t.id === state.tokenizer).hint;
        this.moveThumb();
        this.headBtns.forEach((b) => {
          const on = b.dataset.head === state.head;
          b.setAttribute('aria-checked', String(on));
          b.tabIndex = on ? 0 : -1;
        });
        if (+this.temp.value !== state.temperature) this.temp.value = state.temperature;
        fill(this.temp);
        const tText = state.temperature.toFixed(2);
        if (this.tempOut.textContent !== tText) { this.tempOut.textContent = tText; replay(this.tempOut, 'as-pop'); }
        this.causal.checked = state.causal;
        if (speed != null) { this.speed.value = speed; this.paintSpeed(speed); }
        this.presetBtns.forEach((b) => {
          const on = presets.find((p) => p.id === b.dataset.preset).text === state.text;
          b.classList.toggle('active', on);
          b.setAttribute('aria-pressed', String(on));
        });
      }

      setCount(n, total) {
        this.count.textContent = n + ' token' + (n === 1 ? '' : 's') + (total > n ? ' (cap ' + n + ' of ' + total + ')' : '');
        this.count.classList.toggle('is-warn', total > n);
      }

      shake() { replay(this.input, 'jb-anim-shake'); this.input.focus(); }
    }
    return Controls;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
