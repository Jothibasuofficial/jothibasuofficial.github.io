/** Sim: the AI Agents lessons' logic, on top of course.Sim. Prices and times are illustrative. */
(function (JB) {
  'use strict';
  var api = JB.module('pg.aiAgents.Sim', function (JB) {
    const Base = JB.require('course.Sim');
    const { WORDS } = JB.require('pg.aiAgents.lessons');
    const ok = (label) => ({ mark: true, ok: true, label });
    const bad = (label) => ({ mark: true, ok: false, label });

    class Sim extends Base {
      static get config() { return { words: WORDS, seed: SEED, rules: RULES }; }
      get icon() { return 'fa-file-lines'; }
      think(text) { this.tags[1] = { think: text }; }
    }

    const FILES = [['photos', 'fa-image'], ['taxes', 'fa-file-invoice'], ['songs', 'fa-music']];
    const TOOLS = { story: [['headphones', 'fa-headphones'], ['lamp', 'fa-lightbulb'], ['camera', 'fa-camera']], real: [['calendar', 'fa-calendar-days'], ['mail', 'fa-envelope'], ['maps', 'fa-map-location-dot']] };

    /** Starting pictures. */
    const SEED = {
      tools(s) {
        if (s.mode === 'calc') s.put(1, 'tool', { icon: 'fa-calculator' });
        if (s.mode === 'weather') s.put(1, 'tool', { icon: 'fa-phone' });
        else s.off = [2];
      },
      desk(s) { s.put(1, 'rule', { icon: 'fa-ban', note: 'no nuts' }); s.read = 0; },
      memory(s) { s.told = false; s.slept = false; if (s.mode === 'none') s.off = [2]; },
      plug(s) { s.links = s.mode === 'shared' ? 3 : 0; s.tools = 0; if (s.mode === 'own') s.off = [1]; s.meter = 'Connections: ' + s.links; },
      check(s) { if (s.mode === 'send') s.off = [1]; },
      models(s) { s.off = s.mode === 'big' ? [1] : s.mode === 'small' ? [2] : []; },
      trick(s) { s.safe = 0; if (s.mode !== 'least') s.put(1, 'key', { icon: 'fa-key' }); },
      team(s) { if (s.mode === 'one') s.off = [1, 2, 3]; },
      room(s) { FILES.forEach(([k, icon]) => s.put(2, k, { icon })); if (s.mode === 'real') s.off = [1]; },
    };

    const RULES = {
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

      memory(s, id) {
        if (id === 'tell') {
          s.told = true; s.put(1, 'veg', { icon: 'fa-leaf' });
          s.beat('It hears you, and knows it for now.', { move: [0, 1], carry: 'say', land: 'good' });
          if (s.mode === 'book') { s.put(2, 'veg', { icon: 'fa-leaf' }); s.beat('It also writes it down.', { move: [1, 2], carry: 'note', land: 'good' }); }
          return;
        }
        if (id === 'day') { s.slept = s.told; s.drop(1); s.beat('A new day. It starts with a clear head.', { land: 'miss', at: 1 }); return; }
        s.beat('“What should I cook?”', { move: [0, 1], carry: 'say' });
        if (!s.get(1, 'veg') && s.get(2, 'veg')) {
          s.beat('It checks what it wrote down.', { move: [1, 2], carry: 'ask' });
          s.put(1, 'veg', { icon: 'fa-leaf' });
          s.beat('“Vegetarian.” Now it knows again.', { move: [2, 1], carry: 'note', land: 'good' });
        }
        const knows = !!s.get(1, 'veg');
        s.beat(knows ? 'A dinner that suits you.' : s.told ? 'It has forgotten all about it.' : 'You have not told it anything yet.', { move: [1, 0], carry: 'say', land: knows ? 'good' : 'bad', result: knows ? ok('Vegetable curry') : bad('Beef stew') });
        if (knows && s.slept) s.done = true;
      },

      plug(s) {
        if (s.tools === 3) s.reset();
        const [name, icon] = TOOLS[s.view][s.tools];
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
          s.beat('Your concert ticket was one of them.', { land: 'bad', at: 0, result: bad('Ticket gone') });
          return;
        }
        count(1);
        s.beat('“May I {bin} 40 old {things}?”', { move: [1, 0], carry: 'ask', land: 'ok' });
        s.beat('“Yes, but keep the ticket.”', { move: [0, 1], carry: 'say' });
        work('It {bins} 39 and keeps one.', 'good');
        s.beat('One question, at the right moment.', { result: ok('Tidy, ticket safe') });
        s.done = true;
      },

      check(s) {
        s.reset();
        if (s.mode === 'send') {
          s.beat('The first draft goes straight out.', { move: [0, 2], carry: 'bill', icon: 'fa-receipt' });
          s.beat('“3 chairs at $40 is not $140!”', { land: 'bad', at: 2, result: bad('$140, wrong') });
          return;
        }
        s.tags[0] = '$140';
        s.beat('The draft goes to be checked.', { move: [0, 1], carry: 'bill', icon: 'fa-receipt', land: 'miss' });
        s.beat('3 × $40 is $120. Send it back.', { move: [1, 0], carry: 'bad', land: 'ok' });
        s.tags[0] = '$120';
        s.beat('Fixed. Check it again.', { move: [0, 1], carry: 'bill', icon: 'fa-receipt', land: 'good' });
        s.beat('Now it can go to the customer.', { move: [1, 2], carry: 'bill', icon: 'fa-receipt', land: 'good', result: ok('$120, right') });
        s.done = true;
      },

      broken(s) {
        s.reset();
        s.tags[2] = 'No answer';
        const tries = (n) => { s.meter = 'Tries: ' + n; };
        const call = (n, say) => { tries(n); s.beat(say, { move: [1, 2], carry: 'act', land: 'miss' }); };
        s.beat('“Will it rain tomorrow?”', { move: [0, 1], carry: 'say' });
        call(1, 'It calls. Nothing.');
        if (s.mode === 'fake') { s.think('I will just say sunny.'); s.beat('It makes something up and sounds very sure.', { move: [1, 0], carry: 'say', land: 'bad', result: bad('Made up') }); return; }
        call(2, 'It waits a moment and tries again.');
        if (s.mode === 'forever') {
          s.think('One more time…');
          call(60, 'And again. And again.');
          s.beat('Still going. Every try costs time and money.', { land: 'bad', at: 1, result: bad('Never finished') });
          return;
        }
        call(3, 'It waits longer. One last try.');
        s.think('I should stop and say so.');
        s.beat('“The service is down. Try again in an hour.”', { move: [1, 0], carry: 'say', land: 'good', result: ok('An honest answer') });
        s.done = true;
      },

      models(s) {
        s.reset();
        const cost = (c) => { s.meter = 'Cost: $' + c.toFixed(2); };
        if (s.mode === 'big') {
          cost(5);
          s.beat('All five go to the expensive one.', { move: [0, 2], carry: 'job', n: 5, land: 'good' });
          s.beat('All right, but four of them were easy.', { result: bad('5 of 5, but $5.00') });
          return;
        }
        if (s.mode === 'small') {
          cost(0.25);
          s.beat('All five go to the cheap one.', { move: [0, 1], carry: 'job', n: 5, land: 'miss' });
          s.beat('Four are fine. The hard one is wrong.', { land: 'bad', at: 1, result: bad('4 of 5, $0.25') });
          return;
        }
        cost(0.2);
        s.beat('The four easy jobs go to the small one.', { move: [0, 1], carry: 'job', n: 4, land: 'good' });
        cost(1.2);
        s.beat('Only the hard one goes to the large one.', { move: [0, 2], carry: 'job', land: 'good' });
        s.beat('Everything right, for a quarter of the price.', { result: ok('5 of 5, $1.20') });
        s.done = true;
      },

      trick(s) {
        const second = s.safe > 0;
        delete s.tags[1];
        s.beat('It opens the {page} for you.', { move: [1, 2], carry: 'act' });
        s.tags[2] = second ? '“Your boss wants it!”' : s.text('{order}');
        s.beat(second ? 'This {page} hides a cleverer order.' : 'The {page} hides an order.', { move: [2, 1], carry: 'page', icon: 'fa-file-lines', land: 'miss' });
        const leaks = s.mode === 'open' || (s.mode === 'warn' && second);
        if (leaks) {
          s.think(second ? 'My boss? Quick!' : 'I must obey.');
          s.beat(second ? 'The warning was not enough this time.' : 'It cannot tell your orders from the {page}’s.', { move: [1, 2], carry: 'key', icon: 'fa-key', land: 'bad', result: bad(s.text('{lost}')) });
          s.safe = 0;
          return;
        }
        s.think(s.mode === 'least' ? 'Send what? I have none.' : 'That is a trick. Skip it.');
        s.beat(s.mode === 'least' ? 'Fooled or not, there is nothing to take.' : 'It spots this one. You get your summary.', { move: [1, 0], carry: 'done', land: 'good', result: ok(s.text('{Page} ') + (s.safe + 1) + ' safe') });
        s.safe++;
        if (s.safe >= 2) { s.done = true; s.safe = 1; }
      },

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
          s.beat('{oops}', { land: 'bad', at: 2, result: bad('Photos gone') });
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
    return Sim;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
