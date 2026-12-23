/** Rules about freshness and names. */
JB.module('pg.caching.parts.LabRulesFreshness', (JB) => {
  const { price, victim, mark } = JB.require('pg.caching.parts.LabKit');

  return {
    clear(s, id) {
      if (id === 'change') {
        s.version++; s.tags[2] = price(s.version);
        if (s.mode === 'delete') { s.beat('The price is now ' + price(s.version) + '.', { land: 'change', at: 2 }); s.drop(1, 'x'); s.beat('The old copy goes in the bin.', { move: [2, 1], carry: 'bin', land: 'miss' }); }
        else s.beat('The price is now ' + price(s.version) + '. The {near} still says ' + s.get(1, 'x').text + '.', { land: 'change', at: 2 });
        return;
      }
      const e = s.get(1, 'x');
      if (e && e.text !== price(s.version)) {
        s.beat('Look in the {near}.', { move: [0, 1], carry: 'ask' });
        s.beat('It says ' + e.text + '. That is wrong. It is ' + price(s.version) + ' now.', { move: [1, 0], carry: 'item', land: 'bad', result: s.result(true, false) });
        return;
      }
      s.read('x', { text: price(s.version) });
      if (s.version > 1) s.done = true;
    },
    full(s, key) {
      const [name, icon] = s.item(key);
      const e = s.get(1, key);
      s.seq++;
      if (e) {
        e.used = s.seq; e.count++; mark(s);
        s.beat('Look in the {near}.', { move: [0, 1], carry: 'ask', land: 'good' });
        s.beat('There it is.', { move: [1, 0], carry: 'item', icon, land: 'good', result: s.result(true) });
        return;
      }
      s.beat('Look in the {near}.', { move: [0, 1], carry: 'ask', land: 'miss' });
      const out = victim(s);
      if (out) { s.drop(1, out.key); mark(s); s.beat('No space left. The ' + s.item(out.key)[0] + ' has to go.', { land: 'miss', at: 1 }); }
      s.put(1, key, { icon, used: s.seq, added: s.seq, count: 1 }); mark(s);
      s.beat('The ' + name + ' comes from the {far} and takes a space.', { move: [2, 1], carry: 'item', icon });
      s.beat('', { move: [1, 0], carry: 'item', icon, land: 'ok', result: s.result(false) });
      if (out) s.done = true;
    },
    swr(s, id) {
      if (id === 'wait') { s.wait(30); return; }
      const e = s.get(1, 'x');
      if (s.mode === 'swr' && e && s.old(e)) {
        s.beat('A little old, but good enough.', { move: [0, 1], carry: 'ask' });
        s.beat('Here you go, right away.', { move: [1, 0], carry: 'item', land: 'good', result: s.result(true) });
        s.beat('Meanwhile, ask the {far} for a fresh one.', { move: [1, 2], carry: 'ask' });
        s.put(1, 'x', { ttl: 10, until: s.now + 10 });
        s.beat('Fresh {item}, ready for next time.', { move: [2, 1], carry: 'item', land: 'good' });
        s.done = true;
        return;
      }
      s.read('x', { ttl: 10 });
    },
    names(s, id) {
      if (id === 'change') { s.version++; s.tags[2] = 'v' + s.version; s.beat('Version ' + s.version + ' is out.', { land: 'change', at: 2 }); return; }
      const key = s.mode === 'new' ? 'v' + s.version : 'x', e = s.get(1, key);
      if (e && e.text !== 'v' + s.version) {
        s.beat('Same name, so take the copy in the {near}.', { move: [0, 1], carry: 'ask' });
        s.beat('But that is still ' + e.text + '.', { move: [1, 0], carry: 'item', land: 'bad', result: s.result(true, false) });
        return;
      }
      if (s.version > 1) s.done = true;
      s.read(key, { text: 'v' + s.version });
      if (s.version > 1 && s.beats.length > 2) s.beats[1].say = s.text('Nothing here with the new name. Off to the {far}.');
    },
  };
});
