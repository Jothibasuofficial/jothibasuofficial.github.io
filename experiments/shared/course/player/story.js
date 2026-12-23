/** Watch and recap. */
JB.module('course.parts.PlayerStory', (JB) => {
  const { esc } = JB.require('course.parts.PlayerKit');
  const PlayerSteps = JB.require('course.parts.PlayerSteps');

  class PlayerStory extends PlayerSteps {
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

    _recap(l) {
      const more = (title, inner) => '<details><summary>' + title + '<i class="fa-solid fa-chevron-down" aria-hidden="true"></i></summary>' + inner + '</details>';
      this.body.innerHTML = '<svg class="cx-tick" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="24"/><path d="M15 27l8 8 15-17"/></svg><h1>' + esc(l.recap) + '</h1>' +
        '<p class="cx-term">Engineers call this <b>' + esc(l.term) + '</b></p>' +
        '<div class="cx-more">' + more('See it in code', '<pre><code>' + esc(l.code) + '</code></pre>') + l.tips.map(([who, tip]) => more(who, '<p>' + esc(tip) + '</p>')).join('') + '</div>';
      this.setNext(this.opts.nextLabel, true);
      this.emit('done', l.id);
    }
  }

  return PlayerStory;
});
