/** Rules about safety, testing and cost. */
JB.module('pg.aiAgents.parts.LabRulesQuality', (JB) => {
  const { ok, bad, FILES } = JB.require('pg.aiAgents.parts.LabKit');

  return {
    team(s) {
      s.reset();
      const time = (h) => { s.meter = 'Time: ' + h + ' hours'; };
      if (s.mode === 'one') {
        [['First {a}. Two hours.', 2], ['Then {b}. Two more.', 4], ['Then {c}. Two more.', 6]].forEach(([say, h]) => { time(h); s.beat(say, { land: 'ok', at: 0 }); });
        s.beat('All good, but far too late.', { result: bad('6 hours, late') });
        return;
      }
      s.beat('The lead splits the {job} into three parts.', { moves: [[0, 1], [0, 2], [0, 3]], carry: 'job', land: 'ok' });
      time(2);
      s.beat('All three work at the same time.', { moves: [[1, 0], [2, 0], [3, 0]], carry: 'done', land: 'good' });
      s.beat('The lead puts it together.', { land: 'good', at: 0, result: ok('2 hours, on time') });
      s.done = true;
    },
    cooks(s) {
      s.reset();
      const same = s.mode === 'same';
      ['A', 'B', 'C'].forEach((k, i) => {
        if (same) s.drop(3);
        s.put(3, k, { icon: 'fa-align-left', text: k });
        s.meter = 'Parts kept: ' + (same ? 1 : i + 1) + ' of 3';
        s.beat(same ? (i ? 'The next one saves over it.' : 'The first one saves their page.') : ['Each writes only their own part.', 'Nobody touches the others.', 'All three parts are there.'][i], { move: [i, 3], carry: 'page', icon: 'fa-file-lines', land: same && i ? 'miss' : 'good' });
      });
      s.beat(same ? 'Three wrote, and only the last one is left.' : 'Joined up, with nothing lost.', { land: same ? 'bad' : 'good', at: 3, result: same ? bad('1 of 3 parts') : ok('3 of 3 parts') });
      if (!same) s.done = true;
    },
    evals(s) {
      s.reset();
      if (s.mode === 'once') {
        s.meter = 'Right: 1 of 1';
        s.beat('{one}', { move: [0, 1], carry: 'ask', land: 'good' });
        s.beat('So it goes out to everyone.', { move: [1, 2], carry: 'job', n: 10, land: 'bad' });
        s.beat('Your {users} find the problem for you.', { result: bad(s.text('{wrong}')) });
        return;
      }
      s.meter = 'Right: 12 of 20';
      s.beat('{all}', { move: [0, 1], carry: 'ask', n: 20, land: 'miss' });
      s.beat('{score}', { land: 'miss', at: 1 });
      s.beat('It is worse. Back it goes, and no one was hurt.', { move: [1, 0], carry: 'bad', land: 'ok', result: ok('Caught in time') });
      s.done = true;
    },
    room(s) {
      s.reset();
      if (s.mode === 'real') {
        s.beat('{goes}', { move: [0, 2], carry: 'act' });
        s.drop(2, 'photos');
        s.beat('{oops}', { land: 'bad', at: 2, result: bad(s.text('{gone}')) });
        return;
      }
      FILES.forEach(([k, icon]) => s.put(1, k, { icon }));
      s.beat('First, copies go into a closed room.', { move: [2, 1], carry: 'page', icon: 'fa-copy', n: 3, land: 'ok' });
      s.beat('It gets to work in there…', { move: [0, 1], carry: 'act' });
      s.drop(1, 'photos');
      s.beat('{oops2}', { land: 'miss', at: 1 });
      s.drop(1);
      s.beat('You notice, and throw the copy away. The real ones are fine.', { land: 'good', at: 2, result: ok('Nothing lost') });
      s.done = true;
    },
  };
});
