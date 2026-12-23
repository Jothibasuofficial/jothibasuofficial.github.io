/** Moving through the steps. */
JB.module('course.parts.PlayerSteps', (JB) => {
  const Component = JB.require('core.Component');

  class PlayerSteps extends Component {
    go(dir) {
      if (dir > 0 && this.next.disabled) return;
      const to = this.step + dir;
      this.emit(to < 0 ? 'exit' : to >= this.opts.lesson.steps.length ? 'finish' : 'step', to);
    }

    leave() { if (this.part) { this.part.destroy(); this.part = null; } }

    show(step) {
      if (step === this.step) return;
      const { lesson } = this.opts, back = step < this.step, first = this.step < 0;
      this.leave();
      this.step = step;
      const kind = lesson.steps[step];
      JB.dom.qsa('.cx-segs li', this.el).forEach((li, i) => { li.classList.toggle('past', i < step); li.classList.toggle('now', i === step); if (i === step) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); });
      this.body.className = 'cx-step is-' + kind;
      this.setNext('Continue', true);
      this.prev.hidden = step === 0;
      this['_' + kind](lesson);
      JB.dom.replay(this.body, back ? 'from-left' : 'from-right');
      const h = this.body.querySelector('h1');
      h.id = 'cx-h'; h.tabIndex = -1;
      if (!first) h.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }

    setNext(label, ready, primary) {
      this.next.textContent = label;
      this.next.disabled = !ready;
      this.next.classList.toggle('primary', primary !== false);
    }

    stage(view) {
      const { lesson, course } = this.opts;
      const box = JB.dom.h('div');
      this.body.append(box);
      this.part = new JB.course.Stage(box).mount();
      this.part.setNodes(lesson.nodes[view], lesson);
      this.sim = new course.Sim(lesson, view);
      this.part.apply(this.sim.snap());
      return this.part;
    }
  }

  return PlayerSteps;
});
