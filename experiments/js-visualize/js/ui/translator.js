/**
 * Translator: applies UI copy to static markup.
 *   data-i18n="key"        -> textContent
 *   data-i18n-tip="key"    -> data-tip (tooltip)
 *   data-i18n-label="key"  -> aria-label
 * The root also receives lang="en|ta" so fonts and screen readers switch too.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.jsVisualize.Translator', function (JB) {
    const Component = JB.require('core.Component');

    class Translator extends Component {
      static defaults = { t: (lang, k) => k };

      apply(lang) {
        const t = (k) => this.opts.t(lang, k);
        this.el.setAttribute('lang', lang);
        this.el.querySelectorAll('[data-i18n]').forEach((n) => { n.textContent = t(n.dataset.i18n); });
        this.el.querySelectorAll('[data-i18n-tip]').forEach((n) => { n.dataset.tip = t(n.dataset.i18nTip); });
        this.el.querySelectorAll('[data-i18n-label]').forEach((n) => { n.setAttribute('aria-label', t(n.dataset.i18nLabel)); });
        this.emit('apply', lang);
      }
    }
    return Translator;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
