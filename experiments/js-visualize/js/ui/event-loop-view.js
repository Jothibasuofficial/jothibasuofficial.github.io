/**
 * EventLoopView: Web APIs (pending timers with progress meters on the virtual
 * clock), the event-loop wheel (an SVG needle that turns to the phase being
 * served), and the microtask / macrotask queues.
 * All SVG colours are CSS custom properties from the design tokens, so the
 * wheel re-themes instantly on JB.theme changes without re-rendering.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.jsVisualize.EventLoopView', function (JB) {
    const Component = JB.require('core.Component');
    const KeyedList = JB.require('pg.jsVisualize.KeyedList');
    const { h, qs, replay } = JB.require('dom');
    const { clamp } = JB.require('math');
    const tween = () => JB.pg.jsVisualize.tween;

    const NODES = { stack: 0, micro: 90, macro: 180, timer: 270 };
    const SPIN = new Set(['script-end', 'pick-micro', 'pick-macro', 'timer-fire']);

    /** Where the needle points for a step. Pure, exported for tests. */
    function nodeFor(step, prevNode) {
      if (!step) return 'stack';
      switch (step.type) {
        case 'pick-micro': return 'micro';
        case 'pick-macro': return 'macro';
        case 'timer-fire': return 'timer';
        case 'script-end': return step.micro.length ? 'micro' : step.macro.length ? 'macro' : step.webapis.length ? 'timer' : 'stack';
        case 'done': case 'unhandled': case 'limit': return prevNode || 'stack';
        default: return step.stack.length ? 'stack' : prevNode || 'stack';
      }
    }

    class EventLoopView extends Component {
      static defaults = { t: (k) => k };

      init() {
        this.lanes = {};
        ['webapi', 'micro', 'macro'].forEach((name) => {
          const lane = qs('[data-lane="' + name + '"]', this.el);
          const list = new KeyedList(qs('[data-list]', lane), name === 'webapi' ? {
            key: (t) => t.id,
            sig: (t) => t.label + '|' + t.delay,
            render: (t) => this.timerEl(t),
            patch: (el, t) => this.patchTimer(el, t),
            empty: () => h('li', { class: 'jsv-q-empty', 'data-empty': 'idle' }),
          } : {
            key: (j) => j.id,
            sig: (j) => j.label,
            render: (j) => h('li', { class: 'jsv-task', 'data-kind': j.kind },
              h('span', { class: 'jsv-task-idx' }),
              h('span', { class: 'jsv-task-label' }, j.label),
              j.line ? h('span', { class: 'jsv-task-line jb-tag' }, 'L' + j.line) : null),
            patch: (el, j, i) => { el.querySelector('.jsv-task-idx').textContent = i + 1; el.classList.toggle('is-next', i === 0); },
            empty: () => h('li', { class: 'jsv-q-empty', 'data-empty': 'empty' }),
          }).mount();
          this.addCleanup(() => list.destroy());
          this.lanes[name] = { el: lane, list, count: qs('[data-count]', lane) };
        });
        this.wheel = qs('[data-wheel]', this.el);
        this.needle = qs('[data-needle]', this.wheel);
        this.clock = qs('[data-clock]', this.el);
        this.microRun = qs('[data-micro-run]', this.el);
        this.macroRun = qs('[data-macro-run]', this.el);
        this.angle = 0; this.node = 'stack';
        this.now = 0;
        this.relabel();
      }

      timerEl(t) {
        return h('li', { class: 'jsv-timer' },
          h('div', { class: 'jsv-timer-row' },
            h('i', { class: 'fa-solid ' + (t.interval ? 'fa-rotate' : 'fa-stopwatch'), 'aria-hidden': 'true' }),
            h('span', { class: 'jsv-task-label' }, t.label),
            h('span', { class: 'jsv-timer-ms jb-tag' }, t.delay + ' ms')),
          h('div', { class: 'jb-meter jsv-timer-meter' }, h('i')),
          h('small', { class: 'jsv-timer-due' }));
      }

      patchTimer(el, t) {
        const p = t.delay ? clamp((this.now - t.start) / t.delay, 0, 1) : 1;
        el.querySelector('.jb-meter > i').style.setProperty('--v', Math.round(p * 100) + '%');
        el.querySelector('.jsv-timer-due').textContent = 'id ' + t.timerId + ' · due at t = ' + t.due + ' ms';
      }

      /** Rotate the needle clockwise to `node` by the shortest clockwise path. */
      point(node) {
        const target = NODES[node];
        const cur = ((this.angle % 360) + 360) % 360;
        let delta = (target - cur + 360) % 360;
        this.angle += delta;
        this.needle.style.transform = 'rotate(' + this.angle + 'deg)';
        this.wheel.querySelectorAll('[data-node]').forEach((n) => n.classList.toggle('is-on', n.dataset.node === node));
        if (delta) replay(qs('[data-node="' + node + '"]', this.wheel), 'is-pinged');
        this.node = node;
      }

      render(step) {
        this.now = step ? step.now : 0;
        const lists = { webapi: step ? step.webapis : [], micro: step ? step.micro : [], macro: step ? step.macro : [] };
        Object.keys(lists).forEach((k) => {
          const lane = this.lanes[k];
          lane.list.set(lists[k]);
          tween()(lane.count, lists[k].length, { duration: 300 });
          lane.el.classList.toggle('is-active', !!step && ((k === 'micro' && step.phase === 'micro') || (k === 'macro' && step.phase === 'macro') || (k === 'webapi' && step.type === 'timer-fire')));
        });
        this.point(step ? nodeFor(step, this.node) : 'stack');
        this.wheel.classList.toggle('is-spinning', !!step && SPIN.has(step.type));
        this.wheel.dataset.phase = step ? step.phase : 'idle';
        tween()(this.clock, this.now, { duration: 600 });
        tween()(this.microRun, step ? step.stats.micro : 0, { duration: 300 });
        tween()(this.macroRun, step ? step.stats.macro : 0, { duration: 300 });
      }

      relabel() {
        this.el.querySelectorAll('[data-empty]').forEach((s) => { s.textContent = this.opts.t(s.dataset.empty); });
        this.wheel.querySelectorAll('[data-node-label]').forEach((s) => { s.textContent = this.opts.t('wheel.' + s.dataset.nodeLabel); });
      }
    }
    EventLoopView.nodeFor = nodeFor;
    return EventLoopView;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
