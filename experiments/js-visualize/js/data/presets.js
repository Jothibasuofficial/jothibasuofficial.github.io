/**
 * Example programs. Presets 1-4 are the original JS-Visualizer examples (kept
 * verbatim); 5-9 add the call stack, async/await, closures in loops, task vs
 * microtask ordering and promise error handling.
 * Every preset's expected console output is asserted in the unit tests.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.jsVisualize.presets', function () {
    const presets = [
      {
        id: 'primitives', icon: 'fa-cube',
        label: { en: 'Primitive values', ta: 'அடிப்படை மாறிகளின் ஒதுக்கீடு' },
        code: '// 1. Primitive Allocations & Reassignments\nlet player = "Jothibasu";\nlet powerLevel = 9000;\n\npowerLevel += 500;\nconsole.log(player + " power is now " + powerLevel);',
        output: ['Jothibasu power is now 9500'],
      },
      {
        id: 'loops', icon: 'fa-repeat',
        label: { en: 'Loops & iteration', ta: 'மடக்கு சுழற்சிகள் மற்றும் மாற்றங்கள்' },
        code: '// 2. Loop Mutations and Linear Traversal Flow\nconst tasks = ["🔮 Charge", "🛡️ Defend"];\n\nfor (let j = 0; j < tasks.length; j++) {\n  let currentAction = "Executing: " + tasks[j];\n  console.log(currentAction);\n}',
        output: ['Executing: 🔮 Charge', 'Executing: 🛡️ Defend'],
      },
      {
        id: 'arrays', icon: 'fa-layer-group',
        label: { en: 'Arrays in the heap', ta: 'வரிசைகளின் செயல்பாடு' },
        code: '// 3. Array Operations & Mutative Multi-layers\nconst inventory = [];\ninventory.push("🗡️ Sword");\ninventory.push("🧪 Elixir");\n\nlet currentTotal = inventory.length;\nconsole.log("Total items collected: " + currentTotal);',
        output: ['Total items collected: 2'],
      },
      {
        id: 'eventloop', icon: 'fa-arrows-spin',
        label: { en: 'Event loop interleaving', ta: 'நிகழ்வு சுழற்சியின் ஒருங்கிணைப்பு' },
        code: '// 4. Complete Interleaved Event Loop Execution\nconsole.log("Start synchronous flow");\n\nsetTimeout(() => {\n  console.log("Timeout callback macro task executing");\n}, 0);\n\nPromise.resolve("Data stream pipeline secure").then((res) => {\n  console.log("Promise micro task completed: " + res);\n});\n\nconsole.log("End synchronous flow");',
        output: ['Start synchronous flow', 'End synchronous flow', 'Promise micro task completed: Data stream pipeline secure', 'Timeout callback macro task executing'],
      },
      {
        id: 'callstack', icon: 'fa-bars-staggered',
        label: { en: 'Functions & the call stack', ta: 'செயல்பாடுகள் மற்றும் அழைப்பு அடுக்கு' },
        code: '// 5. Every call pushes a frame; every return pops one\nfunction square(n) {\n  return n * n;\n}\n\nfunction sumOfSquares(a, b) {\n  const total = square(a) + square(b);\n  return total;\n}\n\nconst result = sumOfSquares(3, 4);\nconsole.log("3² + 4² = " + result);',
        output: ['3² + 4² = 25'],
      },
      {
        id: 'asyncawait', icon: 'fa-hourglass-half',
        label: { en: 'async / await', ta: 'async / await இயக்கம்' },
        code: '// 6. await pauses the function, not the whole program\nasync function loadProfile() {\n  console.log("2. loadProfile starts");\n  const user = await Promise.resolve("Jothibasu");\n  console.log("4. resumed with " + user);\n  return user.toUpperCase();\n}\n\nconsole.log("1. script start");\nloadProfile().then((name) => console.log("5. then got " + name));\nconsole.log("3. script end: await gave control back");',
        output: ['1. script start', '2. loadProfile starts', '3. script end: await gave control back', '4. resumed with Jothibasu', '5. then got JOTHIBASU'],
      },
      {
        id: 'closures', icon: 'fa-lock',
        label: { en: 'Closures: var vs let in loops', ta: 'Closures: மடக்கில் var மற்றும் let' },
        code: '// 7. `let` gets a fresh binding per iteration; `var` shares one\nfor (var i = 0; i < 3; i++) {\n  setTimeout(() => console.log("var i = " + i), 0);\n}\n\nfor (let j = 0; j < 3; j++) {\n  setTimeout(() => console.log("let j = " + j), 0);\n}',
        output: ['var i = 3', 'var i = 3', 'var i = 3', 'let j = 0', 'let j = 1', 'let j = 2'],
      },
      {
        id: 'ordering', icon: 'fa-list-ol',
        label: { en: 'Predict the order: tasks vs microtasks', ta: 'வரிசையைக் கணியுங்கள்: tasks vs microtasks' },
        code: '// 8. Sync code, then ALL microtasks, then one task at a time\nsetTimeout(() => console.log("5. timer after 100 ms"), 100);\n\nsetTimeout(() => {\n  console.log("3. timer after 0 ms (a macrotask)");\n  Promise.resolve().then(() => console.log("4. microtask queued inside that task"));\n}, 0);\n\nqueueMicrotask(() => console.log("2. microtask: runs before any timer"));\nconsole.log("1. synchronous code runs first");',
        output: ['1. synchronous code runs first', '2. microtask: runs before any timer', '3. timer after 0 ms (a macrotask)', '4. microtask queued inside that task', '5. timer after 100 ms'],
      },
      {
        id: 'errors', icon: 'fa-triangle-exclamation',
        label: { en: 'Promise chains & errors', ta: 'Promise சங்கிலி மற்றும் பிழைகள்' },
        code: '// 9. A rejection skips .then() handlers until a .catch()\nnew Promise((resolve, reject) => {\n  console.log("executor runs synchronously");\n  reject(new Error("Network down"));\n})\n  .then(() => console.log("never printed"))\n  .catch((err) => console.log("caught: " + err.message))\n  .finally(() => console.log("cleanup always runs"));\n\nconsole.log("after the chain is set up");',
        output: ['executor runs synchronously', 'after the chain is set up', 'caught: Network down', 'cleanup always runs'],
      },
    ];
    const byId = (id) => presets.find((p) => p.id === id) || null;
    return { presets, byId };
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
