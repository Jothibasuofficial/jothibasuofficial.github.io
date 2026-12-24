/**
 * Caching course content. Every lesson has the same four steps:
 *   story   an everyday picture (plays by itself from `demo`)
 *   try     the same picture as a real system, with a small goal
 *   check   one question
 *   recap   one sentence, the real term, code and tips
 * `nodes` are [art, name] pairs from left to right. Words in {braces} are filled
 * in by the simulation, so one script can speak both "bakery" and "server". The other everyday
 * pictures a visitor can choose are in ./likes/; see ../../../shared/course/likes.js.
 */
JB.module('pg.caching.lessons', (JB) => {
  const LEVELS = [
    { id: 'basic', name: 'Basic', about: 'What a cache is, and why it feels fast.' },
    { id: 'intermediate', name: 'Intermediate', about: 'How apps fill, check, clear and limit a cache.' },
    { id: 'advanced', name: 'Advanced', about: 'Trade-offs between speed, safety and fresh data.' },
    { id: 'expert', name: 'Expert', about: 'What goes wrong with a crowd, and how to stop it.' },
  ];

  const NODES = {
    story: [['person', 'You'], ['cupboard', 'Cupboard'], ['bakery', 'Bakery']],
    real: [['browser', 'App'], ['cache', 'Cache'], ['server', 'Server']],
  };
  const WORDS = {
    story: { near: 'cupboard', far: 'bakery', item: 'bread', fast: '1 min', slow: '20 min' },
    real: { near: 'cache', far: 'server', item: 'photo', fast: '2 ms', slow: '200 ms' },
  };
  /** [name, icon] for lessons that use several things. */
  const ITEMS = {
    story: { a: ['bread', 'fa-bread-slice'], b: ['cheese', 'fa-cheese'], c: ['apple', 'fa-apple-whole'], d: ['cookie', 'fa-cookie'], e: ['egg', 'fa-egg'], f: ['carrot', 'fa-carrot'] },
    real: { a: ['photo', 'fa-image'], b: ['song', 'fa-music'], c: ['video', 'fa-film'], d: ['map', 'fa-map'], e: ['page', 'fa-file-lines'], f: ['chart', 'fa-chart-simple'] },
  };

  const list = [
    ...JB.require('pg.caching.parts.LessonsBasic'),
    ...JB.require('pg.caching.parts.LessonsLevel2'),
    ...JB.require('pg.caching.parts.LessonsLevel3'),
    ...JB.require('pg.caching.parts.LessonsLevel4'),
  ];
  list.forEach((l) => { l.nodes = Object.assign({}, NODES, l.nodes); l.tips = [['If you build screens', l.ui], ['If you build servers', l.backend]]; l.steps = l.live ? ['try', 'check', 'recap'] : ['story', 'try', 'check', 'recap']; });
  const { Sports, Movies, Music, Games } = JB.pg.caching.likes;
  const likes = { everyday: { start: 'a loaf of bread', want: 'some bread' }, sports: Sports, movies: Movies, music: Music, games: Games };
  return Object.assign({ LEVELS, WORDS, ITEMS }, JB.require('course.likes').wardrobe(list, likes));
});
