/**
 * AI Agents course content. Same shape as every course (see ../../README.md,
 * "Courses"): story, try, check, recap. `talks` leaves room for thought bubbles;
 * `holds` lists the nodes that keep things on a shelf. `fill` has the {words} that an
 * example of ./likes/ can change; see ../../../shared/course/likes.js.
 */
JB.module('pg.aiAgents.lessons', (JB) => {
  const LEVELS = [
    { id: 'basic', name: 'Basic', about: 'What an agent is, and how it gets things done.' },
    { id: 'intermediate', name: 'Intermediate', about: 'What it can see, remember and reach, and when it should ask.' },
    { id: 'advanced', name: 'Advanced', about: 'Mistakes, broken tools, costs and tricks.' },
    { id: 'expert', name: 'Expert', about: 'Teams of agents, testing them and keeping them contained.' },
  ];
  const WORDS = { story: { agent: 'assistant', Agent: 'Your assistant' }, real: { agent: 'agent', Agent: 'The agent' } };

  const list = [
    ...JB.require('pg.aiAgents.parts.LessonsBasic'),
    ...JB.require('pg.aiAgents.parts.LessonsLevel2'),
    ...JB.require('pg.aiAgents.parts.LessonsLevel3'),
    ...JB.require('pg.aiAgents.parts.LessonsLevel4'),
  ];
  list.forEach((l) => { l.tips = [['If you use agents', l.use], ['If you build agents', l.build]]; if (l.empty == null) l.empty = ''; l.steps = l.live ? ['try', 'check', 'recap'] : ['story', 'try', 'check', 'recap']; });
  const { Sports, Movies, Music, Games } = JB.pg.aiAgents.likes;
  const likes = { everyday: { start: 'a dinner booking', want: 'a table for tonight' }, sports: Sports, movies: Movies, music: Music, games: Games };
  return Object.assign({ LEVELS, WORDS }, JB.require('course.likes').wardrobe(list, likes));
});
