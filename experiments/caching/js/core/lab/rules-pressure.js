/** Rules about writing and crowds. */
JB.module('pg.caching.parts.LabRulesPressure', () => {
  return {
    write(s, id) {
      const waiting = () => [...(s.stores[1] ? s.stores[1].values() : [])].filter((e) => e.note);
      const tag = () => { s.tags[2] = s.saved + ' saved'; };
      if (id === 'save') {
        const key = 'n' + (++s.seq);
        if (s.stores[1] && s.stores[1].size >= 3) s.drop(1, [...s.stores[1].values()].filter((e) => !e.note).map((e) => e.key)[0] || s.stores[1].keys().next().value);
        s.put(1, key, { note: s.mode === 'later' ? 'only here' : '' });
        if (s.mode === 'later') { s.beat('Written in the {near}. That was quick.', { move: [0, 1], carry: 'item', land: 'good', result: s.result(true) }); return; }
        s.beat('Written in the {near}…', { move: [0, 1], carry: 'item' });
        s.saved++; tag();
        s.beat('…and in the {far}. Slower, but safe.', { move: [1, 2], carry: 'item', land: 'good', result: s.result(false) });
        return;
      }
      if (id === 'send') {
        const list = waiting();
        if (!list.length) { s.beat('Nothing is waiting to be sent.', { wrong: true }); return; }
        list.forEach((e) => { e.note = ''; }); s.saved += list.length; tag();
        s.beat('Now it is in the {far} too.', { move: [1, 2], carry: 'item', n: list.length, land: 'good' });
        return;
      }
      const lost = waiting().length;
      if (!s.stores[1] || !s.stores[1].size) { s.beat('The {near} is empty. Save something first.', { wrong: true }); return; }
      s.drop(1);
      if (lost) { s.beat('The {near} is gone, and the {item} with it.', { land: 'bad', at: 1 }); return; }
      s.beat('The {near} is gone, but the {far} still has the {item}.', { land: 'miss', at: 1 });
      s.done = true;
    },
    private(s, who) {
      const name = who === 'asha' ? 'Asha' : 'Ben', other = who === 'asha' ? 'Ben' : 'Asha';
      const e = s.get(1, 'x');
      if (s.mode === 'shared' && e) {
        const own = e.text === name;
        s.beat(name + ' looks in the {near}.', { move: [0, 1], carry: 'ask', land: own ? 'good' : '' });
        s.beat(own ? name + ' gets the right {item}.' : name + ' gets ' + other + '’s {item}!', { move: [1, 0], carry: 'item', land: own ? 'good' : 'bad', result: s.result(true, own) });
        return;
      }
      s.beat(name + ' asks the {far}.', { move: [0, 2], carry: 'ask' });
      if (s.mode === 'shared') { s.put(1, 'x', { text: name }); s.beat('A copy stays in the {near} for anyone.', { move: [2, 1], carry: 'item' }); s.beat('', { move: [1, 0], carry: 'item', land: 'ok', result: s.result(false) }); return; }
      s.beat(name + ' gets the right {item}. No shared copy is kept.', { move: [2, 0], carry: 'item', land: 'good', result: s.result(false) });
      s.own.add(who);
      if (s.own.size === 2) s.done = true;
    },
    crowd(s) {
      s.reset();
      const count = (n) => { s.trips = n; s.meter = 'Trips to the {far}: ' + n; };
      const renew = () => s.put(1, 'x', { ttl: 60, until: s.now + 60 });
      if (s.mode === 'early') {
        s.beat('Almost out of time. One trip renews it early.', { move: [1, 2], carry: 'ask' });
        count(1); renew();
        s.beat('A fresh copy is ready before anyone needs it.', { move: [2, 1], carry: 'item', land: 'good' });
        s.beat('100 arrive…', { move: [0, 1], carry: 'ask', n: 100, land: 'good' });
        s.beat('…and nobody waits.', { move: [1, 0], carry: 'item', n: 100, land: 'good', result: s.result(true) });
        s.done = true;
        return;
      }
      s.beat('100 arrive, and the copy has just run out.', { move: [0, 1], carry: 'ask', n: 100, land: 'miss' });
      if (s.mode === 'none') {
        count(100);
        s.beat('All 100 go to the {far} at once.', { move: [1, 2], carry: 'ask', n: 100, land: 'bad' });
        renew();
        s.beat('The {far} struggles, and everyone waits.', { move: [2, 0], carry: 'item', n: 100, land: 'bad', result: Object.assign(s.result(false, false, s.words.jam), { problem: 'far too slow' }) });
        return;
      }
      count(1);
      s.beat('One goes. The other 99 wait here.', { move: [1, 2], carry: 'ask' });
      renew();
      s.beat('One trip, one fresh copy.', { move: [2, 1], carry: 'item', land: 'good' });
      s.beat('Everyone gets theirs.', { move: [1, 0], carry: 'item', n: 100, land: 'good', result: s.result(false) });
      s.done = true;
    },
  };
});
