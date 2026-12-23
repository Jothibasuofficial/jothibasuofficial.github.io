/** Segmented control with a sliding thumb. */
JB.module('pg.earthAxis.parts.ControlsSeg', (JB) => {
  const Component = JB.require('core.Component');

  class Seg extends Component {
    init() {
      this.buttons = Array.from(this.el.querySelectorAll('button[data-value]'));
      this.thumb = this.el.querySelector('.jb-seg-thumb') || JB.dom.h('span', { class: 'jb-seg-thumb', 'aria-hidden': 'true' });
      if (!this.thumb.parentNode) this.el.prepend(this.thumb);
      const on = this.buttons.find((b) => b.getAttribute('aria-pressed') === 'true') || this.buttons[0];
      this.value = on ? on.dataset.value : null;
      this.listen(this.el, 'click', 'button[data-value]', (e, b) => { if (!b.disabled) this.set(b.dataset.value); });
      if (typeof ResizeObserver !== 'undefined') this.observe(new ResizeObserver(() => this.place())).observe(this.el);
      this.set(this.value, true);
    }
    set(v, silent) {
      const b = v == null ? null : this.buttons.find((x) => x.dataset.value === String(v));
      if (!b) { // no matching option (e.g. a custom day): clear the selection
        const had = this.value != null;
        this.value = null;
        this.buttons.forEach((x) => x.setAttribute('aria-pressed', 'false'));
        this.place();
        return had;
      }
      const changed = this.value !== b.dataset.value;
      this.value = b.dataset.value;
      this.buttons.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      this.place();
      if (changed && !silent) this.emit('change', this.value);
      return changed;
    }
    place() {
      const b = this.buttons.find((x) => x.dataset.value === this.value);
      if (!b || !b.offsetWidth) { this.thumb.style.opacity = '0'; return; }
      this.thumb.style.opacity = '1';
      this.thumb.style.width = b.offsetWidth + 'px';
      this.thumb.style.transform = 'translateX(' + (b.offsetLeft - 3) + 'px)';
    }
  }

  return { Seg };
});
