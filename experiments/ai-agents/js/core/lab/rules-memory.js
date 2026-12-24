/** Rules about tools, memory and plans. */
JB.module('pg.aiAgents.parts.LabRulesMemory', (JB) => {
  const { ok, bad } = JB.require('pg.aiAgents.parts.LabKit');

  const TOOLS = { story: [['headphones', 'fa-headphones'], ['lamp', 'fa-lightbulb'], ['camera', 'fa-camera']], real: [['calendar', 'fa-calendar-days'], ['mail', 'fa-envelope'], ['maps', 'fa-map-location-dot']] };

  return {
    memory(s, id) {
      if (id === 'tell') {
        s.told = true; s.put(1, 'fact', { icon: s.words.icon });
        s.beat('It hears you, and knows it for now.', { move: [0, 1], carry: 'say', land: 'good' });
        if (s.mode === 'book') { s.put(2, 'fact', { icon: s.words.icon }); s.beat('It also writes it down.', { move: [1, 2], carry: 'note', land: 'good' }); }
        return;
      }
      if (id === 'day') { s.slept = s.told; s.drop(1); s.beat('A new day. It starts with a clear head.', { land: 'miss', at: 1 }); return; }
      s.beat('“{q}”', { move: [0, 1], carry: 'say' });
      if (!s.get(1, 'fact') && s.get(2, 'fact')) {
        s.beat('It checks what it wrote down.', { move: [1, 2], carry: 'ask' });
        s.put(1, 'fact', { icon: s.words.icon });
        s.beat('“{Fact}.” Now it knows again.', { move: [2, 1], carry: 'note', land: 'good' });
      }
      const knows = !!s.get(1, 'fact');
      s.beat(knows ? '{a} that suits you.' : s.told ? 'It has forgotten all about it.' : 'You have not told it anything yet.', { move: [1, 0], carry: 'say', land: knows ? 'good' : 'bad', result: knows ? ok(s.text('{good}')) : bad(s.text('{bad}')) });
      if (knows && s.slept) s.done = true;
    },
    plug(s) {
      if (s.tools === 3) s.reset();
      const [name, icon] = ((s.view === 'story' && s.lesson.items && s.lesson.items.plug) || TOOLS[s.view])[s.tools];
      s.tools++;
      s.put(2, name, { icon });
      s.links += s.mode === 'own' ? 3 : 1;
      s.meter = 'Connections: ' + s.links;
      if (s.mode === 'own') s.beat('One new tool, three new connections: one for each.', { move: [0, 2], carry: 'link', n: 3, land: s.tools === 3 ? 'bad' : 'ok' });
      else s.beat('One new connection, and all three can use it.', { move: [1, 2], carry: 'link', land: 'good' });
      if (s.tools === 3) {
        const fine = s.links <= 6;
        s.beat(fine ? 'Six in total. Three to join, and one for each tool.' : 'Nine connections to build and look after.', { result: fine ? ok('6 connections') : bad('9 connections') });
        if (fine) s.done = true;
      }
    },
    approve(s) {
      s.reset();
      const count = (n) => { s.meter = 'Questions: ' + n; };
      const work = (say, land) => s.beat(say, { move: [1, 2], carry: 'act', land });
      count(0);
      if (s.mode === 'always') {
        [['“May I sort these?” Yes.', 1], ['“May I file this bill?” Yes.', 2], ['“May I move this one?” Yes, yes.', 3]].forEach(([say, n]) => { count(n); s.beat(say, { move: [1, 0], carry: 'ask' }); });
        count(4);
        s.beat('“May I {bin} 40?” You say yes without reading.', { move: [0, 1], carry: 'say', land: 'miss' });
        work('Your ticket was one of the 40.', 'bad');
        s.beat('Too many questions, so nobody was really checking.', { result: bad('Ticket gone') });
        return;
      }
      work('It sorts and files. Easy to undo, so no need to ask.', 'good');
      if (s.mode === 'never') {
        work('Then it {bins} 40 old {things}.', 'bad');
        s.beat('Your {ticket} was one of them.', { land: 'bad', at: 0, result: bad('Ticket gone') });
        return;
      }
      count(1);
      s.beat('“May I {bin} 40 old {things}?”', { move: [1, 0], carry: 'ask', land: 'ok' });
      s.beat('“Yes, but keep the ticket.”', { move: [0, 1], carry: 'say' });
      work('It {bins} 39 and keeps one.', 'good');
      s.beat('One question, at the right moment.', { result: ok('Tidy, ticket safe') });
      s.done = true;
    },
  };
});
