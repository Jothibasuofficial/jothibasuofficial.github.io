/** The course page. */
JB.module('course.parts.AppHome', (JB) => {
  const CourseAppLikes = JB.require('course.parts.AppLikes');

  class CourseAppHome extends CourseAppLikes {
    nextOpen() { return this.list.find((l) => !this.done.has(l.id)) || null; }

    isDone(level) { return this.inLevel(level).every((l) => this.done.has(l.id)); }

    /* ---------- course page ---------- */
    home() {
      this.close();
      const next = this.nextOpen(), started = this.done.size > 0;
      this.root.innerHTML = '<div class="cx-home"><section class="cx-hero"><div><h1>' + this.esc(this.course.title) + '</h1>' +
        '<p class="cx-intro">' + this.esc(this.words(this.course.intro)) + '</p>' + this.likesHTML() +
        '<a class="jb-btn primary lg" href="#' + (next || this.list[0]).id + '">' + (next ? (started ? 'Continue: ' + this.esc(next.title) : 'Start the first lesson') : 'Start again') + '</a>' +
        '<p class="cx-progress"><span class="jb-meter" style="--v:0%"><i></i></span>' + (started ? this.done.size + ' of ' + this.list.length + ' lessons done' : this.list.length + ' short lessons, no experience needed') + '</p></div><div class="cx-demo"></div></section>' +
        this.LEVELS.map((lv, n) => {
          const lessons = this.inLevel(n);
          return '<section class="cx-level' + (this.isDone(n) ? ' complete' : '') + '" aria-labelledby="lv-' + lv.id + '"><header><h2 id="lv-' + lv.id + '">' + lv.name + '</h2><p>' + this.esc(lv.about) + '</p></header>' +
            '<ol class="cx-stops" role="list" style="--n:' + lessons.length + '">' + lessons.map((l) =>
              '<li class="' + (this.done.has(l.id) ? 'done' : '') + (l === next ? ' next' : '') + '"><a href="#' + l.id + '"><span class="dot"><i class="fa-solid fa-check" aria-hidden="true"></i></span><b>' + this.esc(l.title) + '</b>' + (this.done.has(l.id) ? '<span class="jb-sr"> (done)</span>' : '') + '</a></li>').join('') + '</ol></section>';
        }).join('') + '</div>';
      requestAnimationFrame(() => { const m = this.qs('.cx-progress .jb-meter'); if (m) m.style.setProperty('--v', (this.done.size / this.list.length) * 100 + '%'); });
      this.demo(this.qs('.cx-demo'));
      this.askLikes(this.qs('.cx-likes'), () => this.retell());
      document.title = this.pageTitle;
    }

    /** Another like was chosen: the introduction, the titles and the picture change, the rest stays. */
    retell() {
      this.qs('.cx-intro').textContent = this.words(this.course.intro);
      this.list.forEach((l) => { this.qs('.cx-stops a[href="#' + l.id + '"] b').textContent = l.title; });
      const next = this.nextOpen(), start = this.qs('.cx-hero .jb-btn');
      if (next && this.done.size) start.textContent = 'Continue: ' + next.title;
      this.close();
      const box = this.qs('.cx-demo'), fresh = box.cloneNode(false);
      fresh.className = 'cx-demo';
      box.replaceWith(fresh);
      this.demo(fresh);
    }

    /** The first lesson’s picture, played once as an invitation. */
    async demo(box) {
      const l = this.list[0], { say, mode, actions } = this.course.hello, sim = new this.course.Sim(l, 'story', mode);
      const stage = this.hero = new this.M.Stage(box).mount();
      stage.setNodes(l.nodes.story, l); stage.apply(sim.snap()); stage.say(this.words(say));
      await new Promise((r) => setTimeout(r, 1100));
      for (const a of actions) if (this.hero !== stage || !(await stage.play(sim.act(a).beats, 1))) return;
    }

    close() {
      if (this.player) { this.player.destroy(); this.player = null; }
      if (this.hero) { const s = this.hero; this.hero = null; s.destroy(); }
    }
  }

  return CourseAppHome;
});
