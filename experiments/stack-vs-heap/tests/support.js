/** Shared by the unit tests of stack-vs-heap. */
const JB = require('../../tests/helpers/jb').load('stack-vs-heap', 'js/ui/arrow-layer');

const P = JB.pg.stackVsHeap;
const { lexer, instrumenter, MemoryTracer, Timeline, narrator, layout, presets, config } = P;

const run = (src) => new MemoryTracer().run(src);
const slots = (step, frame) => Object.fromEntries(step.frames[frame || 0].slots.map((s) => [s.name, s.value.kind === 'ref' ? '#' + s.value.ref : s.value.display]));
const timeline = (src, opts) => new Timeline(opts).load(run(src));

module.exports = { P, lexer, instrumenter, MemoryTracer, Timeline, narrator, layout, presets, config, run, slots, timeline };
