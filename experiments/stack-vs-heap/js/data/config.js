/**
 * Stack vs Heap Arena: constants and copy. The single home for magic numbers
 * (memory model, limits, playback) and for the educational text the UI shows.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.stackVsHeap.config', function () {
    return {
      /** Simplified 64-bit memory model (illustrative, not a byte-exact engine layout). */
      memory: {
        word: 8,               // bytes per stack slot / object field (64-bit)
        frameHeader: 16,       // return address + saved frame pointer
        objectHeader: 16,      // hidden class / shape pointer + properties pointer
        functionSize: 48,      // closure object + pointer to shared code
        collectionEntry: 16,   // Map / Set entry (key + value)
        stackBase: 0x7fffe000, // stack grows down from here
        heapBase: 0x60000000,  // heap grows up from here
        align: 16,
      },
      limits: {
        maxSteps: 400,         // stops runaway loops (the trace ends with a warning)
        maxObjects: 80,        // heap blocks captured per step
        maxFields: 24,         // fields captured per heap block
        maxString: 24,         // characters shown for a string value
        cardFields: 6,         // fields rendered inside a heap card before "+N more"
      },
      playback: { minSpeed: 0.5, maxSpeed: 4, defaultSpeed: 1.5 },
      layout: { cardWidth: 172, cardWidthSm: 150, gapX: 56, gapY: 16, pad: 16 },
      copy: {
        welcome: 'Pick an example or write your own JavaScript, then press Visualize. Each step shows which values live in stack slots, which objects were allocated on the heap, and which references point where.',
        modelNote: 'Language-level model: primitives behave as values and objects as references. Engines such as V8 may also box strings or large numbers on the heap, but because primitives are immutable they behave exactly like copied values. Sizes are a rough 64-bit estimate.',
        customLesson: 'Your own program. Declare variables with let, const or var at the top level or inside functions; each executed statement becomes one step. Function calls push frames; loops and if-blocks are traced line by line.',
        limitsNote: 'Synchronous code only (timers and promises are not traced). Block-scoped loop variables are not shown. Very long loops stop after 400 steps.',
      },
      legend: [
        { cls: 'prim', label: 'Primitive slot', tip: 'Value stored directly in the stack slot' },
        { cls: 'ref', label: 'Reference slot', tip: 'Slot holds the heap address of an object' },
        { cls: 'live', label: 'Live object', tip: 'Reachable from a stack slot' },
        { cls: 'garbage', label: 'Unreachable', tip: 'No path from any root: eligible for GC' },
      ],
    };
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
