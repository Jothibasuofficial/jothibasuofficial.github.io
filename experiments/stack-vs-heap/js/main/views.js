/** The tracer and its views. */
JB.module('pg.stackVsHeap.main.views', (JB) => (app) => {
  const { qs, h } = JB.dom;
  const P = JB.pg.stackVsHeap;
  const { config, presets, Timeline } = P;

  const store = app.store = new JB.core.Store('jb.stack-vs-heap');

  /* ---------- core ---------- */
  app.tracer = new P.MemoryTracer();
  const timeline = app.timeline = new Timeline({ autoGC: store.get('autoGC', true) !== false });

  /* ---------- ui ---------- */
  app.editor = new P.CodeEditor(qs('#svh-editor')).mount();
  app.stack = new P.StackView(qs('#svh-stack')).mount();
  app.heap = new P.HeapView(qs('#svh-heap'), { cardFields: config.limits.cardFields }).mount();
  const content = qs('#svh-content');
  app.arrows = new P.ArrowLayer(qs('#svh-arrows'), { content }).mount();
  app.inspector = new P.Inspector(qs('#svh-side')).mount();
  app.transport = new P.Transport(qs('#svh-transport'), { speed: store.get('speed', config.playback.defaultSpeed) }).mount();

  const select = app.select = qs('#svh-preset');
  app.runBtn = qs('#svh-run');
  app.gcBtn = qs('#svh-gc-run');
  app.gcBadge = qs('#svh-gc');
  const autoGC = app.autoGC = qs('#svh-autogc');
  app.dirtyBadge = qs('#svh-dirty');
  app.resetBtn = qs('#svh-reset');

  app.state = { preset: null, trace: null, view: null, peak: 0, selected: null, hover: null, stale: false, swept: [], pinnedToast: false };

  /* ---------- static content ---------- */
  presets.list.forEach((p, i) => select.appendChild(h('option', { value: p.id }, (i + 1) + '. ' + p.title)));
  qs('#svh-note').textContent = config.copy.modelNote + ' ' + config.copy.limitsNote;
  const legend = qs('#svh-legend');
  config.legend.forEach((l) => legend.appendChild(h('span', { class: 'svh-key k-' + l.cls, 'data-tip': l.tip, 'data-tip-pos': 'up', tabindex: '0' }, h('i', { 'aria-hidden': 'true' }), l.label)));
  legend.appendChild(h('span', { class: 'svh-key k-ptr', 'data-tip': 'A reference: the address stored in a slot or field', 'data-tip-pos': 'up', tabindex: '0' }, h('i', { 'aria-hidden': 'true' }), 'Pointer'));
  autoGC.checked = timeline.autoGC;

  /* ---------- rendering ---------- */
  app.KIND = { start: 'start', call: 'call', stmt: 'statement', return: 'return', error: 'error' };
});
