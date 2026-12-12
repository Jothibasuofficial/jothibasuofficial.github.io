/**
 * PresetBar: one chip per example query. Emits 'pick' (preset id).
 * Shows which example is active, and a "Custom" marker once the text is edited.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.mongoArchitect.PresetBar', function (JB) {
    const Component = JB.require('core.Component');
    const { esc } = JB.require('dom');

    class PresetBar extends Component {
      static defaults = { presets: [] };

      init() {
        this.el.innerHTML = this.opts.presets.map((p, i) =>
          '<button type="button" class="jb-chip ma-preset" data-preset="' + esc(p.id) + '" data-tone="' + esc(p.tone) + '" aria-pressed="false" data-tip="' + esc(p.blurb) + ' (' + (i + 1) + ')">' +
          '<span class="ma-dot" aria-hidden="true"></span>' + esc(p.label) + '</button>').join('') +
          '<span class="jb-badge ma-custom" hidden><i class="fa-solid fa-pen" aria-hidden="true"></i> Custom query</span>';
        this.custom = this.el.querySelector('.ma-custom');
        this.listen(this.el, 'click', '[data-preset]', (e, b) => this.emit('pick', b.dataset.preset));
      }

      setActive(id, custom) {
        this.el.querySelectorAll('[data-preset]').forEach((b) => {
          const on = b.dataset.preset === id && !custom;
          b.classList.toggle('active', on);
          b.setAttribute('aria-pressed', String(on));
        });
        this.custom.hidden = !custom;
      }
    }
    return PresetBar;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
