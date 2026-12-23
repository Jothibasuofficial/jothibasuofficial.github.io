/** course.Player: one lesson, one step on screen at a time. Emits 'done' when the recap is reached. */
JB.module('course.Player', (JB) => {
  const { esc } = JB.require('course.parts.PlayerKit');
  const PlayerTry = JB.require('course.parts.PlayerTry');

  const NAMES = { story: 'Picture it', try: 'Try it', check: 'Check', recap: 'Recap' };

  class Player extends PlayerTry {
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
  }
  return Player;
});
