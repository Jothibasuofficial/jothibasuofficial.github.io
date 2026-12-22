/** Caching course: composition root. The shared course kit does the rest. */
(function (JB) {
  'use strict';
  JB.dom.ready(function () {
    const M = JB.pg.caching;
    M.app = JB.course.start({
      key: 'jb.caching.course', name: 'Caching Course',
      title: 'Learn caching, one small step at a time',
      intro: 'Why some pages open at once and others make you wait. Start with a loaf of bread, finish by running a busy system.',
      lessons: M.lessons, Sim: M.Sim, Live: M.LiveView,
      hello: { say: 'You want some bread.', mode: 'on', actions: ['open', 'open'] },
    });
  });
})(globalThis.JB);
