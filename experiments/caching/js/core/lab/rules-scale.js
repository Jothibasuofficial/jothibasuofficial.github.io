/** Rules about space and many servers. */
JB.module('pg.caching.parts.LabRulesScale', (JB) => {
  const { LETTERS } = JB.require('pg.caching.parts.LabKit');

  return {
    spread(s) {
      s.reset();
      let peak = 0;
      const refill = (keys) => keys.forEach((k) => s.put(1, k, { icon: s.item(k)[1], ttl: 60, until: s.now + 60 }));
      for (let t = 10; t <= 60; t += 10) {
        s.now = t;
        const gone = LETTERS.filter((k) => s.old(s.get(1, k)));
        if (!gone.length) { if (t === 50) s.beat('Everything looks fine…', { clock: true }); continue; }
        peak = Math.max(peak, gone.length);
        s.meter = 'Most trips at once: ' + peak;
        if (gone.length > 1) { s.beat('All six run out together.', { clock: true, land: 'miss', at: 1 }); s.beat('Six trips at once.', { move: [1, 2], carry: 'ask', n: gone.length, land: 'bad' }); }
        refill(gone);
        s.beat(gone.length > 1 ? 'The {far} gets through it, slowly.' : t === 10 ? 'One runs out. One trip.' : t === 60 ? 'Same work, never a rush.' : 'Then another. One trip.', { move: [2, 1], carry: 'item', icon: s.item(gone[0])[1], n: gone.length, land: 'good' });
      }
      if (peak <= 2) s.done = true;
    },
    missing(s) {
      const e = s.get(1, 'x');
      if (e) {
        s.beat('Look in the {near}. There is a note.', { move: [0, 1], carry: 'ask', land: 'good' });
        s.beat('“There is no {item}.” No trip needed.', { move: [1, 0], carry: 'note', land: 'good', result: s.result(true) });
        s.done = true;
        return;
      }
      s.beat('Nothing in the {near}.', { move: [0, 1], carry: 'ask', land: 'miss' });
      s.trips++; s.meter = 'Trips to the {far}: ' + s.trips;
      s.beat('Off to the {far}.', { move: [1, 2], carry: 'ask' });
      if (s.mode === 'remember') { s.put(1, 'x', { icon: 'fa-ban', text: 'none' }); s.beat('There is none. Leave a note in the {near}.', { move: [2, 1], carry: 'note' }); s.beat('', { move: [1, 0], carry: 'note', land: 'ok', result: s.result(false) }); return; }
      s.beat('There is none. Nothing is saved.', { move: [2, 0], carry: 'note', land: 'ok', result: s.result(false) });
    },
    servers(s) {
      s.reset();
      // Before: item i lives on i % 2. "split" re-divides by 3. The ring gives the newcomer a third of the items and leaves the rest alone.
      const goes = (i) => (s.mode === 'split' ? i % 3 : i % 3 === 2 ? 2 : i % 2);
      s.off = [];
      s.beat('A third one arrives.', { land: 'good', at: 3 });
      let moved = 0;
      for (let from = 0; from < 2; from++) for (let to = 0; to < 3; to++) {
        const items = Array.from({ length: 12 }, (_, i) => i).filter((i) => i % 2 === from && goes(i) === to && from !== to);
        if (!items.length) continue;
        items.forEach((i) => { s.drop(1 + from, 'k' + i); s.put(1 + to, 'k' + i, { icon: '', text: String(i + 1) }); });
        moved += items.length;
        s.meter = 'Moved: ' + moved + ' of 12';
        s.beat(items.length + ' move from ' + 'AB'[from] + ' to ' + 'ABC'[to] + '.', { move: [1 + from, 1 + to], carry: 'box', n: items.length });
      }
      s.beat(moved > 4 ? 'Most things moved. For a while, nobody finds them.' : 'Most things stayed where they were.', { land: moved > 4 ? 'bad' : 'good', at: 3 });
      if (moved <= 4) s.done = true;
    },
  };
});
