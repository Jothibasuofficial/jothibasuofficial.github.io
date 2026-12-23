/** Shared by the unit tests of the shared runtime. */
const JB = require('../helpers/jb');

function memStore(ns) {
  const mem = new Map();
  return { mem, store: new JB.core.Store(ns, { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k) }) };
}

module.exports = { JB, memStore };
