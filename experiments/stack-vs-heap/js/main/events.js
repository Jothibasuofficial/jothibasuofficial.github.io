/** What the timeline and the memory views report. */
JB.module('pg.stackVsHeap.main.events', (JB) => (app) => {
  const { qs, canHover } = JB.dom;
  const P = JB.pg.stackVsHeap;
  const { Timeline } = P;

  app.timeline.on('change', app.render);
  app.heap.el.addEventListener('transitionend', app.settle);
  app.heap.el.addEventListener('animationend', app.settle);
  app.stack.el.addEventListener('animationend', () => app.arrows.draw());
  app.timeline.on('sweep', (e) => { app.state.swept = e.objects; });

  app.stack.on('hover', (h) => { app.state.hover = h ? h.ref : null; app.applyHighlight(); });
  app.heap.on('hover', (id) => {
    app.state.hover = id;
    app.applyHighlight();
    if (!canHover()) return;
    const n = id != null && app.state.view && app.state.view.nodes.find((x) => x.id === id);
    app.inspector.popover(n || null, n ? Timeline.referrers(app.state.view, id) : [], n ? app.heap.card(id) : null);
  });
  app.heap.on('select', (id) => { app.inspector.popover(null); app.selectObject(id); });
  app.heap.on('move', () => { app.inspector.popover(null); app.arrows.draw(); });
  app.heap.on('dragend', (id) => {
    app.arrows.follow(200);
    if (!app.state.pinnedToast) { app.state.pinnedToast = true; JB.toast('Pinned #' + id + '. Press L to tidy the layout', { type: 'info', icon: 'fa-thumbtack' }); }
  });
  app.inspector.on('clear-selection', app.clearSelection);
  qs('#svh-scroll').addEventListener('scroll', () => app.inspector.popover(null), { passive: true });
});
