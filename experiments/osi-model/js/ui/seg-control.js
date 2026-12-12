/**
 * SegControl: renders a .jb-seg group of options with the sliding thumb and
 * aria-pressed state. Emits 'change' with the option value when the user picks one.
 *
 *   new SegControl(el, { options: [{ value, label, icon, tip }], value }).mount()
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.osiModel.SegControl', function (JB) {
    const Component = JB.require('core.Component');
    const { esc } = JB.require('dom');

    class SegControl extends Component {
      static defaults = { options: [], value: null };

      init() {
        this.el.innerHTML = '<span class="jb-seg-thumb" aria-hidden="true"></span>' + this.opts.options.map((o) =>
          '<button type="button" data-value="' + esc(o.value) + '"' + (o.tip ? ' data-tip="' + esc(o.tip) + '"' : '') + '>' +
          (o.icon ? '<i class="fa-solid ' + esc(o.icon) + '" aria-hidden="true"></i>' : '') + esc(o.label) + '</button>').join('');
        this.thumb = this.el.firstChild;
        this.buttons = Array.from(this.el.querySelectorAll('button'));
        this.listen(this.el, 'click', 'button[data-value]', (e, b) => {
          const v = this.opts.options.find((o) => String(o.value) === b.dataset.value).value;
          if (v !== this.value) { this.set(v); this.emit('change', v); }
        });
        this.observe(new ResizeObserver(() => this.place())).observe(this.el);
        this.set(this.opts.value != null ? this.opts.value : this.opts.options[0].value);
      }

      set(value) {
        this.value = value;
        this.buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.value === String(value))));
        this.place();
      }

      place() {
        const on = this.buttons.find((b) => b.getAttribute('aria-pressed') === 'true');
        if (!on || !on.offsetWidth) return;
        this.thumb.style.width = on.offsetWidth + 'px';
        this.thumb.style.transform = 'translateX(' + (on.offsetLeft - 3) + 'px)';
      }
    }
    return SegControl;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
