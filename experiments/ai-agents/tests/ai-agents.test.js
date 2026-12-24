const test = require('node:test');
const assert = require('node:assert/strict');
const JB = require('../../tests/helpers/jb').load('ai-agents', 'js/ui/art');
const { lessons, Sim, Swarm } = JB.pg.aiAgents;
const lab = lessons.list.filter((l) => !l.live);

/** For each lesson: the mode and actions that reach the goal, and ways that do not. */
const PATHS = {
  what: [['agent', 'book'], ['chat', 'book book']],
  tools: [['weather', 'ask'], ['none', 'ask'], ['calc', 'ask']],
  loop: [[null, 'think act look think act look finish'], [null, 'think act finish look finish']],
  brief: [['clear', 'go'], ['vague', 'go go']],
  desk: [['notes', 'read read ask'], ['all', 'read read ask'], ['notes', 'read ask']],
  memory: [['book', 'tell day ask'], ['none', 'tell day ask'], ['book', 'tell ask'], ['book', 'day ask']],
  plug: [['shared', 'add add add'], ['own', 'add add add']],
  approve: [['big', 'tidy'], ['never', 'tidy'], ['always', 'tidy']],
  check: [['check', 'write'], ['send', 'write']],
  broken: [['limit', 'ask'], ['forever', 'ask'], ['fake', 'ask']],
  models: [['match', 'run'], ['big', 'run'], ['small', 'run']],
  trick: [['least', 'read read'], ['open', 'read read'], ['warn', 'read read'], ['least', 'read']],
  team: [['team', 'plan'], ['one', 'plan']],
  cooks: [['own', 'write'], ['same', 'write']],
  evals: [['many', 'test'], ['once', 'test']],
  room: [['box', 'clean'], ['real', 'clean']],
};
const play = (id, [mode, actions]) => { const s = new Sim(lessons.byId(id), 'real', mode); let r; actions.split(' ').forEach((a) => { r = s.act(a); }); return { s, r }; };

test('course: 17 lessons, every one complete, with drawings that exist', () => {
  assert.equal(lessons.list.length, 17);
  lessons.LEVELS.forEach((_, i) => assert.ok(lessons.inLevel(i).length >= 4));
  lessons.list.forEach((l) => {
    ['title', 'term', 'try', 'goal', 'ask', 'why', 'recap', 'code', 'use', 'build'].forEach((k) => assert.ok(l[k], l.id + '.' + k));
    assert.equal(l.options.length, 3);
    assert.ok(l.options[l.answer], l.id);
    if (!l.live) ['story', 'real'].forEach((v) => l.nodes[v].forEach(([art]) => assert.ok(JB.course.art.has(art), l.id + ' art ' + art)));
  });
  assert.ok(new Set(lessons.list.map((l) => l.answer)).size === 3, 'right answers should not all sit in one place');
});

test('each goal is reached the right way and in no other tested way', () => {
  lab.forEach((l) => {
    const [good, ...others] = PATHS[l.id];
    assert.equal(play(l.id, good).s.done, true, l.id + ' should finish');
    others.forEach((p) => assert.equal(play(l.id, p).s.done, false, l.id + ' ' + p.join(' ') + ' should not finish'));
  });
});

test('every mode is covered, and stories play with all words filled in', () => {
  lab.forEach((l) => {
    (l.modes || []).forEach(([m]) => assert.ok(PATHS[l.id].some((p) => p[0] === m), l.id + ' mode ' + m));
    ['story', 'real'].forEach((view) => {
      const s = new Sim(l, view);
      let ended = null;
      l.demo.forEach((d) => {
        if (d.mode) { s.setMode(d.mode); return; }
        s.act(d).beats.forEach((b) => {
          if (b.result) ended = b.result.ok;
          assert.doesNotMatch(b.say + b.snap.meter + JSON.stringify(b.snap.tags), /[{]\w+[}]|undefined|NaN/, l.id + ': ' + b.say);
          (b.moves || (b.move ? [b.move] : [])).flat().forEach((n) => assert.ok(l.nodes[view][n], l.id + ' node ' + n));
          Object.keys(b.snap.stores).forEach((n) => { if (b.snap.stores[n].length) assert.ok((l.holds || [1]).includes(Number(n)), l.id + ' keeps things on node ' + n + ', which has no shelf'); });
        });
      });
      assert.equal(ended, true, l.id + ' story should end on the good way');
    });
  });
});

test('swarm: checks cut broken fixes, and a big enough team keeps up', () => {
  const run = (plan, size) => { const w = new Swarm({ plan, size, rng: JB.math.rng(11) }); let broken = 0, n = 0, waiting = 0; for (let i = 0; i < 120; i++) { w.step(5); if (i % 12 === 11) { const m = w.metrics(); broken += m.broken; waiting += m.waiting; n++; } } return { broken: broken / n, waiting: waiting / n, w }; };
  const coders = run('coders', 10), tester = run('tester', 10), full = run('full', 10), tiny = run('full', 4);
  assert.ok(coders.broken > 25, 'coders ' + coders.broken);
  assert.ok(tester.broken > 5 && tester.broken < coders.broken, 'tester ' + tester.broken);
  assert.ok(full.broken < 4, 'full ' + full.broken);
  assert.ok(full.waiting < 5, 'waiting ' + full.waiting);
  assert.ok(tiny.waiting > 10, 'tiny ' + tiny.waiting);
});

test('swarm: changing the team loses no work', () => {
  const w = new Swarm({ plan: 'full', size: 10, rng: JB.math.rng(2) });
  w.step(5); w.step(5);
  const inside = () => w.agents.filter((a) => a.task).length + w.queues.coder.length + w.queues.critic.length + w.queues.tester.length + w.shipped.length;
  const before = inside();
  w.setTeam('coders', 3);
  assert.equal(inside(), before);
  assert.equal(w.agents.length, 3);
  assert.throws(() => w.setTeam('nope', 3), RangeError);
});

require('../../tests/helpers/likes')(JB, JB.pg.aiAgents, {
  mine: /restaurant|table for|\bcakes?\b|flight|paris|rome|nuts|dessert|vegetarian|should I cook|curry|chairs|surgeon|plaster|soup|recipe|painter|living room|party/i,
  paths: Object.fromEntries(Object.entries(PATHS).map(([id, [good]]) => [id, good])),
});
