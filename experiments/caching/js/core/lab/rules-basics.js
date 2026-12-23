/** Rules of the first lessons. */
JB.module('pg.caching.parts.LabRulesBasics', () => {
  return {
    what(s) {
      if (s.mode === 'off') {
        s.beat('Off to the {far}.', { move: [0, 2], carry: 'ask' });
        s.beat('Back with the {item}. That took a while.', { move: [2, 0], carry: 'item', land: 'ok', result: s.result(false) });
      } else if (s.read('x') === 'hit') s.done = true;
    },
    hit(s, key) {
      const [name, icon] = s.item(key);
      s.read(key, { icon, name, meter: (x) => 'Hit rate: ' + Math.round((x.hits / x.tries) * 100) + '%' });
      if (s.tries >= 4 && s.hits / s.tries >= 0.5) s.done = true;
    },
    fresh(s, id) {
      if (id === 'wait') { s.wait(30); return; }
      if (s.read('x', { ttl: s.mode === 'short' ? 10 : 60 }) === 'expired') s.done = true;
    },
    places(s, id) {
      const names = s.lesson.nodes[s.view].map((n) => n[1]);
      if (id !== 'open') { const n = Number(id.slice(5)); s.drop(n); s.beat(names[n] + ' is now empty.', { land: 'miss', at: n }); return; }
      const times = s.view === 'story' ? ['', '1 min', '5 min', '12 min', '20 min'] : ['', '1 ms', '20 ms', '60 ms', '200 ms'];
      let at = 1;
      for (; at < 4 && !s.get(at, 'x'); at++) s.beat(names[at] + ': not here.', { move: [at - 1, at], carry: 'ask', land: 'miss' });
      s.beat(names[at] + ': found it.', { move: [at - 1, at], carry: 'ask', land: 'good' });
      s.found.add(at);
      for (let n = 1; n < at; n++) s.put(n, 'x', {});
      s.meter = 'Answered from ' + s.found.size + ' of 4 places';
      s.beat(at === 1 ? 'No trip at all.' : 'Copies stay at each stop on the way back.', { move: [at, 0], carry: 'item', land: 'good', result: s.result(at < 3, true, times[at]) });
      if (s.found.size >= 3) s.done = true;
    },
    aside(s, id) {
      const plan = ['look', 'ask', 'save', 'reply', 'look', 'reply'];
      const hints = ['Start by looking in the {near}.', 'The {near} was empty. Who has the original?', 'You have it now. Keep a copy before you go on.', 'All set. Send the answer.', 'A new request. Look in the {near} first.', 'You found it. Send the answer.'];
      if (id !== plan[s.step]) { s.beat(hints[s.step], { wrong: true }); return; }
      const second = s.step >= 4;
      if (id === 'look') s.beat(second ? 'It is in the {near} this time.' : 'Nothing in the {near}.', { move: [0, 1], carry: 'ask', land: second ? 'good' : 'miss' });
      if (id === 'ask') { s.beat('Off to the {far}.', { move: [0, 2], carry: 'ask' }); s.beat('Got the {item}.', { move: [2, 0], carry: 'item', land: 'ok' }); }
      if (id === 'save') { s.put(1, 'x', {}); s.beat('A copy goes in the {near}.', { move: [0, 1], carry: 'item', land: 'good' }); }
      if (id === 'reply') s.beat(second ? 'Done, with no trip to the {far}.' : 'Done. Now the same request comes in again.', { land: 'good', at: 0, result: s.result(second) });
      s.step++;
      if (s.step === plan.length) { s.done = true; s.step = 4; }
    },
    etag(s, id) {
      if (id === 'wait') { s.wait(30); return; }
      if (id === 'change') { s.version++; s.tags[2] = 'v' + s.version; s.beat('The {far} has a new version.', { land: 'change', at: 2 }); return; }
      const e = s.get(1, 'x');
      if (s.mode === 'ask' && e && s.old(e)) {
        const same = e.text === 'v' + s.version;
        s.beat('This copy is old. It may still be right.', { move: [0, 1], carry: 'ask', land: 'miss' });
        s.beat('Ask the {far}: has it changed?', { move: [1, 2], carry: 'ask' });
        s.put(1, 'x', { text: 'v' + s.version, ttl: 10, until: s.now + 10 });
        s.beat(same ? 'No change. The copy is good again.' : 'It changed. Here is the new one.', { move: [2, 1], carry: same ? 'note' : 'item', land: 'good' });
        s.beat('', { move: [1, 0], carry: 'item', land: 'good', result: s.result(same, true, same ? s.words.check : undefined) });
        if (same) s.done = true;
        return;
      }
      s.read('x', { ttl: 10, text: 'v' + s.version });
    },
  };
});
