/**
 * Segmented: wires a shared .jb-seg group (buttons with data-value) with a
 * sliding thumb and aria-pressed state. Emits 'change' with the chosen value.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.jsVisualize.Segmented', function (JB) {
    const Component = JB.require('core.Component');

    class Segmented extends Component {
      init() {
        this.buttons = Array.from(this.el.querySelectorAll('button[data-value]'));
        this.thumb = document.createElement('span');
        this.thumb.className = 'jb-seg-thumb';
        this.el.prepend(this.thumb);
        this.value = null;
        this.listen(this.el, 'click', 'button[data-value]', (e, b) => { if (b.dataset.value !== this.value) { this.select(b.dataset.value); this.emit('change', this.value); } });
        this.listen(window, 'resize', () => this.move());
        if (typeof ResizeObserver !== 'undefined') this.observe(new ResizeObserver(() => this.move())).observe(this.el);
      }

      select(value) {
        this.value = String(value);
        this.buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.value === this.value)));
        this.move();
      }

      move() {
        const on = this.buttons.find((b) => b.dataset.value === this.value) || this.buttons[0];
        if (!on || !on.offsetWidth) return;
        this.thumb.style.width = on.offsetWidth + 'px';
        this.thumb.style.transform = 'translateX(' + (on.offsetLeft - 3) + 'px)';
      }
    }
    return Segmented;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
