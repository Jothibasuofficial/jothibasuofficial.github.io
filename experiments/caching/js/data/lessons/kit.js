/** Shared by the parts of lessons.js. */
JB.module('pg.caching.parts.LessonsKit', () => {
  const open = ['open', 'Open the photo', 'fa-image'];
  const wait = ['wait', 'Wait 30 seconds', 'fa-clock'];
  const DB = { real: [['server', 'Your app'], ['cache', 'Cache'], ['db', 'Database']] };

  return { open, wait, DB };
});
