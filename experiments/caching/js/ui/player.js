/** Player: one lesson, one step on screen at a time. Emits 'done' when the recap is reached. */
(function (JB) {
  'use strict';
  var api = JB.module('pg.caching.Player', function (JB) {
    const Component = JB.require('core.Component');
    const NAMES = { story: 'Picture it', try: 'Try it', check: 'Check', recap: 'Recap' };
    const esc = (s) => JB.dom.esc(s);

    class Player extends Component {
      init() {
        const { lesson } = this.opts;
        this.step = -1; this.reached = new Set();
        this.el.innerHTML = '<div class="cx-top"><a class="cx-back" href="#course"><i class="fa-solid fa-arrow-left" aria-hidden="true"></i> All lessons</a>' +
          '<ol class="cx-segs" role="list">' + lesson.steps.map((s) => '<li><span>' + NAMES[s] + '</span></li>').join('') + '</ol><span class="cx-where">' + esc(this.opts.where) + '</span></div>' +
          '<section class="cx-step" aria-labelledby="cx-h"></section>' +
          '<div class="cx-foot"><button type="button" class="jb-btn ghost" data-go="-1">Back</button><button type="button" class="jb-btn lg" data-go="1"></button></div>';
        this.body = this.el.querySelector('.cx-step');
        this.next = this.el.querySelector('[data-go="1"]');
        this.prev = this.el.querySelector('[data-go="-1"]');
        this.listen(this.el, 'click', (e) => { const b = e.target.closest('[data-go]'); if (b) this.go(Number(b.dataset.go)); });
        this.addCleanup(() => this.leave());
      }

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
        const { lesson } = this.opts, M = JB.pg.caching;
        const box = JB.dom.h('div');
        this.body.append(box);
        this.part = new M.Stage(box).mount();
        this.part.setNodes(lesson.nodes[view], { spaces: lesson.id === 'full' ? 3 : 0, lastIsCache: lesson.id === 'servers' });
        this.sim = new M.Sim(lesson, view);
        this.part.apply(this.sim.snap());
        return this.part;
      }

      _story(l) {
        this.body.innerHTML = '<h1>' + esc(l.title) + '</h1><p class="cx-lead">' + esc(l.story) + '</p>';
        const stage = this.stage('story');
        const again = JB.dom.h('button', { type: 'button', class: 'jb-btn sm ghost cx-again' }, JB.dom.h('i', { class: 'fa-solid fa-rotate-left', 'aria-hidden': 'true' }), ' Play again');
        this.body.append(again);
        const run = async () => {
          const sim = this.sim;
          stage.stop(); stage.trips.innerHTML = '';
          if (l.modes) sim.setMode((l.demo[0].mode) || l.modes[l.modes.length - 1][0]);
          sim.reset(); stage.apply(sim.snap()); stage.say('');
          const id = (this.runId = (this.runId || 0) + 1);
          await new Promise((r) => setTimeout(r, 700));
          for (const d of l.demo) {
            if (this.runId !== id || this.part !== stage) return;
            if (d.mode) {
              sim.setMode(d.mode);
              if (!d.say) { stage.apply(sim.snap()); continue; }
              if (!(await stage.play([{ say: d.say, snap: sim.snap() }], 1.3))) return;
            } else if (!(await stage.play(sim.act(d).beats, 1))) return;
          }
        };
        again.addEventListener('click', run);
        run();
        this.setNext('Try it yourself', true);
      }

      goalHTML(l) { return '<p class="cx-goal"><i class="fa-regular fa-circle" aria-hidden="true"></i><span><b>Your goal:</b> ' + esc(l.goal) + '</span></p>'; }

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
          this.part = new JB.pg.caching.LiveView(box).mount();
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

      _recap(l) {
        const more = (title, inner) => '<details><summary>' + title + '<i class="fa-solid fa-chevron-down" aria-hidden="true"></i></summary>' + inner + '</details>';
        this.body.innerHTML = '<svg class="cx-tick" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="24"/><path d="M15 27l8 8 15-17"/></svg><h1>' + esc(l.recap) + '</h1>' +
          '<p class="cx-term">Engineers call this <b>' + esc(l.term) + '</b></p>' +
          '<div class="cx-more">' + more('See it in code', '<pre><code>' + esc(l.code) + '</code></pre>') + more('If you build screens', '<p>' + esc(l.ui) + '</p>') + more('If you build servers', '<p>' + esc(l.backend) + '</p>') + '</div>';
        this.setNext(this.opts.nextLabel, true);
        this.emit('done', l.id);
      }
    }
    return Player;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
