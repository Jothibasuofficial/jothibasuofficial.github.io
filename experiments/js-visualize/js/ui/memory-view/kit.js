/** Shared by the parts of memory-view.js. */
JB.module('pg.jsVisualize.parts.MemoryViewKit', () => {
  const SCOPE_KEY = { local: 'scopeLocal', closure: 'scopeClosure', block: 'scopeBlock', global: 'scopeGlobal' };

  return { SCOPE_KEY };
});
