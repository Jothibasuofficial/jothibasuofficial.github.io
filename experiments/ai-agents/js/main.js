/** AI Agents course: composition root. The shared course kit does the rest. */
(function (JB) {
  'use strict';
  JB.dom.ready(function () {
    const M = JB.pg.aiAgents;
    M.app = JB.course.start({
      key: 'jb.ai-agents.course', name: 'AI Agents Course',
      title: 'Learn AI agents, one small step at a time',
      intro: 'What happens when an AI stops only talking and starts doing things. Start with a dinner booking, finish by running a team of agents.',
      lessons: M.lessons, Sim: M.Sim, Live: M.LiveTeam,
      hello: { say: 'You want a table for tonight.', mode: 'agent', actions: ['book'] },
    });
  });
})(globalThis.JB);
