/**
 * Segmented: drives a shared `.jb-seg` group of `<button data-value>` with a
 * sliding `.jb-seg-thumb`. Emits 'change' (value) on user selection only.
 *   <div class="jb-seg"><button data-value="a">A</button><button data-value="b">B</button></div>
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.kineticXox.Segmented', function (JB) {
    const Component = JB.require('core.Component');

    class Segmented extends Component {
      init() {
        this.buttons = Array.from(this.el.querySelectorAll('button[data-value]'));
        this.thumb = this.el.querySelector('.jb-seg-thumb') || document.createElement('span');
        this.thumb.className = 'jb-seg-thumb';
        this.thumb.setAttribute('aria-hidden', 'true');
        this.el.prepend(this.thumb);
        const on = this.buttons.find((b) => b.getAttribute('aria-pressed') === 'true') || this.buttons[0];
        this.value = on ? on.dataset.value : null;
        this.listen(this.el, 'click', 'button[data-value]', (e, b) => this.set(b.dataset.value, true));
        if (typeof ResizeObserver === 'function') this.observe(new ResizeObserver(() => this.place())).observe(this.el);
        this.place();
      }

      set(value, fromUser) {
        if (!this.buttons.some((b) => b.dataset.value === value)) return false;
        const changed = value !== this.value;
        this.value = value;
        this.buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.value === value)));
        this.place();
        if (changed && fromUser) this.emit('change', value);
        return changed;
      }

      place() {
        const b = this.buttons.find((x) => x.dataset.value === this.value);
        if (!b || !b.offsetWidth) return;
        const left = b.getBoundingClientRect().left - this.el.getBoundingClientRect().left - this.el.clientLeft;
        this.thumb.style.width = b.offsetWidth + 'px';
        this.thumb.style.transform = 'translateX(' + left.toFixed(1) + 'px)';
      }
    }
    return Segmented;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
