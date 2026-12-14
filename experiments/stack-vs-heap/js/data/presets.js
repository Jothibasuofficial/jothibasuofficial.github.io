/**
 * Stack vs Heap Arena: curated example programs.
 * Presets 1-9 are the original arena's examples (code kept, comments clarified);
 * 10-13 add call frames, pass-by-sharing, loops and recursion.
 * Each preset carries a short lesson shown in the inspector.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.stackVsHeap.presets', function () {
    const L = (...lines) => lines.join('\n');

    const PRESETS = [
      {
        id: 'primitives', title: 'Primitive copying', icon: 'fa-box',
        code: L('// 1. Primitive Copying', 'let a = 5;', 'let b = a;', 'a = 10;', '// a is 10, b is still 5 (copied by value)'),
        lesson: 'Primitives (numbers, strings, booleans, null, undefined, bigint, symbol) are stored directly in the variable\'s stack slot. Assigning one variable to another copies the value, so the two slots are independent afterwards.',
      },
      {
        id: 'references', title: 'Array references', icon: 'fa-link',
        code: L('// 2. Reference Copying (Arrays)', 'let x = [1, 2, 3];', 'let y = x;', 'x.push(4);', '// Both x and y see the change (copied by reference)'),
        lesson: 'Arrays and objects live on the heap. A variable only holds a reference (an address). `let y = x` copies that address, not the array, so a mutation through `x` is visible through `y`.',
      },
      {
        id: 'sharing', title: 'Object sharing', icon: 'fa-handshake',
        code: L('// 3. Object Sharing & Mutation', 'let person = { name: "Jothibasu", age: 30 };', 'let job = { person: person, title: "Dev" };', '', 'person.age = 31;', '// job.person.age also becomes 31'),
        lesson: 'A heap object can hold references to other heap objects. `job.person` and `person` point at the same block, so changing `age` once is seen through both paths.',
      },
      {
        id: 'equality', title: 'Pointer equality', icon: 'fa-scale-balanced',
        code: L('// 4. Pointer Equality vs Value', 'let obj1 = { val: 100 };', 'let obj2 = { val: 100 };', 'let obj3 = obj1;', '', 'let sameContent = obj1 === obj2; // false: different addresses', 'let sameObject = obj1 === obj3;  // true: same address'),
        lesson: 'For objects, `===` compares references, not contents. Two objects with identical fields are still two separate heap blocks, so they are not equal; two references to the same block are.',
      },
      {
        id: 'arrays', title: 'Array-object trees', icon: 'fa-sitemap',
        code: L('// 5. Array-Object Tree Mapping', 'let users = [', '  { id: 1 },', '  { id: 2 }', '];', '', 'let first = users[0];', "// 'users' references an array, which references two objects."),
        lesson: 'An array of objects is really an array of references. `users[0]` reads a reference out of the array, so `first` points at the very same object the array holds.',
      },
      {
        id: 'gc', title: 'Garbage collection', icon: 'fa-recycle',
        code: L('// 6. Garbage Collection Lifecycle', 'let buffer = { data: "temp" };', 'let ptr = buffer;', '', 'buffer = null;', "// The object survives via 'ptr'.", 'ptr = null;', '// Zero references remain. GC will reclaim memory.'),
        lesson: 'Setting a variable to `null` drops a reference; it does not delete the object. The garbage collector reclaims a block only once nothing reachable from the stack (the roots) points to it.',
      },
      {
        id: 'circular', title: 'Circular references', icon: 'fa-infinity',
        code: L('// 7. Circular References', 'let nodeA = { name: "A" };', 'let nodeB = { name: "B" };', '', 'nodeA.friend = nodeB;', 'nodeB.friend = nodeA;', '// Complex memory graph with interconnecting pointers.', '', 'nodeA = null;', 'nodeB = null;', '// The cycle is unreachable: mark-and-sweep GC still collects it.'),
        lesson: 'Objects may reference each other in a cycle. Modern JavaScript engines use tracing (mark-and-sweep) collection, so a cycle that is no longer reachable from any root is collected, even though each object is still referenced by the other.',
      },
      {
        id: 'deepNested', title: 'Deep nesting', icon: 'fa-diagram-project',
        code: L('// 8. Deep Nested Objects', 'let config = { ', '  meta: { ', '    version: 1.0, ', '    tags: ["prod"] ', '  } ', '};', '', 'let tags = config.meta.tags;', '// Visualization of deep heap nesting and leaf pointers.'),
        lesson: 'Nested literals allocate one heap block per object or array. Reading `config.meta.tags` follows two pointers and copies the final reference into `tags`, giving a direct shortcut to a leaf block.',
      },
      {
        id: 'memoryLeak', title: 'Accidental retention', icon: 'fa-droplet',
        code: L("// 9. Accidental retention (how 'leaks' happen)", 'let root = { data: { secret: "123" } };', 'let dataPtr = root.data;', '', 'root = null;', "// 'root' is gone, but the inner 'data' object is kept alive by dataPtr."),
        lesson: 'Dropping the parent makes only the parent unreachable. Any surviving reference to an inner object keeps that object alive. Forgotten references in caches, listeners and closures are how most real memory leaks happen.',
      },
      {
        id: 'frames', title: 'Call frames', icon: 'fa-layer-group',
        code: L('// 10. Call frames: pushed on call, popped on return', 'function makePoint(x, y) {', '  let label = "P";', '  let point = { x: x, y: y, label: label };', '  return point;', '}', '', 'let p = makePoint(3, 4);', "// makePoint's frame (x, y, label) is gone,", '// but the object it built survives because p references it.'),
        lesson: 'Each call pushes a stack frame holding its parameters and locals. Returning pops the frame and its primitives vanish instantly, with no GC involved. Heap objects created inside the call survive if a reference escapes.',
      },
      {
        id: 'sharingArgs', title: 'Passing objects', icon: 'fa-right-left',
        code: L('// 11. Passing objects to functions (pass by sharing)', 'function rename(user, newName) {', '  user.name = newName;       // mutates the shared object', '  user = { name: "Ghost" };  // rebinds only the local copy', '  return user;', '}', '', 'let me = { name: "Jothibasu" };', 'let result = rename(me, "Grace");', '// me.name is now "Grace", but me still points at the original object.'),
        lesson: 'JavaScript passes a copy of the reference ("pass by sharing"). Mutating through the parameter changes the caller\'s object; reassigning the parameter only changes the local copy inside the frame.',
      },
      {
        id: 'loop', title: 'Growing an array', icon: 'fa-arrows-rotate',
        code: L('// 12. Building an array in a loop', 'let squares = [];', 'for (let i = 1; i <= 4; i++) {', '  squares.push(i * i);', '}', 'let count = squares.length;'),
        lesson: 'The array stays at one heap address while it grows; only its contents change. `count` copies a number out of the array into its own stack slot. (The block-scoped loop counter `i` is not shown.)',
      },
      {
        id: 'recursion', title: 'Recursion', icon: 'fa-stairs',
        code: L('// 13. Recursion: one frame per call', 'function factorial(n) {', '  if (n <= 1) {', '    return 1;', '  }', '  let rest = factorial(n - 1);', '  return n * rest;', '}', '', 'let result = factorial(4);'),
        lesson: 'Every recursive call pushes its own frame with its own `n`, so the stack grows four frames deep and then unwinds as each call returns. Too deep a recursion exhausts the stack ("Maximum call stack size exceeded").',
      },
    ];

    const byId = (id) => PRESETS.find((p) => p.id === id) || null;
    return { list: PRESETS, byId, defaultId: 'primitives' };
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
