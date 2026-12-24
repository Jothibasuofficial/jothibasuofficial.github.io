/** A lesson, and finishing it. */
JB.module('course.parts.AppLesson', (JB) => {
  const CourseAppHome = JB.require('course.parts.AppHome');

  class CourseAppLesson extends CourseAppHome {
    /* ---------- lesson ---------- */
    openLesson(l, step, reached) {
      if (!this.player || this.player.opts.lesson !== l) {
        this.close();
        this.root.innerHTML = '<div class="cx-player"></div>';
        const peers = this.inLevel(l.level), after = this.list[this.list.indexOf(l) + 1];
        this.player = new this.M.Player(this.root.firstChild, { lesson: l, course: this.course, where: this.LEVELS[l.level].name + ' ' + (peers.indexOf(l) + 1) + ' of ' + peers.length, nextLabel: after ? 'Next: ' + after.title : 'Finish the course' });
        this.player.on('step', (n) => { location.hash = l.id + '/' + (n + 1); });
        this.player.on('exit', () => { location.hash = 'course'; });
        this.player.on('finish', () => { location.hash = after ? after.id : 'course'; });
        this.player.on('done', ((...a) => this.finished(...a)));
        this.player.mount();
        if (reached) this.player.reached = reached;
        this.qs('.cx-where').append(this.likePicker());
        document.title = l.title + ' | ' + this.course.name + ' | Jothibasu';
      }
      this.player.show(Math.min(Math.max(1, step || 1), l.steps.length) - 1);
    }

    finished(id) {
      if (this.done.has(id)) return;
      const level = this.byId(id).level;
      this.done.add(id);
      this.store.set('done', [...this.done]);
      if (!this.isDone(level)) return;
      const all = this.done.size === this.list.length;
      this.confetti();
      this.qs('.cx-step').append(this.h('p', { class: 'cx-won', role: 'status' }, all ? 'You finished the whole course.' : this.LEVELS[level].name + ' level complete.' + (this.LEVELS[level + 1] ? ' ' + this.LEVELS[level + 1].name + ' is next.' : '')));
    }

    confetti() {
      if (JB.dom.prefersReducedMotion()) return;
      const box = this.h('div', { class: 'cx-confetti', 'aria-hidden': 'true' });
      document.body.append(box);
      for (let i = 0; i < 44; i++) {
        const p = this.h('i', { style: { background: 'var(--jb-' + ['blue', 'pink', 'success', 'warning'][i % 4] + ')', left: '50%', top: '34%' } });
        box.append(p);
        const a = Math.random() * Math.PI * 2, r = 120 + Math.random() * 320;
        p.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: 'translate(' + Math.cos(a) * r + 'px,' + (Math.sin(a) * r * 0.6 - 80) + 'px) rotate(300deg)', opacity: 1, offset: 0.5 }, { transform: 'translate(' + Math.cos(a) * r * 1.15 + 'px,' + (Math.sin(a) * r * 0.6 + 340) + 'px) rotate(700deg)', opacity: 0 }], { duration: 1500 + Math.random() * 900, easing: 'cubic-bezier(.15,.7,.4,1)', fill: 'both' });
      }
      setTimeout(() => box.remove(), 2600);
    }
  }

  return CourseAppLesson;
});
