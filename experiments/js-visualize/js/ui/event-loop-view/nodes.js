/** Timers and the wheel’s stations. */
JB.module('pg.jsVisualize.parts.EventLoopViewNodes', (JB) => {
  const Component = JB.require('core.Component');
  const { h, qs, replay } = JB.require('dom');
  const { clamp } = JB.require('math');

  const NODES = { stack: 0, micro: 90, macro: 180, timer: 270 };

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

  class EventLoopViewNodes extends Component {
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
  }

  return { EventLoopViewNodes, nodeFor };
});
