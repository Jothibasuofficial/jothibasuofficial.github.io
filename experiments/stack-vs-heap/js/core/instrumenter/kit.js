/** Shared by the parts of instrumenter.js. */
JB.module('pg.stackVsHeap.parts.InstrumenterKit', () => {
  const IDENT_RE = /^[A-Za-z_$À-￿][\w$À-￿]*$/;

  /** A closure that reads every name in its own scope, skipping TDZ / missing bindings. */
  function snapshotFn(names) {
    const reads = [...names].filter((n) => IDENT_RE.test(n) && n !== '__rt' && n !== 'console').map((n) => 'try{__s[' + JSON.stringify(n) + ']=' + n + '}catch(__e){}').join('');
    return 'function(){var __s={};' + reads + 'return __s}';
  }

  return { IDENT_RE, snapshotFn };
});
