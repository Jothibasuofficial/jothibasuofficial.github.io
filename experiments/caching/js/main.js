/** Caching course: composition root. The shared course kit does the rest. */
JB.dom.ready(() => {
  const M = JB.pg.caching;
  M.app = JB.course.start({
    key: 'jb.caching.course', name: 'Caching Course',
    title: 'Learn caching, one small step at a time',
    intro: 'Why some pages open at once and others make you wait. Start with {start}, finish by running a busy system.',
    lessons: M.lessons, Sim: M.Sim, Live: M.LiveView,
    hello: { say: 'You want {want}.', mode: 'on', actions: ['open', 'open'] },
  });
});
