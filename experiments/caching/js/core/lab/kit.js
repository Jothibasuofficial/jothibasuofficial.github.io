/** Shared by the parts of lab.js. */
JB.module('pg.caching.parts.LabKit', () => {
  const LETTERS = ['a', 'b', 'c', 'd', 'e', 'f'];

  const price = (v) => '$' + (8 + v * 2);

  /** Which entry leaves next, or null while there is space. */
  function victim(s) {
    const all = s.stores[1] ? [...s.stores[1].values()] : [];
    if (all.length < 3) return null;
    const rank = { lru: (e) => e.used, lfu: (e) => e.count * 1e6 + e.used, fifo: (e) => e.added }[s.mode];
    return all.sort((a, b) => rank(a) - rank(b))[0];
  }

  function mark(s) { const v = victim(s); (s.stores[1] || new Map()).forEach((e) => { e.note = e === v ? 'next out' : ''; }); }

  return { LETTERS, price, victim, mark };
});
