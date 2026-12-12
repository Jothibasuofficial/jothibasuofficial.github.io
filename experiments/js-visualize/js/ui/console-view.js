/**
 * ConsoleView: the program's console output at the current step. Lines appear
 * as the program prints them and disappear again when stepping backwards.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.jsVisualize.ConsoleView', function (JB) {
    const Component = JB.require('core.Component');
    const KeyedList = JB.require('pg.jsVisualize.KeyedList');
    const { h } = JB.require('dom');

    const ICON = { log: 'fa-chevron-right', warn: 'fa-triangle-exclamation', error: 'fa-circle-xmark' };

    class ConsoleView extends Component {
      static defaults = { t: (k) => k, count: null };

      init() {
        this.list = new KeyedList(this.el, {
          key: (l) => l.id,
          render: (l) => h('div', { class: 'jsv-log', 'data-level': l.level },
            h('i', { class: 'fa-solid ' + (ICON[l.level] || ICON.log), 'aria-hidden': 'true' }),
            h('span', { class: 'jsv-log-text' }, l.text),
            l.line ? h('span', { class: 'jsv-log-line' }, 'L' + l.line) : null),
          stagger: 0,
          empty: () => h('div', { class: 'jsv-empty sm' }, h('i', { class: 'fa-solid fa-terminal', 'aria-hidden': 'true' }), h('span', { 'data-empty': '' })),
        }).mount();
        this.addCleanup(() => this.list.destroy());
        this.relabel();
      }

      render(logs) {
        this.list.set(logs || []);
        if (this.opts.count) JB.pg.jsVisualize.tween(this.opts.count, (logs || []).filter((l) => l.id !== 'parse-error').length);
        const el = this.el;
        el.scrollTo ? el.scrollTo({ top: el.scrollHeight, behavior: JB.dom.prefersReducedMotion() ? 'auto' : 'smooth' }) : (el.scrollTop = el.scrollHeight);
      }

      relabel() { this.el.querySelector('[data-empty]').textContent = this.opts.t('consoleIdle'); }
    }
    return ConsoleView;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
