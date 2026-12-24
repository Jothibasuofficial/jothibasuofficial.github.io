/**
 * course.start(course): runs a whole course in #main. Routes between the course
 * page (#course) and a lesson step (#hit/2), and remembers finished lessons.
 *   { key, name, title, intro, lessons: { LEVELS, likes, wear, … }, Sim, Live, hello: { say, mode, actions } }
 * `intro` and `hello.say` may use the {start} and {want} of a like. See docs/courses.md.
 */
JB.module('course.start', (JB) => {
  const CourseAppLesson = JB.require('course.parts.AppLesson');

  function start(course) { return new CourseApp(course).run(); }

  /** The course page, its lessons and the way between them. */
  class CourseApp extends CourseAppLesson {
    run() {
      const { qs, h, esc } = JB.dom;
      Object.assign(this, { qs, h, esc });
      this.M = JB.course;
      this.LEVELS = this.course.lessons.LEVELS; // list, byId and inLevel depend on what the visitor likes, see app/likes.js
      this.store = new JB.core.Store(this.course.key);
      this.done = new Set(this.store.get('done', []).filter(this.byId));
      this.root = this.qs('#main');
      this.pageTitle = document.title;
      this.player = null;
      this.hero = null;
      window.addEventListener('hashchange', ((...a) => this.route(...a)));

      const inLesson = () => !!this.player && !JB.shortcuts.dialog;
      JB.shortcuts.register({ key: 'arrowright', label: 'Next step', when: inLesson, run: () => this.player.go(1) });
      JB.shortcuts.register({ key: 'arrowleft', label: 'Previous step', when: inLesson, run: () => this.player.go(-1) });
      [1, 2, 3].forEach((n) => JB.shortcuts.register({ key: String(n), label: 'Choose answer ' + n, hidden: n > 1, when: () => inLesson() && this.player.opts.lesson.steps[this.player.step] === 'check', run: () => this.player.answer(n - 1) }));

      this.course.app = { done: this.done, route: ((...a) => this.route(...a)) };
      Object.defineProperty(this.course.app, 'player', { get: () => this.player });
      this.route();
      return this.course.app;
    }

    /* ---------- routing ---------- */
    route() {
      const [id, step] = decodeURIComponent(location.hash.slice(1)).split('/');
      const l = this.byId(id);
      if (l) this.openLesson(l, Number(step));
      else if (!id || id === 'course' || !this.root.firstElementChild) { this.home(); window.scrollTo(0, 0); }
    }
  }

  return start;
});
