/** Keeping the controls in step with the model. */
JB.module('pg.attentionSandbox.parts.ControlsState', (JB) => {
  const Component = JB.require('core.Component');
  const { replay } = JB.require('dom');
  const config = JB.require('pg.attentionSandbox.config');
  const presets = JB.require('pg.attentionSandbox.presets');

  const fill = (input) => {
    const lo = +input.min, hi = +input.max;
    input.style.setProperty('--fill', (((+input.value - lo) / (hi - lo)) * 100).toFixed(1) + '%');
  };

  class ControlsState extends Component {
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

  return ControlsState;
});
