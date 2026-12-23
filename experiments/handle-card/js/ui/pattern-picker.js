/** The pattern choices. Each preview is the visitor's own seal, in the finish of the card. */
JB.module('pg.handleCard.PatternPicker', (JB) => {
  const O = JB.require('pg.handleCard.options');
  const seal = JB.require('pg.handleCard.seal');
  const { h } = JB.require('dom');

  class PatternPicker extends JB.core.Component {
    init() {
      this.swatches = O.patterns.map((p) => h('span', { class: 'hc-seal', 'aria-hidden': 'true' }));
      this.el.append(...O.patterns.map((p, i) => h('label', { class: 'hc-theme' },
        h('input', { type: 'radio', name: 'hc-pattern', value: p.id, class: 'jb-sr' }), this.swatches[i], h('span', null, p.name))));
    }

    draw(handle, theme) {
      const key = handle.toLowerCase() + ' ' + theme.id;
      if (key === this.drawn) return;
      this.drawn = key;
      this.el.style.setProperty('--base', theme.base.join(','));
      this.el.style.setProperty('--light', theme.lights[0][3]);
      const stops = theme.foil.map((c, i) => '<stop offset="' + i / (theme.foil.length - 1) + '" stop-color="' + c + '"/>').join('');
      O.patterns.forEach((p, i) => {
        const id = 'hc-foil-' + p.id;
        this.swatches[i].innerHTML = '<svg viewBox="-200 -200 400 400" fill="none" stroke="url(#' + id + ')" stroke-linecap="round"><linearGradient id="' + id + '" gradientUnits="userSpaceOnUse" x1="-150" y1="-150" x2="150" y2="150">' + stops + '</linearGradient>' +
          seal.preview(handle, p.id).map((m) => '<path d="' + m.d + '" stroke-width="' + m.w.toFixed(1) + '" opacity="' + m.o.toFixed(2) + '"/>').join('') + '</svg>';
      });
    }
  }
  return PatternPicker;
});
