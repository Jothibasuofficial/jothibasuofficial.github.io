/** Theme, pattern, shape and section controls. Emits 'change' with the part of the state that changed. */
JB.module('pg.handleCard.OptionsPanel', (JB) => {
  const O = JB.require('pg.handleCard.options');
  const PatternPicker = JB.require('pg.handleCard.PatternPicker');
  const { h, qs, qsa } = JB.require('dom');

  class OptionsPanel extends JB.core.Component {
    init() {
      const radio = (name, value) => h('input', { type: 'radio', name, value, class: 'jb-sr' });
      qs('#hc-themes', this.el).append(...O.themes.map((t) => h('label', { class: 'hc-theme' }, radio('hc-theme', t.id),
        h('span', { class: 'hc-swatch', 'aria-hidden': 'true', style: { '--base': t.base.join(','), '--light': t.lights[0][3], '--light2': t.lights[1][3], '--foil': t.foil.join(','), '--ink': t.text } }, h('i')), h('span', null, t.name))));
      this.patterns = new PatternPicker(qs('#hc-patterns', this.el)).mount();
      qs('#hc-layouts', this.el).append(...O.layouts.map((l) => h('label', { class: 'hc-shape' }, radio('hc-layout', l.id),
        h('span', { class: 'hc-frame ' + l.id, 'aria-hidden': 'true' }), h('span', null, l.name))));
      this.names = Object.fromEntries(O.sections.map((s) => [s.id, h('span', null, s.name)]));
      qs('#hc-sections', this.el).append(...O.sections.map((s) => h('label', { class: 'hc-toggle' }, this.names[s.id],
        h('span', { class: 'jb-switch' }, h('input', { type: 'checkbox', name: 'hc-section', value: s.id }), h('span')))));

      this.listen(this.el, 'change', () => {
        const picked = (name) => qs('input[name="' + name + '"]:checked', this.el).value;
        this.emit('change', { theme: picked('hc-theme'), pattern: picked('hc-pattern'), layout: picked('hc-layout'), hide: qsa('input[name="hc-section"]', this.el).filter((i) => !i.checked).map((i) => i.value) });
      });
    }

    /** Show `state` of a card from `site`; `shape` is the layout really on screen, whose size decides which sections fit. */
    update(state, shape, site) {
      this.names.languages.textContent = site.labels.mix;
      this.names.repos.textContent = site.labels.top;
      this.patterns.draw(state.handle, O.theme(state.theme));
      ['theme', 'pattern', 'layout'].forEach((key) => qsa('input[name="hc-' + key + '"]', this.el).forEach((i) => { i.checked = i.value === state[key]; }));
      let missing = 0;
      qsa('input[name="hc-section"]', this.el).forEach((i) => {
        i.checked = !state.hide.includes(i.value);
        i.disabled = !shape.fits.includes(i.value);
        i.closest('label').classList.toggle('off', i.disabled);
        missing += i.disabled;
      });
      qs('#hc-fit', this.el).hidden = !missing;
    }
  }
  return OptionsPanel;
});
