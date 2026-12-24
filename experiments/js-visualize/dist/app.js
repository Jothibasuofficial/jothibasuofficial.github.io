/*! Built from the parts listed in bundle.json. Edit those, then run "npm run build". */
'use strict';

/* ---- js/data/presets.js ---- */
/**
 * Example programs. Presets 1-4 are the original JS-Visualizer examples (kept
 * verbatim); 5-9 add the call stack, async/await, closures in loops, task vs
 * microtask ordering and promise error handling.
 * Every preset's expected console output is asserted in the unit tests.
 */
JB.module('pg.jsVisualize.presets', () => {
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

/* ---- js/data/i18n/en.js ---- */
/** English. */
JB.module('pg.jsVisualize.parts.I18nEn', () => {
  const en = {
    ui: {
      pitch: 'Step through real JavaScript one tick at a time: watch the call stack, memory, Web APIs, the microtask and macrotask queues and the event loop.',
      example: 'Example', language: 'Language', visualize: 'Visualize',
      modalTitle: 'How do you want to step through it?', modalDesc: 'Watch an automated walkthrough, or drive every step yourself.',
      modeAuto: 'Automated walkthrough', modeAutoSub: 'Plays each step with narration. Pause anytime.',
      modeManual: 'Manual inspection', modeManualSub: 'Step forward and back at your own pace.',
      cancel: 'Cancel',
      editorHead: 'Source code', line: 'Line', edited: 'Edited: re-run', resetCode: 'Restore the example code',
      first: 'First step', back: 'Back', next: 'Next', last: 'Last step', play: 'Play', pause: 'Pause',
      step: 'Step', speed: 'Speed', autoRun: 'Auto run', scrub: 'Timeline',
      narrationHead: 'What just happened', descInit: 'Pick an example (or write your own code) and press Visualize to trace it.',
      stackHead: 'Call stack', lifo: 'LIFO: last in, first out', stackEmpty: 'Call stack is empty',
      memoryHead: 'Memory', scopes: 'Scopes', heapHead: 'Heap', memEmpty: 'No variables yet', heapEmpty: 'No objects allocated yet',
      scopeLocal: 'Local', scopeClosure: 'Closure', scopeBlock: 'Block', scopeGlobal: 'Global', uninit: 'TDZ',
      loopHead: 'Event loop', webapis: 'Web APIs', webapisSub: 'timers run here, off the stack',
      micro: 'Microtask queue', microSub: 'promises, await, queueMicrotask', macro: 'Macrotask queue', macroSub: 'setTimeout / setInterval callbacks',
      idle: 'Idle', empty: 'Empty', clock: 'Virtual clock', tasksRun: 'tasks', microRun: 'microtasks',
      consoleHead: 'Console', consoleIdle: 'Console output will appear here',
      phase: { script: 'Synchronous script', micro: 'Running microtasks', macro: 'Running a macrotask', timer: 'Timers firing', idle: 'Event loop checking', done: 'Program complete' },
      wheel: { stack: 'Stack', micro: 'Micro', macro: 'Macro', timer: 'Timers' },
      toastTraced: 'Traced {n} steps', toastPreset: 'Loaded “{name}”', toastLang: 'Language: English', toastSpeed: 'Speed {speed}×',
      toastDone: 'Run complete', toastRestored: 'Example code restored', toastSyntax: 'Syntax error on line {line}', toastLimit: 'Stopped: step limit reached',
      syntaxError: '{name} on line {line}: {message}',
    },
    steps: {
      start: 'The script starts: the global execution context is pushed onto the call stack.',
      'start.hoisted': 'The script starts: the global execution context is pushed onto the call stack. Hoisting has already created {hoisted} before the first line runs.',
      declare: 'Declared {kind} `{name}` = {value}.',
      'declare.noinit': 'Declared {kind} `{name}`: it holds undefined until something is assigned.',
      'declare.ref': 'Declared {kind} `{name}`: the {type} itself lives in the heap; `{name}` holds a reference to it.',
      assign: 'Updated `{target}` ({op}): it now holds {value}.',
      expr: 'Evaluated `{code}` → {value}.',
      'branch.true': 'Condition `{code}` is true, so the if branch runs.',
      'branch.false.else': 'Condition `{code}` is false, so the else branch runs.',
      'branch.false.skip': 'Condition `{code}` is false, so the if branch is skipped.',
      'loop-test.true': '{loop} check #{iter}: `{code}` is true, so the loop body runs.',
      'loop-test.false': '{loop} check #{iter}: `{code}` is false, so the loop ends.',
      'loop-of': '{loop} iteration {index}: `{name}` = {value}.',
      call: 'Called `{name}` with ({args}): a new frame is pushed onto the call stack.',
      'call.task': 'The event loop runs the task: `{name}` is pushed onto the empty call stack.',
      'call.microtask': 'The microtask runs: `{name}` is pushed onto the call stack.',
      'call.async': 'Called async `{name}`: it runs synchronously until its first await and returns promise #{id}.',
      'call.new': '`new` creates an empty object and runs `{name}` as its constructor with ({args}).',
      return: '`{name}` returned {value}; its frame is popped off the call stack.',
      'return.async': 'async `{name}` finished with {value}; that resolves its promise #{id}.',
      'return.new': 'Constructor `{name}` finished, so `new` hands back the newly built object.',
      log: '`{method}` prints “{text}” to the console.',
      'timer-register': '`{fn}` hands {label} to the browser\'s timer (Web APIs) for {delay} ms and returns id {id} immediately; the script keeps running.',
      'timer-register.interval': '`{fn}` asks the browser to queue {label} every {delay} ms and returns id {id} immediately.',
      'timer-clear.found': '`{fn}({id})` cancels the timer: its callback will never run.',
      'timer-clear.missing': '`{fn}({id})`: there is no pending timer with that id, so nothing happens.',
      'timer-fire': 'Timer {id} ({delay} ms) is due at t = {now} ms: {label} moves from Web APIs into the macrotask queue.',
      'timer-fire.advanced': 'Nothing else is runnable, so the clock jumps ahead {advanced} ms. Timer {id} ({delay} ms) is due: {label} moves into the macrotask queue.',
      'micro-register': '`queueMicrotask` puts {label} straight into the microtask queue.',
      'then-register.pending': '`.{method}()` stores {label} on pending promise #{id}; it waits there until the promise settles. `.{method}()` returns a new promise #{derived}.',
      'then-register.settled': 'Promise #{id} is already {state}, so `.{method}()` queues {label} as a microtask right away. It still never runs synchronously.',
      'settle.queued': 'Promise #{id} is now {state} with {value}: {queued} waiting callback(s) move into the microtask queue.',
      'settle.none': 'Promise #{id} is now {state} with {value}. No callbacks are waiting on it yet.',
      'settle.adopting': 'resolve() was given another promise, so promise #{id} must adopt its state: that costs an extra microtask.',
      'promise-new': '`new Promise()` creates promise #{id} (pending) and runs the executor function synchronously, right now.',
      'await.pending': '`await` pauses `{name}`: its frame leaves the call stack and control returns to the caller. It resumes when promise #{id} settles.',
      'await.settled': '`await` pauses `{name}` even though promise #{id} is already {state}: the rest of the function is queued as a microtask and control returns to the caller.',
      resume: '`{name}` resumes after await with {value}: its frame is restored onto the call stack.',
      'resume.throw': '`{name}` resumes, but the awaited promise was rejected: {value} is thrown at the await.',
      'async-throw': 'async `{name}` threw {error}. Instead of crashing, its promise #{id} is rejected.',
      'pick-micro': 'The call stack is empty, so the event loop takes the next microtask: {label}.',
      'pick-macro': 'The microtask queue is empty, so the event loop takes the oldest macrotask: {label}. One task per turn, then microtasks again.',
      'script-end': 'The script has finished: the global frame is popped and the call stack is empty. The event loop takes over: all microtasks first ({micro} waiting), then macrotasks.',
      'script-end.sync': 'The script has finished: the global frame is popped and the call stack is empty. Nothing was queued.',
      done: 'All queues are empty and no timers are pending: the program is complete. {micro} microtask(s) and {macro} macrotask(s) ran.',
      uncaught: 'Uncaught {error}: the exception unwound every frame of the current task. The event loop carries on with the next one.',
      unhandled: 'Promise #{id} was rejected and nothing handled it, so the console reports “Uncaught (in promise) {error}”.',
      throw: '`throw` raises {value}: JavaScript unwinds the stack looking for a catch block.',
      catch: 'The catch block receives {value} as `{name}`.',
      'catch.anon': 'The catch block handles {value}.',
      limit: 'Stopped after {max} steps: this looks like an infinite loop (or a very long program).',
    },
    words: { fulfilled: 'fulfilled', rejected: 'rejected', pending: 'pending', adopting: 'adopting', function: 'function', array: 'array', object: 'object', promise: 'promise', error: 'error' },
  };

  return { en };
});

/* ---- js/data/i18n/ta.js ---- */
/** Tamil. */
JB.module('pg.jsVisualize.parts.I18nTa', () => {
  const ta = {
    ui: {
      pitch: 'உண்மையான JavaScript-ஐ ஒவ்வொரு படியாக இயக்கிப் பாருங்கள்: அழைப்பு அடுக்கு, நினைவகம், Web APIs, மைக்ரோடாஸ்க் / மேக்ரோடாஸ்க் வரிசைகள் மற்றும் நிகழ்வு சுழற்சி.',
      example: 'எடுத்துக்காட்டு', language: 'மொழி', visualize: 'காட்சிப்படுத்து',
      modalTitle: 'செயல்பாட்டு முறையைத் தேர்ந்தெடுக்கவும்', modalDesc: 'தானியங்கி விளக்கத்தைப் பாருங்கள், அல்லது ஒவ்வொரு படியையும் நீங்களே இயக்குங்கள்.',
      modeAuto: 'தானியங்கி விளக்க நடைப்பயணம்', modeAutoSub: 'ஒவ்வொரு படியும் விளக்கத்துடன் இயங்கும். எப்போது வேண்டுமானாலும் நிறுத்தலாம்.',
      modeManual: 'கைமுறை ஆய்வு முறை', modeManualSub: 'உங்கள் வேகத்தில் முன்னும் பின்னும் நகருங்கள்.',
      cancel: 'ரத்து செய்',
      editorHead: 'மூல நிரல்', line: 'வரி', edited: 'மாற்றப்பட்டது: மீண்டும் இயக்கவும்', resetCode: 'எடுத்துக்காட்டு நிரலை மீட்டமை',
      first: 'முதல் படி', back: 'பின்', next: 'அடுத்து', last: 'கடைசி படி', play: 'இயக்கு', pause: 'நிறுத்து',
      step: 'படி', speed: 'வேகம்', autoRun: 'தானியங்கி', scrub: 'காலவரிசை',
      narrationHead: 'இப்போது நடந்தது', descInit: 'ஒரு எடுத்துக்காட்டைத் தேர்ந்தெடுத்து (அல்லது உங்கள் நிரலை எழுதி) காட்சிப்படுத்து பொத்தானை அழுத்தவும்.',
      stackHead: 'அழைப்பு அடுக்கு', lifo: 'LIFO: கடைசியாக வந்தது முதலில் வெளியேறும்', stackEmpty: 'அழைப்பு அடுக்கு காலியாக உள்ளது',
      memoryHead: 'நினைவகம்', scopes: 'வரம்புகள்', heapHead: 'ஹீப்', memEmpty: 'இன்னும் மாறிகள் இல்லை', heapEmpty: 'ஹீப்பில் இன்னும் பொருள்கள் இல்லை',
      scopeLocal: 'உள்ளூர்', scopeClosure: 'Closure', scopeBlock: 'Block', scopeGlobal: 'உலகளாவிய', uninit: 'TDZ',
      loopHead: 'நிகழ்வு சுழற்சி', webapis: 'Web APIs', webapisSub: 'டைமர்கள் அடுக்கிற்கு வெளியே இங்கு இயங்கும்',
      micro: 'மைக்ரோடாஸ்க் வரிசை', microSub: 'promises, await, queueMicrotask', macro: 'மேக்ரோடாஸ்க் வரிசை', macroSub: 'setTimeout / setInterval கால்பேக்குகள்',
      idle: 'காத்திருக்கிறது', empty: 'காலி', clock: 'மெய்நிகர் கடிகாரம்', tasksRun: 'tasks', microRun: 'microtasks',
      consoleHead: 'வெளியீட்டுத் திரை', consoleIdle: 'console வெளியீடு இங்கே தோன்றும்',
      phase: { script: 'ஒத்திசைவு நிரல்', micro: 'மைக்ரோடாஸ்க்குகள் இயங்குகின்றன', macro: 'ஒரு மேக்ரோடாஸ்க் இயங்குகிறது', timer: 'டைமர்கள் முடிகின்றன', idle: 'நிகழ்வு சுழற்சி சரிபார்க்கிறது', done: 'நிரல் முடிந்தது' },
      wheel: { stack: 'Stack', micro: 'Micro', macro: 'Macro', timer: 'Timers' },
      toastTraced: '{n} படிகள் கண்டறியப்பட்டன', toastPreset: '“{name}” ஏற்றப்பட்டது', toastLang: 'மொழி: தமிழ்', toastSpeed: 'வேகம் {speed}×',
      toastDone: 'இயக்கம் முடிந்தது', toastRestored: 'எடுத்துக்காட்டு நிரல் மீட்டமைக்கப்பட்டது', toastSyntax: 'வரி {line}-இல் தொடரியல் பிழை', toastLimit: 'நிறுத்தப்பட்டது: படி வரம்பு எட்டப்பட்டது',
      syntaxError: 'வரி {line}-இல் {name}: {message}',
    },
    steps: {
      start: 'நிரல் தொடங்குகிறது: உலகளாவிய (global) செயல்பாட்டுச் சூழல் அழைப்பு அடுக்கில் சேர்க்கப்படுகிறது.',
      'start.hoisted': 'நிரல் தொடங்குகிறது: உலகளாவிய செயல்பாட்டுச் சூழல் அழைப்பு அடுக்கில் சேர்க்கப்படுகிறது. முதல் வரி இயங்கும் முன்பே hoisting மூலம் {hoisted} உருவாக்கப்பட்டுவிட்டன.',
      declare: '{kind} மாறி `{name}` உருவாக்கப்பட்டது = {value}.',
      'declare.noinit': '{kind} மாறி `{name}` உருவாக்கப்பட்டது: மதிப்பு ஒதுக்கப்படும் வரை அது undefined.',
      'declare.ref': '{kind} மாறி `{name}` உருவாக்கப்பட்டது: {type} ஹீப் நினைவகத்தில் உள்ளது; `{name}` அதற்கான குறிப்பை (reference) மட்டும் வைத்திருக்கிறது.',
      assign: '`{target}` புதுப்பிக்கப்பட்டது ({op}): இப்போது மதிப்பு {value}.',
      expr: '`{code}` மதிப்பிடப்பட்டது → {value}.',
      'branch.true': 'நிபந்தனை `{code}` உண்மை (true), எனவே if பகுதி இயங்குகிறது.',
      'branch.false.else': 'நிபந்தனை `{code}` பொய் (false), எனவே else பகுதி இயங்குகிறது.',
      'branch.false.skip': 'நிபந்தனை `{code}` பொய் (false), எனவே if பகுதி தவிர்க்கப்படுகிறது.',
      'loop-test.true': '{loop} சரிபார்ப்பு #{iter}: `{code}` உண்மை, எனவே மடக்கின் உடல் இயங்குகிறது.',
      'loop-test.false': '{loop} சரிபார்ப்பு #{iter}: `{code}` பொய், எனவே மடக்கு முடிகிறது.',
      'loop-of': '{loop} சுழற்சி {index}: `{name}` = {value}.',
      call: '`{name}` ({args}) உடன் அழைக்கப்பட்டது: அழைப்பு அடுக்கில் புதிய frame சேர்க்கப்படுகிறது.',
      'call.task': 'நிகழ்வு சுழற்சி task-ஐ இயக்குகிறது: `{name}` காலியான அழைப்பு அடுக்கில் சேர்க்கப்படுகிறது.',
      'call.microtask': 'மைக்ரோடாஸ்க் இயங்குகிறது: `{name}` அழைப்பு அடுக்கில் சேர்க்கப்படுகிறது.',
      'call.async': 'async `{name}` அழைக்கப்பட்டது: முதல் await வரை ஒத்திசைவாக இயங்கி promise #{id}-ஐத் திருப்பித் தருகிறது.',
      'call.new': '`new` ஒரு புதிய வெற்றுப் பொருளை உருவாக்கி `{name}`-ஐ constructor ஆக ({args}) உடன் இயக்குகிறது.',
      return: '`{name}` {value}-ஐத் திருப்பித் தந்தது; அதன் frame அழைப்பு அடுக்கிலிருந்து நீக்கப்படுகிறது.',
      'return.async': 'async `{name}` {value} உடன் முடிந்தது; அதன் promise #{id} நிறைவேறுகிறது.',
      'return.new': 'Constructor `{name}` முடிந்தது, எனவே `new` புதிய பொருளைத் திருப்பித் தருகிறது.',
      log: '`{method}` “{text}” என்பதை வெளியீட்டுத் திரையில் அச்சிடுகிறது.',
      'timer-register': '`{fn}` {label}-ஐ {delay} ms-க்கு உலாவியின் டைமரிடம் (Web APIs) ஒப்படைத்து id {id}-ஐ உடனே தருகிறது; நிரல் தொடர்ந்து இயங்குகிறது.',
      'timer-register.interval': '`{fn}` ஒவ்வொரு {delay} ms-க்கும் {label}-ஐ வரிசையில் சேர்க்க உலாவியிடம் கேட்டு id {id}-ஐ உடனே தருகிறது.',
      'timer-clear.found': '`{fn}({id})` டைமரை ரத்து செய்கிறது: அதன் கால்பேக் ஒருபோதும் இயங்காது.',
      'timer-clear.missing': '`{fn}({id})`: அந்த id-உடன் காத்திருக்கும் டைமர் இல்லை, எனவே எதுவும் நடக்கவில்லை.',
      'timer-fire': 'டைமர் {id} ({delay} ms) t = {now} ms-இல் முடிந்தது: {label} Web APIs-இலிருந்து மேக்ரோடாஸ்க் வரிசைக்கு நகர்கிறது.',
      'timer-fire.advanced': 'இயக்க வேறு எதுவும் இல்லை, எனவே கடிகாரம் {advanced} ms முன்னோக்கித் தாவுகிறது. டைமர் {id} ({delay} ms) முடிந்தது: {label} மேக்ரோடாஸ்க் வரிசைக்கு நகர்கிறது.',
      'micro-register': '`queueMicrotask` {label}-ஐ நேரடியாக மைக்ரோடாஸ்க் வரிசையில் சேர்க்கிறது.',
      'then-register.pending': '`.{method}()` {label}-ஐ நிலுவையில் உள்ள promise #{id}-இல் சேமிக்கிறது; promise முடியும் வரை அது காத்திருக்கும். `.{method}()` புதிய promise #{derived}-ஐத் தருகிறது.',
      'then-register.settled': 'Promise #{id} ஏற்கனவே {state}, எனவே `.{method}()` {label}-ஐ உடனே மைக்ரோடாஸ்க்காக வரிசையில் சேர்க்கிறது. ஆனாலும் அது ஒத்திசைவாக இயங்காது.',
      'settle.queued': 'Promise #{id} இப்போது {state}, மதிப்பு {value}: காத்திருந்த {queued} கால்பேக்(குகள்) மைக்ரோடாஸ்க் வரிசைக்கு நகர்கின்றன.',
      'settle.none': 'Promise #{id} இப்போது {state}, மதிப்பு {value}. இன்னும் எந்தக் கால்பேக்கும் காத்திருக்கவில்லை.',
      'settle.adopting': 'resolve()-க்கு மற்றொரு promise கொடுக்கப்பட்டது, எனவே promise #{id} அதன் நிலையை ஏற்க வேண்டும்: இதற்கு ஒரு கூடுதல் மைக்ரோடாஸ்க் தேவை.',
      'promise-new': '`new Promise()` promise #{id}-ஐ (நிலுவையில்) உருவாக்கி executor செயல்பாட்டை இப்போதே ஒத்திசைவாக இயக்குகிறது.',
      'await.pending': '`await` `{name}`-ஐ இடைநிறுத்துகிறது: அதன் frame அழைப்பு அடுக்கிலிருந்து விலகி, கட்டுப்பாடு அழைத்தவரிடம் திரும்புகிறது. promise #{id} முடிந்ததும் அது தொடரும்.',
      'await.settled': 'promise #{id} ஏற்கனவே {state} ஆக இருந்தாலும் `await` `{name}`-ஐ இடைநிறுத்துகிறது: மீதமுள்ள பகுதி மைக்ரோடாஸ்க்காக வரிசையில் சேர்கிறது.',
      resume: '`{name}` await-க்குப் பிறகு {value} உடன் தொடர்கிறது: அதன் frame மீண்டும் அழைப்பு அடுக்கில் சேர்க்கப்படுகிறது.',
      'resume.throw': '`{name}` தொடர்கிறது, ஆனால் காத்திருந்த promise நிராகரிக்கப்பட்டது: {value} await இடத்தில் வீசப்படுகிறது.',
      'async-throw': 'async `{name}` {error}-ஐ வீசியது. நிரல் நின்றுவிடாமல் அதன் promise #{id} நிராகரிக்கப்படுகிறது.',
      'pick-micro': 'அழைப்பு அடுக்கு காலியாக உள்ளது, எனவே நிகழ்வு சுழற்சி அடுத்த மைக்ரோடாஸ்க்கை எடுக்கிறது: {label}.',
      'pick-macro': 'மைக்ரோடாஸ்க் வரிசை காலி, எனவே நிகழ்வு சுழற்சி பழைய மேக்ரோடாஸ்க்கை எடுக்கிறது: {label}. ஒரு சுற்றுக்கு ஒரு task, பிறகு மீண்டும் மைக்ரோடாஸ்க்குகள்.',
      'script-end': 'முக்கிய நிரல் முடிந்தது: global frame நீக்கப்பட்டு அழைப்பு அடுக்கு காலியானது. இனி நிகழ்வு சுழற்சி: முதலில் அனைத்து மைக்ரோடாஸ்க்குகளும் ({micro} காத்திருக்கின்றன), பிறகு மேக்ரோடாஸ்க்குகள்.',
      'script-end.sync': 'முக்கிய நிரல் முடிந்தது: global frame நீக்கப்பட்டு அழைப்பு அடுக்கு காலியானது. வரிசையில் எதுவும் இல்லை.',
      done: 'அனைத்து வரிசைகளும் காலி, டைமர்களும் இல்லை: நிரல் முடிந்தது. {micro} மைக்ரோடாஸ்க்(குகள்) மற்றும் {macro} மேக்ரோடாஸ்க்(குகள்) இயங்கின.',
      uncaught: 'கையாளப்படாத பிழை {error}: தற்போதைய task-இன் அனைத்து frame-களும் நீக்கப்பட்டன. நிகழ்வு சுழற்சி அடுத்த task-உடன் தொடர்கிறது.',
      unhandled: 'Promise #{id} நிராகரிக்கப்பட்டது, அதை யாரும் கையாளவில்லை: console “Uncaught (in promise) {error}” எனக் காட்டுகிறது.',
      throw: '`throw` {value}-ஐ வீசுகிறது: catch பகுதியைத் தேடி JavaScript அடுக்கைப் பின்னோக்கி அவிழ்க்கிறது.',
      catch: 'catch பகுதி {value}-ஐ `{name}` ஆகப் பெறுகிறது.',
      'catch.anon': 'catch பகுதி {value}-ஐக் கையாள்கிறது.',
      limit: '{max} படிகளுக்குப் பிறகு நிறுத்தப்பட்டது: இது முடிவில்லா மடக்காக (அல்லது மிக நீண்ட நிரலாக) இருக்கலாம்.',
    },
    words: { fulfilled: 'நிறைவேறியது (fulfilled)', rejected: 'நிராகரிக்கப்பட்டது (rejected)', pending: 'நிலுவையில் (pending)', adopting: 'நிலையை ஏற்கிறது', function: 'செயல்பாடு', array: 'வரிசை (array)', object: 'பொருள் (object)', promise: 'promise', error: 'பிழை' },
  };

  return { ta };
});

/* ---- js/data/i18n.js ---- */
/**
 * Copy: UI labels and step narration in English and Tamil (the two languages
 * the original visualizer offered). Narration templates use {placeholders}
 * filled by core/narrator.js; code identifiers stay in English on purpose.
 */
JB.module('pg.jsVisualize.i18n', (JB) => {
  const { en } = JB.require('pg.jsVisualize.parts.I18nEn');
  const { ta } = JB.require('pg.jsVisualize.parts.I18nTa');

  return { en, ta, langs: ['en', 'ta'] };
});

/* ---- js/core/lexer/kit.js ---- */
/** Shared by the parts of lexer.js. */
JB.module('pg.jsVisualize.parts.LexerKit', () => {
  const KEYWORDS = new Set([
    'var', 'let', 'const', 'function', 'return', 'if', 'else', 'for', 'while', 'do', 'break', 'continue',
    'new', 'typeof', 'instanceof', 'in', 'of', 'delete', 'void', 'true', 'false', 'null', 'this', 'throw',
    'try', 'catch', 'finally', 'async', 'await', 'switch', 'case', 'default', 'class', 'extends', 'super',
    'import', 'export', 'yield', 'with', 'debugger',
  ]);

  /** A JavaScript-level error (SyntaxError while parsing) carrying its source position. */
  class JSError extends Error {
    constructor(name, message, line, col) { super(message); this.name = name; this.line = line || 0; this.col = col || 0; }
  }

  return { KEYWORDS, JSError };
});

/* ---- js/core/lexer/strings.js ---- */
/** Strings and templates. */
JB.module('pg.jsVisualize.parts.LexerStrings', (JB) => {
  const { JSError } = JB.require('pg.jsVisualize.parts.LexerKit');

  const ESCAPES = { n: '\n', t: '\t', r: '\r', b: '\b', f: '\f', v: '\v', 0: '\0' };

  class LexerStrings {
    fail(msg) { throw new JSError('SyntaxError', msg, this.line, this.i - this.lineStart + 1); }

    push(type, value, start, startLine, extra) {
      const t = Object.assign({ type, value, start: start + this.o.offset, end: this.i + this.o.offset, line: startLine, col: start - this.lineStart + 1, nl: this.nl }, extra);
      this.toks.push(t); this.nl = false; return t;
    }

    readEscape(quote) {
      const c = this.src[this.i + 1];
      if (c === undefined) this.fail('Unterminated string');
      if (c === '\n') { this.i += 2; this.line++; this.lineStart = this.i; return ''; }
      if (c === 'u') {
        if (this.src[this.i + 2] === '{') { const e = this.src.indexOf('}', this.i); const cp = parseInt(this.src.slice(this.i + 3, e), 16); this.i = e + 1; return String.fromCodePoint(cp); }
        const cp = parseInt(this.src.slice(this.i + 2, this.i + 6), 16); this.i += 6; return String.fromCharCode(cp);
      }
      if (c === 'x') { const cp = parseInt(this.src.slice(this.i + 2, this.i + 4), 16); this.i += 4; return String.fromCharCode(cp); }
      this.i += 2;
      return ESCAPES[c] !== undefined && !(c === '0' && /\d/.test(this.src[this.i] || '')) ? ESCAPES[c] : c === quote ? quote : c;
    }

    readString(q) {
      const start = this.i, startLine = this.line;
      this.i++;
      let out = '';
      while (this.i < this.src.length && this.src[this.i] !== q) {
        if (this.src[this.i] === '\\') { out += this.readEscape(q); continue; }
        if (this.src[this.i] === '\n') this.fail('Unterminated string literal');
        out += this.src[this.i++];
      }
      if (this.src[this.i] !== q) this.fail('Unterminated string literal');
      this.i++;
      return this.push('string', out, start, startLine);
    }

    /** Skip over a nested quoted region inside a template expression. */
    skipQuoted(q) {
      this.i++;
      while (this.i < this.src.length && this.src[this.i] !== q) {
        if (this.src[this.i] === '\\') this.i++;
        else if (q === '`' && this.src[this.i] === '$' && this.src[this.i + 1] === '{') { this.i += 2; this.skipBraces(); continue; }
        if (this.src[this.i] === '\n') { this.line++; this.lineStart = this.i + 1; }
        this.i++;
      }
      this.i++;
    }

    skipBraces() {
      let depth = 1;
      while (this.i < this.src.length && depth > 0) {
        const c = this.src[this.i];
        if (c === '"' || c === "'" || c === '`') { this.skipQuoted(c); continue; }
        if (c === '{') depth++;
        else if (c === '}') { depth--; if (!depth) break; }
        else if (c === '\n') { this.line++; this.lineStart = this.i + 1; }
        this.i++;
      }
      if (this.src[this.i] !== '}') this.fail('Unterminated template expression');
    }

    readTemplate() {
      const start = this.i, startLine = this.line;
      this.i++;
      const quasis = [], exprs = [];
      let cur = '';
      while (this.i < this.src.length && this.src[this.i] !== '`') {
        if (this.src[this.i] === '\\') { cur += this.readEscape('`'); continue; }
        if (this.src[this.i] === '$' && this.src[this.i + 1] === '{') {
          quasis.push(cur); cur = '';
          this.i += 2;
          const eStart = this.i, eLine = this.line;
          this.skipBraces();
          exprs.push({ src: this.src.slice(eStart, this.i), line: eLine, offset: eStart + this.o.offset });
          this.i++;
          continue;
        }
        if (this.src[this.i] === '\n') { this.line++; this.lineStart = this.i + 1; }
        cur += this.src[this.i++];
      }
      if (this.src[this.i] !== '`') this.fail('Unterminated template literal');
      this.i++;
      quasis.push(cur);
      return this.push('template', { quasis, exprs }, start, startLine);
    }
  }

  return LexerStrings;
});

/* ---- js/core/lexer/scan.js ---- */
/** One token at a time. */
JB.module('pg.jsVisualize.parts.LexerScan', (JB) => {
  const { KEYWORDS } = JB.require('pg.jsVisualize.parts.LexerKit');
  const LexerStrings = JB.require('pg.jsVisualize.parts.LexerStrings');

  const PUNCS = [
    '>>>=', '...', '===', '!==', '**=', '<<=', '>>=', '>>>', '&&=', '||=', '??=',
    '=>', '==', '!=', '<=', '>=', '&&', '||', '??', '?.', '++', '--', '+=', '-=', '*=', '/=', '%=', '**', '<<', '>>', '&=', '|=', '^=',
    '{', '}', '(', ')', '[', ']', ';', ',', '<', '>', '+', '-', '*', '/', '%', '=', '!', '?', ':', '.', '&', '|', '^', '~',
  ];
  const ID_START = /[A-Za-z_$\u00C0-\uFFFF]/;
  const ID_PART = /[\w$\u00C0-\uFFFF]/;
  const NUM = /^(?:0[xX][0-9a-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+|(?:\d[\d_]*\.?[\d_]*|\.\d[\d_]*)(?:[eE][+-]?\d+)?)/;

  class LexerScan extends LexerStrings {
    /** Read the token that starts with `c`. */
          scan(c) {
            if (c === '/' && this.src[this.i + 1] === '/') {
              const start = this.i; const e = this.src.indexOf('\n', this.i); this.i = e < 0 ? this.src.length : e;
              if (this.o.comments) { const keepNl = this.nl; this.push('comment', this.src.slice(start, this.i), start, this.line); this.nl = keepNl; }
              return;
            }
            if (c === '/' && this.src[this.i + 1] === '*') {
              const start = this.i, startLine = this.line; const e = this.src.indexOf('*/', this.i + 2);
              if (e < 0) this.fail('Unterminated comment');
              for (let k = this.i; k < e; k++) if (this.src[k] === '\n') { this.line++; this.lineStart = k + 1; this.nl = true; }
              this.i = e + 2;
              if (this.o.comments) { const keepNl = this.nl; this.push('comment', this.src.slice(start, this.i), start, startLine); this.nl = keepNl; }
              return;
            }
            if (c === '"' || c === "'") { this.readString(c); return; }
            if (c === '`') { this.readTemplate(); return; }
            if (/\d/.test(c) || (c === '.' && /\d/.test(this.src[this.i + 1] || ''))) {
              const m = NUM.exec(this.src.slice(this.i));
              const start = this.i; this.i += m[0].length;
              if (this.src[this.i] === 'n') this.fail('BigInt literals are not supported in this visualizer');
              if (ID_START.test(this.src[this.i] || '')) this.fail('Invalid or unexpected token');
              const raw = m[0].replace(/_/g, '');
              this.push('num', /^0[oO]/.test(raw) ? parseInt(raw.slice(2), 8) : Number(raw), start, this.line, { raw: m[0] });
              return;
            }
            if (ID_START.test(c)) {
              const start = this.i;
              while (this.i < this.src.length && ID_PART.test(this.src[this.i])) this.i++;
              const word = this.src.slice(start, this.i);
              this.push(KEYWORDS.has(word) ? 'keyword' : 'name', word, start, this.line);
              return;
            }
            const p = PUNCS.find((s) => this.src.startsWith(s, this.i));
            if (p) {
              const start = this.i;
              // `a?.5:1` is a conditional, not optional chaining
              if (p === '?.' && /\d/.test(this.src[this.i + 2] || '')) { this.i += 1; this.push('punc', '?', start, this.line); return; }
              this.i += p.length;
              this.push('punc', p, start, this.line);
              return;
            }
            this.fail('Invalid or unexpected token \'' + c + '\'');
          }
  }

  return LexerScan;
});

/* ---- js/core/lexer.js ---- */
/**
 * Lexer: turns JavaScript source into tokens with line/column positions.
 *
 * Shared by the parser (strict mode: throws a JSError('SyntaxError') with a
 * line number) and the editor's syntax highlighter (tolerant mode: never throws,
 * keeps comments and emits `error` tokens for anything it cannot read).
 * Pure and DOM-free.
 */
JB.module('pg.jsVisualize.lexer', (JB) => {
  const { JSError, KEYWORDS } = JB.require('pg.jsVisualize.parts.LexerKit');
  const LexerScan = JB.require('pg.jsVisualize.parts.LexerScan');

  /** Words that are keywords only in some positions: the parser treats them as names elsewhere. */
  const CONTEXTUAL = new Set(['of', 'async', 'let']);

  /**
   * @param {string} src
   * @param {{ tolerant?: boolean, comments?: boolean, line?: number, offset?: number }} [opts]
   *   line/offset shift positions (used for expressions inside template literals)
   */
  function tokenize(src, opts) { return new Lexer(src, opts).run(); }

  /** One pass over a source text. */
  class Lexer extends LexerScan {
    constructor(src, opts) { super(); this.src = src; this.opts = opts; }

    run() {
      this.o = Object.assign({ tolerant: false, comments: false, line: 1, offset: 0 }, this.opts);
      this.toks = [];
      this.i = 0;
      this.line = this.o.line;
      this.lineStart = 0;
      this.nl = false;

      while (this.i < this.src.length) {
        const c = this.src[this.i];
        if (c === '\n') { this.i++; this.line++; this.lineStart = this.i; this.nl = true; continue; }
        if (c === ' ' || c === '\t' || c === '\r' || c === '\f' || c === '\v' || c === '\u00a0' || c === '\ufeff') { this.i++; continue; }
        const saved = { i: this.i, line: this.line, lineStart: this.lineStart };
        try {
          this.scan(c);
        } catch (err) {
          if (!this.o.tolerant || !(err instanceof JSError)) throw err;
          // Tolerant mode: swallow the rest of the line as an error token and keep going
          this.i = saved.i; this.line = saved.line; this.lineStart = saved.lineStart;
          const start = this.i; const e = this.src.indexOf('\n', this.i);
          this.i = e < 0 ? this.src.length : e;
          if (this.i === start) this.i++;
          this.push('error', this.src.slice(start, this.i), start, this.line);
        }
      }
      if (!this.o.tolerant) this.push('eof', null, this.i, this.line);
      return this.toks;
    }
  }

  return { tokenize, JSError, KEYWORDS, CONTEXTUAL };
});

/* ---- js/core/parser/kit.js ---- */
/** Shared by the parts of parser.js. */
JB.module('pg.jsVisualize.parts.ParserKit', () => {
  const UNSUPPORTED = {
    switch: '`switch` is not supported in this visualizer yet: use if / else',
    class: 'Classes are not supported in this visualizer yet: use functions and objects',
    import: 'Modules (import/export) are not supported in this visualizer',
    export: 'Modules (import/export) are not supported in this visualizer',
    yield: 'Generators are not supported in this visualizer',
    with: '`with` is not allowed in strict mode code',
    super: '`super` is not supported in this visualizer',
    debugger: 'Use the step controls instead of `debugger`',
  };

  return { UNSUPPORTED };
});

/* ---- js/core/parser/cursor.js ---- */
/** Moving over the tokens. */
JB.module('pg.jsVisualize.parts.ParserCursor', (JB) => {
  const { tokenize, JSError } = JB.require('pg.jsVisualize.lexer');
  const { UNSUPPORTED } = JB.require('pg.jsVisualize.parts.ParserKit');

  class ParserCursor {
    constructor(src, opts) {
      this.src = src;
      const o = opts || {};
      this.toks = tokenize(src, { line: o.line || 1, offset: o.offset || 0 });
      this.i = 0;
      this.ctx = [{ fn: false, async: false }];
    }

    /* ---------- token helpers ---------- */
    get tok() { return this.toks[this.i]; }
    peek(n) { return this.toks[Math.min(this.i + (n || 0), this.toks.length - 1)]; }
    get prev() { return this.toks[this.i - 1] || this.toks[0]; }
    next() { const t = this.toks[this.i]; if (t.type !== 'eof') this.i++; return t; }
    isP(v, t) { t = t || this.tok; return t.type === 'punc' && t.value === v; }
    isK(v, t) { t = t || this.tok; return t.type === 'keyword' && t.value === v; }
    isName(t) { t = t || this.tok; return t.type === 'name' || (t.type === 'keyword' && (t.value === 'of' || t.value === 'async' || t.value === 'let')); }
    eatP(v) { if (this.isP(v)) { this.next(); return true; } return false; }
    fail(msg, t) { t = t || this.tok; throw new JSError('SyntaxError', msg, t.line, t.col); }
    unexpected(t) {
      t = t || this.tok;
      if (t.type === 'eof') this.fail('Unexpected end of input');
      if (t.type === 'keyword' && UNSUPPORTED[t.value]) this.fail(UNSUPPORTED[t.value], t);
      if (t.type === 'punc' && t.value === '/') this.fail('Regular expressions are not supported in this visualizer', t);
      this.fail('Unexpected token \'' + (t.type === 'string' ? JSON.stringify(t.value) : t.type === 'template' ? '`' : t.value) + '\'', t);
    }
    expectP(v) { if (!this.isP(v)) this.unexpected(); return this.next(); }
    ident() {
      const t = this.tok;
      if (!this.isName(t)) {
        if (this.isP('[') || this.isP('{')) this.fail('Destructuring is not supported in this visualizer yet');
        this.unexpected();
      }
      this.next();
      return t.value;
    }
    /** Automatic semicolon insertion: `;`, `}`, end of input or a line break end a statement. */
    semicolon() {
      if (this.eatP(';')) return;
      if (this.isP('}') || this.tok.type === 'eof' || this.tok.nl) return;
      this.unexpected();
    }
    node(type, startTok, props) {
      const end = this.prev;
      return Object.assign({ type, line: startTok.line, endLine: Math.max(startTok.line, end.line), start: startTok.start, end: Math.max(end.end, startTok.end) }, props);
    }
    get fnCtx() { return this.ctx[this.ctx.length - 1]; }
  }

  return ParserCursor;
});

/* ---- js/core/parser/literals.js ---- */
/** Array and object literals, arguments. */
JB.module('pg.jsVisualize.parts.ParserLiterals', (JB) => {
  const ParserCursor = JB.require('pg.jsVisualize.parts.ParserCursor');

  class ParserLiterals extends ParserCursor {
    args() {
      this.expectP('(');
      const list = [];
      while (!this.isP(')')) {
        const at = this.tok;
        if (this.eatP('...')) list.push(this.node('Spread', at, { arg: this.assign() }));
        else list.push(this.assign());
        if (!this.isP(')')) this.expectP(',');
      }
      this.expectP(')');
      return list;
    }

    propName() {
      const t = this.tok;
      if (t.type === 'name' || t.type === 'keyword') { this.next(); return t.value; }
      this.unexpected();
    }

    arrayLit() {
      const t = this.next();
      const elements = [];
      while (!this.isP(']')) {
        if (this.isP(',')) { this.next(); elements.push(null); continue; }
        const at = this.tok;
        if (this.eatP('...')) elements.push(this.node('Spread', at, { arg: this.assign() }));
        else elements.push(this.assign());
        if (!this.isP(']')) this.expectP(',');
      }
      this.next();
      return this.node('Array', t, { elements });
    }

    objectLit() {
      const t = this.next();
      const props = [];
      while (!this.isP('}')) {
        const pt = this.tok;
        if (this.eatP('...')) { props.push({ kind: 'spread', value: this.assign() }); }
        else {
          let isAsync = false;
          if (this.isK('async') && !this.isP(':', this.peek(1)) && !this.isP('(', this.peek(1)) && !this.isP(',', this.peek(1)) && !this.isP('}', this.peek(1))) { this.next(); isAsync = true; }
          if ((pt.value === 'get' || pt.value === 'set') && pt.type === 'name' && !this.isP(':', this.peek(1)) && !this.isP('(', this.peek(1)) && !this.isP(',', this.peek(1)) && !this.isP('}', this.peek(1))) this.fail('Getters and setters are not supported in this visualizer');
          let key = null, computed = null;
          const kt = this.tok;
          if (this.eatP('[')) { computed = this.assign(); this.expectP(']'); }
          else if (kt.type === 'string') { this.next(); key = kt.value; }
          else if (kt.type === 'num') { this.next(); key = String(kt.value); }
          else key = this.propName();
          if (this.isP('(')) {
            const fn = this.functionRest(kt, { name: key || '', isAsync, isMethod: true });
            props.push({ kind: 'init', key, computed, value: fn });
          } else if (this.eatP(':')) {
            props.push({ kind: 'init', key, computed, value: this.assign({ nameHint: key }) });
          } else {
            if (computed || kt.type !== 'name') this.unexpected();
            props.push({ kind: 'init', key, computed: null, value: this.node('Ident', kt, { name: key }) });
          }
        }
        if (!this.isP('}')) this.expectP(',');
      }
      this.next();
      return this.node('Object', t, { props });
    }
  }

  return ParserLiterals;
});

/* ---- js/core/parser/functions.js ---- */
/** Functions, parameters and blocks. */
JB.module('pg.jsVisualize.parts.ParserFunctions', (JB) => {
  const ParserLiterals = JB.require('pg.jsVisualize.parts.ParserLiterals');

  class ParserFunctions extends ParserLiterals {
    block() {
      const t = this.expectP('{');
      const body = [];
      while (!this.isP('}')) { if (this.tok.type === 'eof') this.unexpected(); body.push(this.statement()); }
      this.next();
      return this.node('Block', t, { body });
    }

    functionDecl(isAsync, asyncTok) {
      const start = asyncTok || this.tok;
      this.next(); // function
      if (this.isP('*')) this.fail('Generators are not supported in this visualizer');
      const name = this.ident();
      return this.functionRest(start, { name, isAsync, isArrow: false, decl: true });
    }

    functionRest(start, o) {
      const params = this.params();
      this.ctx.push({ fn: true, async: !!o.isAsync });
      const body = this.block();
      this.ctx.pop();
      return this.node(o.decl ? 'FunctionDecl' : 'Function', start, { name: o.name || '', params: params.list, rest: params.rest, body, isAsync: !!o.isAsync, isArrow: false, isExpr: false, isMethod: !!o.isMethod });
    }

    params() {
      this.expectP('(');
      const list = []; let rest = null;
      while (!this.isP(')')) {
        if (this.eatP('...')) { rest = this.ident(); break; }
        const pt = this.tok;
        const name = this.ident();
        const def = this.eatP('=') ? this.assign({ nameHint: name }) : null;
        list.push(this.node('Param', pt, { name, def }));
        if (!this.isP(')')) this.expectP(',');
      }
      this.expectP(')');
      return { list, rest };
    }

    /** Index of the `)` matching the `(` at token index `from`. */
    matchParen(from) {
      let depth = 0;
      for (let k = from; k < this.toks.length; k++) {
        const tk = this.toks[k];
        if (tk.type !== 'punc') continue;
        if (tk.value === '(' || tk.value === '[' || tk.value === '{') depth++;
        else if (tk.value === ')' || tk.value === ']' || tk.value === '}') { depth--; if (!depth) return k; }
      }
      return -1;
    }

    arrowAhead() {
      const t = this.tok;
      if (this.isName(t) && this.isP('=>', this.peek(1))) return { async: false };
      if (this.isK('async', t) && !this.peek(1).nl) {
        if (this.isName(this.peek(1)) && this.isP('=>', this.peek(2))) return { async: true };
        if (this.isP('(', this.peek(1))) { const k = this.matchParen(this.i + 1); if (k > 0 && this.isP('=>', this.toks[k + 1])) return { async: true }; }
      }
      if (this.isP('(', t)) { const k = this.matchParen(this.i); if (k > 0 && this.isP('=>', this.toks[k + 1])) return { async: false }; }
      return null;
    }

    arrow(isAsync, nameHint) {
      const start = this.tok;
      if (isAsync) this.next();
      let params;
      if (this.isP('(')) params = this.params();
      else { const pt = this.tok; params = { list: [this.node('Param', pt, { name: this.ident(), def: null })], rest: null }; }
      if (this.tok.nl) this.fail('Unexpected line break before =>');
      this.expectP('=>');
      this.ctx.push({ fn: true, async: isAsync });
      let body, isExpr = false;
      if (this.isP('{')) body = this.block();
      else { body = this.assign(); isExpr = true; }
      this.ctx.pop();
      return this.node('Function', start, { name: nameHint || '', inferred: !!nameHint, params: params.list, rest: params.rest, body, isAsync, isArrow: true, isExpr });
    }
  }

  return ParserFunctions;
});

/* ---- js/core/parser/primary.js ---- */
/** Names, literals and member access. */
JB.module('pg.jsVisualize.parts.ParserPrimary', (JB) => {
  const ParserFunctions = JB.require('pg.jsVisualize.parts.ParserFunctions');

  class ParserPrimary extends ParserFunctions {
    callMember(nameHint) {
      const t = this.tok;
      let expr;
      if (this.isK('new')) {
        this.next();
        if (this.isP('.')) this.fail('new.target is not supported in this visualizer');
        // `new` binds to a member expression without calls: new a.b.C(args)
        let callee = this.primary();
        for (;;) {
          if (this.eatP('.')) callee = this.node('Member', t, { object: callee, prop: this.propName(), computed: null, optional: false });
          else if (this.isP('[')) { this.next(); const c = this.expression(); this.expectP(']'); callee = this.node('Member', t, { object: callee, prop: null, computed: c, optional: false }); }
          else break;
        }
        const args = this.isP('(') ? this.args() : [];
        expr = this.node('New', t, { callee, args });
      } else {
        expr = this.primary(nameHint);
      }
      let optional = false;
      for (;;) {
        if (this.isP('.')) { this.next(); expr = this.node('Member', t, { object: expr, prop: this.propName(), computed: null, optional: false }); }
        else if (this.isP('?.')) {
          this.next(); optional = true;
          if (this.isP('(')) expr = this.node('Call', t, { callee: expr, args: this.args(), optional: true });
          else if (this.isP('[')) { this.next(); const c = this.expression(); this.expectP(']'); expr = this.node('Member', t, { object: expr, prop: null, computed: c, optional: true }); }
          else expr = this.node('Member', t, { object: expr, prop: this.propName(), computed: null, optional: true });
        } else if (this.isP('[')) { this.next(); const c = this.expression(); this.expectP(']'); expr = this.node('Member', t, { object: expr, prop: null, computed: c, optional: false }); }
        else if (this.isP('(')) expr = this.node('Call', t, { callee: expr, args: this.args(), optional: false });
        else if (this.tok.type === 'template') this.fail('Tagged templates are not supported in this visualizer');
        else break;
      }
      return optional ? this.node('Chain', t, { expr }) : expr;
    }

    primary(nameHint) {
      const t = this.tok;
      switch (t.type) {
        case 'num': case 'string': this.next(); return this.node('Literal', t, { value: t.value });
        case 'template': {
          this.next();
          const exprs = t.value.exprs.map((e) => {
            const p = new this.constructor(e.src, { line: e.line, offset: e.offset });
            p.ctx = this.ctx;
            const n = p.expression();
            if (p.tok.type !== 'eof') p.unexpected();
            return n;
          });
          return this.node('Template', t, { quasis: t.value.quasis, exprs });
        }
        case 'name': this.next(); return this.node('Ident', t, { name: t.value });
        case 'keyword':
          switch (t.value) {
            case 'true': case 'false': this.next(); return this.node('Literal', t, { value: t.value === 'true' });
            case 'null': this.next(); return this.node('Literal', t, { value: null });
            case 'this': this.next(); return this.node('This', t, {});
            case 'function': {
              this.next();
              if (this.isP('*')) this.fail('Generators are not supported in this visualizer');
              const name = this.isName() ? this.ident() : '';
              const fn = this.functionRest(t, { name: name || nameHint, isAsync: false });
              fn.inferred = !name && !!nameHint;
              return fn;
            }
            case 'async':
              if (this.isK('function', this.peek(1)) && !this.peek(1).nl) {
                this.next(); this.next();
                const name = this.isName() ? this.ident() : '';
                const fn = this.functionRest(t, { name: name || nameHint, isAsync: true });
                fn.inferred = !name && !!nameHint;
                return fn;
              }
              this.next(); return this.node('Ident', t, { name: 'async' });
            case 'of': case 'let': this.next(); return this.node('Ident', t, { name: t.value });
            default: this.unexpected();
          }
          break;
        case 'punc':
          if (t.value === '(') {
            this.next();
            const e = this.expression();
            this.expectP(')');
            e.parens = true;
            return e;
          }
          if (t.value === '[') return this.arrayLit();
          if (t.value === '{') return this.objectLit();
          this.unexpected();
          break;
        default: this.unexpected();
      }
    }
  }

  return ParserPrimary;
});

/* ---- js/core/parser/unary.js ---- */
/** Prefix and postfix operators. */
JB.module('pg.jsVisualize.parts.ParserUnary', (JB) => {
  const ParserPrimary = JB.require('pg.jsVisualize.parts.ParserPrimary');

  class ParserUnary extends ParserPrimary {
    unary(nameHint) {
      const t = this.tok;
      if (t.type === 'punc' && (t.value === '!' || t.value === '-' || t.value === '+' || t.value === '~')) {
        this.next();
        return this.node('Unary', t, { op: t.value, arg: this.unary() });
      }
      if (t.type === 'keyword' && (t.value === 'typeof' || t.value === 'void' || t.value === 'delete')) {
        this.next();
        return this.node('Unary', t, { op: t.value, arg: this.unary() });
      }
      if (this.isP('++') || this.isP('--')) {
        this.next();
        const arg = this.unary();
        if (arg.type !== 'Ident' && arg.type !== 'Member') this.fail('Invalid left-hand side expression in prefix operation');
        return this.node('Update', t, { op: t.value, prefix: true, arg });
      }
      if (this.isK('await')) {
        if (!this.fnCtx.async) this.fail('await is only valid in async functions and the top level bodies of modules');
        this.next();
        return this.node('Await', t, { arg: this.unary() });
      }
      return this.postfix(nameHint);
    }

    postfix(nameHint) {
      const t = this.tok;
      const expr = this.callMember(nameHint);
      if ((this.isP('++') || this.isP('--')) && !this.tok.nl) {
        if (expr.type !== 'Ident' && expr.type !== 'Member') this.fail('Invalid left-hand side expression in postfix operation');
        const op = this.next().value;
        return this.node('Update', t, { op, prefix: false, arg: expr });
      }
      return expr;
    }
  }

  return ParserUnary;
});

/* ---- js/core/parser/expressions.js ---- */
/** Expressions, from loosest to tightest binding. */
JB.module('pg.jsVisualize.parts.ParserExpressions', (JB) => {
  const ParserUnary = JB.require('pg.jsVisualize.parts.ParserUnary');

  const BIN_PREC = {
    '??': 1, '||': 2, '&&': 3, '|': 4, '^': 5, '&': 6,
    '==': 7, '!=': 7, '===': 7, '!==': 7,
    '<': 8, '>': 8, '<=': 8, '>=': 8, instanceof: 8, in: 8,
    '<<': 9, '>>': 9, '>>>': 9, '+': 10, '-': 10, '*': 11, '/': 11, '%': 11, '**': 12,
  };
  const ASSIGN_OPS = new Set(['=', '+=', '-=', '*=', '/=', '%=', '**=', '<<=', '>>=', '>>>=', '&=', '|=', '^=', '&&=', '||=', '??=']);

  class ParserExpressions extends ParserUnary {
    /* ---------- expressions ---------- */
    expression() {
      const t = this.tok;
      const first = this.assign();
      if (!this.isP(',')) return first;
      const exprs = [first];
      while (this.eatP(',')) exprs.push(this.assign());
      return this.node('Sequence', t, { exprs });
    }

    assign(o) {
      const nameHint = o && o.nameHint;
      const arrow = this.arrowAhead();
      if (arrow) return this.arrow(arrow.async, nameHint);
      const t = this.tok;
      const left = this.conditional(nameHint);
      if (this.tok.type === 'punc' && ASSIGN_OPS.has(this.tok.value)) {
        if (left.type !== 'Ident' && left.type !== 'Member') this.fail('Invalid left-hand side in assignment');
        const op = this.next().value;
        const value = this.assign({ nameHint: left.type === 'Ident' ? left.name : null });
        return this.node('Assign', t, { op, target: left, value });
      }
      return left;
    }

    conditional(nameHint) {
      const t = this.tok;
      const test = this.binary(0, nameHint);
      if (!this.eatP('?')) return test;
      const cons = this.assign();
      this.expectP(':');
      const alt = this.assign();
      return this.node('Cond', t, { test, cons, alt });
    }

    binary(minPrec, nameHint) {
      const t = this.tok;
      let left = this.unary(nameHint);
      for (;;) {
        const op = this.tok;
        const key = op.type === 'punc' || (op.type === 'keyword' && (op.value === 'instanceof' || op.value === 'in')) ? op.value : null;
        const prec = key != null ? BIN_PREC[key] : undefined;
        if (prec === undefined || prec <= minPrec) break;
        this.next();
        const right = key === '**' ? this.binary(prec - 1) : this.binary(prec);
        const type = key === '&&' || key === '||' || key === '??' ? 'Logical' : 'Binary';
        left = this.node(type, t, { op: key, left, right });
      }
      return left;
    }
  }

  return ParserExpressions;
});

/* ---- js/core/parser/loops.js ---- */
/** Loops. */
JB.module('pg.jsVisualize.parts.ParserLoops', (JB) => {
  const ParserExpressions = JB.require('pg.jsVisualize.parts.ParserExpressions');

  class ParserLoops extends ParserExpressions {
    forStatement() {
      const t = this.next();
      if (this.isK('await')) this.fail('for await is not supported in this visualizer');
      this.expectP('(');
      let init = null;
      if (this.isK('var') || this.isK('let') || this.isK('const')) {
        const kt = this.next();
        if ((this.isK('of', this.peek(1)) || this.isK('in', this.peek(1))) && this.isName()) {
          const name = this.ident();
          const isOf = this.next().value === 'of';
          const right = isOf ? this.assign() : this.expression();
          this.expectP(')');
          const body = this.loopBody();
          return this.node(isOf ? 'ForOf' : 'ForIn', t, { kind: kt.value, name, right, body });
        }
        init = this.varDeclarations(kt.value, kt, false);
      } else if (!this.isP(';')) {
        const it = this.tok;
        init = this.node('ExprStmt', it, { expr: this.expression() });
      }
      this.expectP(';');
      const test = this.isP(';') ? null : this.expression();
      this.expectP(';');
      const update = this.isP(')') ? null : this.expression();
      this.expectP(')');
      const body = this.loopBody();
      return this.node('For', t, { init, test, update, body });
    }

    loopBody() {
      const n = this.statement();
      if (n.type === 'VarDecl' && n.kind !== 'var') this.fail('Lexical declaration cannot appear in a single-statement context');
      return n;
    }

    whileStatement() {
      const t = this.next();
      this.expectP('(');
      const test = this.expression();
      this.expectP(')');
      return this.node('While', t, { test, body: this.loopBody() });
    }

    doWhile() {
      const t = this.next();
      const body = this.loopBody();
      if (!this.isK('while')) this.unexpected();
      this.next();
      this.expectP('(');
      const test = this.expression();
      this.expectP(')');
      this.eatP(';');
      return this.node('DoWhile', t, { test, body });
    }
  }

  return ParserLoops;
});

/* ---- js/core/parser/declarations.js ---- */
/** Declarations and simple statements. */
JB.module('pg.jsVisualize.parts.ParserDeclarations', (JB) => {
  const ParserLoops = JB.require('pg.jsVisualize.parts.ParserLoops');

  class ParserDeclarations extends ParserLoops {
    varDeclarations(kind, startTok, allowNoInit) {
      const decls = [];
      do {
        const dt = this.tok;
        const name = this.ident();
        let init = null;
        if (this.eatP('=')) init = this.assign({ nameHint: name });
        else if (kind === 'const' && !allowNoInit) this.fail('Missing initializer in const declaration');
        decls.push(this.node('Declarator', dt, { name, init }));
      } while (this.eatP(','));
      return this.node('VarDecl', startTok, { kind, decls });
    }

    varStatement() {
      const t = this.next();
      const n = this.varDeclarations(t.value, t, false);
      this.semicolon();
      n.end = this.prev.end;
      return n;
    }

    ifStatement() {
      const t = this.next();
      this.expectP('(');
      const test = this.expression();
      this.expectP(')');
      const cons = this.statement();
      let alt = null;
      if (this.isK('else')) { this.next(); alt = this.statement(); }
      return this.node('If', t, { test, cons, alt });
    }

    returnStatement() {
      const t = this.next();
      if (!this.fnCtx.fn) this.fail('Illegal return statement', t);
      let arg = null;
      if (!this.isP(';') && !this.isP('}') && this.tok.type !== 'eof' && !this.tok.nl) arg = this.expression();
      this.semicolon();
      return this.node('Return', t, { arg });
    }

    tryStatement() {
      const t = this.next();
      const block = this.block();
      let param = null, handler = null, finalizer = null;
      if (this.isK('catch')) {
        this.next();
        if (this.eatP('(')) { param = this.ident(); this.expectP(')'); }
        handler = this.block();
      }
      if (this.isK('finally')) { this.next(); finalizer = this.block(); }
      if (!handler && !finalizer) this.fail('Missing catch or finally after try');
      return this.node('Try', t, { block, param, handler, finalizer });
    }
  }

  return ParserDeclarations;
});

/* ---- js/core/parser.js ---- */
/**
 * Parser: a recursive-descent parser for the teaching subset of JavaScript the
 * visualizer executes (variables, functions, arrows, closures, objects, arrays,
 * loops, try/catch, template literals, promises, async/await, optional chaining).
 *
 * Produces a small ESTree-like AST where every node carries `line`, `endLine`,
 * `start` and `end` (source offsets) so the UI can highlight the running line and
 * quote the exact code being evaluated. Unsupported syntax fails with a clear
 * SyntaxError instead of being silently mis-executed. Pure and DOM-free.
 */
JB.module('pg.jsVisualize.parser', (JB) => {
  const { UNSUPPORTED } = JB.require('pg.jsVisualize.parts.ParserKit');
  const ParserDeclarations = JB.require('pg.jsVisualize.parts.ParserDeclarations');

  class Parser extends ParserDeclarations {
    /* ---------- program & statements ---------- */
    parseProgram() {
      const start = this.tok;
      const body = [];
      while (this.tok.type !== 'eof') body.push(this.statement());
      return { type: 'Program', body, line: start.line, endLine: this.prev.line, start: 0, end: this.src.length };
    }

    statement() {
      const t = this.tok;
      if (t.type === 'punc') {
        if (t.value === '{') return this.block();
        if (t.value === ';') { this.next(); return this.node('Empty', t, {}); }
      }
      if (t.type === 'keyword') {
        switch (t.value) {
          case 'var': case 'const': return this.varStatement();
          case 'let': if (this.isName(this.peek(1)) || this.isP('[', this.peek(1)) || this.isP('{', this.peek(1))) return this.varStatement(); break;
          case 'function': return this.functionDecl(false);
          case 'async': if (this.isK('function', this.peek(1)) && !this.peek(1).nl) { this.next(); return this.functionDecl(true, t); } break;
          case 'if': return this.ifStatement();
          case 'for': return this.forStatement();
          case 'while': return this.whileStatement();
          case 'do': return this.doWhile();
          case 'return': return this.returnStatement();
          case 'break': case 'continue': {
            this.next();
            if (this.isName() && !this.tok.nl) this.fail('Labels are not supported in this visualizer');
            this.semicolon();
            return this.node(t.value === 'break' ? 'Break' : 'Continue', t, {});
          }
          case 'throw': {
            this.next();
            if (this.tok.nl) this.fail('Illegal newline after throw');
            const arg = this.expression();
            this.semicolon();
            return this.node('Throw', t, { arg });
          }
          case 'try': return this.tryStatement();
          default: if (UNSUPPORTED[t.value]) this.unexpected();
        }
      }
      const expr = this.expression();
      this.semicolon();
      return this.node('ExprStmt', t, { expr });
    }
  }

  /** Parse a whole program. Throws JSError('SyntaxError') with line/col on failure. */
  function parse(src) { return new Parser(String(src == null ? '' : src)).parseProgram(); }

  return { parse, Parser };
});

/* ---- js/core/values/types.js ---- */
/** Kinds of values the interpreter works with. */
JB.module('pg.jsVisualize.parts.ValuesTypes', () => {
  class Closure {
    constructor(node, env, name, thisVal) {
      this.node = node; this.env = env; this.name = name || '';
      this.isArrow = node.isArrow; this.isAsync = node.isAsync;
      this.thisVal = thisVal;
      this.props = Object.create(null);
    }
  }

  class Native {
    /** impl(interp, thisVal, args, node) — a plain or generator function (opts.gen). */
    constructor(name, impl, opts) {
      this.name = name; this.impl = impl;
      Object.assign(this, { gen: false, frame: false, construct: null, ctorOnly: false }, opts);
      this.props = (opts && opts.props) || Object.create(null);
    }
  }

  class VPromise {
    constructor(id) { this.id = id; this.state = 'pending'; this.value = undefined; this.reactions = []; this.handled = false; this.resolved = false; }
  }

  /** Errors are plain objects tagged here so printing and `instanceof Error` work. */
  const ERRORS = new WeakSet();
  /** [[Prototype]] links for objects created with `new F()`. */
  const PROTO = new WeakMap();

  const isCallable = (v) => v instanceof Closure || v instanceof Native;
  const isObject = (v) => (typeof v === 'object' && v !== null) || isCallable(v);
  const isPlain = (v) => typeof v === 'object' && v !== null && !Array.isArray(v) && !(v instanceof VPromise) && !isCallable(v);
  const isError = (v) => isPlain(v) && ERRORS.has(v);

  function makeError(name, message) {
    const e = Object.create(null);
    e.name = name; e.message = String(message);
    ERRORS.add(e);
    return e;
  }

  function typeOf(v) {
    if (v === null) return 'object';
    if (isCallable(v)) return 'function';
    return typeof v;
  }

  /** Kind used by the UI (badges, colours). */
  function kindOf(v) {
    if (v === null) return 'null';
    if (Array.isArray(v)) return 'array';
    if (isCallable(v)) return 'function';
    if (v instanceof VPromise) return 'promise';
    if (isError(v)) return 'error';
    return typeof v;
  }

  return { Closure, Native, VPromise, ERRORS, PROTO, isCallable, isObject, isPlain, isError, makeError, typeOf, kindOf };
});

/* ---- js/core/values/inspect.js ---- */
/** Values as text. */
JB.module('pg.jsVisualize.parts.ValuesInspect', (JB) => {
  const { Native, VPromise, isCallable, isError, isObject } = JB.require('pg.jsVisualize.parts.ValuesTypes');

  const IDENT = /^[A-Za-z_$][\w$]*$/;
  const quote = (s) => '"' + String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n') + '"';

  function fnLabel(fn) {
    if (fn instanceof Native) return 'ƒ ' + fn.name + '()';
    const ps = fn.node.params.map((p) => p.name).concat(fn.node.rest ? ['...' + fn.node.rest] : []).join(', ');
    return (fn.isAsync ? 'async ' : '') + (fn.isArrow ? (fn.name ? 'ƒ ' + fn.name + ' ' : '') + '(' + ps + ') => {…}' : 'ƒ ' + (fn.name || '') + '(' + ps + ')');
  }

  /**
   * Developer-tools style printer.
   * @param v value
   * @param {{ depth?: number, top?: boolean, max?: number, idOf?: (o) => number|null }} [o]
   *   top: strings print raw (console.log("a") shows a, not "a")
   */
  function inspect(v, o, depth, seen) {
    o = o || {};
    depth = depth || 0;
    seen = seen || new Set();
    const maxDepth = o.depth == null ? 2 : o.depth;
    const maxItems = o.max || 12;
    if (typeof v === 'string') return o.top && depth === 0 ? v : quote(v);
    if (typeof v === 'number') return Object.is(v, -0) ? '-0' : String(v);
    if (v === undefined || v === null || typeof v !== 'object' && !isCallable(v)) return String(v);
    if (isCallable(v)) return fnLabel(v);
    if (seen.has(v)) return '[Circular]';
    if (v instanceof VPromise) {
      const inner = v.state === 'pending' ? '<pending>' : '<' + v.state + '>: ' + (depth >= maxDepth ? short(v.value) : inspect(v.value, o, depth + 1, seen));
      return 'Promise {' + inner + '}';
    }
    if (isError(v)) return v.message ? v.name + ': ' + v.message : String(v.name);
    if (depth >= maxDepth) return short(v);
    seen.add(v);
    let out;
    if (Array.isArray(v)) {
      const items = [];
      for (let k = 0; k < Math.min(v.length, maxItems); k++) items.push(k in v ? inspect(v[k], o, depth + 1, seen) : '<empty>');
      if (v.length > maxItems) items.push('… ' + (v.length - maxItems) + ' more');
      out = '[' + items.join(', ') + ']';
    } else {
      const keys = Object.keys(v);
      const items = keys.slice(0, maxItems).map((k) => (IDENT.test(k) ? k : quote(k)) + ': ' + inspect(v[k], o, depth + 1, seen));
      if (keys.length > maxItems) items.push('…');
      out = keys.length ? '{' + items.join(', ') + '}' : '{}';
    }
    seen.delete(v);
    return out;
  }

  /** One-word summary used when nesting gets deep: Array(3), {…}, ƒ name(). */
  function short(v) {
    if (Array.isArray(v)) return 'Array(' + v.length + ')';
    if (isCallable(v)) return fnLabel(v);
    if (v instanceof VPromise) return 'Promise';
    if (isError(v)) return v.name;
    if (isObject(v)) return '{…}';
    return inspect(v);
  }

  /** console.log formatting: strings raw, everything else inspected, joined by spaces. */
  const formatArgs = (args) => args.map((a) => inspect(a, { top: true, depth: 3 })).join(' ');

  return { quote, fnLabel, inspect, short, formatArgs };
});

/* ---- js/core/values.js ---- */
/**
 * Runtime values of the interpreted program, JS coercion rules and the
 * printers used by console.log and the memory panel.
 *
 * Representation:
 *   primitives      -> native JS primitives
 *   arrays          -> native arrays holding interpreted values
 *   plain objects   -> null-prototype objects (no inherited keys leak in)
 *   functions       -> Closure (user code) or Native (built-ins)
 *   promises        -> VPromise (settled by the interpreter's microtask queue)
 * Pure and DOM-free.
 */
JB.module('pg.jsVisualize.values', (JB) => {
  const { Native, VPromise, isCallable, isError, isObject, Closure, ERRORS, PROTO, isPlain, makeError, typeOf, kindOf } = JB.require('pg.jsVisualize.parts.ValuesTypes');
  const { quote, fnLabel, inspect, short, formatArgs } = JB.require('pg.jsVisualize.parts.ValuesInspect');

  function fnSource(fn, src) {
    if (fn instanceof Native) return 'function ' + fn.name + '() { [native code] }';
    return src ? src.slice(fn.node.start, fn.node.end) : 'function ' + fn.name + '() { … }';
  }

  /** ECMAScript ToString for interpreted values. `src` lets functions print their own source. */
  function toStr(v, src, seen) {
    if (typeof v === 'string') return v;
    if (v === undefined) return 'undefined';
    if (v === null) return 'null';
    if (typeof v === 'number') return Object.is(v, -0) ? '0' : String(v);
    if (typeof v !== 'object' && !isCallable(v)) return String(v);
    if (Array.isArray(v)) {
      seen = seen || new Set();
      if (seen.has(v)) return '';
      seen.add(v);
      const s = v.map((x) => (x == null ? '' : toStr(x, src, seen))).join(',');
      seen.delete(v);
      return s;
    }
    if (isCallable(v)) return fnSource(v, src);
    if (v instanceof VPromise) return '[object Promise]';
    if (isError(v)) return v.message ? v.name + ': ' + v.message : String(v.name);
    return '[object Object]';
  }

  /** ToPrimitive: our objects have no valueOf, so they all become their string form. */
  const toPrim = (v, src) => (isObject(v) ? toStr(v, src) : v);
  const toNum = (v, src) => Number(toPrim(v, src));
  const truthy = (v) => (isObject(v) ? true : !!v);

  function looseEq(a, b, src) {
    const oa = isObject(a), ob = isObject(b);
    if (oa && ob) return a === b;
    if (oa) return b == null ? false : toPrim(a, src) == b; // eslint-disable-line eqeqeq
    if (ob) return a == null ? false : a == toPrim(b, src); // eslint-disable-line eqeqeq
    return a == b; // eslint-disable-line eqeqeq
  }

  return { Closure, Native, VPromise, ERRORS, PROTO, isCallable, isObject, isPlain, isError, makeError, typeOf, kindOf, toStr, toPrim, toNum, truthy, looseEq, inspect, short, formatArgs, fnLabel, quote };
});

/* ---- js/core/interpreter/kit.js ---- */
/** Shared by the parts of interpreter.js. */
JB.module('pg.jsVisualize.parts.InterpreterKit', () => {
  /** A JavaScript exception travelling through the interpreted program. */
  class Thrown { constructor(value, line) { this.value = value; this.line = line; } }
  /** Thrown when the step budget is exhausted (infinite loop guard). */
  class StepLimit {}
  const SHORT = { short: true }; // optional-chain short-circuit
  const NORMAL = { type: 'normal' };

  class Env {
    constructor(parent, kind, label) {
      this.parent = parent; this.kind = kind; this.label = label || '';
      this.vars = new Map(); this.id = Env.seq = (Env.seq || 0) + 1;
      this.hasThis = false; this.thisVal = undefined;
    }
    declare(name, kind, value, init) {
      const b = this.vars.get(name);
      if (b && kind === 'var') return b;
      const nb = { kind, value, init: init !== false };
      this.vars.set(name, nb);
      return nb;
    }
    lookup(name) { for (let e = this; e; e = e.parent) { const b = e.vars.get(name); if (b) return b; } return null; }
    /** CreatePerIterationEnvironment: copy loop bindings into a fresh scope. */
    copy() { const e = new Env(this.parent, this.kind, this.label); this.vars.forEach((b, k) => e.vars.set(k, Object.assign({}, b))); return e; }
  }

  const clip = (s, n) => { s = String(s).replace(/\s+/g, ' ').trim(); return s.length > (n || 60) ? s.slice(0, (n || 60) - 1) + '…' : s; };

  return { Thrown, StepLimit, SHORT, NORMAL, Env, clip };
});

/* ---- js/core/interpreter/steps.js ---- */
/** Steps: one snapshot per thing worth showing. */
JB.module('pg.jsVisualize.parts.InterpreterSteps', (JB) => {
  const Emitter = JB.require('core.Emitter');
  const V = JB.require('pg.jsVisualize.values');
  const { isObject, isError, makeError, kindOf, toStr, inspect, short, fnLabel } = V;
  const { StepLimit, clip, Thrown } = JB.require('pg.jsVisualize.parts.InterpreterKit');

  class InterpreterSteps extends Emitter {
    errText(v) { return isError(v) ? toStr(v) : inspect(v); }

    /* =====================================================================
     * Snapshots
     * =================================================================== */
    snap(type, params, line, force) {
      if (!force && this.steps.length >= this.opts.maxSteps) throw new StepLimit();
      const top = this.stack[this.stack.length - 1];
      const mem = this.captureMemory();
      const step = {
        i: this.steps.length, type, params: params || {},
        line: line === undefined ? (top ? top.line : null) : line,
        phase: this.phase, now: this.now,
        stack: this.stack.map((f) => ({ id: 'f' + f.id, name: f.name, tag: f.tag, line: f.line })),
        scopes: mem.scopes, heap: mem.heap,
        webapis: this.webapis.map((t) => ({ id: 't' + t.id + '.' + t.order, timerId: t.id, label: t.label, delay: t.delay, start: t.start, due: t.due, line: t.line, interval: t.interval })),
        micro: this.micro.map((j) => ({ id: 'j' + j.id, label: j.label, kind: j.kind, line: j.line })),
        macro: this.macro.map((j) => ({ id: 'j' + j.id, label: j.label, kind: j.kind, line: j.line })),
        logs: this.logs.slice(),
        stats: { micro: this.stats.micro, macro: this.stats.macro, depth: this.stack.length, calls: this.stats.calls },
      };
      this.steps.push(step);
      this.emit('step', step);
      return step;
    }

    idOf(o) {
      let id = this.ids.get(o);
      if (!id) { id = ++this.seq.heap; this.ids.set(o, id); }
      return id;
    }
    alloc(o) { this.idOf(o); return o; }

    view(v) {
      const kind = kindOf(v);
      if (isObject(v)) return { type: kind, text: kind === 'function' ? fnLabel(v) : short(v), ref: this.idOf(v) };
      return { type: kind, text: inspect(v), ref: null };
    }
    get top() { return this.stack[this.stack.length - 1]; }
    get line() { const t = this.top; return t ? t.line : null; }
    log(level, text, line) { this.logs.push({ id: 'l' + (++this.seq.log), level, text, line: line || null }); }
    text(node, n) { return node ? clip(this.src.slice(node.start, node.end), n) : ''; }

    thrown(name, msg, node) { return new Thrown(this.alloc(makeError(name, msg)), node ? node.line : this.line); }
  }

  return InterpreterSteps;
});

/* ---- js/core/interpreter/memory.js ---- */
/** What the memory panel shows: scopes and heap objects. */
JB.module('pg.jsVisualize.parts.InterpreterMemory', (JB) => {
  const V = JB.require('pg.jsVisualize.values');
  const { VPromise, isObject, isPlain, kindOf, inspect, fnLabel } = V;
  const InterpreterSteps = JB.require('pg.jsVisualize.parts.InterpreterSteps');

  class InterpreterMemory extends InterpreterSteps {
    captureMemory() {
      const envFrame = this.stack.slice().reverse().find((f) => f.env);
      let env = envFrame ? envFrame.env : this.global;
      const scopes = [];
      const roots = [];
      let pending = [];
      let sawFunction = false;
      const varsOf = (e) => {
        const out = [];
        e.vars.forEach((b, name) => {
          const item = Object.assign({ name, kind: b.kind, tdz: !b.init }, b.init ? this.view(b.value) : { type: 'tdz', text: '<uninitialized>', ref: null });
          out.push(item);
          if (b.init && isObject(b.value)) roots.push(b.value);
        });
        return out;
      };
      const flushBlocks = () => {
        pending.forEach((e) => { const vars = varsOf(e); if (vars.length) scopes.push({ id: 'env' + e.id, kind: 'block', name: '', vars }); });
        pending = [];
      };
      for (let e = env; e && e.kind !== 'builtin'; e = e.parent) {
        if (e.kind === 'block') { pending.push(e); continue; }
        if (e.kind === 'function' && !sawFunction) {
          sawFunction = true;
          const vars = pending.reduce((acc, b) => acc.concat(varsOf(b)), []).concat(varsOf(e));
          pending = [];
          if (vars.length) scopes.push({ id: 'env' + e.id, kind: 'local', name: e.label, vars });
          continue;
        }
        flushBlocks();
        if (e.kind === 'function') { const vars = varsOf(e); if (vars.length) scopes.push({ id: 'env' + e.id, kind: 'closure', name: e.label, vars }); }
        else scopes.push({ id: 'env' + e.id, kind: 'global', name: 'Global', vars: varsOf(e) });
      }
      return { scopes, heap: this.captureHeap(roots) };
    }

    captureHeap(roots) {
      const seen = new Set();
      const list = [];
      const queue = roots.map((r) => [r, 0]);
      while (queue.length && list.length < 30) {
        const [o, d] = queue.shift();
        if (seen.has(o)) continue;
        seen.add(o);
        const kind = kindOf(o);
        const entries = [];
        const add = (k, v) => { const vw = this.view(v); entries.push({ k: String(k), type: vw.type, text: vw.text, ref: vw.ref }); if (isObject(v) && d < 3) queue.push([v, d + 1]); };
        if (Array.isArray(o)) o.slice(0, 16).forEach((v, k) => add(k, v));
        else if (o instanceof VPromise) { entries.push({ k: '[[PromiseState]]', type: 'state', text: o.state, ref: null }); if (o.state !== 'pending') add('[[PromiseResult]]', o.value); }
        else if (isPlain(o)) Object.keys(o).slice(0, 16).forEach((k) => add(k, o[k]));
        list.push({ id: this.idOf(o), kind, label: kind === 'function' ? fnLabel(o) : kind === 'array' ? 'Array(' + o.length + ')' : kind === 'promise' ? 'Promise' : kind === 'error' ? o.name : 'Object', preview: kind === 'function' ? '' : inspect(o, { depth: 1, max: 6 }), entries });
      }
      return list.sort((a, b) => a.id - b.id);
    }
  }

  return InterpreterMemory;
});

/* ---- js/core/interpreter/frames.js ---- */
/** Call frames, scopes and hoisting. */
JB.module('pg.jsVisualize.parts.InterpreterFrames', (JB) => {
  const V = JB.require('pg.jsVisualize.values');
  const { Closure } = V;
  const InterpreterMemory = JB.require('pg.jsVisualize.parts.InterpreterMemory');

  class InterpreterFrames extends InterpreterMemory {
    /* =====================================================================
     * Frames, logging, errors
     * =================================================================== */
    pushFrame(f) {
      f.id = ++this.seq.frame;
      this.stack.push(f);
      if (this.stack.length > this.stats.maxDepth) this.stats.maxDepth = this.stack.length;
      return f;
    }
    popFrame(f) { const k = this.stack.lastIndexOf(f); if (k >= 0) this.stack.splice(k, 1); }

    /* =====================================================================
     * Hoisting
     * =================================================================== */
    /** `var` declarations are function-scoped: collect them from nested blocks (not nested functions). */
    hoistFunctionScope(body, env) {
      const names = [];
      const walk = (n) => {
        if (!n || typeof n !== 'object') return;
        switch (n.type) {
          case 'VarDecl': if (n.kind === 'var') n.decls.forEach((d) => { if (!env.vars.has(d.name)) { env.declare(d.name, 'var', undefined); names.push(d.name); } }); return;
          case 'ForOf': case 'ForIn': if (n.kind === 'var' && !env.vars.has(n.name)) { env.declare(n.name, 'var', undefined); names.push(n.name); } walk(n.body); return;
          case 'Block': n.body.forEach(walk); return;
          case 'If': walk(n.cons); walk(n.alt); return;
          case 'For': walk(n.init); walk(n.body); return;
          case 'While': case 'DoWhile': walk(n.body); return;
          case 'Try': walk(n.block); walk(n.handler); walk(n.finalizer); return;
          default:
        }
      };
      body.forEach(walk);
      return names;
    }

    /** let/const enter the TDZ; function declarations are fully initialised up front. */
    hoistBlock(body, env) {
      const out = [];
      body.forEach((s) => {
        if (s.type === 'VarDecl' && s.kind !== 'var') s.decls.forEach((d) => { env.declare(d.name, s.kind, undefined, false); out.push({ name: d.name, kind: s.kind }); });
        if (s.type === 'FunctionDecl') { env.declare(s.name, 'function', this.makeClosure(s, env, s.name)); out.push({ name: s.name, kind: 'function' }); }
      });
      return out;
    }

    makeClosure(node, env, name) {
      const fn = new Closure(node, env, name || node.name || '');
      return this.alloc(fn);
    }

    /* =====================================================================
     * Expressions
     * =================================================================== */
    lookup(name, env, node) {
      const b = env.lookup(name);
      if (!b) throw this.thrown('ReferenceError', name + ' is not defined', node);
      if (!b.init) throw this.thrown('ReferenceError', 'Cannot access \'' + name + '\' before initialization', node);
      return b;
    }

    frameName(fn, opts) {
      if (fn.name) return fn.name + '()';
      return opts.frameName || '(anonymous)';
    }
  }

  return InterpreterFrames;
});

/* ---- js/core/interpreter/operators.js ---- */
/** Operators. */
JB.module('pg.jsVisualize.parts.InterpreterOperators', (JB) => {
  const V = JB.require('pg.jsVisualize.values');
  const { Native, VPromise, PROTO, isCallable, isObject, isPlain, isError, toStr, toPrim, looseEq } = V;
  const InterpreterFrames = JB.require('pg.jsVisualize.parts.InterpreterFrames');

  class InterpreterOperators extends InterpreterFrames {
    binary(op, a, b, node) {
      const src = this.src;
      switch (op) {
        case '===': return a === b;
        case '!==': return a !== b;
        case '==': return looseEq(a, b, src);
        case '!=': return !looseEq(a, b, src);
        case 'instanceof': return this.instanceOf(a, b, node);
        case 'in': {
          if (!isObject(b)) throw this.thrown('TypeError', 'Cannot use \'in\' operator to search for \'' + toStr(a) + '\' in ' + toStr(b), node);
          const k = this.propKey(a);
          if (Array.isArray(b)) return k === 'length' || (k in b);
          return isPlain(b) ? Object.prototype.hasOwnProperty.call(b, k) : false;
        }
        default: {
          const x = toPrim(a, src), y = toPrim(b, src);
          switch (op) {
            case '+': return x + y;
            case '-': return x - y;
            case '*': return x * y;
            case '/': return x / y;
            case '%': return x % y;
            case '**': return Math.pow(x, y);
            case '<': return x < y;
            case '>': return x > y;
            case '<=': return x <= y;
            case '>=': return x >= y;
            case '&': return x & y;
            case '|': return x | y;
            case '^': return x ^ y;
            case '<<': return x << y;
            case '>>': return x >> y;
            case '>>>': return x >>> y;
            default: throw new Error('op ' + op);
          }
        }
      }
    }

    instanceOf(a, b, node) {
      if (!isCallable(b)) throw this.thrown('TypeError', 'Right-hand side of \'instanceof\' is not callable', node);
      if (b instanceof Native) {
        if (b.name === 'Promise') return a instanceof VPromise;
        if (b.name === 'Array') return Array.isArray(a);
        if (/Error$/.test(b.name)) return isError(a) && (b.name === 'Error' || a.name === b.name);
        if (b.name === 'Object') return isObject(a);
        if (b.name === 'Function') return isCallable(a);
        return false;
      }
      const proto = b.props.prototype;
      for (let p = PROTO.get(a); p; p = PROTO.get(p)) if (p === proto) return true;
      return false;
    }
  }

  return InterpreterOperators;
});

/* ---- js/core/interpreter/properties.js ---- */
/** Properties and assignment targets. */
JB.module('pg.jsVisualize.parts.InterpreterProperties', (JB) => {
  const V = JB.require('pg.jsVisualize.values');
  const { Closure, VPromise, PROTO, isCallable, isObject, isError, typeOf, toStr, toNum } = V;
  const InterpreterOperators = JB.require('pg.jsVisualize.parts.InterpreterOperators');

  class InterpreterProperties extends InterpreterOperators {
    spread(v, node) {
      if (Array.isArray(v)) return v.slice();
      if (typeof v === 'string') return Array.from(v);
      throw this.thrown('TypeError', this.text(node.arg, 30) + ' is not iterable', node);
    }

    propKey(k) { return typeof k === 'number' ? String(k) : isObject(k) ? toStr(k, this.src) : String(k); }

    *assignTo(target, env, v) {
      if (target.type === 'Ident') { this.setVar(target.name, env, v, target); return; }
      const obj = yield* this.eval(target.object, env);
      const key = target.computed ? this.propKey(yield* this.eval(target.computed, env)) : target.prop;
      this.setProp(obj, key, v, target);
    }

    setVar(name, env, v, node) {
      const b = env.lookup(name);
      if (!b) throw this.thrown('ReferenceError', name + ' is not defined', node);
      if (!b.init) throw this.thrown('ReferenceError', 'Cannot access \'' + name + '\' before initialization', node);
      if (b.kind === 'const') throw this.thrown('TypeError', 'Assignment to constant variable.', node);
      if (b.kind === 'builtin') throw this.thrown('TypeError', 'Cannot assign to read only built-in \'' + name + '\' in this visualizer', node);
      b.value = v;
    }

    getProp(obj, key, node) {
      if (obj == null) throw this.thrown('TypeError', 'Cannot read properties of ' + obj + ' (reading \'' + key + '\')', node);
      const M = this.methods;
      if (typeof obj === 'string') {
        if (key === 'length') return obj.length;
        if (/^\d+$/.test(key)) return obj[key];
        return M.string[key];
      }
      if (typeof obj === 'number') return M.number[key];
      if (typeof obj === 'boolean') return key === 'toString' ? M.number.toString : undefined;
      if (Array.isArray(obj)) {
        if (key === 'length') return obj.length;
        if (/^\d+$/.test(key)) return obj[key];
        return Object.prototype.hasOwnProperty.call(obj, key) ? obj[key] : M.array[key];
      }
      if (obj instanceof VPromise) return M.promise[key];
      if (isCallable(obj)) {
        if (key in obj.props) return obj.props[key];
        if (key === 'name') return obj.name;
        if (key === 'length') return obj instanceof Closure ? obj.node.params.length : 0;
        if (key === 'prototype' && obj instanceof Closure && !obj.isArrow && !obj.isAsync) {
          const proto = this.alloc(Object.create(null));
          obj.props.prototype = proto;
          return proto;
        }
        return M.fn[key];
      }
      for (let o = obj; o; o = PROTO.get(o)) if (Object.prototype.hasOwnProperty.call(o, key)) return o[key];
      if (isError(obj) && key === 'stack') return toStr(obj) + '\n    at <anonymous>';
      return M.object[key];
    }

    setProp(obj, key, v, node) {
      if (obj == null) throw this.thrown('TypeError', 'Cannot set properties of ' + obj + ' (setting \'' + key + '\')', node);
      if (typeof obj !== 'object' && !isCallable(obj)) throw this.thrown('TypeError', 'Cannot create property \'' + key + '\' on ' + typeOf(obj) + ' \'' + toStr(obj) + '\'', node);
      if (obj instanceof VPromise) return;
      if (isCallable(obj)) { obj.props[key] = v; return; }
      if (Array.isArray(obj) && key === 'length') { obj.length = toNum(v); return; }
      obj[key] = v;
    }
  }

  return InterpreterProperties;
});

/* ---- js/core/interpreter/closures.js ---- */
/** Running functions the visitor wrote. */
JB.module('pg.jsVisualize.parts.InterpreterClosures', (JB) => {
  const V = JB.require('pg.jsVisualize.values');
  const { kindOf, inspect } = V;
  const { clip, Env } = JB.require('pg.jsVisualize.parts.InterpreterKit');
  const InterpreterProperties = JB.require('pg.jsVisualize.parts.InterpreterProperties');

  class InterpreterClosures extends InterpreterProperties {
    *callClosure(fn, thisVal, args, node, opts) {
      if (this.stack.length >= this.opts.maxDepth) throw this.thrown('RangeError', 'Maximum call stack size exceeded', node);
      const n = fn.node;
      const name = this.frameName(fn, opts);
      const env = new Env(fn.env, 'function', name);
      if (!fn.isArrow) { env.hasThis = true; env.thisVal = thisVal; }
      const frame = this.pushFrame({ name, tag: opts.tag || 'call', env, line: n.line, fn });
      this.stats.calls++;
      try {
        if (n.type === 'Function' && n.name && !n.inferred && !n.isArrow && !n.isMethod) env.declare(n.name, 'function', fn);
        for (let k = 0; k < n.params.length; k++) {
          const p = n.params[k];
          let v = args[k];
          if (v === undefined && p.def) v = yield* this.eval(p.def, env, p.name);
          env.declare(p.name, 'param', v);
        }
        if (n.rest) env.declare(n.rest, 'param', this.alloc(args.slice(n.params.length)));
      } catch (e) { this.popFrame(frame); throw e; }
      const argText = args.map((a) => clip(inspect(a, { depth: 1, max: 4 }), 24)).join(', ');
      if (fn.isAsync) return this.startAsync(fn, frame, env, argText, opts);
      this.snap('call', { name, args: argText, via: opts.tag || 'call', isNew: !!opts.isNew }, n.line);
      let result;
      try { result = yield* this.execBody(fn, env, frame); } catch (e) { this.popFrame(frame); throw e; }
      this.snap('return', { name, value: inspect(result), type: kindOf(result), isNew: !!opts.isNew }, frame.line);
      this.popFrame(frame);
      return result;
    }

    *execBody(fn, env, frame) {
      const n = fn.node;
      if (n.isExpr) { frame.line = n.body.line; return yield* this.eval(n.body, env); }
      this.hoistFunctionScope(n.body.body, env);
      const c = yield* this.execStatements(n.body.body, env);
      if (c.type === 'return') return c.value;
      frame.line = n.body.endLine;
      return undefined;
    }
  }

  return InterpreterClosures;
});

/* ---- js/core/interpreter/calls.js ---- */
/** Calling functions, native and user-written. */
JB.module('pg.jsVisualize.parts.InterpreterCalls', (JB) => {
  const V = JB.require('pg.jsVisualize.values');
  const { Closure, Native, PROTO, isCallable, isObject, inspect } = V;
  const { SHORT } = JB.require('pg.jsVisualize.parts.InterpreterKit');
  const InterpreterClosures = JB.require('pg.jsVisualize.parts.InterpreterClosures');

  class InterpreterCalls extends InterpreterClosures {
    *evalArgs(list, env) {
      const out = [];
      for (const a of list) {
        if (a.type === 'Spread') out.push.apply(out, this.spread(yield* this.eval(a.arg, env), a));
        else out.push(yield* this.eval(a, env));
      }
      return out;
    }

    *evalCall(node, env) {
      const c = node.callee;
      let fn, thisVal;
      if (c.type === 'Member') {
        thisVal = yield* this.eval(c.object, env);
        if (c.optional && thisVal == null) throw SHORT;
        const key = c.computed ? this.propKey(yield* this.eval(c.computed, env)) : c.prop;
        fn = this.getProp(thisVal, key, c);
      } else {
        fn = yield* this.eval(c, env);
      }
      if (node.optional && fn == null) throw SHORT;
      const args = yield* this.evalArgs(node.args, env);
      if (!isCallable(fn)) throw this.thrown('TypeError', this.text(c, 40) + ' is not a function', node);
      return yield* this.callValue(fn, thisVal, args, node, {});
    }

    *evalNew(node, env) {
      const ctor = yield* this.eval(node.callee, env);
      const args = yield* this.evalArgs(node.args, env);
      if (ctor instanceof Native && ctor.construct) return yield* ctor.construct(this, args, node);
      if (ctor instanceof Closure && !ctor.isArrow && !ctor.isAsync && !ctor.node.isMethod) {
        const obj = this.alloc(Object.create(null));
        const proto = this.getProp(ctor, 'prototype', node);
        if (proto) PROTO.set(obj, proto);
        const r = yield* this.callClosure(ctor, obj, args, node, { isNew: true });
        return isObject(r) ? r : obj;
      }
      throw this.thrown('TypeError', this.text(node.callee, 30) + ' is not a constructor', node);
    }

    /* =====================================================================
     * Calls
     * =================================================================== */
    *callValue(fn, thisVal, args, node, opts) {
      if (fn instanceof Native) {
        if (fn.ctorOnly) throw this.thrown('TypeError', 'Class constructor ' + fn.name + ' cannot be invoked without \'new\'', node);
        let frame = null;
        if (fn.frame) frame = this.pushFrame({ name: fn.frameName || fn.name, tag: 'native', line: node ? node.line : this.line });
        try {
          return fn.gen ? yield* fn.impl(this, thisVal, args, node) : fn.impl(this, thisVal, args, node);
        } finally {
          if (frame) this.popFrame(frame);
        }
      }
      if (fn instanceof Closure) return yield* this.callClosure(fn, thisVal, args, node, opts || {});
      throw this.thrown('TypeError', inspect(fn) + ' is not a function', node);
    }
  }

  return InterpreterCalls;
});

/* ---- js/core/interpreter/async.js ---- */
/** async functions: run to an await, then continue as a microtask. */
JB.module('pg.jsVisualize.parts.InterpreterAsync', (JB) => {
  const V = JB.require('pg.jsVisualize.values');
  const { kindOf, inspect } = V;
  const { Thrown } = JB.require('pg.jsVisualize.parts.InterpreterKit');
  const InterpreterCalls = JB.require('pg.jsVisualize.parts.InterpreterCalls');

  class InterpreterAsync extends InterpreterCalls {
    /* ---------- async functions ---------- */
    startAsync(fn, frame, env, argText, opts) {
      const promise = this.newPromise();
      frame.promise = promise;
      frame.gen = this.execBody(fn, env, frame);
      this.snap('call', { name: frame.name, args: argText, via: opts.tag || 'call', async: true, id: promise.id }, fn.node.line);
      this.stepAsync(frame, 'next', undefined);
      return promise;
    }

    stepAsync(frame, mode, value) {
      let r;
      try {
        r = mode === 'next' ? frame.gen.next(value) : frame.gen.throw(new Thrown(value, frame.line));
      } catch (e) {
        if (!(e instanceof Thrown)) throw e;
        this.snap('async-throw', { name: frame.name, error: this.errText(e.value), id: frame.promise.id }, frame.line);
        this.popFrame(frame);
        this.rejectPromise(frame.promise, e.value, { line: frame.line });
        return;
      }
      if (r.done) {
        this.snap('return', { name: frame.name, value: inspect(r.value), type: kindOf(r.value), async: true, id: frame.promise.id }, frame.line);
        this.popFrame(frame);
        this.resolvePromise(frame.promise, r.value, { line: frame.line, by: frame.name });
        return;
      }
      const awaited = r.value.await;
      const line = r.value.node.line;
      this.popFrame(frame);
      this.addReaction(awaited, {
        internal: true, kind: 'await', label: frame.name.replace(/\(\)$/, '') + '() resumes', line,
        onFulfilled: (v) => this.resumeAsync(frame, 'next', v),
        onRejected: (e) => this.resumeAsync(frame, 'throw', e),
      });
      this.snap('await', { name: frame.name, value: inspect(awaited, { depth: 1 }), state: awaited.state, id: awaited.id }, line);
    }

    resumeAsync(frame, mode, value) {
      frame.tag = 'microtask';
      this.pushFrame(frame);
      this.snap('resume', { name: frame.name, value: this.errText(value), mode }, frame.line);
      this.stepAsync(frame, mode, value);
    }
  }

  return InterpreterAsync;
});

/* ---- js/core/interpreter/promises.js ---- */
/** Promises: settling and reactions. */
JB.module('pg.jsVisualize.parts.InterpreterPromises', (JB) => {
  const V = JB.require('pg.jsVisualize.values');
  const { VPromise, isCallable, isPlain, makeError, inspect } = V;
  const { Thrown } = JB.require('pg.jsVisualize.parts.InterpreterKit');
  const InterpreterAsync = JB.require('pg.jsVisualize.parts.InterpreterAsync');

  class InterpreterPromises extends InterpreterAsync {
    /* =====================================================================
     * Promises (spec-shaped: reactions become PromiseReactionJobs)
     * =================================================================== */
    newPromise() { const p = new VPromise(++this.seq.promise); this.alloc(p); return p; }

    promiseResolve(v) {
      if (v instanceof VPromise) return v;
      const p = this.newPromise();
      this.resolvePromise(p, v, { quiet: true });
      return p;
    }

    enqueueMicro(job) { job.id = ++this.seq.job; this.micro.push(job); return job; }

    addReaction(p, r) {
      p.handled = true;
      if (p.state === 'pending') p.reactions.push(r);
      else this.queueReaction(r, p.state, p.value);
    }

    queueReaction(r, state, value) {
      const label = r.kind === 'reaction' || r.kind === 'finally' ? (state === 'fulfilled' ? r.labelOk : r.labelErr) || r.label : r.label;
      this.enqueueMicro({ kind: r.kind, label, line: r.line, run: () => this.reactionJob(r, state, value) });
    }

    *reactionJob(r, state, value) {
      if (r.internal) { (state === 'fulfilled' ? r.onFulfilled : r.onRejected)(value); return; }
      if (r.kind === 'finally') {
        if (isCallable(r.onFinally)) {
          try { yield* this.callValue(r.onFinally, undefined, [], null, { tag: 'microtask', frameName: 'finally callback' }); } catch (e) {
            if (!(e instanceof Thrown)) throw e;
            this.rejectPromise(r.derived, e.value, { line: r.line }); return;
          }
        }
        if (state === 'fulfilled') this.resolvePromise(r.derived, value, { line: r.line }); else this.rejectPromise(r.derived, value, { line: r.line });
        return;
      }
      const handler = state === 'fulfilled' ? r.onFulfilled : r.onRejected;
      if (!isCallable(handler)) {
        if (state === 'fulfilled') this.resolvePromise(r.derived, value, { line: r.line }); else this.rejectPromise(r.derived, value, { line: r.line });
        return;
      }
      let out;
      try { out = yield* this.callValue(handler, undefined, [value], null, { tag: 'microtask', frameName: state === 'fulfilled' ? r.frameOk : r.frameErr }); } catch (e) {
        if (!(e instanceof Thrown)) throw e;
        this.rejectPromise(r.derived, e.value, { line: r.line }); return;
      }
      this.resolvePromise(r.derived, out, { line: r.line });
    }

    resolvePromise(p, value, meta) {
      if (p.resolved) return;
      if (value === p) { this.rejectPromise(p, this.alloc(makeError('TypeError', 'Chaining cycle detected for promise #<Promise>')), meta); return; }
      p.resolved = true;
      const thenFn = isPlain(value) ? value.then : undefined;
      if (value instanceof VPromise || isCallable(thenFn)) {
        // NewPromiseResolveThenableJob: adopting another promise costs an extra microtask
        const line = (meta && meta.line) || this.line;
        this.enqueueMicro({ kind: 'thenable', label: 'adopt promise #' + (value instanceof VPromise ? value.id : '?') + ' → #' + p.id, line, run: () => this.thenableJob(p, value, thenFn, line) });
        if (meta && meta.user) this.snap('settle', { id: p.id, state: 'adopting', value: inspect(value, { depth: 1 }), queued: 1, user: true }, line);
        return;
      }
      this.settle(p, 'fulfilled', value, meta);
    }

    rejectPromise(p, reason, meta) {
      if (p.resolved) return;
      p.resolved = true;
      this.settle(p, 'rejected', reason, meta);
    }
  }

  return InterpreterPromises;
});

/* ---- js/core/interpreter/thenables.js ---- */
/** then, catch, finally and foreign thenables. */
JB.module('pg.jsVisualize.parts.InterpreterThenables', (JB) => {
  const V = JB.require('pg.jsVisualize.values');
  const { Closure, Native, VPromise, isCallable, fnLabel } = V;
  const { clip, Thrown } = JB.require('pg.jsVisualize.parts.InterpreterKit');
  const InterpreterPromises = JB.require('pg.jsVisualize.parts.InterpreterPromises');

  class InterpreterThenables extends InterpreterPromises {
    *thenableJob(p, thenable, thenFn, line) {
      if (thenable instanceof VPromise) {
        this.addReaction(thenable, { internal: true, kind: 'adopt', label: 'settle promise #' + p.id, line, onFulfilled: (v) => this.settle(p, 'fulfilled', v, { line }), onRejected: (e) => this.settle(p, 'rejected', e, { line }) });
        return;
      }
      const res = this.resolvingFn(p, 'resolve'), rej = this.resolvingFn(p, 'reject');
      p.resolved = false;
      try { yield* this.callValue(thenFn, thenable, [res, rej], null, { tag: 'microtask', frameName: 'then()' }); } catch (e) {
        if (!(e instanceof Thrown)) throw e;
        this.rejectPromise(p, e.value, { line });
      }
    }

    settle(p, state, value, meta) {
      if (p.state !== 'pending') return;
      p.state = state; p.value = value;
      const rs = p.reactions; p.reactions = [];
      rs.forEach((r) => this.queueReaction(r, state, value));
      if (state === 'rejected' && !p.handled) this.rejections.push(p);
      const user = !!(meta && meta.user);
      if ((user || rs.length) && !(meta && meta.quiet)) {
        this.snap('settle', { id: p.id, state, value: this.errText(value), queued: rs.length, user, by: (meta && meta.by) || '' }, (meta && meta.line) || this.line);
      }
    }

    resolvingFn(p, kind) {
      return this.alloc(new Native(kind, (I, _t, args, node) => {
        const line = node ? node.line : I.line;
        if (kind === 'resolve') I.resolvePromise(p, args[0], { user: true, line });
        else I.rejectPromise(p, args[0], { user: true, line });
        return undefined;
      }, { frame: true }));
    }

    /** then / catch / finally share one registration path. */
    registerThen(p, method, args, node) {
      const derived = this.newPromise();
      const line = node ? node.line : this.line;
      const nameOf = (f, fallback) => (f instanceof Closure && f.name ? f.name + '()' : fallback);
      let r;
      if (method === 'finally') {
        const l = nameOf(args[0], 'finally callback');
        r = { kind: 'finally', onFinally: args[0], derived, line: this.fnLine(args[0], line), label: l };
      } else {
        const onF = method === 'then' && isCallable(args[0]) ? args[0] : undefined;
        const onR = method === 'catch' ? (isCallable(args[0]) ? args[0] : undefined) : isCallable(args[1]) ? args[1] : undefined;
        const okName = nameOf(onF, 'then callback'), errName = nameOf(onR, 'catch callback');
        r = {
          kind: 'reaction', onFulfilled: onF, onRejected: onR, derived, line: this.fnLine(onF || onR, line),
          label: okName, labelOk: onF ? okName : 'pass-through (no then handler)', labelErr: onR ? errName : 'pass-through (no catch handler)',
          frameOk: okName, frameErr: errName,
        };
      }
      this.addReaction(p, r);
      const handler = method === 'catch' ? args[0] : args[0];
      this.snap('then-register', { method, id: p.id, state: p.state, label: r.label, derived: derived.id, handler: isCallable(handler) ? clip(fnLabel(handler), 30) : 'undefined' }, line);
      return derived;
    }

    fnLine(f, fallback) { return f instanceof Closure ? f.node.line : fallback; }
  }

  return InterpreterThenables;
});

/* ---- js/core/interpreter/timers.js ---- */
/** Virtual timers. */
JB.module('pg.jsVisualize.parts.InterpreterTimers', (JB) => {
  const V = JB.require('pg.jsVisualize.values');
  const { Closure, toNum } = V;
  const InterpreterThenables = JB.require('pg.jsVisualize.parts.InterpreterThenables');

  class InterpreterTimers extends InterpreterThenables {
    /* =====================================================================
     * Timers
     * =================================================================== */
    addTimer(fn, delay, args, node, interval, id) {
      const d = Math.max(0, Math.floor(toNum(delay)) || 0);
      const t = { id: id || ++this.seq.timer, order: ++this.seq.timerOrder, fn, args, delay: d, start: this.now, due: this.now + d, line: node ? node.line : this.line, interval, label: (fn instanceof Closure && fn.name ? fn.name + '()' : (interval ? 'setInterval' : 'setTimeout') + ' callback'), cleared: false };
      this.webapis.push(t);
      return t;
    }

    timerJob(t) {
      return {
        id: ++this.seq.job, kind: 'timer', label: t.label, line: t.line, timerId: t.id,
        run: function* () {
          if (t.cleared) return;
          if (t.interval) this.addTimer(t.fn, t.delay, t.args, { line: t.line }, true, t.id);
          yield* this.callValue(t.fn, undefined, t.args, null, { tag: 'task', frameName: t.label });
        }.bind(this),
      };
    }

    clearTimer(id) {
      let found = false;
      this.webapis = this.webapis.filter((t) => { if (t.id === id) { t.cleared = true; found = true; return false; } return true; });
      this.macro = this.macro.filter((j) => { if (j.timerId === id) { found = true; return false; } return true; });
      return found;
    }
  }

  return InterpreterTimers;
});

/* ---- js/core/interpreter/values-expressions.js ---- */
/** Expressions that make values. */
JB.module('pg.jsVisualize.parts.InterpreterValuesExpressions', (JB) => {
  const V = JB.require('pg.jsVisualize.values');
  const { VPromise, isPlain, toStr } = V;
  const { SHORT } = JB.require('pg.jsVisualize.parts.InterpreterKit');
  const InterpreterTimers = JB.require('pg.jsVisualize.parts.InterpreterTimers');

  class InterpreterValuesExpressions extends InterpreterTimers {
    /** Each kind of expression has its own method, named after it. */
    eval(node, env, nameHint) { return this['eval' + node.type](node, env, nameHint); }

    *evalLiteral(node) { return node.value; }

    *evalTemplate(node, env) {
      let s = node.quasis[0];
      for (let k = 0; k < node.exprs.length; k++) s += toStr(yield* this.eval(node.exprs[k], env), this.src) + node.quasis[k + 1];
      return s;
    }

    *evalIdent(node, env) { return this.lookup(node.name, env, node).value; }

    *evalThis(node, env) {
      for (let e = env; e; e = e.parent) if (e.hasThis) return e.thisVal;
      return undefined;
    }

    *evalArray(node, env) {
      const arr = [];
      for (const el of node.elements) {
        if (el === null) { arr.length++; continue; }
        if (el.type === 'Spread') { const v = yield* this.eval(el.arg, env); arr.push.apply(arr, this.spread(v, el)); }
        else arr.push(yield* this.eval(el, env));
      }
      return this.alloc(arr);
    }

    *evalObject(node, env) {
      const obj = Object.create(null);
      this.alloc(obj);
      for (const p of node.props) {
        if (p.kind === 'spread') { const v = yield* this.eval(p.value, env); if (Array.isArray(v) || typeof v === 'string') Array.from(v).forEach((x, k) => { obj[k] = x; }); else if (isPlain(v)) Object.keys(v).forEach((k) => { obj[k] = v[k]; }); continue; }
        const key = p.computed ? this.propKey(yield* this.eval(p.computed, env)) : p.key;
        obj[key] = yield* this.eval(p.value, env, key);
      }
      return obj;
    }

    *evalFunction(node, env, nameHint) {
      const fn = this.makeClosure(node, env, node.name || nameHint);
      if (node.isArrow) fn.thisVal = undefined;
      return fn;
    }

    *evalMember(node, env) {
      const obj = yield* this.eval(node.object, env);
      if (node.optional && obj == null) throw SHORT;
      const key = node.computed ? this.propKey(yield* this.eval(node.computed, env)) : node.prop;
      return this.getProp(obj, key, node);
    }

    *evalChain(node, env) {
      try { return yield* this.eval(node.expr, env); } catch (e) { if (e === SHORT) return undefined; throw e; }
    }

    *evalAwait(node, env) {
      const v = yield* this.eval(node.arg, env);
      const p = v instanceof VPromise ? v : this.promiseResolve(v);
      return yield { await: p, node };
    }

    *evalSpread(node) { throw this.thrown('SyntaxError', 'Unexpected spread', node); }
  }

  return InterpreterValuesExpressions;
});

/* ---- js/core/interpreter/operator-expressions.js ---- */
/** Expressions built from operators. */
JB.module('pg.jsVisualize.parts.InterpreterOperatorExpressions', (JB) => {
  const V = JB.require('pg.jsVisualize.values');
  const { isCallable, isObject, typeOf, toNum, truthy } = V;
  const InterpreterValuesExpressions = JB.require('pg.jsVisualize.parts.InterpreterValuesExpressions');

  class InterpreterOperatorExpressions extends InterpreterValuesExpressions {
    *evalUnary(node, env) {
      if (node.op === 'typeof' && node.arg.type === 'Ident') {
        const b = env.lookup(node.arg.name);
        if (!b) return 'undefined';
      }
      if (node.op === 'delete') {
        if (node.arg.type !== 'Member') return true;
        const obj = yield* this.eval(node.arg.object, env);
        const key = node.arg.computed ? this.propKey(yield* this.eval(node.arg.computed, env)) : node.arg.prop;
        if (isObject(obj) && !isCallable(obj)) delete obj[key];
        return true;
      }
      const v = yield* this.eval(node.arg, env);
      switch (node.op) {
        case 'typeof': return typeOf(v);
        case '!': return !truthy(v);
        case '-': return -toNum(v, this.src);
        case '+': return toNum(v, this.src);
        case '~': return ~toNum(v, this.src);
        case 'void': return undefined;
        default: throw new Error('op ' + node.op);
      }
    }

    *evalUpdate(node, env) {
      const old = toNum(yield* this.eval(node.arg, env), this.src);
      const nv = node.op === '++' ? old + 1 : old - 1;
      yield* this.assignTo(node.arg, env, nv);
      return node.prefix ? nv : old;
    }

    *evalBinary(node, env) {
      const a = yield* this.eval(node.left, env);
      const b = yield* this.eval(node.right, env);
      return this.binary(node.op, a, b, node);
    }

    *evalLogical(node, env) {
      const a = yield* this.eval(node.left, env);
      if (node.op === '&&') return truthy(a) ? yield* this.eval(node.right, env) : a;
      if (node.op === '||') return truthy(a) ? a : yield* this.eval(node.right, env);
      return a == null ? yield* this.eval(node.right, env) : a;
    }

    *evalCond(node, env) { return truthy(yield* this.eval(node.test, env)) ? yield* this.eval(node.cons, env) : yield* this.eval(node.alt, env); }

    *evalSequence(node, env) { let v; for (const e of node.exprs) v = yield* this.eval(e, env); return v; }

    *evalAssign(node, env) {
      const t = node.target;
      if (node.op === '=') {
        if (t.type === 'Ident') {
          const v = yield* this.eval(node.value, env, t.name);
          this.setVar(t.name, env, v, t);
          return v;
        }
        const obj = yield* this.eval(t.object, env);
        const key = t.computed ? this.propKey(yield* this.eval(t.computed, env)) : t.prop;
        const v = yield* this.eval(node.value, env);
        this.setProp(obj, key, v, t);
        return v;
      }
      if (node.op === '&&=' || node.op === '||=' || node.op === '??=') {
        const cur = yield* this.eval(t, env);
        const go = node.op === '&&=' ? truthy(cur) : node.op === '||=' ? !truthy(cur) : cur == null;
        if (!go) return cur;
        const v = yield* this.eval(node.value, env);
        yield* this.assignTo(t, env, v);
        return v;
      }
      let obj, key;
      let cur;
      if (t.type === 'Ident') cur = this.lookup(t.name, env, t).value;
      else {
        obj = yield* this.eval(t.object, env);
        key = t.computed ? this.propKey(yield* this.eval(t.computed, env)) : t.prop;
        cur = this.getProp(obj, key, t);
      }
      const rhs = yield* this.eval(node.value, env);
      const v = this.binary(node.op.slice(0, -1), cur, rhs, node);
      if (t.type === 'Ident') this.setVar(t.name, env, v, t); else this.setProp(obj, key, v, t);
      return v;
    }
  }

  return InterpreterOperatorExpressions;
});

/* ---- js/core/interpreter/statements.js ---- */
/** Statements. */
JB.module('pg.jsVisualize.parts.InterpreterStatements', (JB) => {
  const V = JB.require('pg.jsVisualize.values');
  const { kindOf, truthy, inspect } = V;
  const { Thrown, Env, NORMAL } = JB.require('pg.jsVisualize.parts.InterpreterKit');
  const InterpreterOperatorExpressions = JB.require('pg.jsVisualize.parts.InterpreterOperatorExpressions');

  class InterpreterStatements extends InterpreterOperatorExpressions {
    *exec(node, env) {
      const top = this.top;
      if (top && top.tag !== 'native') top.line = node.line;
      switch (node.type) {
        case 'Empty': case 'FunctionDecl': return NORMAL;
        case 'VarDecl': {
          for (const d of node.decls) {
            const value = d.init ? yield* this.eval(d.init, env, d.name) : undefined;
            if (node.kind === 'var') { const b = env.lookup(d.name); if (d.init) b.value = value; }
            else { const b = env.vars.get(d.name) || env.declare(d.name, node.kind, undefined, false); b.value = value; b.init = true; }
            if (top) top.line = d.line;
            this.snap('declare', { name: d.name, kind: node.kind, value: inspect(value), type: kindOf(value), hasInit: !!d.init }, d.line);
          }
          return NORMAL;
        }
        case 'ExprStmt': {
          const before = this.steps.length;
          const e = node.expr;
          const v = yield* this.eval(e, env);
          if (top) top.line = node.line;
          if (e.type === 'Assign' || e.type === 'Update') {
            const target = e.type === 'Assign' ? e.target : e.arg;
            const now = e.type === 'Assign' && e.op === '=' ? v : yield* this.eval(target, env);
            this.snap('assign', { target: this.text(target, 40), op: e.op, value: inspect(now), type: kindOf(now) }, node.line);
          } else if (this.steps.length === before) {
            this.snap('expr', { code: this.text(e), value: inspect(v), type: kindOf(v) }, node.line);
          }
          return NORMAL;
        }
        case 'Return': {
          const value = node.arg ? yield* this.eval(node.arg, env) : undefined;
          if (top) top.line = node.line;
          return { type: 'return', value };
        }
        case 'If': {
          const t = truthy(yield* this.eval(node.test, env));
          if (top) top.line = node.line;
          this.snap('branch', { code: this.text(node.test, 48), result: t, hasElse: !!node.alt }, node.line);
          if (t) return yield* this.execChild(node.cons, env);
          if (node.alt) return yield* this.execChild(node.alt, env);
          return NORMAL;
        }
        case 'Block': return yield* this.execStatements(node.body, new Env(env, 'block'));
        case 'For': return yield* this.execFor(node, env);
        case 'ForOf': case 'ForIn': return yield* this.execForOf(node, env);
        case 'While': case 'DoWhile': {
          let iter = 0;
          for (;;) {
            if (node.type === 'While' || iter > 0) {
              const t = truthy(yield* this.eval(node.test, env));
              if (top) top.line = node.line;
              this.snap('loop-test', { code: this.text(node.test, 48), result: t, iter: iter + 1, loop: node.type === 'While' ? 'while' : 'do…while' }, node.type === 'While' ? node.line : node.endLine);
              if (!t) return NORMAL;
            }
            iter++;
            const c = yield* this.execChild(node.body, env);
            if (c.type === 'break') return NORMAL;
            if (c.type === 'return') return c;
          }
        }
        case 'Break': return { type: 'break' };
        case 'Continue': return { type: 'continue' };
        case 'Throw': {
          const v = yield* this.eval(node.arg, env);
          if (top) top.line = node.line;
          this.snap('throw', { value: this.errText(v) }, node.line);
          throw new Thrown(v, node.line);
        }
        case 'Try': return yield* this.execTry(node, env);
        default: throw new Error('Unknown statement ' + node.type);
      }
    }
  }

  return InterpreterStatements;
});

/* ---- js/core/interpreter/blocks.js ---- */
/** Blocks and try. */
JB.module('pg.jsVisualize.parts.InterpreterBlocks', (JB) => {
  const { Thrown, Env, NORMAL } = JB.require('pg.jsVisualize.parts.InterpreterKit');
  const InterpreterStatements = JB.require('pg.jsVisualize.parts.InterpreterStatements');

  class InterpreterBlocks extends InterpreterStatements {
    /* =====================================================================
     * Statements
     * =================================================================== */
    *execStatements(body, env, hoisted) {
      if (!hoisted) this.hoistBlock(body, env);
      const frame = this.stack.slice().reverse().find((f) => f.env);
      const prevEnv = frame ? frame.env : null;
      if (frame) frame.env = env;
      try {
        for (const s of body) {
          const c = yield* this.exec(s, env);
          if (c.type !== 'normal') return c;
        }
        return NORMAL;
      } finally {
        if (frame) frame.env = prevEnv;
      }
    }

    *execChild(node, env) {
      if (node.type === 'Block') return yield* this.execStatements(node.body, new Env(env, 'block'));
      return yield* this.exec(node, env);
    }

    *execTry(node, env) {
      let completion = NORMAL, pending = null;
      try {
        completion = yield* this.execStatements(node.block.body, new Env(env, 'block'));
      } catch (e) {
        if (!(e instanceof Thrown)) throw e;
        if (node.handler) {
          try {
            const cenv = new Env(env, 'block');
            if (node.param) cenv.declare(node.param, 'let', e.value);
            const top = this.top;
            if (top) top.line = node.handler.line;
            this.snap('catch', { name: node.param || '', value: this.errText(e.value) }, node.handler.line);
            completion = yield* this.execStatements(node.handler.body, cenv);
          } catch (e2) {
            if (!(e2 instanceof Thrown)) throw e2;
            pending = e2;
          }
        } else pending = e;
      }
      if (node.finalizer) {
        const f = yield* this.execStatements(node.finalizer.body, new Env(env, 'block'));
        if (f.type !== 'normal') return f;
      }
      if (pending) throw pending;
      return completion;
    }
  }

  return InterpreterBlocks;
});

/* ---- js/core/interpreter/loops.js ---- */
/** Loops. */
JB.module('pg.jsVisualize.parts.InterpreterLoops', (JB) => {
  const V = JB.require('pg.jsVisualize.values');
  const { isPlain, truthy, inspect } = V;
  const { Env, NORMAL } = JB.require('pg.jsVisualize.parts.InterpreterKit');
  const InterpreterBlocks = JB.require('pg.jsVisualize.parts.InterpreterBlocks');

  class InterpreterLoops extends InterpreterBlocks {
    *execFor(node, env) {
      const top = this.top;
      const lexical = node.init && node.init.type === 'VarDecl' && node.init.kind !== 'var';
      let loopEnv = lexical ? new Env(env, 'block') : env;
      const frame = this.stack.slice().reverse().find((f) => f.env);
      const prevEnv = frame ? frame.env : null;
      try {
        if (node.init) {
          if (lexical) { this.hoistBlock([node.init], loopEnv); if (frame) frame.env = loopEnv; }
          yield* this.exec(node.init, loopEnv);
        }
        let iter = 0;
        if (lexical) { loopEnv = loopEnv.copy(); if (frame) frame.env = loopEnv; }
        for (;;) {
          if (node.test) {
            const t = truthy(yield* this.eval(node.test, loopEnv));
            if (top) top.line = node.line;
            this.snap('loop-test', { code: this.text(node.test, 48), result: t, iter: iter + 1, loop: 'for' }, node.line);
            if (!t) break;
          }
          iter++;
          const c = yield* this.execChild(node.body, loopEnv);
          if (c.type === 'break') break;
          if (c.type === 'return') return c;
          if (lexical) { loopEnv = loopEnv.copy(); if (frame) frame.env = loopEnv; }
          if (node.update) { if (top) top.line = node.line; yield* this.eval(node.update, loopEnv); }
        }
        return NORMAL;
      } finally {
        if (frame) frame.env = prevEnv;
      }
    }

    *execForOf(node, env) {
      const top = this.top;
      const right = yield* this.eval(node.right, env);
      let items;
      if (node.type === 'ForOf') {
        if (Array.isArray(right)) items = null; // iterate live, like the array iterator does
        else if (typeof right === 'string') items = Array.from(right);
        else throw this.thrown('TypeError', this.text(node.right, 30) + ' is not iterable', node);
      } else {
        items = right == null ? [] : Array.isArray(right) || typeof right === 'string' ? Object.keys(Array.from(right)) : isPlain(right) ? Object.keys(right) : [];
      }
      const frame = this.stack.slice().reverse().find((f) => f.env);
      const prevEnv = frame ? frame.env : null;
      try {
        for (let k = 0; ; k++) {
          const list = items || right;
          if (k >= list.length) break;
          const value = list[k];
          let iterEnv = env;
          if (node.kind === 'var') env.lookup(node.name).value = value;
          else { iterEnv = new Env(env, 'block'); iterEnv.declare(node.name, node.kind, value); }
          if (frame) frame.env = iterEnv;
          if (top) top.line = node.line;
          this.snap('loop-of', { name: node.name, value: inspect(value), index: k, loop: node.type === 'ForOf' ? 'for…of' : 'for…in' }, node.line);
          const c = yield* this.execChild(node.body, iterEnv);
          if (c.type === 'break') break;
          if (c.type === 'return') return c;
        }
        return NORMAL;
      } finally {
        if (frame) frame.env = prevEnv;
      }
    }
  }

  return InterpreterLoops;
});

/* ---- js/core/interpreter/event-loop.js ---- */
/** The event loop: script, microtasks, then one task at a time. */
JB.module('pg.jsVisualize.parts.InterpreterEventLoop', (JB) => {
  const { Thrown } = JB.require('pg.jsVisualize.parts.InterpreterKit');
  const InterpreterLoops = JB.require('pg.jsVisualize.parts.InterpreterLoops');

  class InterpreterEventLoop extends InterpreterLoops {
    /* =====================================================================
     * Program + event loop
     * =================================================================== */
    *main(ast) {
      const first = ast.body.find((s) => s.type !== 'FunctionDecl' && s.type !== 'Empty');
      const frame = this.pushFrame({ name: '(global)', tag: 'script', env: this.global, line: first ? first.line : 1 });
      const hoisted = this.hoistFunctionScope(ast.body, this.global).concat(this.hoistBlock(ast.body, this.global).filter((n) => n.kind === 'function').map((n) => n.name));
      this.snap('start', { hoisted: hoisted.join(', ') }, first ? first.line : null);
      try {
        yield* this.execStatements(ast.body, this.global, true);
      } catch (e) {
        if (!(e instanceof Thrown)) throw e;
        this.uncaught(e);
      }
      this.stack = [];
      void frame;
      this.phase = 'idle';
      this.snap('script-end', { micro: this.micro.length, macro: this.macro.length, timers: this.webapis.length }, null);
      yield* this.eventLoop();
    }

    *eventLoop() {
      for (;;) {
        yield* this.drainMicrotasks();
        this.reportRejections();
        if (this.macro.length) {
          const job = this.macro.shift();
          this.phase = 'macro';
          this.stats.macro++;
          this.snap('pick-macro', { label: job.label, left: this.macro.length }, job.line);
          yield* this.runJob(job);
          continue;
        }
        if (this.webapis.length) {
          const due = Math.min.apply(null, this.webapis.map((t) => t.due));
          let advanced = due > this.now ? due - this.now : 0;
          this.now = Math.max(this.now, due);
          const ready = this.webapis.filter((t) => t.due <= this.now).sort((a, b) => a.due - b.due || a.order - b.order);
          this.phase = 'timer';
          ready.forEach((t) => {
            this.webapis.splice(this.webapis.indexOf(t), 1);
            this.macro.push(this.timerJob(t));
            this.snap('timer-fire', { label: t.label, delay: t.delay, now: this.now, advanced, id: t.id, interval: t.interval }, t.line);
            advanced = 0;
          });
          continue;
        }
        this.phase = 'done';
        this.snap('done', { logs: this.logs.length, micro: this.stats.micro, macro: this.stats.macro }, null);
        return;
      }
    }

    *drainMicrotasks() {
      while (this.micro.length) {
        const job = this.micro.shift();
        this.phase = 'micro';
        this.stats.micro++;
        this.snap('pick-micro', { label: job.label, left: this.micro.length }, job.line);
        yield* this.runJob(job);
      }
    }

    *runJob(job) {
      try { yield* job.run(); } catch (e) {
        if (!(e instanceof Thrown)) throw e;
        this.uncaught(e);
      }
      this.stack = [];
    }

    uncaught(e) {
      const text = 'Uncaught ' + this.errText(e.value);
      this.log('error', text, e.line);
      this.stack = [];
      this.snap('uncaught', { error: this.errText(e.value) }, e.line || null);
    }

    reportRejections() {
      const list = this.rejections.splice(0);
      list.forEach((p) => {
        if (p.handled) return;
        p.handled = true;
        this.log('error', 'Uncaught (in promise) ' + this.errText(p.value), null);
        this.snap('unhandled', { error: this.errText(p.value), id: p.id }, null);
      });
    }
  }

  return InterpreterEventLoop;
});

/* ---- js/core/interpreter/json.js ---- */
/** Values to and from JSON. */
JB.module('pg.jsVisualize.parts.InterpreterJson', (JB) => {
  const V = JB.require('pg.jsVisualize.values');
  const { VPromise, isCallable, isPlain, isError } = V;
  const InterpreterEventLoop = JB.require('pg.jsVisualize.parts.InterpreterEventLoop');

  class InterpreterJson extends InterpreterEventLoop {
    jsonStringify(v, indent) {
      const conv = (x, seen) => {
        if (x === undefined || isCallable(x)) return undefined;
        if (x instanceof VPromise) return {};
        if (Array.isArray(x)) { if (seen.has(x)) throw this.thrown('TypeError', 'Converting circular structure to JSON'); seen.add(x); const r = x.map((e) => { const c = conv(e, seen); return c === undefined ? null : c; }); seen.delete(x); return r; }
        if (isPlain(x)) { if (seen.has(x)) throw this.thrown('TypeError', 'Converting circular structure to JSON'); seen.add(x); const r = {}; (isError(x) ? [] : Object.keys(x)).forEach((k) => { const c = conv(x[k], seen); if (c !== undefined) r[k] = c; }); seen.delete(x); return r; }
        return x;
      };
      const out = JSON.stringify(conv(v, new Set()), null, typeof indent === 'number' ? indent : typeof indent === 'string' ? indent : undefined);
      return out;
    }

    fromNative(x) {
      if (Array.isArray(x)) return this.alloc(x.map((e) => this.fromNative(e)));
      if (x && typeof x === 'object') { const o = this.alloc(Object.create(null)); Object.keys(x).forEach((k) => { o[k] = this.fromNative(x[k]); }); return o; }
      return x;
    }
  }

  return InterpreterJson;
});

/* ---- js/core/interpreter/array-methods.js ---- */
/** Array.prototype. */
JB.module('pg.jsVisualize.parts.InterpreterArrayMethods', (JB) => {
  const V = JB.require('pg.jsVisualize.values');
  const { isCallable, toNum, truthy } = V;
  const InterpreterJson = JB.require('pg.jsVisualize.parts.InterpreterJson');

  class InterpreterArrayMethods extends InterpreterJson {
    arrayMethods(lib) {
      lib.array = Object.create(null);
      lib.array.push = lib.nat('push', (I, t, a, n) => lib.arr(I, t, n, 'push').push.apply(t, a));
      lib.array.pop = lib.nat('pop', (I, t, a, n) => lib.arr(I, t, n, 'pop').pop());
      lib.array.shift = lib.nat('shift', (I, t, a, n) => lib.arr(I, t, n, 'shift').shift());
      lib.array.unshift = lib.nat('unshift', (I, t, a, n) => lib.arr(I, t, n, 'unshift').unshift.apply(t, a));
      lib.array.join = lib.nat('join', (I, t, a, n) => lib.arr(I, t, n, 'join').map((x) => (x == null ? '' : lib.S(I, x))).join(a[0] === undefined ? ',' : lib.S(I, a[0])));
      lib.array.indexOf = lib.nat('indexOf', (I, t, a, n) => lib.arr(I, t, n, 'indexOf').indexOf(a[0], a[1]));
      lib.array.lastIndexOf = lib.nat('lastIndexOf', (I, t, a, n) => lib.arr(I, t, n, 'lastIndexOf').lastIndexOf(a[0]));
      lib.array.includes = lib.nat('includes', (I, t, a, n) => lib.arr(I, t, n, 'includes').includes(a[0], a[1]));
      lib.array.slice = lib.nat('slice', (I, t, a, n) => I.alloc(lib.arr(I, t, n, 'slice').slice(a[0], a[1])));
      lib.array.splice = lib.nat('splice', (I, t, a, n) => I.alloc(lib.arr(I, t, n, 'splice').splice.apply(t, a.length ? [toNum(a[0]), a.length > 1 ? toNum(a[1]) : t.length].concat(a.slice(2)) : [])));
      lib.array.concat = lib.nat('concat', (I, t, a, n) => I.alloc(lib.arr(I, t, n, 'concat').concat.apply(t, a)));
      lib.array.reverse = lib.nat('reverse', (I, t, a, n) => lib.arr(I, t, n, 'reverse').reverse());
      lib.array.fill = lib.nat('fill', (I, t, a, n) => lib.arr(I, t, n, 'fill').fill(a[0], a[1], a[2]));
      lib.array.at = lib.nat('at', (I, t, a, n) => { const k = toNum(a[0]); return lib.arr(I, t, n, 'at')[k < 0 ? t.length + k : k]; });
      lib.array.toString = lib.nat('toString', (I, t) => lib.S(I, t));
      lib.array.flat = lib.nat('flat', (I, t, a, n) => I.alloc(lib.arr(I, t, n, 'flat').flat(a[0] === undefined ? 1 : toNum(a[0]))));
    }

    arrayCallbacks(lib) {
      lib.array.forEach = lib.gen('forEach', function* (I, t, a, n) { lib.arr(I, t, n, 'forEach'); const f = lib.cb(I, a[0], 'forEach', n); for (let k = 0; k < t.length; k++) if (k in t) yield* lib.call(I, f, [t[k], k, t], n); return undefined; });
      lib.array.map = lib.gen('map', function* (I, t, a, n) { lib.arr(I, t, n, 'map'); const f = lib.cb(I, a[0], 'map', n); const out = I.alloc(new Array(t.length)); for (let k = 0; k < t.length; k++) if (k in t) out[k] = yield* lib.call(I, f, [t[k], k, t], n); return out; });
      lib.array.filter = lib.gen('filter', function* (I, t, a, n) { lib.arr(I, t, n, 'filter'); const f = lib.cb(I, a[0], 'filter', n); const out = I.alloc([]); for (let k = 0; k < t.length; k++) if (k in t && truthy(yield* lib.call(I, f, [t[k], k, t], n))) out.push(t[k]); return out; });
      lib.array.find = lib.gen('find', function* (I, t, a, n) { lib.arr(I, t, n, 'find'); const f = lib.cb(I, a[0], 'find', n); for (let k = 0; k < t.length; k++) if (truthy(yield* lib.call(I, f, [t[k], k, t], n))) return t[k]; return undefined; });
      lib.array.findIndex = lib.gen('findIndex', function* (I, t, a, n) { lib.arr(I, t, n, 'findIndex'); const f = lib.cb(I, a[0], 'findIndex', n); for (let k = 0; k < t.length; k++) if (truthy(yield* lib.call(I, f, [t[k], k, t], n))) return k; return -1; });
      lib.array.some = lib.gen('some', function* (I, t, a, n) { lib.arr(I, t, n, 'some'); const f = lib.cb(I, a[0], 'some', n); for (let k = 0; k < t.length; k++) if (truthy(yield* lib.call(I, f, [t[k], k, t], n))) return true; return false; });
      lib.array.every = lib.gen('every', function* (I, t, a, n) { lib.arr(I, t, n, 'every'); const f = lib.cb(I, a[0], 'every', n); for (let k = 0; k < t.length; k++) if (!truthy(yield* lib.call(I, f, [t[k], k, t], n))) return false; return true; });
      lib.array.reduce = lib.gen('reduce', function* (I, t, a, n) {
        lib.arr(I, t, n, 'reduce'); const f = lib.cb(I, a[0], 'reduce', n);
        let k = 0, acc;
        if (a.length > 1) acc = a[1]; else { if (!t.length) throw I.thrown('TypeError', 'Reduce of empty array with no initial value', n); acc = t[0]; k = 1; }
        for (; k < t.length; k++) acc = yield* lib.call(I, f, [acc, t[k], k, t], n);
        return acc;
      });
      lib.array.sort = lib.gen('sort', function* (I, t, a, n) {
        lib.arr(I, t, n, 'sort');
        const f = a[0];
        // insertion sort so a user comparator runs through the interpreter (stable, like V8's TimSort)
        for (let k = 1; k < t.length; k++) {
          const x = t[k]; let j = k - 1;
          for (; j >= 0; j--) {
            const c = isCallable(f) ? toNum(yield* lib.call(I, f, [t[j], x], n)) : (lib.S(I, t[j]) > lib.S(I, x) ? 1 : -1);
            if (c > 0) t[j + 1] = t[j]; else break;
          }
          t[j + 1] = x;
        }
        return t;
      });
    }
  }

  return InterpreterArrayMethods;
});

/* ---- js/core/interpreter/methods.js ---- */
/** Methods of strings, numbers, promises, objects and functions. */
JB.module('pg.jsVisualize.parts.InterpreterMethods', (JB) => {
  const V = JB.require('pg.jsVisualize.values');
  const { Native, VPromise, isCallable, isPlain, toStr, toNum, inspect } = V;
  const InterpreterArrayMethods = JB.require('pg.jsVisualize.parts.InterpreterArrayMethods');

  class InterpreterMethods extends InterpreterArrayMethods {
    buildMethods() {
      const lib = {}; // shared by the steps below
      lib.nat = (name, impl, opts) => new Native(name, impl, opts);
      lib.gen = (name, impl) => new Native(name, impl, { gen: true });
      lib.arr = (I, t, node, name) => { if (!Array.isArray(t)) throw I.thrown('TypeError', 'Array.prototype.' + name + ' called on non-array', node); return t; };
      lib.cb = (I, f, name, node) => { if (!isCallable(f)) throw I.thrown('TypeError', inspect(f) + ' is not a function', node); return f; };
      lib.call = (I, f, args, node) => I.callValue(f, undefined, args, node, { frameName: 'callback' });
      lib.S = (I, v) => toStr(v, I.src);
      this.arrayMethods(lib);
      this.arrayCallbacks(lib);
      this.stringMethods(lib);
      this.otherMethods(lib);

      return { array: lib.array, string: lib.string, number: lib.number, promise: lib.promise, object: lib.object, fn: lib.fn };
    }

    stringMethods(lib) {
      lib.string = Object.create(null);
      const strM = (name, fn) => { lib.string[name] = lib.nat(name, (I, t, a) => fn(I, String(t), a)); };
      strM('toUpperCase', (I, s) => s.toUpperCase());
      strM('toLowerCase', (I, s) => s.toLowerCase());
      strM('trim', (I, s) => s.trim());
      strM('trimStart', (I, s) => s.trimStart());
      strM('trimEnd', (I, s) => s.trimEnd());
      strM('includes', (I, s, a) => s.includes(lib.S(I, a[0]), a[1]));
      strM('startsWith', (I, s, a) => s.startsWith(lib.S(I, a[0])));
      strM('endsWith', (I, s, a) => s.endsWith(lib.S(I, a[0])));
      strM('indexOf', (I, s, a) => s.indexOf(lib.S(I, a[0]), a[1]));
      strM('slice', (I, s, a) => s.slice(a[0], a[1]));
      strM('substring', (I, s, a) => s.substring(a[0], a[1]));
      strM('charAt', (I, s, a) => s.charAt(a[0] || 0));
      strM('at', (I, s, a) => { const k = toNum(a[0]); return s[k < 0 ? s.length + k : k]; });
      strM('split', (I, s, a) => I.alloc(a[0] === undefined ? [s] : s.split(lib.S(I, a[0]), a[1])));
      strM('padStart', (I, s, a) => s.padStart(toNum(a[0]), a[1] === undefined ? ' ' : lib.S(I, a[1])));
      strM('padEnd', (I, s, a) => s.padEnd(toNum(a[0]), a[1] === undefined ? ' ' : lib.S(I, a[1])));
      strM('repeat', (I, s, a) => s.repeat(toNum(a[0])));
      strM('replace', (I, s, a) => s.replace(lib.S(I, a[0]), () => lib.S(I, a[1])));
      strM('replaceAll', (I, s, a) => s.split(lib.S(I, a[0])).join(lib.S(I, a[1])));
      strM('concat', (I, s, a) => s.concat.apply(s, a.map((x) => lib.S(I, x))));
      strM('toString', (I, s) => s);
    }

    otherMethods(lib) {
      lib.number = Object.create(null);
      lib.number.toFixed = lib.nat('toFixed', (I, t, a) => Number(t).toFixed(a[0] || 0));
      lib.number.toString = lib.nat('toString', (I, t, a) => (typeof t === 'number' ? t.toString(a[0] || 10) : String(t)));

      lib.promise = Object.create(null);
      const thenLike = (method) => lib.nat(method, (I, t, a, n) => {
        if (!(t instanceof VPromise)) throw I.thrown('TypeError', 'Method Promise.prototype.' + method + ' called on incompatible receiver ' + inspect(t), n);
        return I.registerThen(t, method, a, n);
      }, { frame: true, frameName: 'promise.' + method });
      lib.promise.then = thenLike('then');
      lib.promise.catch = thenLike('catch');
      lib.promise.finally = thenLike('finally');

      lib.object = Object.create(null);
      lib.object.hasOwnProperty = lib.nat('hasOwnProperty', (I, t, a) => isPlain(t) && Object.prototype.hasOwnProperty.call(t, I.propKey(a[0])));
      lib.object.toString = lib.nat('toString', (I, t) => lib.S(I, t));

      lib.fn = Object.create(null);
      lib.fn.call = lib.gen('call', function* (I, t, a, n) { return yield* I.callValue(t, a[0], a.slice(1), n, {}); });
      lib.fn.apply = lib.gen('apply', function* (I, t, a, n) { return yield* I.callValue(t, a[0], Array.isArray(a[1]) ? a[1] : [], n, {}); });
      lib.fn.bind = lib.nat('bind', (I, t, a) => {
        const target = t, bound = a[0], pre = a.slice(1);
        const b = new Native('bound ' + (target.name || ''), function* (I2, _t, args, n) { return yield* I2.callValue(target, bound, pre.concat(args), n, {}); }, { gen: true });
        return I.alloc(b);
      });
      lib.fn.toString = lib.nat('toString', (I, t) => lib.S(I, t));
    }
  }

  return InterpreterMethods;
});

/* ---- js/core/interpreter/builtin-promise.js ---- */
/** The Promise constructor and its combinators. */
JB.module('pg.jsVisualize.parts.InterpreterBuiltinPromise', (JB) => {
  const V = JB.require('pg.jsVisualize.values');
  const { isCallable, inspect } = V;
  const { Thrown } = JB.require('pg.jsVisualize.parts.InterpreterKit');
  const InterpreterMethods = JB.require('pg.jsVisualize.parts.InterpreterMethods');

  class InterpreterBuiltinPromise extends InterpreterMethods {
    builtinPromise(lib) {
      /* ---------- Promise ---------- */
      lib.PromiseCtor = lib.nat('Promise', null, {
        ctorOnly: true,
        construct: function* (I2, args, node) {
          const exec = args[0];
          if (!isCallable(exec)) throw I2.thrown('TypeError', 'Promise resolver ' + inspect(exec) + ' is not a function', node);
          const p = I2.newPromise();
          I2.snap('promise-new', { id: p.id }, node.line);
          try {
            yield* I2.callValue(exec, undefined, [I2.resolvingFn(p, 'resolve'), I2.resolvingFn(p, 'reject')], node, { frameName: 'executor', tag: 'call' });
          } catch (e) {
            if (!(e instanceof Thrown)) throw e;
            I2.rejectPromise(p, e.value, { user: true, line: node.line });
          }
          return p;
        },
      });
      lib.PromiseCtor.props.resolve = lib.nat('resolve', (I2, _t, args) => I2.promiseResolve(args[0]));
      lib.PromiseCtor.props.reject = lib.nat('reject', (I2, _t, args) => { const p = I2.newPromise(); I2.rejectPromise(p, args[0], { quiet: true }); return p; });
      const combinator = (name) => lib.nat(name, (I2, _t, args, node) => {
        const list = args[0];
        if (!Array.isArray(list)) throw I2.thrown('TypeError', inspect(list) + ' is not iterable (Promise.' + name + ' needs an array here)', node);
        const result = I2.newPromise();
        const values = I2.alloc(new Array(list.length));
        let remaining = list.length;
        const line = node ? node.line : I2.line;
        if (!remaining && name !== 'race') I2.resolvePromise(result, values, { line });
        list.forEach((item, k) => {
          const p = I2.promiseResolve(item);
          I2.addReaction(p, {
            internal: true, kind: 'reaction', label: 'Promise.' + name + ' [' + k + ']', line,
            onFulfilled: (v) => {
              if (name === 'race') { I2.resolvePromise(result, v, { line }); return; }
              if (name === 'allSettled') { const o = I2.alloc(Object.create(null)); o.status = 'fulfilled'; o.value = v; values[k] = o; } else values[k] = v;
              if (--remaining === 0) I2.resolvePromise(result, values, { line });
            },
            onRejected: (e) => {
              if (name === 'allSettled') { const o = I2.alloc(Object.create(null)); o.status = 'rejected'; o.reason = e; values[k] = o; if (--remaining === 0) I2.resolvePromise(result, values, { line }); return; }
              I2.rejectPromise(result, e, { line });
            },
          });
        });
        return result;
      });
      ['all', 'race', 'allSettled'].forEach((n) => { lib.PromiseCtor.props[n] = combinator(n); });
    }
  }

  return InterpreterBuiltinPromise;
});

/* ---- js/core/interpreter/builtins.js ---- */
/** Global objects and functions. */
JB.module('pg.jsVisualize.parts.InterpreterBuiltins', (JB) => {
  const V = JB.require('pg.jsVisualize.values');
  const { Native, isCallable, toStr, toNum, truthy, inspect } = V;
  const { Env } = JB.require('pg.jsVisualize.parts.InterpreterKit');
  const InterpreterBuiltinPromise = JB.require('pg.jsVisualize.parts.InterpreterBuiltinPromise');

  class InterpreterBuiltins extends InterpreterBuiltinPromise {
    /* =====================================================================
     * Built-ins (a deliberately small, well-behaved standard library)
     * =================================================================== */
    builtins() {
      const lib = {}; // shared by the steps below
      const I = this;
      const env = new Env(null, 'builtin', 'Built-ins');
      lib.nat = (name, impl, opts) => new Native(name, impl, opts);
      lib.obj = (props) => { const o = Object.create(null); Object.assign(o, props); return o; };
      lib.need = (fn, what, node) => { if (!isCallable(fn)) throw I.thrown('TypeError', what + ': ' + inspect(fn) + ' is not a function', node); };
      this.builtinConsole(lib);
      this.builtinTimers(lib);
      this.builtinPromise(lib);
      this.builtinErrorsAndMath(lib);
      this.builtinObjectAndArray(lib);

      const clock = lib.nat('now', (I2) => I2.now);
      const define = (name, value) => env.declare(name, 'builtin', value);
      define('console', lib.consoleObj);
      define('setTimeout', lib.timer('setTimeout', false));
      define('setInterval', lib.timer('setInterval', true));
      define('clearTimeout', lib.clear('clearTimeout'));
      define('clearInterval', lib.clear('clearInterval'));
      define('queueMicrotask', lib.queueMicrotask);
      define('Promise', lib.PromiseCtor);
      ['Error', 'TypeError', 'RangeError', 'ReferenceError', 'SyntaxError'].forEach((n) => define(n, lib.errorCtor(n)));
      define('Math', lib.math);
      define('JSON', lib.json);
      define('Object', lib.objectCtor);
      define('Array', lib.arrayCtor);
      define('String', lib.nat('String', (I2, _t, args) => (args.length ? toStr(args[0], I2.src) : '')));
      define('Number', lib.nat('Number', (I2, _t, args) => (args.length ? toNum(args[0], I2.src) : 0)));
      define('Boolean', lib.nat('Boolean', (I2, _t, args) => truthy(args[0])));
      define('parseInt', lib.nat('parseInt', (I2, _t, args) => parseInt(toStr(args[0]), args[1] === undefined ? undefined : toNum(args[1]))));
      define('parseFloat', lib.nat('parseFloat', (I2, _t, args) => parseFloat(toStr(args[0]))));
      define('isNaN', lib.nat('isNaN', (I2, _t, args) => isNaN(toNum(args[0]))));
      define('Date', lib.obj({ now: clock }));
      define('performance', lib.obj({ now: clock }));
      define('Function', lib.nat('Function', (I2, _t, _a, node) => { throw I2.thrown('EvalError', 'Function() is disabled in this sandbox', node); }));
      define('undefined', undefined);
      define('NaN', NaN);
      define('Infinity', Infinity);
      define('globalThis', lib.obj({}));

      this.methods = this.buildMethods();
      void I;
      return env;
    }
  }

  return InterpreterBuiltins;
});

/* ---- js/core/interpreter/builtin-library.js ---- */
/** console, timers, errors, Math, Object and Array. */
JB.module('pg.jsVisualize.parts.InterpreterBuiltinLibrary', (JB) => {
  const V = JB.require('pg.jsVisualize.values');
  const { Closure, isCallable, isObject, isPlain, makeError, toStr, toNum, formatArgs } = V;
  const { clip } = JB.require('pg.jsVisualize.parts.InterpreterKit');
  const InterpreterBuiltins = JB.require('pg.jsVisualize.parts.InterpreterBuiltins');

  class InterpreterBuiltinLibrary extends InterpreterBuiltins {
    builtinConsole(lib) {
      const logger = (level) => lib.nat(level, (I2, _t, args, node) => {
        const text = formatArgs(args);
        I2.log(level === 'log' || level === 'info' || level === 'debug' ? 'log' : level === 'warn' ? 'warn' : 'error', text, node && node.line);
        I2.snap('log', { text: clip(text, 80), level, method: 'console.' + level }, node ? node.line : I2.line);
        return undefined;
      }, { frame: true, frameName: 'console.' + level });
      lib.consoleObj = lib.obj({ log: logger('log'), info: logger('info'), warn: logger('warn'), error: logger('error'), debug: logger('debug') });
    }

    builtinTimers(lib) {
      lib.timer = (name, interval) => lib.nat(name, (I2, _t, args, node) => {
        lib.need(args[0], name, node);
        const t = I2.addTimer(args[0], args[1], args.slice(2), node, interval);
        I2.snap('timer-register', { fn: name, label: t.label, delay: t.delay, id: t.id, interval }, node ? node.line : I2.line);
        return t.id;
      }, { frame: true });
      lib.clear = (name) => lib.nat(name, (I2, _t, args, node) => {
        const ok = I2.clearTimer(toNum(args[0]));
        I2.snap('timer-clear', { fn: name, id: toNum(args[0]), found: ok }, node ? node.line : I2.line);
        return undefined;
      }, { frame: true });

      lib.queueMicrotask = lib.nat('queueMicrotask', (I2, _t, args, node) => {
        lib.need(args[0], 'queueMicrotask', node);
        const fn = args[0];
        const label = fn instanceof Closure && fn.name ? fn.name + '()' : 'queueMicrotask callback';
        I2.enqueueMicro({ kind: 'queueMicrotask', label, line: I2.fnLine(fn, node ? node.line : I2.line), run: () => I2.callValue(fn, undefined, [], null, { tag: 'microtask', frameName: label }) });
        I2.snap('micro-register', { label }, node ? node.line : I2.line);
        return undefined;
      }, { frame: true });
    }

    builtinErrorsAndMath(lib) {
      /* ---------- Errors ---------- */
      lib.errorCtor = (name) => {
        const make = (I2, args) => I2.alloc(makeError(name, args[0] === undefined ? '' : toStr(args[0], I2.src)));
        return lib.nat(name, (I2, _t, args) => make(I2, args), { construct: function* (I2, args) { return make(I2, args); } });
      };

      /* ---------- Math / JSON / misc ---------- */
      lib.math = lib.obj({ PI: Math.PI, E: Math.E });
      ['floor', 'ceil', 'round', 'abs', 'sqrt', 'pow', 'max', 'min', 'trunc', 'sign', 'cbrt', 'log', 'exp', 'sin', 'cos', 'hypot'].forEach((m) => {
        lib.math[m] = lib.nat(m, (I2, _t, args) => Math[m].apply(null, args.map((a) => toNum(a, I2.src))));
      });
      lib.math.random = lib.nat('random', (I2) => I2.rand());

      lib.json = lib.obj({
        stringify: lib.nat('stringify', (I2, _t, args) => I2.jsonStringify(args[0], args[2])),
        parse: lib.nat('parse', (I2, _t, args, node) => {
          try { return I2.fromNative(JSON.parse(toStr(args[0]))); } catch (e) { throw I2.thrown('SyntaxError', e.message, node); }
        }),
      });
    }

    builtinObjectAndArray(lib) {
      lib.objectCtor = lib.nat('Object', (I2, _t, args) => (isObject(args[0]) ? args[0] : I2.alloc(Object.create(null))));
      lib.objectCtor.props.keys = lib.nat('keys', (I2, _t, args) => I2.alloc(Array.isArray(args[0]) ? Object.keys(args[0]) : isPlain(args[0]) ? Object.keys(args[0]) : typeof args[0] === 'string' ? Object.keys(Array.from(args[0])) : []));
      lib.objectCtor.props.values = lib.nat('values', (I2, _t, args) => I2.alloc(Array.isArray(args[0]) ? args[0].slice() : isPlain(args[0]) ? Object.keys(args[0]).map((k) => args[0][k]) : []));
      lib.objectCtor.props.entries = lib.nat('entries', (I2, _t, args) => I2.alloc((isPlain(args[0]) || Array.isArray(args[0]) ? Object.keys(args[0]) : []).map((k) => I2.alloc([k, args[0][k]]))));
      lib.objectCtor.props.assign = lib.nat('assign', (I2, _t, args) => { const t = args[0]; args.slice(1).forEach((s) => { if (isPlain(s)) Object.keys(s).forEach((k) => { t[k] = s[k]; }); }); return t; });
      lib.objectCtor.props.freeze = lib.nat('freeze', (I2, _t, args) => args[0]);

      lib.arrayCtor = lib.nat('Array', (I2, _t, args) => I2.alloc(args.length === 1 && typeof args[0] === 'number' ? new Array(args[0]) : args.slice()), { construct: function* (I2, args) { return I2.alloc(args.length === 1 && typeof args[0] === 'number' ? new Array(args[0]) : args.slice()); } });
      lib.arrayCtor.props.isArray = lib.nat('isArray', (I2, _t, args) => Array.isArray(args[0]));
      lib.arrayCtor.props.from = lib.nat('from', function* (I2, _t, args, node) {
        const src = args[0];
        let arr = Array.isArray(src) || typeof src === 'string' ? Array.from(src) : isPlain(src) && typeof src.length === 'number' ? new Array(src.length).fill(undefined) : [];
        if (isCallable(args[1])) { const out = []; for (let k = 0; k < arr.length; k++) out.push(yield* I2.callValue(args[1], undefined, [arr[k], k], node, { frameName: 'mapFn' })); arr = out; }
        return I2.alloc(arr);
      }, { gen: true });
      lib.arrayCtor.props.of = lib.nat('of', (I2, _t, args) => I2.alloc(args.slice()));
    }
  }

  return InterpreterBuiltinLibrary;
});

/* ---- js/core/interpreter.js ---- */
/**
 * Interpreter: executes a program and records a step-by-step timeline of the
 * JavaScript runtime: call stack, scopes, heap, Web APIs (timers), the
 * microtask and macrotask queues, the event loop phase and console output.
 *
 * Why an interpreter instead of eval? Tracing real execution with eval cannot
 * observe the call stack or the queues, and it runs untrusted code on the page.
 * This tree-walking interpreter is sandboxed (no access to the page), fully
 * deterministic (virtual clock, seeded Math.random) and models the parts of the
 * spec that the visualizer teaches:
 *   - execution contexts / frames, hoisting, TDZ, block scope and per-iteration `let`
 *   - promise jobs (then/catch/finally, resolve-with-thenable costs an extra tick)
 *   - async/await (an await always resumes in a later microtask)
 *   - HTML event loop: run a task, then drain ALL microtasks, then the next task;
 *     timers sit in the Web APIs area until their delay elapses
 * Statements and expressions are generators so an `await` can suspend an async
 * function mid-way; the event loop resumes it later.
 *
 *   const r = new Interpreter().run(source);   // { steps, error, limited }
 *
 * Pure and DOM-free; extends Emitter and emits 'step' for each snapshot.
 */
JB.module('pg.jsVisualize.Interpreter', (JB) => {
  const { parse } = JB.require('pg.jsVisualize.parser');
  const { JSError } = JB.require('pg.jsVisualize.lexer');
  const { StepLimit, Thrown, Env } = JB.require('pg.jsVisualize.parts.InterpreterKit');
  const InterpreterBuiltinLibrary = JB.require('pg.jsVisualize.parts.InterpreterBuiltinLibrary');

  class Interpreter extends InterpreterBuiltinLibrary {
    constructor(opts) {
      super();
      this.opts = Object.assign({ maxSteps: 2500, maxDepth: 100, seed: 7 }, opts);
    }

    /* =====================================================================
     * Public API
     * =================================================================== */
    run(source) {
      this.src = String(source == null ? '' : source);
      this.steps = []; this.logs = []; this.stack = [];
      this.micro = []; this.macro = []; this.webapis = [];
      this.rejections = [];
      this.now = 0; this.phase = 'script'; Env.seq = 0;
      this.seq = { frame: 0, job: 0, timer: 0, log: 0, heap: 0, promise: 0, timerOrder: 0 };
      this.stats = { micro: 0, macro: 0, maxDepth: 0, calls: 0 };
      this.ids = new WeakMap();
      this.limited = false;
      this.rand = JB.math.rng(this.opts.seed);
      let ast;
      try { ast = parse(this.src); } catch (e) {
        if (e instanceof JSError) return { steps: [], error: { name: e.name, message: e.message, line: e.line, col: e.col, phase: 'parse' }, limited: false };
        throw e;
      }
      this.global = new Env(this.builtins(), 'global', 'Global');
      try {
        const g = this.main(ast);
        let r = g.next();
        while (!r.done) r = g.next(); // the top level never awaits; guard anyway
      } catch (e) {
        if (e instanceof StepLimit) {
          this.limited = true;
          this.stack = [];
          this.phase = 'done';
          this.snap('limit', { max: this.opts.maxSteps }, null, true);
        } else if (e instanceof Thrown) {
          this.snap('uncaught', { error: this.errText(e.value) }, e.line || null, true);
        } else {
          return { steps: this.steps, error: { name: 'InternalError', message: 'The visualizer could not trace this program (' + (e && e.message) + ')', line: 0, col: 0, phase: 'run' }, limited: false };
        }
      }
      return { steps: this.steps, error: null, limited: this.limited };
    }
  }

  Interpreter.Env = Env;
  Interpreter.Thrown = Thrown;
  return Interpreter;
});

/* ---- js/core/narrator.js ---- */
/**
 * Narrator: turns a recorded step into a human sentence in the chosen language.
 * Pure: picks a template variant from data/i18n.js and fills its {placeholders}.
 */
JB.module('pg.jsVisualize.narrator', (JB) => {
  const i18n = JB.require('pg.jsVisualize.i18n');
  const REF_TYPES = new Set(['array', 'object', 'function', 'promise', 'error']);

  /** Fill {name} placeholders; unknown keys stay visible so gaps are obvious in review. */
  const format = (tpl, params) => String(tpl).replace(/\{(\w+)\}/g, (m, k) => (params && params[k] !== undefined && params[k] !== null ? String(params[k]) : m));

  const dict = (lang) => i18n[lang] || i18n.en;

  /** Which template variant describes this step. */
  function keyFor(step) {
    const p = step.params || {};
    switch (step.type) {
      case 'start': return p.hoisted ? 'start.hoisted' : 'start';
      case 'declare': return !p.hasInit ? 'declare.noinit' : REF_TYPES.has(p.type) ? 'declare.ref' : 'declare';
      case 'branch': return p.result ? 'branch.true' : p.hasElse ? 'branch.false.else' : 'branch.false.skip';
      case 'loop-test': return p.result ? 'loop-test.true' : 'loop-test.false';
      case 'call': return p.async ? 'call.async' : p.isNew ? 'call.new' : p.via === 'task' ? 'call.task' : p.via === 'microtask' ? 'call.microtask' : 'call';
      case 'return': return p.async ? 'return.async' : p.isNew ? 'return.new' : 'return';
      case 'timer-register': return p.interval ? 'timer-register.interval' : 'timer-register';
      case 'timer-clear': return p.found ? 'timer-clear.found' : 'timer-clear.missing';
      case 'timer-fire': return p.advanced > 0 ? 'timer-fire.advanced' : 'timer-fire';
      case 'then-register': return p.state === 'pending' ? 'then-register.pending' : 'then-register.settled';
      case 'settle': return p.state === 'adopting' ? 'settle.adopting' : p.queued > 0 ? 'settle.queued' : 'settle.none';
      case 'await': return p.state === 'pending' ? 'await.pending' : 'await.settled';
      case 'resume': return p.mode === 'throw' ? 'resume.throw' : 'resume';
      case 'script-end': return p.micro + p.macro + p.timers > 0 ? 'script-end' : 'script-end.sync';
      case 'catch': return p.name ? 'catch' : 'catch.anon';
      default: return step.type;
    }
  }

  function narrate(step, lang) {
    if (!step) return '';
    const d = dict(lang);
    const key = keyFor(step);
    const tpl = d.steps[key] || i18n.en.steps[key] || step.type;
    const p = Object.assign({}, step.params);
    ['state', 'type'].forEach((k) => { if (p[k] && d.words[p[k]]) p[k] = d.words[p[k]]; });
    return format(tpl, p);
  }

  const ui = (lang, key, params) => {
    const d = dict(lang);
    const v = key.split('.').reduce((o, k) => (o ? o[k] : undefined), d.ui);
    const fallback = key.split('.').reduce((o, k) => (o ? o[k] : undefined), i18n.en.ui);
    return format(v !== undefined ? v : fallback !== undefined ? fallback : key, params);
  };

  return { narrate, keyFor, format, ui };
});

/* ---- js/core/session/auto-player.js ---- */
/** Plays a session step by step. */
JB.module('pg.jsVisualize.parts.SessionAutoPlayer', (JB) => {
  const Emitter = JB.require('core.Emitter');

  class AutoPlayer extends Emitter {
    /**
     * @param {Session} session
     * @param {{ schedule?: (fn, ms) => any, cancel?: (id) => void, base?: number }} [opts]
     */
    constructor(session, opts) {
      super();
      this.session = session;
      this.opts = Object.assign({ base: 1500, schedule: (fn, ms) => setTimeout(fn, ms), cancel: (id) => clearTimeout(id) }, opts);
      this.speed = 1; this.playing = false; this.timer = null;
    }
    get interval() { return Math.round(this.opts.base / this.speed); }

    play() {
      if (!this.session.loaded) return false;
      if (this.session.atEnd) this.session.first();
      if (this.playing) return true;
      this.playing = true;
      this.emit('play');
      this._schedule();
      return true;
    }
    pause(reason) {
      if (!this.playing) return false;
      this.playing = false;
      if (this.timer != null) this.opts.cancel(this.timer);
      this.timer = null;
      this.emit('pause', reason || 'user');
      return true;
    }
    toggle() { return this.playing ? (this.pause(), false) : this.play(); }

    setSpeed(s) {
      this.speed = s > 0 ? s : 1;
      this.emit('speed', this.speed);
      if (this.playing) { this.opts.cancel(this.timer); this._schedule(); }
    }

    _schedule() {
      this.timer = this.opts.schedule(() => this._tick(), this.interval);
    }
    _tick() {
      this.timer = null;
      if (!this.playing) return;
      if (this.session.canNext) this.session.next();
      if (this.session.canNext) this._schedule();
      else { this.pause('end'); this.emit('end'); }
    }
  }

  return { AutoPlayer };
});

/* ---- js/core/session/walk.js ---- */
/** A traced program and the position in it. */
JB.module('pg.jsVisualize.parts.SessionWalk', (JB) => {
  const Emitter = JB.require('core.Emitter');
  const Interpreter = JB.require('pg.jsVisualize.Interpreter');
  const { clamp } = JB.require('math');

  class Session extends Emitter {
    constructor(opts) {
      super();
      this.opts = Object.assign({ maxSteps: 2500 }, opts);
      this.steps = []; this.index = -1; this.error = null; this.limited = false; this.source = '';
    }

    /** Trace `source`. Returns { ok, error, total }. Emits 'load' then the first 'step'. */
    load(source) {
      const r = new Interpreter({ maxSteps: this.opts.maxSteps }).run(source);
      this.source = source;
      this.steps = r.steps; this.error = r.error; this.limited = r.limited;
      this.index = -1;
      this.emit('load', { steps: this.steps, error: this.error, limited: this.limited, total: this.steps.length });
      if (this.steps.length) this.go(0);
      return { ok: !this.error, error: this.error, total: this.steps.length, limited: this.limited };
    }

    clear() { this.steps = []; this.index = -1; this.error = null; this.limited = false; this.emit('clear'); }

    get total() { return this.steps.length; }
    get current() { return this.steps[this.index] || null; }
    get loaded() { return this.steps.length > 0; }
    get canNext() { return this.index < this.steps.length - 1; }
    get canPrev() { return this.index > 0; }
    get atEnd() { return this.loaded && !this.canNext; }

    go(i) {
      if (!this.steps.length) return false;
      const next = clamp(Math.round(i), 0, this.steps.length - 1);
      if (next === this.index) return false;
      const prev = this.index;
      this.index = next;
      this.emit('step', { step: this.steps[next], prevStep: this.steps[prev] || null, index: next, prev, total: this.steps.length, direction: next > prev ? 1 : -1 });
      return true;
    }
    next() { return this.go(this.index + 1); }
    prev() { return this.go(this.index - 1); }
    first() { return this.go(0); }
    last() { return this.go(this.steps.length - 1); }
  }

  return { Session };
});

/* ---- js/core/session.js ---- */
/**
 * Session: owns one traced run (the timeline of steps) and the cursor into it.
 * AutoPlayer: advances a Session on a schedule (injected, so tests are deterministic).
 * Both are pure Emitters; views subscribe to 'load' | 'step' | 'clear' and
 * 'play' | 'pause' | 'end' | 'speed'.
 */
JB.module('pg.jsVisualize.session', (JB) => {
  const { Session } = JB.require('pg.jsVisualize.parts.SessionWalk');
  const { AutoPlayer } = JB.require('pg.jsVisualize.parts.SessionAutoPlayer');

  return { Session, AutoPlayer };
});

/* ---- js/core/highlight.js ---- */
/**
 * Syntax highlighter for the editor overlay. Reuses the interpreter's lexer in
 * tolerant mode so colouring always matches how the code will be parsed.
 * Pure: returns an HTML string (every source character escaped, wrapped in
 * <span class="tk-*">). Multi-line tokens are split per line so each line's
 * markup is balanced.
 */
JB.module('pg.jsVisualize.highlight', (JB) => {
  const { tokenize } = JB.require('pg.jsVisualize.lexer');
  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ESC[c]);
  const LITERALS = new Set(['true', 'false', 'null', 'undefined', 'NaN', 'Infinity']);
  const BUILTINS = new Set(['console', 'Promise', 'setTimeout', 'setInterval', 'clearTimeout', 'clearInterval', 'queueMicrotask', 'Math', 'JSON', 'Object', 'Array', 'String', 'Number', 'Boolean', 'Error', 'TypeError', 'RangeError', 'Date', 'performance']);

  function classify(t, prev, next) {
    switch (t.type) {
      case 'keyword': return LITERALS.has(t.value) ? 'lit' : (t.value === 'this' ? 'lit' : 'kw');
      case 'num': return 'num';
      case 'string': case 'template': return 'str';
      case 'comment': return 'com';
      case 'error': return 'err';
      case 'punc': return 'punc';
      case 'name':
        if (prev && prev.type === 'punc' && (prev.value === '.' || prev.value === '?.')) return next && next.type === 'punc' && next.value === '(' ? 'fn' : 'prop';
        if (next && next.type === 'punc' && next.value === '(') return 'fn';
        if (LITERALS.has(t.value)) return 'lit';
        if (BUILTINS.has(t.value)) return 'bi';
        return 'id';
      default: return '';
    }
  }

  const wrap = (cls, text) => text.split('\n').map((part) => (part ? '<span class="tk-' + cls + '">' + esc(part) + '</span>' : '')).join('\n');

  /** @returns {string} highlighted HTML for `src` */
  function highlight(src) {
    src = String(src == null ? '' : src);
    const toks = tokenize(src, { tolerant: true, comments: true });
    let out = '', last = 0;
    const code = toks.filter((t) => t.type !== 'comment');
    const at = new Map(code.map((t, k) => [t, k]));
    toks.forEach((t) => {
      out += esc(src.slice(last, t.start));
      let prev = null, next = null;
      if (t.type === 'name') { const k = at.get(t); prev = code[k - 1]; next = code[k + 1]; }
      const cls = classify(t, prev, next);
      const text = src.slice(t.start, t.end);
      out += cls && cls !== 'id' && cls !== 'punc' ? wrap(cls, text) : esc(text);
      last = t.end;
    });
    out += esc(src.slice(last));
    return out;
  }

  return { highlight, esc };
});

/* ---- js/ui/tween.js ---- */
/**
 * Number tween for readouts (virtual clock, counters, step index). Runs on the
 * shared ticker, cancels a previous tween on the same element and jumps
 * straight to the value when the user prefers reduced motion.
 *
 *   JB.pg.jsVisualize.tween(el, 120, { format: (v) => v + ' ms' });
 */
JB.module('pg.jsVisualize.tween', (JB) => {
  const { ease } = JB.require('math');
  const running = new WeakMap();

  function tween(el, to, opts) {
    if (!el) return;
    const o = Object.assign({ duration: 450, format: (v) => String(Math.round(v)) }, opts);
    const stop = running.get(el);
    if (stop) stop();
    const from = parseFloat(el.dataset.value || '0') || 0;
    el.dataset.value = String(to);
    if (from === to || JB.dom.prefersReducedMotion()) { el.textContent = o.format(to); running.delete(el); return; }
    const t0 = performance.now();
    const off = JB.core.ticker.add(() => {
      const t = Math.min(1, (performance.now() - t0) / o.duration);
      el.textContent = o.format(from + (to - from) * ease.outCubic(t));
      if (t >= 1) { off(); running.delete(el); el.textContent = o.format(to); }
    });
    running.set(el, off);
  }
  return tween;
});

/* ---- js/ui/keyed-list.js ---- */
/**
 * KeyedList: renders an array of items into a container, keyed by id, so items
 * that persist between steps keep their DOM node. New items enter (staggered),
 * removed items leave (animated, then detached), changed items flash.
 * Every panel (stack frames, queues, variables, heap, console) uses this, which
 * is what makes stepping forward AND backward animate consistently.
 *
 *   const list = new KeyedList(ul, { key: (d) => d.id, render: (d) => li, update: (li, d) => …, patch: (li, d, i) => … }).mount();
 *   list.set(items);
 */
JB.module('pg.jsVisualize.KeyedList', (JB) => {
  const Component = JB.require('core.Component');

  class KeyedList extends Component {
    static defaults = {
      key: (d) => d.id,
      sig: (d) => JSON.stringify(d),
      render: null,          // (d, i) => Element
      update: null,          // (el, d, i, prev) => void   when sig changed
      patch: null,           // (el, d, i) => void         every set()
      empty: null,           // () => Element shown when there are no items
      onRemove: null,        // (el) => void               after the leave animation
      stagger: 45, leaveMs: 300, enterMs: 700,
    };

    init() {
      this.map = new Map();
      this.emptyEl = null;
      if (this.opts.empty) { this.emptyEl = this.opts.empty(); this.emptyEl.classList.add('jsv-empty-slot'); this.el.appendChild(this.emptyEl); }
    }

    live(node) {
      while (node && (node.dataset.leaving || node === this.emptyEl)) node = node.nextElementSibling;
      return node;
    }

    set(items) {
      const o = this.opts;
      const reduced = JB.dom.prefersReducedMotion();
      const keys = new Set(items.map(o.key));
      this.map.forEach((rec, k) => { if (!keys.has(k)) { this.map.delete(k); this.leave(rec.el, reduced); } });
      let entering = 0, prev = null;
      items.forEach((d, i) => {
        const k = o.key(d);
        const sig = o.sig(d);
        let rec = this.map.get(k);
        if (!rec) {
          const el = o.render(d, i);
          el.dataset.key = k;
          if (!reduced) {
            el.classList.add('is-entering');
            const delay = entering++ * o.stagger;
            el.style.setProperty('--d', delay + 'ms');
            this.later(() => el.classList.remove('is-entering'), o.enterMs + delay);
          }
          rec = { el, sig, data: d };
          this.map.set(k, rec);
        } else if (rec.sig !== sig) {
          const before = rec.data;
          rec.sig = sig; rec.data = d;
          if (o.update) o.update(rec.el, d, i, before);
          if (!reduced) JB.dom.replay(rec.el, 'is-changed');
        } else rec.data = d;
        if (o.patch) o.patch(rec.el, d, i);
        const want = prev ? this.live(prev.nextElementSibling) : this.live(this.el.firstElementChild);
        if (want !== rec.el) this.el.insertBefore(rec.el, want || null);
        prev = rec.el;
      });
      if (this.emptyEl) this.emptyEl.hidden = items.length > 0;
      return this;
    }

    leave(el, reduced) {
      el.classList.remove('is-entering', 'is-changed');
      el.dataset.leaving = '1';
      el.setAttribute('aria-hidden', 'true');
      const done = () => { el.remove(); if (this.opts.onRemove) this.opts.onRemove(el); };
      if (reduced) { done(); return; }
      el.style.setProperty('--h', el.offsetHeight + 'px');
      el.classList.add('is-leaving');
      this.later(done, this.opts.leaveMs);
    }

    clear() { return this.set([]); }
    get size() { return this.map.size; }
    elementFor(key) { const r = this.map.get(key); return r ? r.el : null; }
  }
  return KeyedList;
});

/* ---- js/ui/code-editor/view.js ---- */
/** Drawing: highlighted code, gutter and line bands. */
JB.module('pg.jsVisualize.parts.CodeEditorView', (JB) => {
  const Component = JB.require('core.Component');
  const { highlight } = JB.require('pg.jsVisualize.highlight');

  class CodeEditorView extends Component {
    get lineHeight() { return parseFloat(getComputedStyle(this.pre).lineHeight) || 21; }
    get padTop() { return parseFloat(getComputedStyle(this.pre).paddingTop) || 0; }

    render() {
      const v = this.input.value;
      this.code.innerHTML = highlight(v) + '\n';
      const n = v.split('\n').length;
      if (n !== this.lines) {
        this.lines = n;
        let html = '';
        for (let k = 1; k <= n; k++) html += '<span data-line="' + k + '">' + k + '</span>';
        this.gutter.innerHTML = html;
        this.markGutter();
      }
    }

    markGutter() {
      this.gutter.querySelectorAll('.is-active, .is-error').forEach((s) => s.classList.remove('is-active', 'is-error'));
      const a = this.active && this.gutter.children[this.active - 1];
      if (a) a.classList.add('is-active');
      const e = this.errorLine && this.gutter.children[this.errorLine - 1];
      if (e) e.classList.add('is-error');
    }

    placeBand(band, line) {
      band.hidden = !line;
      if (!line) return;
      band.style.transform = 'translateY(' + (this.padTop + (line - 1) * this.lineHeight) + 'px)';
      band.style.height = this.lineHeight + 'px';
    }

    /** Highlight the line being executed (null clears) and keep it in view. */
    setActiveLine(line, kind) {
      const prev = this.active;
      this.active = line || null;
      this.band.dataset.kind = kind || '';
      this.placeBand(this.band, this.active);
      if (this.active && prev !== this.active) JB.dom.replay(this.band, 'is-moved');
      this.markGutter();
      if (this.active) this.reveal(this.active);
    }

    setErrorLine(line) {
      this.errorLine = line || null;
      this.placeBand(this.errBand, this.errorLine);
      this.markGutter();
      if (this.errorLine) this.reveal(this.errorLine);
    }

    reveal(line) {
      const s = this.scroller, lh = this.lineHeight;
      const y = this.padTop + (line - 1) * lh;
      if (y >= s.scrollTop + lh && y + 2 * lh <= s.scrollTop + s.clientHeight) return;
      const top = Math.max(0, y - s.clientHeight / 2 + lh / 2);
      if (typeof s.scrollTo === 'function') s.scrollTo({ top, behavior: JB.dom.prefersReducedMotion() ? 'auto' : 'smooth' });
      else s.scrollTop = top;
    }

    selectLine(line) {
      const lines = this.input.value.split('\n');
      let start = 0;
      for (let k = 0; k < line - 1; k++) start += lines[k].length + 1;
      this.focus();
      this.input.setSelectionRange(start, start + (lines[line - 1] || '').length);
    }
  }

  return CodeEditorView;
});

/* ---- js/ui/code-editor.js ---- */
/**
 * CodeEditor: a dependency-free code editor for this playground.
 * A transparent <textarea> (real editing, undo, selection, IME, mobile keyboards)
 * sits exactly over a syntax-highlighted <pre>; both live in one scroll box, so
 * they can never drift apart. Adds a line-number gutter, an animated
 * "current line" band, an error line, Tab / Shift+Tab indentation and
 * auto-indent on Enter. Replaces the previous Monaco CDN dependency.
 *
 *   const ed = new CodeEditor(host).mount();  ed.setValue(src);  ed.setActiveLine(4);  ed.on('change', fn)
 */
JB.module('pg.jsVisualize.CodeEditor', (JB) => {
  const { h } = JB.require('dom');
  const CodeEditorView = JB.require('pg.jsVisualize.parts.CodeEditorView');

  const INDENT = '  ';

  class CodeEditor extends CodeEditorView {
    static defaults = { label: 'JavaScript source code' };

    init() {
      this.el.classList.add('jsv-ed');
      this.gutter = h('div', { class: 'jsv-ed-gutter', 'aria-hidden': 'true' });
      this.band = h('div', { class: 'jsv-ed-band', 'aria-hidden': 'true', hidden: true });
      this.errBand = h('div', { class: 'jsv-ed-band is-error', 'aria-hidden': 'true', hidden: true });
      this.code = h('code');
      this.pre = h('pre', { class: 'jsv-ed-hl', 'aria-hidden': 'true' }, this.code);
      this.input = h('textarea', { class: 'jsv-ed-input', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', autocorrect: 'off', wrap: 'off', 'aria-label': this.opts.label, 'data-gramm': 'false' });
      this.scroller = h('div', { class: 'jsv-ed-scroll' },
        h('div', { class: 'jsv-ed-inner' }, this.gutter, h('div', { class: 'jsv-ed-code' }, this.band, this.errBand, this.pre, this.input)));
      this.el.appendChild(this.scroller);
      this.active = null; this.errorLine = null;
      this.listen(this.input, 'input', () => { this.render(); this.emit('change', this.input.value); });
      this.listen(this.input, 'keydown', (e) => this.onKey(e));
      this.listen(this.input, 'focus', () => this.el.classList.add('is-focused'));
      this.listen(this.input, 'blur', () => this.el.classList.remove('is-focused'));
      this.listen(this.gutter, 'click', (e) => { const n = e.target.closest('[data-line]'); if (n) this.selectLine(+n.dataset.line); });
      this.render();
    }

    getValue() { return this.input.value; }
    setValue(v) { this.input.value = String(v == null ? '' : v); this.render(); this.scroller.scrollTop = 0; this.scroller.scrollLeft = 0; }
    focus() { this.input.focus({ preventScroll: true }); }

    /** Insert text at the selection, keeping the browser's undo stack when possible. */
    insert(text) {
      const t = this.input;
      let ok = false;
      try { ok = document.execCommand && document.execCommand('insertText', false, text); } catch (e) { ok = false; }
      if (!ok) {
        t.setRangeText(text, t.selectionStart, t.selectionEnd, 'end');
        t.dispatchEvent(new Event('input', { bubbles: true }));
      }
    }

    onKey(e) {
      const t = this.input;
      if (e.key === 'Escape') { t.blur(); return; }
      if (e.key === 'Tab' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        const v = t.value, s = t.selectionStart, en = t.selectionEnd;
        const lineStart = v.lastIndexOf('\n', s - 1) + 1;
        if (e.shiftKey) {
          if (v.slice(lineStart, lineStart + INDENT.length) === INDENT) {
            t.setSelectionRange(lineStart, lineStart + INDENT.length);
            this.insert('');
            t.setSelectionRange(Math.max(lineStart, s - INDENT.length), Math.max(lineStart, en - INDENT.length));
          }
          return;
        }
        if (s !== en && v.slice(s, en).includes('\n')) {
          const block = v.slice(lineStart, en);
          t.setSelectionRange(lineStart, en);
          this.insert(block.split('\n').map((l) => INDENT + l).join('\n'));
          return;
        }
        this.insert(INDENT);
        return;
      }
      if (e.key === 'Enter' && !e.metaKey && !e.ctrlKey && !e.altKey && !e.shiftKey) {
        const v = t.value, s = t.selectionStart;
        const lineStart = v.lastIndexOf('\n', s - 1) + 1;
        const line = v.slice(lineStart, s);
        let indent = (line.match(/^\s*/) || [''])[0];
        if (/[{[(]\s*$/.test(line)) indent += INDENT;
        e.preventDefault();
        this.insert('\n' + indent);
      }
    }
  }
  return CodeEditor;
});

/* ---- js/ui/segmented.js ---- */
/**
 * Segmented: wires a shared .jb-seg group (buttons with data-value) with a
 * sliding thumb and aria-pressed state. Emits 'change' with the chosen value.
 */
JB.module('pg.jsVisualize.Segmented', (JB) => {
  const Component = JB.require('core.Component');

  class Segmented extends Component {
    init() {
      this.buttons = Array.from(this.el.querySelectorAll('button[data-value]'));
      this.thumb = document.createElement('span');
      this.thumb.className = 'jb-seg-thumb';
      this.el.prepend(this.thumb);
      this.value = null;
      this.listen(this.el, 'click', 'button[data-value]', (e, b) => { if (b.dataset.value !== this.value) { this.select(b.dataset.value); this.emit('change', this.value); } });
      this.listen(window, 'resize', () => this.move());
      if (typeof ResizeObserver !== 'undefined') this.observe(new ResizeObserver(() => this.move())).observe(this.el);
    }

    select(value) {
      this.value = String(value);
      this.buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.value === this.value)));
      this.move();
    }

    move() {
      const on = this.buttons.find((b) => b.dataset.value === this.value) || this.buttons[0];
      if (!on || !on.offsetWidth) return;
      this.thumb.style.width = on.offsetWidth + 'px';
      this.thumb.style.transform = 'translateX(' + (on.offsetLeft - 3) + 'px)';
    }
  }
  return Segmented;
});

/* ---- js/ui/transport.js ---- */
/**
 * Transport: first / back / play-pause / next / last, the step counter, the
 * timeline scrubber and the speed control. Stateless about the run itself:
 * it emits intents ('first' | 'prev' | 'toggle' | 'next' | 'last' | 'seek' | 'speed')
 * and main.js feeds it the session state through render().
 */
JB.module('pg.jsVisualize.Transport', (JB) => {
  const Component = JB.require('core.Component');
  const Segmented = JB.require('pg.jsVisualize.Segmented');
  const { qs } = JB.require('dom');

  class Transport extends Component {
    static defaults = { t: (k) => k };

    init() {
      this.btn = {};
      this.el.querySelectorAll('[data-act]').forEach((b) => { this.btn[b.dataset.act] = b; });
      this.listen(this.el, 'click', '[data-act]', (e, b) => this.emit(b.dataset.act));
      this.scrub = qs('[data-scrub]', this.el);
      this.now = qs('[data-step-now]', this.el);
      this.total = qs('[data-step-total]', this.el);
      this.badge = qs('[data-auto]', this.el);
      this.listen(this.scrub, 'input', () => { this.fill(); this.emit('seek', +this.scrub.value); });
      this.speed = new Segmented(qs('[data-speed]', this.el)).mount();
      this.speed.on('change', (v) => this.emit('speed', parseFloat(v)));
      this.addCleanup(() => this.speed.destroy());
      this.state = { index: -1, total: 0, playing: false };
      this.render(this.state);
    }

    fill() {
      const max = +this.scrub.max || 0;
      this.scrub.style.setProperty('--fill', (max ? (+this.scrub.value / max) * 100 : 0) + '%');
    }

    render(s) {
      this.state = Object.assign(this.state, s);
      const { index, total, playing } = this.state;
      const loaded = total > 0;
      this.btn.first.disabled = this.btn.prev.disabled = !loaded || index <= 0;
      this.btn.next.disabled = this.btn.last.disabled = !loaded || index >= total - 1;
      this.btn.toggle.disabled = !loaded;
      this.btn.toggle.setAttribute('aria-pressed', String(!!playing));
      this.btn.toggle.querySelector('i').className = 'fa-solid ' + (playing ? 'fa-pause' : 'fa-play');
      this.btn.toggle.querySelector('[data-label]').textContent = this.opts.t(playing ? 'pause' : 'play');
      this.scrub.disabled = !loaded;
      this.scrub.max = String(Math.max(0, total - 1));
      this.scrub.value = String(Math.max(0, index));
      this.scrub.setAttribute('aria-valuetext', loaded ? this.opts.t('step') + ' ' + (index + 1) + ' / ' + total : '');
      this.fill();
      JB.pg.jsVisualize.tween(this.now, loaded ? index + 1 : 0, { duration: 250 });
      this.total.textContent = String(total);
      this.badge.hidden = !playing;
    }

    relabel() { this.render({}); }
  }
  return Transport;
});

/* ---- js/ui/stack-view.js ---- */
/**
 * StackView: the call stack, newest frame on top. Frames slide in when pushed
 * and out when popped; the running frame is emphasised.
 */
JB.module('pg.jsVisualize.StackView', (JB) => {
  const Component = JB.require('core.Component');
  const KeyedList = JB.require('pg.jsVisualize.KeyedList');
  const { h } = JB.require('dom');

  const ICON = { script: 'fa-globe', call: 'fa-code', task: 'fa-clock', microtask: 'fa-bolt', native: 'fa-gear' };
  const TAG = { script: 'global', call: '', task: 'macrotask', microtask: 'microtask', native: 'built-in' };

  class StackView extends Component {
    static defaults = { t: (k) => k };

    init() {
      this.list = new KeyedList(this.el, {
        key: (f) => f.id,
        sig: (f) => f.name + '|' + f.tag,
        render: (f) => this.frameEl(f),
        update: (el, f) => this.fill(el, f),
        patch: (el, f, i) => {
          el.classList.toggle('is-top', i === 0);
          el.querySelector('.jsv-frame-line').textContent = f.line ? 'L' + f.line : '';
        },
        empty: () => h('li', { class: 'jsv-empty' }, h('i', { class: 'fa-solid fa-layer-group', 'aria-hidden': 'true' }), h('span', { 'data-empty': '' })),
      }).mount();
      this.addCleanup(() => this.list.destroy());
      this.relabel();
    }

    frameEl(f) {
      const el = h('li', { class: 'jsv-frame' },
        h('i', { class: 'jsv-frame-ic fa-solid', 'aria-hidden': 'true' }),
        h('span', { class: 'jsv-frame-name' }),
        h('span', { class: 'jsv-frame-tag' }),
        h('span', { class: 'jsv-frame-line jb-tag' }));
      this.fill(el, f);
      return el;
    }

    fill(el, f) {
      el.dataset.tag = f.tag;
      el.querySelector('.jsv-frame-ic').className = 'jsv-frame-ic fa-solid ' + (ICON[f.tag] || ICON.call);
      el.querySelector('.jsv-frame-name').textContent = f.name;
      const tag = el.querySelector('.jsv-frame-tag');
      tag.textContent = TAG[f.tag] || '';
      tag.hidden = !TAG[f.tag];
    }

    render(step) {
      const frames = step ? step.stack.slice().reverse() : [];
      this.list.set(frames);
      this.emit('depth', frames.length);
    }

    relabel() { this.el.querySelector('[data-empty]').textContent = this.opts.t('stackEmpty'); }
  }
  return StackView;
});

/* ---- js/ui/memory-view/kit.js ---- */
/** Shared by the parts of memory-view.js. */
JB.module('pg.jsVisualize.parts.MemoryViewKit', () => {
  const SCOPE_KEY = { local: 'scopeLocal', closure: 'scopeClosure', block: 'scopeBlock', global: 'scopeGlobal' };

  return { SCOPE_KEY };
});

/* ---- js/ui/memory-view/objects.js ---- */
/** Heap objects. */
JB.module('pg.jsVisualize.parts.MemoryViewObjects', (JB) => {
  const Component = JB.require('core.Component');
  const { h, qs } = JB.require('dom');

  class MemoryViewObjects extends Component {
    /* ---------- heap ---------- */
    objEl(o) {
      const el = h('article', { class: 'jsv-obj', 'data-heap-id': o.id },
        h('header', { class: 'jsv-obj-head' }, h('span', { class: 'jsv-obj-id' }, '#' + o.id), h('b', { class: 'jsv-obj-label' }), h('span', { class: 'jsv-obj-kind' })),
        h('div', { class: 'jsv-obj-entries' }));
      this.fillObj(el, o);
      return el;
    }

    fillObj(el, o) {
      el.dataset.kind = o.kind;
      qs('.jsv-obj-label', el).textContent = o.label;
      qs('.jsv-obj-kind', el).textContent = o.kind;
      const box = qs('.jsv-obj-entries', el);
      box.textContent = '';
      box.hidden = !o.entries.length;
      o.entries.forEach((e) => {
        box.append(h('div', { class: 'jsv-entry', 'data-type': e.type },
          h('span', { class: 'jsv-entry-k' }, e.k),
          e.ref ? h('span', { class: 'jsv-entry-v' }, h('button', { type: 'button', class: 'jsv-ref', 'data-ref': e.ref, 'aria-label': 'Reference to heap object #' + e.ref }, '#' + e.ref), ' ', e.text) : h('span', { class: 'jsv-entry-v' }, e.text)));
      });
    }
  }

  return MemoryViewObjects;
});

/* ---- js/ui/memory-view/scopes.js ---- */
/** Scopes and their variables. */
JB.module('pg.jsVisualize.parts.MemoryViewScopes', (JB) => {
  const KeyedList = JB.require('pg.jsVisualize.KeyedList');
  const { h, qs, replay } = JB.require('dom');
  const { SCOPE_KEY } = JB.require('pg.jsVisualize.parts.MemoryViewKit');
  const MemoryViewObjects = JB.require('pg.jsVisualize.parts.MemoryViewObjects');

  class MemoryViewScopes extends MemoryViewObjects {
    /* ---------- scopes ---------- */
    scopeEl(g) {
      const ul = h('ul', { class: 'jsv-vars', role: 'list' });
      const el = h('section', { class: 'jsv-scope' },
        h('header', { class: 'jsv-scope-head' }, h('span', { class: 'jsv-scope-kind' }), h('span', { class: 'jsv-scope-name' })),
        ul);
      const list = new KeyedList(ul, {
        key: (v) => v.name,
        sig: (v) => v.kind + '|' + v.type + '|' + v.text + '|' + v.ref,
        render: (v) => this.varEl(v),
        update: (li, v) => { this.fillVar(li, v); replay(qs('.jsv-val', li), 'jsv-pop'); },
        stagger: 35,
      }).mount();
      this.inner.set(el, list);
      this.fillScope(el, g);
      return el;
    }

    fillScope(el, g) {
      el.dataset.kind = g.kind;
      qs('.jsv-scope-kind', el).textContent = this.opts.t(SCOPE_KEY[g.kind] || 'scopeBlock');
      qs('.jsv-scope-name', el).textContent = g.kind === 'local' || g.kind === 'closure' ? g.name : '';
      this.inner.get(el).set(g.vars);
    }

    varEl(v) {
      const li = h('li', { class: 'jsv-var' }, h('span', { class: 'jsv-var-kind' }), h('b', { class: 'jsv-var-name' }), h('span', { class: 'jsv-val' }));
      this.fillVar(li, v);
      return li;
    }

    fillVar(li, v) {
      li.dataset.type = v.type;
      qs('.jsv-var-kind', li).textContent = v.kind === 'function' ? 'fn' : v.kind;
      qs('.jsv-var-name', li).textContent = v.name;
      const val = qs('.jsv-val', li);
      val.textContent = '';
      if (v.tdz) val.append(h('span', { class: 'jsv-tdz', 'data-tip': 'Temporal dead zone: declared but not initialised yet' }, this.opts.t('uninit')));
      else if (v.ref) val.append(h('button', { type: 'button', class: 'jsv-ref', 'data-ref': v.ref, 'aria-label': 'Reference to heap object #' + v.ref }, '#' + v.ref), h('span', { class: 'jsv-val-text' }, v.text));
      else val.append(h('span', { class: 'jsv-val-text' }, v.text));
    }
  }

  return MemoryViewScopes;
});

/* ---- js/ui/memory-view.js ---- */
/**
 * MemoryView: scopes (Local / Block / Closure / Global, like DevTools) and the
 * heap. Primitives are shown inline; objects, arrays, functions and promises
 * are drawn as heap cards and variables hold a "#id" reference chip.
 * Hovering or focusing a reference lights up the object it points to.
 */
JB.module('pg.jsVisualize.MemoryView', (JB) => {
  const KeyedList = JB.require('pg.jsVisualize.KeyedList');
  const { h, qs, replay } = JB.require('dom');
  const { SCOPE_KEY } = JB.require('pg.jsVisualize.parts.MemoryViewKit');
  const MemoryViewScopes = JB.require('pg.jsVisualize.parts.MemoryViewScopes');

  class MemoryView extends MemoryViewScopes {
    static defaults = { t: (k) => k };

    init() {
      this.scopesEl = qs('[data-scopes]', this.el);
      this.heapEl = qs('[data-heap]', this.el);
      this.heapCount = qs('[data-heap-count]', this.el);
      this.inner = new Map();
      this.scopes = new KeyedList(this.scopesEl, {
        key: (g) => g.id,
        sig: (g) => g.kind + '|' + g.name + '|' + JSON.stringify(g.vars),
        render: (g) => this.scopeEl(g),
        update: (el, g) => this.fillScope(el, g),
        onRemove: (el) => { const l = this.inner.get(el); if (l) { l.destroy(); this.inner.delete(el); } },
        empty: () => h('div', { class: 'jsv-empty' }, h('i', { class: 'fa-solid fa-box-open', 'aria-hidden': 'true' }), h('span', { 'data-empty': 'memEmpty' })),
        stagger: 60,
      }).mount();
      this.heap = new KeyedList(this.heapEl, {
        key: (o) => 'h' + o.id,
        render: (o) => this.objEl(o),
        update: (el, o) => this.fillObj(el, o),
        empty: () => h('div', { class: 'jsv-empty sm' }, h('span', { 'data-empty': 'heapEmpty' })),
      }).mount();
      this.addCleanup(() => { this.scopes.destroy(); this.heap.destroy(); this.inner.forEach((l) => l.destroy()); });

      const link = (e, ref, on) => {
        const card = qs('[data-heap-id="' + ref.dataset.ref + '"]', this.heapEl);
        if (card) card.classList.toggle('is-linked', on);
      };
      this.listen(this.el, 'mouseover', '[data-ref]', (e, ref) => link(e, ref, true));
      this.listen(this.el, 'mouseout', '[data-ref]', (e, ref) => link(e, ref, false));
      this.listen(this.el, 'focusin', '[data-ref]', (e, ref) => link(e, ref, true));
      this.listen(this.el, 'focusout', '[data-ref]', (e, ref) => link(e, ref, false));
      this.listen(this.el, 'click', '[data-ref]', (e, ref) => {
        const card = qs('[data-heap-id="' + ref.dataset.ref + '"]', this.heapEl);
        if (!card) return;
        card.scrollIntoView({ block: 'nearest', behavior: JB.dom.prefersReducedMotion() ? 'auto' : 'smooth' });
        replay(card, 'is-pinged');
      });
      this.relabel();
    }

    render(step) {
      this.scopes.set(step ? step.scopes.filter((g) => g.vars.length || g.kind === 'global').filter((g) => g.vars.length) : []);
      const heap = step ? step.heap : [];
      this.heap.set(heap);
      if (this.heapCount) JB.pg.jsVisualize.tween(this.heapCount, heap.length);
    }

    relabel() {
      this.el.querySelectorAll('[data-empty]').forEach((s) => { s.textContent = this.opts.t(s.dataset.empty); });
      this.scopesEl.querySelectorAll('.jsv-scope').forEach((el) => { qs('.jsv-scope-kind', el).textContent = this.opts.t(SCOPE_KEY[el.dataset.kind] || 'scopeBlock'); });
      this.el.querySelectorAll('.jsv-tdz').forEach((s) => { s.textContent = this.opts.t('uninit'); });
    }
  }
  return MemoryView;
});

/* ---- js/ui/event-loop-view/nodes.js ---- */
/** Timers and the wheel’s stations. */
JB.module('pg.jsVisualize.parts.EventLoopViewNodes', (JB) => {
  const Component = JB.require('core.Component');
  const { h, qs, replay } = JB.require('dom');
  const { clamp } = JB.require('math');

  const NODES = { stack: 0, micro: 90, macro: 180, timer: 270 };

  /** Where the needle points for a step. Pure, exported for tests. */
  function nodeFor(step, prevNode) {
    if (!step) return 'stack';
    switch (step.type) {
      case 'pick-micro': return 'micro';
      case 'pick-macro': return 'macro';
      case 'timer-fire': return 'timer';
      case 'script-end': return step.micro.length ? 'micro' : step.macro.length ? 'macro' : step.webapis.length ? 'timer' : 'stack';
      case 'done': case 'unhandled': case 'limit': return prevNode || 'stack';
      default: return step.stack.length ? 'stack' : prevNode || 'stack';
    }
  }

  class EventLoopViewNodes extends Component {
    timerEl(t) {
      return h('li', { class: 'jsv-timer' },
        h('div', { class: 'jsv-timer-row' },
          h('i', { class: 'fa-solid ' + (t.interval ? 'fa-rotate' : 'fa-stopwatch'), 'aria-hidden': 'true' }),
          h('span', { class: 'jsv-task-label' }, t.label),
          h('span', { class: 'jsv-timer-ms jb-tag' }, t.delay + ' ms')),
        h('div', { class: 'jb-meter jsv-timer-meter' }, h('i')),
        h('small', { class: 'jsv-timer-due' }));
    }

    patchTimer(el, t) {
      const p = t.delay ? clamp((this.now - t.start) / t.delay, 0, 1) : 1;
      el.querySelector('.jb-meter > i').style.setProperty('--v', Math.round(p * 100) + '%');
      el.querySelector('.jsv-timer-due').textContent = 'id ' + t.timerId + ' · due at t = ' + t.due + ' ms';
    }

    /** Rotate the needle clockwise to `node` by the shortest clockwise path. */
    point(node) {
      const target = NODES[node];
      const cur = ((this.angle % 360) + 360) % 360;
      let delta = (target - cur + 360) % 360;
      this.angle += delta;
      this.needle.style.transform = 'rotate(' + this.angle + 'deg)';
      this.wheel.querySelectorAll('[data-node]').forEach((n) => n.classList.toggle('is-on', n.dataset.node === node));
      if (delta) replay(qs('[data-node="' + node + '"]', this.wheel), 'is-pinged');
      this.node = node;
    }
  }

  return { EventLoopViewNodes, nodeFor };
});

/* ---- js/ui/event-loop-view.js ---- */
/**
 * EventLoopView: Web APIs (pending timers with progress meters on the virtual
 * clock), the event-loop wheel (an SVG needle that turns to the phase being
 * served), and the microtask / macrotask queues.
 * All SVG colours are CSS custom properties from the design tokens, so the
 * wheel re-themes instantly on JB.theme changes without re-rendering.
 */
JB.module('pg.jsVisualize.EventLoopView', (JB) => {
  const KeyedList = JB.require('pg.jsVisualize.KeyedList');
  const { h, qs } = JB.require('dom');
  const { nodeFor } = JB.require('pg.jsVisualize.parts.EventLoopViewNodes');
  const EventLoopViewNodes = JB.require('pg.jsVisualize.parts.EventLoopViewNodes').EventLoopViewNodes;

  const tween = () => JB.pg.jsVisualize.tween;
  const SPIN = new Set(['script-end', 'pick-micro', 'pick-macro', 'timer-fire']);

  class EventLoopView extends EventLoopViewNodes {
    static defaults = { t: (k) => k };

    init() {
      this.lanes = {};
      ['webapi', 'micro', 'macro'].forEach((name) => {
        const lane = qs('[data-lane="' + name + '"]', this.el);
        const list = new KeyedList(qs('[data-list]', lane), name === 'webapi' ? {
          key: (t) => t.id,
          sig: (t) => t.label + '|' + t.delay,
          render: (t) => this.timerEl(t),
          patch: (el, t) => this.patchTimer(el, t),
          empty: () => h('li', { class: 'jsv-q-empty', 'data-empty': 'idle' }),
        } : {
          key: (j) => j.id,
          sig: (j) => j.label,
          render: (j) => h('li', { class: 'jsv-task', 'data-kind': j.kind },
            h('span', { class: 'jsv-task-idx' }),
            h('span', { class: 'jsv-task-label' }, j.label),
            j.line ? h('span', { class: 'jsv-task-line jb-tag' }, 'L' + j.line) : null),
          patch: (el, j, i) => { el.querySelector('.jsv-task-idx').textContent = i + 1; el.classList.toggle('is-next', i === 0); },
          empty: () => h('li', { class: 'jsv-q-empty', 'data-empty': 'empty' }),
        }).mount();
        this.addCleanup(() => list.destroy());
        this.lanes[name] = { el: lane, list, count: qs('[data-count]', lane) };
      });
      this.wheel = qs('[data-wheel]', this.el);
      this.needle = qs('[data-needle]', this.wheel);
      this.clock = qs('[data-clock]', this.el);
      this.microRun = qs('[data-micro-run]', this.el);
      this.macroRun = qs('[data-macro-run]', this.el);
      this.angle = 0; this.node = 'stack';
      this.now = 0;
      this.relabel();
    }

    render(step) {
      this.now = step ? step.now : 0;
      const lists = { webapi: step ? step.webapis : [], micro: step ? step.micro : [], macro: step ? step.macro : [] };
      Object.keys(lists).forEach((k) => {
        const lane = this.lanes[k];
        lane.list.set(lists[k]);
        tween()(lane.count, lists[k].length, { duration: 300 });
        lane.el.classList.toggle('is-active', !!step && ((k === 'micro' && step.phase === 'micro') || (k === 'macro' && step.phase === 'macro') || (k === 'webapi' && step.type === 'timer-fire')));
      });
      this.point(step ? nodeFor(step, this.node) : 'stack');
      this.wheel.classList.toggle('is-spinning', !!step && SPIN.has(step.type));
      this.wheel.dataset.phase = step ? step.phase : 'idle';
      tween()(this.clock, this.now, { duration: 600 });
      tween()(this.microRun, step ? step.stats.micro : 0, { duration: 300 });
      tween()(this.macroRun, step ? step.stats.macro : 0, { duration: 300 });
    }

    relabel() {
      this.el.querySelectorAll('[data-empty]').forEach((s) => { s.textContent = this.opts.t(s.dataset.empty); });
      this.wheel.querySelectorAll('[data-node-label]').forEach((s) => { s.textContent = this.opts.t('wheel.' + s.dataset.nodeLabel); });
    }
  }
  EventLoopView.nodeFor = nodeFor;
  return EventLoopView;
});

/* ---- js/ui/console-view.js ---- */
/**
 * ConsoleView: the program's console output at the current step. Lines appear
 * as the program prints them and disappear again when stepping backwards.
 */
JB.module('pg.jsVisualize.ConsoleView', (JB) => {
  const Component = JB.require('core.Component');
  const KeyedList = JB.require('pg.jsVisualize.KeyedList');
  const { h } = JB.require('dom');

  const ICON = { log: 'fa-chevron-right', warn: 'fa-triangle-exclamation', error: 'fa-circle-xmark' };

  class ConsoleView extends Component {
    static defaults = { t: (k) => k, count: null };

    init() {
      this.list = new KeyedList(this.el, {
        key: (l) => l.id,
        render: (l) => h('div', { class: 'jsv-log', 'data-level': l.level },
          h('i', { class: 'fa-solid ' + (ICON[l.level] || ICON.log), 'aria-hidden': 'true' }),
          h('span', { class: 'jsv-log-text' }, l.text),
          l.line ? h('span', { class: 'jsv-log-line' }, 'L' + l.line) : null),
        stagger: 0,
        empty: () => h('div', { class: 'jsv-empty sm' }, h('i', { class: 'fa-solid fa-terminal', 'aria-hidden': 'true' }), h('span', { 'data-empty': '' })),
      }).mount();
      this.addCleanup(() => this.list.destroy());
      this.relabel();
    }

    render(logs) {
      this.list.set(logs || []);
      if (this.opts.count) JB.pg.jsVisualize.tween(this.opts.count, (logs || []).filter((l) => l.id !== 'parse-error').length);
      const el = this.el;
      el.scrollTo ? el.scrollTo({ top: el.scrollHeight, behavior: JB.dom.prefersReducedMotion() ? 'auto' : 'smooth' }) : (el.scrollTop = el.scrollHeight);
    }

    relabel() { this.el.querySelector('[data-empty]').textContent = this.opts.t('consoleIdle'); }
  }
  return ConsoleView;
});

/* ---- js/ui/narration-view.js ---- */
/**
 * NarrationView: the "what just happened" card. Cross-fades between steps,
 * renders `code` spans, shows the event-loop phase and the active line.
 */
JB.module('pg.jsVisualize.NarrationView', (JB) => {
  const Component = JB.require('core.Component');
  const { qs, esc, replay } = JB.require('dom');

  const ICONS = {
    start: 'fa-flag', declare: 'fa-box', assign: 'fa-pen', expr: 'fa-equals', branch: 'fa-code-branch', 'loop-test': 'fa-repeat', 'loop-of': 'fa-repeat',
    call: 'fa-arrow-right-to-bracket', return: 'fa-arrow-right-from-bracket', log: 'fa-terminal', 'timer-register': 'fa-stopwatch', 'timer-clear': 'fa-ban',
    'timer-fire': 'fa-bell', 'micro-register': 'fa-bolt', 'then-register': 'fa-link', settle: 'fa-circle-check', 'promise-new': 'fa-hourglass-start',
    await: 'fa-pause', resume: 'fa-play', 'async-throw': 'fa-triangle-exclamation', 'pick-micro': 'fa-arrows-spin', 'pick-macro': 'fa-arrows-spin',
    'script-end': 'fa-flag-checkered', done: 'fa-circle-check', uncaught: 'fa-bug', unhandled: 'fa-bug', throw: 'fa-bomb', catch: 'fa-shield-halved', limit: 'fa-hand',
  };
  const TONE = { uncaught: 'danger', unhandled: 'danger', throw: 'danger', 'async-throw': 'danger', limit: 'warn', error: 'danger', done: 'ok' };

  /** Escape text, then turn `code` spans into <code>. */
  const rich = (s) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>');

  class NarrationView extends Component {
    init() {
      this.text = qs('[data-narr-text]', this.el);
      this.icon = qs('[data-narr-icon]', this.el);
      this.phase = qs('[data-phase]', this.el);
    }

    /** @param {{ text: string, type?: string, phaseLabel?: string, phase?: string, animate?: boolean }} m */
    show(m) {
      this.text.innerHTML = rich(m.text);
      this.icon.className = 'fa-solid ' + (ICONS[m.type] || 'fa-lightbulb');
      this.el.dataset.tone = TONE[m.type] || '';
      if (this.phase) { this.phase.hidden = !m.phaseLabel; this.phase.dataset.phase = m.phase || ''; this.phase.textContent = m.phaseLabel || ''; }
      if (m.animate !== false) { replay(this.text, 'jsv-swap'); replay(this.icon.parentElement, 'jsv-pop'); }
    }
  }
  NarrationView.rich = rich;
  return NarrationView;
});

/* ---- js/ui/mode-dialog.js ---- */
/**
 * ModeDialog: "Automated walkthrough or manual inspection?" shown by Visualize.
 * Uses the shared .jb-dialog styles; traps focus, closes on Esc / backdrop,
 * restores focus to the opener. Emits 'auto' | 'manual' | 'cancel'.
 */
JB.module('pg.jsVisualize.ModeDialog', (JB) => {
  const Component = JB.require('core.Component');
  const { h, qs } = JB.require('dom');

  class ModeDialog extends Component {
    static defaults = { t: (k) => k };

    init() { this.dlg = null; }
    get isOpen() { return !!this.dlg; }

    open() {
      if (this.dlg) return;
      const t = this.opts.t;
      const choice = (mode, icon, title, sub, primary) => h('button', { type: 'button', class: 'jsv-mode' + (primary ? ' is-primary' : ''), 'data-mode': mode },
        h('span', { class: 'jsv-mode-ic' }, h('i', { class: 'fa-solid ' + icon, 'aria-hidden': 'true' })),
        h('span', { class: 'jsv-mode-text' }, h('b', null, title), h('small', null, sub)),
        h('kbd', { class: 'jb-kbd' }, mode === 'auto' ? 'A' : 'M'));
      const box = h('div', { class: 'jb-dialog-box jsv-mode-box' },
        h('div', { class: 'jb-dialog-head' }, h('i', { class: 'fa-solid fa-route', 'aria-hidden': 'true' }), h('span', { id: 'jsv-mode-title' }, t('modalTitle')),
          h('button', { type: 'button', class: 'jb-icon-btn sm', 'data-mode': 'cancel', 'aria-label': t('cancel') }, h('i', { class: 'fa-solid fa-xmark', 'aria-hidden': 'true' }))),
        h('div', { class: 'jsv-mode-body' },
          h('p', { class: 'jsv-mode-desc' }, t('modalDesc')),
          choice('auto', 'fa-wand-magic-sparkles', t('modeAuto'), t('modeAutoSub'), true),
          choice('manual', 'fa-hand-pointer', t('modeManual'), t('modeManualSub'), false),
          h('button', { type: 'button', class: 'jb-btn ghost sm jsv-mode-cancel', 'data-mode': 'cancel' }, t('cancel'))));
      const d = h('div', { class: 'jb-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'jsv-mode-title', id: 'mode-dialog' }, box);
      d.addEventListener('click', (e) => {
        if (e.target === d) { this.close('cancel'); return; }
        const b = e.target.closest('[data-mode]');
        if (b) this.close(b.dataset.mode);
      });
      this._key = (e) => {
        if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); this.close('cancel'); return; }
        if (e.key === 'Tab') {
          const f = Array.from(d.querySelectorAll('button'));
          const i = f.indexOf(document.activeElement);
          if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
          else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
        }
      };
      document.addEventListener('keydown', this._key, true);
      document.body.appendChild(d);
      this.lastFocus = document.activeElement;
      this.dlg = d;
      requestAnimationFrame(() => { d.classList.add('open'); const p = qs('[data-mode="auto"]', d); if (p) p.focus(); });
      this.emit('open');
    }

    close(result) {
      const d = this.dlg;
      if (!d) return;
      this.dlg = null;
      document.removeEventListener('keydown', this._key, true);
      d.classList.remove('open');
      setTimeout(() => d.remove(), 250);
      if (this.lastFocus && this.lastFocus.focus && document.contains(this.lastFocus)) this.lastFocus.focus({ preventScroll: true });
      this.emit(result || 'cancel');
    }

    destroy() { this.close('cancel'); super.destroy(); }
  }
  return ModeDialog;
});

/* ---- js/ui/translator.js ---- */
/**
 * Translator: applies UI copy to static markup.
 *   data-i18n="key"        -> textContent
 *   data-i18n-tip="key"    -> data-tip (tooltip)
 *   data-i18n-label="key"  -> aria-label
 * The root also receives lang="en|ta" so fonts and screen readers switch too.
 */
JB.module('pg.jsVisualize.Translator', (JB) => {
  const Component = JB.require('core.Component');

  class Translator extends Component {
    static defaults = { t: (lang, k) => k };

    apply(lang) {
      const t = (k) => this.opts.t(lang, k);
      this.el.setAttribute('lang', lang);
      this.el.querySelectorAll('[data-i18n]').forEach((n) => { n.textContent = t(n.dataset.i18n); });
      this.el.querySelectorAll('[data-i18n-tip]').forEach((n) => { n.dataset.tip = t(n.dataset.i18nTip); });
      this.el.querySelectorAll('[data-i18n-label]').forEach((n) => { n.setAttribute('aria-label', t(n.dataset.i18nLabel)); });
      this.emit('apply', lang);
    }
  }
  return Translator;
});

/* ---- js/main/render.js ---- */
/** Drawing one step. */
JB.module('pg.jsVisualize.main.render', (JB) => (app) => {
  const P = JB.pg.jsVisualize;
  const { qs } = JB.dom;
  const { narrate, ui } = P.narrator;
  Object.assign(app, { renderStep, showError, setStale });

  const t = app.t = (key, params) => ui(app.lang, key, params);

  /* ---------- rendering ---------- */
  function renderStep(step, prevStep) {
    app.editor.setErrorLine(null);
    app.editor.setActiveLine(step ? step.line : null, step ? step.phase : '');
    app.lineNo.textContent = step && step.line ? String(step.line) : '--';
    if (step && step.line && (!prevStep || prevStep.line !== step.line)) JB.dom.replay(app.lineBadge, 'jsv-pop');
    app.narration.show(step
      ? { text: narrate(step, app.lang), type: step.type, phase: step.phase, phaseLabel: t('phase.' + step.phase) }
      : { text: t('descInit'), type: 'idle', animate: false });
    app.stack.render(step);
    app.memory.render(step);
    app.loop.render(step);
    app.consoleView.render(step ? step.logs : []);
    app.transport.render({ index: app.session.index, total: app.session.total, playing: app.player.playing });
  }

  function showError(err) {
    const msg = t('syntaxError', { name: err.name, line: err.line, message: err.message });
    renderStep(null);
    app.editor.setErrorLine(err.line || null);
    app.lineNo.textContent = err.line ? String(err.line) : '--';
    app.narration.show({ text: msg, type: 'error', phaseLabel: err.name, phase: 'error' });
    app.consoleView.render([{ id: 'parse-error', level: 'error', text: err.name + ': ' + err.message + (err.line ? ' (line ' + err.line + ':' + err.col + ')' : ''), line: err.line }]);
    JB.dom.replay(qs('#editor'), 'jb-anim-shake');
    JB.toast(err.line ? t('toastSyntax', { line: err.line }) : err.message, { type: 'error' });
  }

  function setStale(v) {
    app.stale = v;
    app.staleBadge.hidden = !v;
    if (v) JB.dom.replay(app.staleBadge, 'jsv-pop');
  }
});

/* ---- js/main/trace.js ---- */
/** Running and playing a program. */
JB.module('pg.jsVisualize.main.trace', (JB) => (app) => {
  Object.assign(app, { trace, openVisualize, togglePlay });

  /* ---------- actions ---------- */
  function trace(auto) {
    app.player.pause();
    app.dialog.close();
    const res = app.session.load(app.editor.getValue());
    app.setStale(false);
    if (!res.ok) { app.showError(res.error); return res; }
    JB.toast(res.limited ? app.t('toastLimit') : app.t('toastTraced', { n: res.total }), { type: res.limited ? 'error' : 'success', icon: res.limited ? 'fa-hand' : 'fa-route' });
    JB.smallScreen.show(document.getElementById('transport'));
    if (auto) app.player.play();
    return res;
  }
  const ensureTrace = () => { if (!app.session.loaded || app.stale) return trace(false).ok; return true; };

  function openVisualize() {
    app.player.pause();
    app.dialog.open();
  }

  const step = (fn) => () => { app.player.pause(); if (ensureTrace()) fn(); };
  app.next = step(() => app.session.next());
  app.prev = step(() => app.session.prev());
  app.first = step(() => app.session.first());
  app.last = step(() => app.session.last());
  function togglePlay() {
    if (app.player.playing) { app.player.pause(); return; }
    if (!app.session.loaded || app.stale) { trace(true); return; }
    app.player.play();
  }
});

/* ---- js/main/settings.js ---- */
/** Example, language and speed. */
JB.module('pg.jsVisualize.main.settings', (JB) => (app) => {
  const P = JB.pg.jsVisualize;
  Object.assign(app, { loadPreset, setLang, setSpeed });

  function fillPresets() {
    app.presetSel.innerHTML = '';
    P.presets.presets.forEach((p, i) => {
      const o = document.createElement('option');
      o.value = p.id;
      o.textContent = (i + 1) + '. ' + (p.label[app.lang] || p.label.en);
      app.presetSel.appendChild(o);
    });
    app.presetSel.value = app.presetId;
  }

  function loadPreset(id, opts) {
    const p = P.presets.byId(id);
    if (!p) return;
    app.player.pause();
    app.presetId = id;
    app.presetSel.value = id;
    app.store.set('preset', id);
    app.store.remove('code');
    app.editor.setValue(p.code);
    app.session.clear();
    app.setStale(false);
    if (!(opts && opts.silent)) JB.toast(app.t('toastPreset', { name: p.label[app.lang] || p.label.en }), { icon: 'fa-book-open' });
  }

  function setLang(l, opts) {
    if (!P.i18n.langs.includes(l)) return;
    app.lang = l;
    app.store.set('lang', l);
    app.langSeg.select(l);
    app.translator.apply(l);
    fillPresets();
    [app.stack, app.memory, app.loop, app.consoleView, app.transport].forEach((v) => v.relabel());
    if (app.session.error) app.showError(app.session.error);
    else app.renderStep(app.session.current, app.session.current);
    if (!(opts && opts.silent)) JB.toast(app.t('toastLang'), { icon: 'fa-language' });
  }

  const SPEEDS = app.SPEEDS = [0.5, 1, 2, 4];
  function setSpeed(s, opts) {
    if (!SPEEDS.includes(s)) s = 1;
    app.player.setSpeed(s);
    app.transport.speed.select(String(s));
    app.store.set('speed', s);
    if (!(opts && opts.silent)) JB.toast(app.t('toastSpeed', { speed: s }), { icon: 'fa-gauge-high' });
  }
});

/* ---- js/main/views.js ---- */
/** The session and its views. */
JB.module('pg.jsVisualize.main.views', (JB) => (app) => {
  const P = JB.pg.jsVisualize;
  const { qs } = JB.dom;
  const { Session, AutoPlayer } = P.session;
  const { ui } = P.narrator;

  const store = app.store = new JB.core.Store('jb.js-visualize');

  /* ---------- state ---------- */
  app.lang = P.i18n.langs.includes(store.get('lang')) ? store.get('lang') : 'en';
  app.presetId = P.presets.byId(store.get('preset')) ? store.get('preset') : 'primitives';
  app.stale = false;

  /* ---------- core ---------- */
  const session = app.session = new Session({ maxSteps: 2500 });
  app.player = new AutoPlayer(session, { base: 1500 });

  /* ---------- views ---------- */
  const root = app.root = qs('#main');
  app.translator = new P.Translator(root, { t: (l, k) => ui(l, k) }).mount();
  app.editor = new P.CodeEditor(qs('#editor')).mount();
  app.transport = new P.Transport(qs('#transport'), { t: app.t }).mount();
  app.narration = new P.NarrationView(qs('#narration')).mount();
  app.stack = new P.StackView(qs('#call-stack'), { t: app.t }).mount();
  app.memory = new P.MemoryView(qs('#memory'), { t: app.t }).mount();
  app.loop = new P.EventLoopView(qs('#event-loop'), { t: app.t }).mount();
  app.consoleView = new P.ConsoleView(qs('#console'), { t: app.t, count: qs('#log-count') }).mount();
  app.dialog = new P.ModeDialog(null, { t: app.t }).mount();
  app.langSeg = new P.Segmented(qs('#lang')).mount();
  app.presetSel = qs('#preset');
  app.lineNo = qs('#line-no');
  app.lineBadge = qs('#line-indicator');
  app.staleBadge = qs('#stale');
});

/* ---- js/main/events.js ---- */
/** Wiring session, views and buttons. */
JB.module('pg.jsVisualize.main.events', (JB) => (app) => {
  const { qs } = JB.dom;

  app.session.on('step', (e) => app.renderStep(e.step, e.prevStep));
  app.session.on('clear', () => app.renderStep(null));
  app.player.on('play', () => app.transport.render({ playing: true }));
  app.player.on('pause', () => app.transport.render({ playing: false }));
  app.player.on('end', () => JB.toast(app.t('toastDone'), { type: 'success', icon: 'fa-flag-checkered' }));
  app.dialog.on('auto', () => app.trace(true));
  app.dialog.on('manual', () => app.trace(false));

  /* ---------- inputs ---------- */
  app.transport.on('next', app.next);
  app.transport.on('prev', app.prev);
  app.transport.on('first', app.first);
  app.transport.on('last', app.last);
  app.transport.on('toggle', app.togglePlay);
  app.transport.on('seek', (i) => { app.player.pause(); app.session.go(i); });
  app.transport.on('speed', (s) => app.setSpeed(s));
  app.langSeg.on('change', (l) => app.setLang(l));
  app.presetSel.addEventListener('change', () => app.loadPreset(app.presetSel.value));
  qs('#visualize').addEventListener('click', app.openVisualize);
  qs('#reset-code').addEventListener('click', () => { app.loadPreset(app.presetId, { silent: true }); JB.toast(app.t('toastRestored'), { type: 'success', icon: 'fa-rotate-left' }); });
  app.editor.on('change', (v) => {
    app.store.set('code', v);
    if (app.session.loaded || app.session.error) app.setStale(true);
    if (app.player.playing) app.player.pause();
  });
  app.idle = () => !app.dialog.isOpen;
});

/* ---- js/main/shortcuts.js ---- */
/** Keyboard shortcuts. */
JB.module('pg.jsVisualize.main.shortcuts', (JB) => (app) => {
  const P = JB.pg.jsVisualize;
  const sc = JB.shortcuts;

  sc.register({ key: 'mod+enter', label: 'Visualize (choose a mode)', allowInInputs: true, run: () => (app.dialog.isOpen ? app.trace(true) : app.openVisualize()) });
  sc.register({ key: 'a', label: 'Run the automated walkthrough', run: () => app.trace(true) });
  sc.register({ key: 'm', label: 'Trace for manual stepping', run: () => app.trace(false) });
  const notOnControl = () => { const a = document.activeElement; return !a || !/^(BUTTON|A|SUMMARY)$/.test(a.tagName); };
  sc.register({ key: 'space', label: 'Play / pause', when: () => app.idle() && notOnControl(), run: app.togglePlay });
  sc.register({ key: ['arrowright', 'n'], label: 'Next step', when: app.idle, run: app.next });
  sc.register({ key: ['arrowleft', 'b'], label: 'Previous step', when: app.idle, run: app.prev });
  sc.register({ key: 'home', label: 'First step', when: app.idle, run: app.first });
  sc.register({ key: 'end', label: 'Last step', when: app.idle, run: app.last });
  sc.register({ key: 's', label: 'Cycle playback speed', run: () => app.setSpeed(app.SPEEDS[(app.SPEEDS.indexOf(app.player.speed) + 1) % app.SPEEDS.length]) });
  sc.register({ key: 'l', label: 'Switch language (English / தமிழ்)', run: () => app.setLang(app.lang === 'en' ? 'ta' : 'en') });
  sc.register({ key: 'e', label: 'Edit code (Esc leaves the editor)', run: () => app.editor.focus() });
  sc.register({ key: 'escape', label: 'Pause the walkthrough', when: () => app.player.playing, run: () => app.player.pause() });
  P.presets.presets.forEach((p, i) => sc.register({ key: String(i + 1), label: 'Load example 1 to ' + P.presets.presets.length + ' (press its number)', hidden: i > 0, run: () => app.loadPreset(p.id) }));
});

/* ---- js/main/start.js ---- */
/** Saved choices and the first picture. */
JB.module('pg.jsVisualize.main.start', (JB) => (app) => {
  const P = JB.pg.jsVisualize;

  /* ---------- go ---------- */
  const saved = app.store.get('code');
  app.setLang(app.lang, { silent: true });
  app.loadPreset(app.presetId, { silent: true });
  if (typeof saved === 'string' && saved !== P.presets.byId(app.presetId).code) { app.editor.setValue(saved); app.store.set('code', saved); }
  app.setSpeed(app.store.get('speed', 1), { silent: true });
  app.renderStep(null);
  JB.motion.refresh(app.root);

  P.app = { session: app.session, player: app.player, editor: app.editor, dialog: app.dialog, trace: app.trace, loadPreset: app.loadPreset, setLang: app.setLang, setSpeed: app.setSpeed, get lang() { return app.lang; }, get stale() { return app.stale; } };
});

/* ---- js/main.js ---- */
/**
 * JS-Visualizer Pro: composition root.
 * Wires the pure core (Interpreter -> Session -> AutoPlayer, Narrator) to the
 * views (editor, transport, narration, stack, memory, event loop, console),
 * persists preferences and registers keyboard shortcuts. No logic of its own
 * beyond routing events; every piece is independently testable.
 */
JB.dom.ready(() => {
  const app = {}; // what the parts share: views, state and actions
  const { main } = JB.pg.jsVisualize;
  [main.render, main.trace, main.settings, main.views, main.events, main.shortcuts, main.start].forEach((install) => install(app));
});
