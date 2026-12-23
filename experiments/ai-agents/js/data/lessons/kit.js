/** Shared by the parts of lessons.js. */
JB.module('pg.aiAgents.parts.LessonsKit', () => {
  const pair = (story, real) => ({ story, real });
  const you = ['person', 'You'], helper = ['helper', 'Assistant'], robot = ['robot', 'Agent'];

  return { pair, you, helper, robot };
});
