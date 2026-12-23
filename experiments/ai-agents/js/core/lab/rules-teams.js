/** Rules about teams and trust. */
JB.module('pg.aiAgents.parts.LabRulesTeams', (JB) => {
  const { ok, bad } = JB.require('pg.aiAgents.parts.LabKit');

  return {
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
  };
});
