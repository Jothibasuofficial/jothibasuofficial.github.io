/**
 * StackView: the call stack, newest frame on top. Frames slide in when pushed
 * and out when popped; the running frame is emphasised.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.jsVisualize.StackView', function (JB) {
    const Component = JB.require('core.Component');
    const KeyedList = JB.require('pg.jsVisualize.KeyedList');
    const { h } = JB.require('dom');

    const ICON = { script: 'fa-globe', call: 'fa-code', task: 'fa-clock', microtask: 'fa-bolt', native: 'fa-gear' };
    const TAG = { script: 'global', call: '', task: 'macrotask', microtask: 'microtask', native: 'built-in' };

    class StackView extends Component {
      static defaults = { t: (k) => k };

      init() {
        this.list = new KeyedList(this.el, {
          key: (f) => f.id,
          sig: (f) => f.name + '|' + f.tag,
          render: (f) => this.frameEl(f),
          update: (el, f) => this.fill(el, f),
          patch: (el, f, i) => {
            el.classList.toggle('is-top', i === 0);
            el.querySelector('.jsv-frame-line').textContent = f.line ? 'L' + f.line : '';
          },
          empty: () => h('li', { class: 'jsv-empty' }, h('i', { class: 'fa-solid fa-layer-group', 'aria-hidden': 'true' }), h('span', { 'data-empty': '' })),
        }).mount();
        this.addCleanup(() => this.list.destroy());
        this.relabel();
      }

      frameEl(f) {
        const el = h('li', { class: 'jsv-frame' },
          h('i', { class: 'jsv-frame-ic fa-solid', 'aria-hidden': 'true' }),
          h('span', { class: 'jsv-frame-name' }),
          h('span', { class: 'jsv-frame-tag' }),
          h('span', { class: 'jsv-frame-line jb-tag' }));
        this.fill(el, f);
        return el;
      }

      fill(el, f) {
        el.dataset.tag = f.tag;
        el.querySelector('.jsv-frame-ic').className = 'jsv-frame-ic fa-solid ' + (ICON[f.tag] || ICON.call);
        el.querySelector('.jsv-frame-name').textContent = f.name;
        const tag = el.querySelector('.jsv-frame-tag');
        tag.textContent = TAG[f.tag] || '';
        tag.hidden = !TAG[f.tag];
      }

      render(step) {
        const frames = step ? step.stack.slice().reverse() : [];
        this.list.set(frames);
        this.emit('depth', frames.length);
      }

      relabel() { this.el.querySelector('[data-empty]').textContent = this.opts.t('stackEmpty'); }
    }
    return StackView;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
