/** Shared by the unit tests of js-visualize. */
const assert = require('node:assert/strict');
const JB = require('../../tests/helpers/jb').load('js-visualize');

const P = JB.pg.jsVisualize;
const run = (src, opts) => new P.Interpreter(opts).run(src);
const out = (src) => { const r = run(src); assert.equal(r.error, null, r.error && r.error.message); const last = r.steps[r.steps.length - 1]; return last.logs.map((l) => l.text); };
const types = (r) => r.steps.map((s) => s.type);

module.exports = { P, run, out, types };
