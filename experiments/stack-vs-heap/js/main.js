/**
 * Stack vs Heap Arena: composition root.
 * Wires the pure core (MemoryTracer -> Timeline -> narrator / layout) to the UI
 * components (CodeEditor, StackView, HeapView, ArrowLayer, Inspector, Transport),
 * registers keyboard shortcuts and persists preferences. No rendering logic of
 * its own beyond orchestration.
 */
(function (JB) {
  'use strict';
  JB.dom.ready(function () {
    const { qs, h, replay, canHover } = JB.dom;
    const P = JB.pg.stackVsHeap;
    const { config, presets, narrator, layout, Timeline } = P;
    const store = new JB.core.Store('jb.stack-vs-heap');

    /* ---------- core ---------- */
    const tracer = new P.MemoryTracer();
    const timeline = new Timeline({ autoGC: store.get('autoGC', true) !== false });

    /* ---------- ui ---------- */
    const editor = new P.CodeEditor(qs('#svh-editor')).mount();
    const stack = new P.StackView(qs('#svh-stack')).mount();
    const heap = new P.HeapView(qs('#svh-heap'), { cardFields: config.limits.cardFields }).mount();
    const content = qs('#svh-content');
    const arrows = new P.ArrowLayer(qs('#svh-arrows'), { content }).mount();
    const inspector = new P.Inspector(qs('#svh-side')).mount();
    const transport = new P.Transport(qs('#svh-transport'), { speed: store.get('speed', config.playback.defaultSpeed) }).mount();

    const select = qs('#svh-preset');
    const runBtn = qs('#svh-run');
    const gcBtn = qs('#svh-gc-run');
    const gcBadge = qs('#svh-gc');
    const autoGC = qs('#svh-autogc');
    const dirtyBadge = qs('#svh-dirty');
    const resetBtn = qs('#svh-reset');

    const state = { preset: null, trace: null, view: null, peak: 0, selected: null, hover: null, stale: false, swept: [], pinnedToast: false };

    /* ---------- static content ---------- */
    presets.list.forEach((p, i) => select.appendChild(h('option', { value: p.id }, (i + 1) + '. ' + p.title)));
    qs('#svh-note').textContent = config.copy.modelNote + ' ' + config.copy.limitsNote;
    const legend = qs('#svh-legend');
    config.legend.forEach((l) => legend.appendChild(h('span', { class: 'svh-key k-' + l.cls, 'data-tip': l.tip, 'data-tip-pos': 'up', tabindex: '0' }, h('i', { 'aria-hidden': 'true' }), l.label)));
    legend.appendChild(h('span', { class: 'svh-key k-ptr', 'data-tip': 'A reference: the address stored in a slot or field', 'data-tip-pos': 'up', tabindex: '0' }, h('i', { 'aria-hidden': 'true' }), 'Pointer'));
    autoGC.checked = timeline.autoGC;

    /* ---------- rendering ---------- */
    const KIND = { start: 'start', call: 'call', stmt: 'statement', return: 'return', error: 'error' };

    function resolve(link) {
      const to = heap.card(link.to);
      if (link.from.type === 'field') return { from: heap.fieldPort(link.from.id, link.from.key), to, src: heap.card(link.from.id) };
      return { from: stack.port(link.from), to };
    }

    function placeHeap(v) {
      const w = heap.el.clientWidth || 300;
      const small = w < 400;
      const pad = config.layout.pad, gap = small ? 22 : config.layout.gapX;
      // Narrow screens: size cards so two columns fit; wide screens use the configured width.
      const cw = small ? Math.max(130, Math.min(config.layout.cardWidth, Math.floor((w - 2 * pad - gap) / 2))) : config.layout.cardWidth;
      heap.el.style.setProperty('--svh-card-w', cw + 'px');
      const heights = heap.sync(v ? v.nodes : []);
      heap.place(layout.layout(v ? v.nodes : [], { width: w, heights, cardWidth: cw, gapX: gap, mode: small ? 'masonry' : 'depth' }));
    }

    function render(e) {
      const v = timeline.view(e.index);
      state.view = v;
      if (!v) return;
      const nodesById = new Map(v.nodes.map((n) => [n.id, n]));
      stack.render(v, nodesById);
      placeHeap(v);
      arrows.set(v.links, resolve);
      arrows.follow(e.reason === 'load' ? 900 : 700);

      if (e.reason !== 'resize' && e.reason !== 'tidy') {
        const n = e.reason === 'sweep' ? narrator.sweep(state.swept) : narrator.describe(e.index > 0 ? timeline.view(e.index - 1) : null, v);
        inspector.narrate(n, e.reason === 'sweep' ? 'gc' : KIND[v.step.kind]);
      }
      if (!state.peak) state.peak = timeline.peakHeap();
      inspector.stats(v, state.peak);
      inspector.console(state.trace ? state.trace.console : [], v.step.index);
      if (v.step.line) editor.setActive(v.step.line, v.step.kind === 'call' ? v.step.line : v.step.endLine, v.step.kind === 'error' ? 'error' : 'run');
      else editor.clearActive();
      transport.update(e.index, v.size);

      const g = v.stats.garbageCount;
      gcBadge.className = 'jb-badge ' + (g ? 'new svh-pending' : 'live');
      gcBadge.innerHTML = g ? '<i class="fa-solid fa-ghost" aria-hidden="true"></i> GC: ' + g + (g === 1 ? ' block' : ' blocks') + ' pending' : '<i></i>GC: stable';
      if (e.reason !== 'resize') replay(gcBadge, 'jb-anim-pop');
      gcBtn.disabled = !g;

      if (state.selected != null && !nodesById.has(state.selected)) clearSelection();
      else if (state.selected != null) showSelection();
      applyHighlight();
    }

    function renderEmpty() {
      state.view = null;
      stack.clear(); heap.clear(); arrows.set([], resolve);
      transport.update(0, 0);
      inspector.stats(null, 0);
      inspector.console([], 0);
      gcBtn.disabled = true;
      gcBadge.className = 'jb-badge live'; gcBadge.innerHTML = '<i></i>GC: stable';
    }

    timeline.on('change', render);
    // Re-route pointers once card moves / alloc animations settle (they can outlast follow()).
    const settle = (e) => { if (e.target.classList && e.target.classList.contains('svh-obj')) arrows.draw(); };
    heap.el.addEventListener('transitionend', settle);
    heap.el.addEventListener('animationend', settle);
    stack.el.addEventListener('animationend', () => arrows.draw());
    timeline.on('sweep', (e) => { state.swept = e.objects; });

    /* ---------- selection & hover ---------- */
    const linkKeys = (pred) => new Set(state.view ? state.view.links.filter(pred).map((l) => l.key) : []);

    function applyHighlight() {
      const id = state.hover != null ? state.hover : state.selected;
      if (id == null || !state.view) { arrows.highlight(null); heap.highlight(null); stack.highlight(null); return; }
      const keys = linkKeys((l) => l.to === id || (l.from.type === 'field' && l.from.id === id));
      const ids = new Set([id]);
      state.view.links.forEach((l) => { if (keys.has(l.key)) { ids.add(l.to); if (l.from.type === 'field') ids.add(l.from.id); } });
      arrows.highlight(keys); heap.highlight(ids); stack.highlight(id);
    }

    function showSelection() {
      const n = state.view && state.view.nodes.find((x) => x.id === state.selected);
      inspector.showObject(n, n ? Timeline.referrers(state.view, n.id) : []);
    }

    function selectObject(id) {
      if (state.selected === id) { clearSelection(); return; }
      state.selected = id;
      heap.select(id);
      showSelection();
      applyHighlight();
      if (!canHover()) { const p = qs('#svh-object-panel'); p.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
    }

    function clearSelection() {
      state.selected = null;
      heap.select(null);
      inspector.showObject(null);
      applyHighlight();
    }

    stack.on('hover', (h) => { state.hover = h ? h.ref : null; applyHighlight(); });
    heap.on('hover', (id) => {
      state.hover = id;
      applyHighlight();
      if (!canHover()) return;
      const n = id != null && state.view && state.view.nodes.find((x) => x.id === id);
      inspector.popover(n || null, n ? Timeline.referrers(state.view, id) : [], n ? heap.card(id) : null);
    });
    heap.on('select', (id) => { inspector.popover(null); selectObject(id); });
    heap.on('move', () => { inspector.popover(null); arrows.draw(); });
    heap.on('dragend', (id) => {
      arrows.follow(200);
      if (!state.pinnedToast) { state.pinnedToast = true; JB.toast('Pinned #' + id + '. Press L to tidy the layout', { type: 'info', icon: 'fa-thumbtack' }); }
    });
    inspector.on('clear-selection', clearSelection);
    qs('#svh-scroll').addEventListener('scroll', () => inspector.popover(null), { passive: true });

    /* ---------- actions ---------- */
    function setStale(on) {
      state.stale = on;
      runBtn.classList.toggle('svh-attn', on);
      const edited = !!state.preset && editor.value !== state.preset.code;
      dirtyBadge.hidden = !edited;
      resetBtn.hidden = !edited;
    }

    function visualize(opts) {
      const o = opts || {};
      transport.pause();
      clearSelection();
      inspector.popover(null);
      heap.tidy();
      stack.clear(); heap.clear();
      const trace = tracer.run(editor.value);
      state.trace = trace; state.peak = 0; state.swept = [];
      setStale(false);
      if (trace.error && trace.error.phase === 'compile') {
        timeline.load({ steps: [] });
        renderEmpty();
        inspector.message(trace.error.name + ': ' + trace.error.message, 'Fix the code and press Visualize again.' + (trace.error.line ? ' The problem is around line ' + trace.error.line + '.' : ''), 'error');
        if (trace.error.line) editor.setActive(trace.error.line, trace.error.line, 'error'); else editor.clearActive();
        replay(qs('.svh-source'), 'jb-anim-shake');
        JB.toast(trace.error.name + (trace.error.line ? ' on line ' + trace.error.line : ''), { type: 'error' });
        return trace;
      }
      timeline.load(trace);
      if (trace.error) JB.toast(trace.error.name + ' on line ' + trace.error.line + ': see the last step', { type: 'error' });
      else if (trace.truncated) JB.toast('Stopped after ' + config.limits.maxSteps + ' steps (runaway loop?)', { type: 'info', icon: 'fa-hand' });
      else if (!o.quiet) JB.toast('Traced ' + trace.steps.length + ' steps', { type: 'success' });
      if (o.play) transport.play();
      return trace;
    }

    function loadPreset(id, opts) {
      const p = presets.byId(id) || presets.byId(presets.defaultId);
      state.preset = p;
      select.value = p.id;
      editor.value = p.code;
      store.set('preset', p.id);
      store.remove('code');
      inspector.lesson(p.title, p.lesson);
      try { history.replaceState(null, '', location.pathname + '?preset=' + encodeURIComponent(p.id) + location.hash); } catch (e) { /* file:// */ }
      visualize({ quiet: true });
      if (opts && opts.announce) JB.toast('Loaded “' + p.title + '”', { type: 'info', icon: 'fa-book-open' });
      return p;
    }

    function runGC() {
      const swept = timeline.sweep();
      if (!swept.length) { JB.toast('Nothing to collect: every block is reachable', { type: 'info', icon: 'fa-recycle' }); return; }
      JB.toast('Reclaimed ' + swept.length + (swept.length === 1 ? ' block' : ' blocks') + ' (≈ ' + swept.reduce((s, n) => s + n.size, 0) + ' B)', { type: 'success', icon: 'fa-recycle' });
    }

    function setAutoGC(on) {
      autoGC.checked = on;
      store.set('autoGC', on);
      timeline.setAutoGC(on);
      JB.toast('Auto GC ' + (on ? 'on: unreachable blocks are reclaimed on the next step' : 'off: garbage piles up until you run GC'), { type: 'info', icon: 'fa-recycle' });
    }

    function tidy() {
      const n = heap.tidy();
      if (state.view) render({ index: timeline.index, reason: 'tidy' });
      JB.toast(n ? 'Layout tidied' : 'Layout is already tidy', { type: 'info', icon: 'fa-wand-magic-sparkles' });
    }

    /* ---------- inputs ---------- */
    runBtn.addEventListener('click', () => visualize());
    select.addEventListener('change', () => loadPreset(select.value, { announce: true }));
    resetBtn.addEventListener('click', () => loadPreset(state.preset.id));
    gcBtn.addEventListener('click', runGC);
    autoGC.addEventListener('change', () => setAutoGC(autoGC.checked));
    qs('#svh-tidy').addEventListener('click', tidy);
    let saveT = 0;
    editor.on('input', (code) => {
      setStale(true);
      editor.clearError();
      clearTimeout(saveT);
      saveT = setTimeout(() => store.set('code', code), 250);
    });
    transport.on('first', () => timeline.first());
    transport.on('prev', () => timeline.prev());
    transport.on('next', () => timeline.next());
    transport.on('last', () => timeline.last());
    transport.on('seek', (i) => timeline.go(i, 'seek'));
    transport.on('tick', () => { if (!timeline.next()) transport.pause(); });
    transport.on('speed', (s) => store.set('speed', s));
    transport.on('play', () => { if (timeline.atEnd) timeline.first(); });

    JB.theme.onChange(() => arrows.follow(450));   // colours are CSS tokens; re-route after the theme transition
    let rz = 0;
    const ro = new ResizeObserver(() => { cancelAnimationFrame(rz); rz = requestAnimationFrame(() => { if (state.view) render({ index: timeline.index, reason: 'resize' }); }); });
    ro.observe(qs('#svh-heap').parentElement);

    /* ---------- shortcuts (reserved: ? [ ] shift+d) ---------- */
    const sc = JB.shortcuts;
    const has = () => timeline.size > 0;
    sc.register({ key: 'mod+enter', label: 'Visualize memory', run: () => visualize(), allowInInputs: true });
    sc.register({ key: ['arrowright', 'n'], label: 'Next step', run: () => { transport.pause(); timeline.next(); }, when: has });
    sc.register({ key: ['arrowleft', 'p'], label: 'Previous step', run: () => { transport.pause(); timeline.prev(); }, when: has });
    sc.register({ key: 'home', label: 'First step', run: () => { transport.pause(); timeline.first(); }, when: has });
    sc.register({ key: 'end', label: 'Last step', run: () => { transport.pause(); timeline.last(); }, when: has });
    sc.register({ key: 'space', label: 'Play / pause autoplay', run: () => transport.toggle(), when: has });
    sc.register({ key: 'g', label: 'Run garbage collector', run: runGC, when: has });
    sc.register({ key: 'a', label: 'Toggle auto GC', run: () => setAutoGC(!timeline.autoGC) });
    sc.register({ key: 'l', label: 'Tidy heap layout', run: tidy });
    sc.register({ key: 'e', label: 'Focus the code editor', run: () => editor.focus() });
    sc.register({ key: 'r', label: 'Restore the example code', run: () => loadPreset(state.preset.id, { announce: true }) });
    sc.register({ key: 'escape', label: 'Clear object selection', run: clearSelection, when: () => state.selected != null });
    presets.list.slice(0, 9).forEach((p, i) => sc.register({ key: String(i + 1), label: i === 0 ? 'Load example 1–9' : '', hidden: i > 0, run: () => loadPreset(p.id, { announce: true }) }));

    /* ---------- boot ---------- */
    const urlPreset = new URLSearchParams(location.search).get('preset');
    const startId = presets.byId(urlPreset) ? urlPreset : (presets.byId(store.get('preset')) ? store.get('preset') : presets.defaultId);
    const saved = store.get('code', null);   // read before loadPreset() clears it
    loadPreset(startId);
    if (!urlPreset && typeof saved === 'string' && saved !== state.preset.code) {
      editor.value = saved;
      store.set('code', saved);
      visualize({ quiet: true });
    }
    setStale(false);

    P.app = { tracer, timeline, editor, stack, heap, arrows, inspector, transport, store, visualize, loadPreset, runGC, setAutoGC, tidy, state };
  });
})(globalThis.JB);
