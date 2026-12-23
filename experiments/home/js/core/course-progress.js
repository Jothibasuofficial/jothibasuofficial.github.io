/**
 * courseProgress: how far a visitor is in a course. Pure; the lesson list comes
 * from the card (written there by tools/build.mjs from the course's lessons.js)
 * and the finished lesson ids from the course's own localStorage entry.
 *   levels: [{ name, lessons: [[id, title], …] }, …]
 */
JB.module('home.courseProgress', () => {
  /** Storage namespace a course writes to (see each course's main.js). */
  const storeKey = (id) => 'jb.' + id + '.course';

  function courseProgress(levels, finished) {
    const done = new Set(Array.isArray(finished) ? finished : []);
    const parts = levels.map((lv) => ({ name: lv.name, total: lv.lessons.length, done: lv.lessons.filter(([id]) => done.has(id)).length }));
    const sum = (k) => parts.reduce((a, p) => a + p[k], 0);
    const open = levels.flatMap((lv) => lv.lessons).find(([id]) => !done.has(id));
    const n = sum('done'), total = sum('total');
    return { levels: parts, done: n, total, next: open ? { id: open[0], title: open[1] } : null, state: !n ? 'new' : open ? 'started' : 'finished' };
  }
  courseProgress.storeKey = storeKey;
  return courseProgress;
});
