/** Try it and check. */
JB.module('course.parts.PlayerTry', (JB) => {
  const { esc } = JB.require('course.parts.PlayerKit');
  const PlayerStory = JB.require('course.parts.PlayerStory');

  class PlayerTry extends PlayerStory {
    reach() {
      const g = this.body.querySelector('.cx-goal');
      if (!g || g.classList.contains('met')) return;
      g.classList.add('met');
      g.querySelector('i').className = 'fa-solid fa-circle-check';
      g.querySelector('b').textContent = 'You did it:';
      g.setAttribute('role', 'status');
      this.reached.add('try');
      this.setNext('Continue', true);
      JB.dom.replay(this.next, 'cx-nudge');
    }

    _try(l) {
      this.body.innerHTML = '<h1>' + esc(l.title) + '</h1><p class="cx-lead">' + esc(l.try) + '</p>' + this.goalHTML(l);
      this.setNext('Skip for now', true, false);
      if (l.live) {
        const box = JB.dom.h('div', { class: 'cx-liveview' });
        this.body.append(box);
        this.part = new this.opts.course.Live(box).mount();
        this.part.on('goal', () => this.reach());
      } else {
        const stage = this.stage('real'), sim = this.sim;
        if (l.modes) {
          const seg = JB.dom.h('div', { class: 'jb-seg cx-modes', role: 'group', 'aria-label': 'Choose how it works', html: l.modes.map(([v, t]) => '<button type="button" data-mode="' + v + '" aria-pressed="' + (v === sim.mode) + '">' + esc(t) + '</button>').join('') });
          stage.el.before(seg);
          seg.addEventListener('click', (e) => {
            const b = e.target.closest('button'); if (!b) return;
            stage.finish(); sim.setMode(b.dataset.mode);
            if (!l.keep) stage.trips.innerHTML = '';
            stage.apply(sim.snap()); stage.say('');
            JB.dom.qsa('button', seg).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
          });
        }
        const row = JB.dom.h('div', { class: 'cx-actions', html: l.actions.map(([id, t, icon]) => '<button type="button" class="jb-btn" data-act="' + id + '"><i class="fa-solid ' + icon + '" aria-hidden="true"></i> ' + esc(t) + '</button>').join('') });
        stage.el.after(row);
        row.addEventListener('click', async (e) => {
          const b = e.target.closest('button'); if (!b) return;
          const r = sim.act(b.dataset.act);
          await stage.play(r.beats, 0.75);
          if (r.done && this.part === stage) this.reach();
        });
      }
      if (this.reached.has('try')) this.reach();
    }

    _check(l) {
      this.body.innerHTML = '<h1>' + esc(l.ask) + '</h1><div class="cx-options">' + l.options.map((o, i) => '<button type="button" data-i="' + i + '"><kbd class="jb-kbd">' + (i + 1) + '</kbd><span>' + esc(o) + '</span><i aria-hidden="true"></i></button>').join('') + '</div><p class="cx-why" role="status"></p>';
      const why = this.body.querySelector('.cx-why');
      this.setNext('Continue', false);
      this.answer = (i) => {
        const b = this.body.querySelector('[data-i="' + i + '"]');
        if (!b || b.disabled) return;
        const right = i === l.answer;
        b.classList.add(right ? 'right' : 'wrong');
        b.querySelector('i').className = 'fa-solid ' + (right ? 'fa-check' : 'fa-xmark');
        if (!right) { b.disabled = true; why.textContent = 'Not quite. Have another go.'; JB.dom.replay(b, 'shake'); return; }
        JB.dom.qsa('.cx-options button', this.body).forEach((x) => { x.disabled = true; });
        why.textContent = 'That’s right. ' + l.why; why.classList.add('good');
        this.reached.add('check');
        this.setNext('Continue', true);
        this.next.focus({ preventScroll: true });
      };
      this.body.querySelector('.cx-options').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) this.answer(Number(b.dataset.i)); });
      if (this.reached.has('check')) this.answer(l.answer);
    }
  }

  return PlayerTry;
});
