/** What the visitor can do. */
JB.module('pg.stackVsHeap.main.actions', (JB) => (app) => {
  const { qs, replay } = JB.dom;
  const P = JB.pg.stackVsHeap;
  const { config, presets } = P;
  Object.assign(app, { setStale, visualize, loadPreset, runGC, setAutoGC, tidy });

  /* ---------- actions ---------- */
  function setStale(on) {
    app.state.stale = on;
    app.runBtn.classList.toggle('svh-attn', on);
    const edited = !!app.state.preset && app.editor.value !== app.state.preset.code;
    app.dirtyBadge.hidden = !edited;
    app.resetBtn.hidden = !edited;
  }

  function visualize(opts) {
    const o = opts || {};
    app.transport.pause();
    app.clearSelection();
    app.inspector.popover(null);
    app.heap.tidy();
    app.stack.clear(); app.heap.clear();
    const trace = app.tracer.run(app.editor.value);
    app.state.trace = trace; app.state.peak = 0; app.state.swept = [];
    setStale(false);
    if (trace.error && trace.error.phase === 'compile') {
      app.timeline.load({ steps: [] });
      app.renderEmpty();
      app.inspector.message(trace.error.name + ': ' + trace.error.message, 'Fix the code and press Visualize again.' + (trace.error.line ? ' The problem is around line ' + trace.error.line + '.' : ''), 'error');
      if (trace.error.line) app.editor.setActive(trace.error.line, trace.error.line, 'error'); else app.editor.clearActive();
      replay(qs('.svh-source'), 'jb-anim-shake');
      JB.toast(trace.error.name + (trace.error.line ? ' on line ' + trace.error.line : ''), { type: 'error' });
      return trace;
    }
    app.timeline.load(trace);
    if (trace.error) JB.toast(trace.error.name + ' on line ' + trace.error.line + ': see the last step', { type: 'error' });
    else if (trace.truncated) JB.toast('Stopped after ' + config.limits.maxSteps + ' steps (runaway loop?)', { type: 'info', icon: 'fa-hand' });
    else if (!o.quiet) JB.toast('Traced ' + trace.steps.length + ' steps', { type: 'success' });
    if (!o.quiet) JB.smallScreen.show(qs('#svh-transport'));
    if (o.play) app.transport.play();
    return trace;
  }

  function loadPreset(id, opts) {
    const p = presets.byId(id) || presets.byId(presets.defaultId);
    app.state.preset = p;
    app.select.value = p.id;
    app.editor.value = p.code;
    app.store.set('preset', p.id);
    app.store.remove('code');
    app.inspector.lesson(p.title, p.lesson);
    try { history.replaceState(null, '', location.pathname + '?preset=' + encodeURIComponent(p.id) + location.hash); } catch (e) { /* file:// */ }
    visualize({ quiet: true });
    if (opts && opts.announce) JB.toast('Loaded “' + p.title + '”', { type: 'info', icon: 'fa-book-open' });
    return p;
  }

  function runGC() {
    const swept = app.timeline.sweep();
    if (!swept.length) { JB.toast('Nothing to collect: every block is reachable', { type: 'info', icon: 'fa-recycle' }); return; }
    JB.toast('Reclaimed ' + swept.length + (swept.length === 1 ? ' block' : ' blocks') + ' (≈ ' + swept.reduce((s, n) => s + n.size, 0) + ' B)', { type: 'success', icon: 'fa-recycle' });
  }

  function setAutoGC(on) {
    app.autoGC.checked = on;
    app.store.set('autoGC', on);
    app.timeline.setAutoGC(on);
    JB.toast('Auto GC ' + (on ? 'on: unreachable blocks are reclaimed on the next step' : 'off: garbage piles up until you run GC'), { type: 'info', icon: 'fa-recycle' });
  }

  function tidy() {
    const n = app.heap.tidy();
    if (app.state.view) app.render({ index: app.timeline.index, reason: 'tidy' });
    JB.toast(n ? 'Layout tidied' : 'Layout is already tidy', { type: 'info', icon: 'fa-wand-magic-sparkles' });
  }
});
