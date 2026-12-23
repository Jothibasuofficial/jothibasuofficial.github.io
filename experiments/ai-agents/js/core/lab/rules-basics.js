/** Rules of the first lessons. */
JB.module('pg.aiAgents.parts.LabRulesBasics', (JB) => {
  const { ok, bad } = JB.require('pg.aiAgents.parts.LabKit');

  return {
    what(s) {
      s.reset();
      s.beat('“A table for two, please.”', { move: [0, 1], carry: 'say', land: 'ok' });
      if (s.mode === 'chat') {
        s.think('I know how that works!');
        s.beat('It explains how to book. You still have to do it.', { move: [1, 0], carry: 'say', land: 'miss', result: bad('No table yet') });
        return;
      }
      s.think('I will book it.');
      s.beat('It does not explain. It goes and does it.', { move: [1, 2], carry: 'act' });
      s.tags[2] = 'Table for 2';
      s.beat('The restaurant says yes.', { move: [2, 1], carry: 'done', land: 'good' });
      s.beat('Booked. Nothing left for you to do.', { move: [1, 0], carry: 'done', land: 'good', result: ok('Table booked') });
      s.done = true;
    },
    tools(s) {
      s.reset();
      s.beat('“Will it rain tomorrow?”', { move: [0, 1], carry: 'say' });
      if (s.mode === 'none') { s.think('Sunny, probably?'); s.beat('It cannot look outside, so it guesses.', { move: [1, 0], carry: 'say', land: 'bad', result: bad('Just a guess') }); return; }
      if (s.mode === 'calc') { s.think('This only does sums.'); s.beat('A calculator is no help with the sky.', { move: [1, 0], carry: 'say', land: 'miss', result: bad('Wrong tool') }); return; }
      s.think('I can look that up.');
      s.beat('It uses its tool.', { move: [1, 2], carry: 'act' });
      s.beat('The answer comes back.', { move: [2, 1], carry: 'done', land: 'good' });
      s.think('Rain at 3 pm.');
      s.beat('Now it knows, and so do you.', { move: [1, 0], carry: 'say', land: 'good', result: ok('Rain at 3 pm') });
      s.done = true;
    },
    loop(s, id) {
      const plan = ['think', 'act', 'look', 'think', 'act', 'look', 'finish'];
      const hints = ['Start by thinking. What is the goal?', 'You have a plan. Now ask the shop.', 'The shop answered. Look before you go on.', 'Too expensive. Think again.', 'New plan. Ask the shop again.', 'Another answer. Look at it.', 'It fits the budget. You can say “done”.'];
      if (s.step === plan.length) { s.reset(); }
      if (id !== plan[s.step]) { s.beat(id === 'finish' ? 'Not done yet. ' + hints[s.step] : hints[s.step], { wrong: true }); return; }
      const second = s.step > 2;
      if (id === 'think') { s.think(second ? 'Ask for a smaller one.' : 'Find a cake under $30.'); s.beat(second ? 'A new plan.' : 'Good. Start with a plan.', { land: 'ok', at: 1 }); }
      if (id === 'act') { s.beat('You ask the shop.', { move: [1, 2], carry: 'act' }); s.tags[2] = second ? '$25' : '$45'; s.beat('The shop makes an offer.', { move: [2, 1], carry: 'cake', icon: 'fa-cake-candles' }); }
      if (id === 'look') { s.think(second ? '$25. That fits!' : '$45. Too much.'); s.beat(second ? 'This one is right.' : 'Not good enough yet. Go round again.', { land: second ? 'good' : 'miss', at: 1 }); }
      if (id === 'finish') { s.beat('Delivered, and under budget.', { move: [1, 0], carry: 'cake', icon: 'fa-cake-candles', land: 'good', result: ok('Cake for $25') }); s.done = true; }
      s.step++;
    },
    brief(s) {
      const clear = s.mode === 'clear';
      s.reset();
      s.beat(clear ? '“Paris, this Friday, under $200.”' : '“Book me a flight.”', { move: [0, 1], carry: 'say' });
      s.think(clear ? 'Clear. I know what to look for.' : 'Where to? Rome looks nice…');
      s.beat(clear ? 'It knows exactly what fits.' : 'You did not say, so it picks.', { move: [1, 2], carry: 'act' });
      s.beat('A ticket comes back.', { move: [2, 1], carry: 'done' });
      s.beat(clear ? 'Exactly the trip you wanted.' : 'It did what you said, not what you meant.', { move: [1, 0], carry: 'done', land: clear ? 'good' : 'bad', result: clear ? ok('Paris, Friday, $180') : bad('Rome, Monday, $420') });
      if (clear) s.done = true;
    },
    desk(s, id) {
      if (id === 'read') {
        s.read++;
        s.beat('It fetches a long file.', { move: [1, 2], carry: 'act' });
        if (s.mode === 'notes') {
          s.put(1, 'notes', { icon: 'fa-note-sticky', text: '×' + s.read, note: 'notes' });
          s.beat('It keeps a short note and puts the file back.', { move: [2, 1], carry: 'done', land: 'good' });
          return;
        }
        const lost = [];
        for (let i = 0; i < 2; i++) {
          if (s.stores[1].size >= 4) { const first = s.stores[1].keys().next().value; if (first === 'rule') lost.push(first); s.drop(1, first); }
          s.put(1, 'p' + (++s.seq), { icon: 'fa-file-lines' });
        }
        s.beat(lost.length ? 'Too much paper. “No nuts” falls off the desk.' : 'Every page stays on the desk.', { move: [2, 1], carry: 'page', icon: 'fa-file-lines', n: 2, land: lost.length ? 'bad' : 'ok' });
        return;
      }
      const knows = !!s.get(1, 'rule');
      s.beat('“What is for dessert?”', { move: [0, 1], carry: 'say' });
      s.beat(knows ? 'It still sees your rule.' : 'It has no idea you said “no nuts”.', { move: [1, 0], carry: 'say', land: knows ? 'good' : 'bad', result: knows ? ok('Fruit salad') : bad('Walnut cake') });
      if (knows && s.read >= 2) s.done = true;
    },
  };
});
