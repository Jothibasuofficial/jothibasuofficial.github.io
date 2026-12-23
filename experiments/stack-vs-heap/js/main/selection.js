/** Following and selecting objects. */
JB.module('pg.stackVsHeap.main.selection', (JB) => (app) => {
  const { qs, canHover } = JB.dom;
  const P = JB.pg.stackVsHeap;
  const { Timeline } = P;
  Object.assign(app, { applyHighlight, showSelection, selectObject, clearSelection });

  /* ---------- selection & hover ---------- */
  const linkKeys = (pred) => new Set(app.state.view ? app.state.view.links.filter(pred).map((l) => l.key) : []);

  function applyHighlight() {
    const id = app.state.hover != null ? app.state.hover : app.state.selected;
    if (id == null || !app.state.view) { app.arrows.highlight(null); app.heap.highlight(null); app.stack.highlight(null); return; }
    const keys = linkKeys((l) => l.to === id || (l.from.type === 'field' && l.from.id === id));
    const ids = new Set([id]);
    app.state.view.links.forEach((l) => { if (keys.has(l.key)) { ids.add(l.to); if (l.from.type === 'field') ids.add(l.from.id); } });
    app.arrows.highlight(keys); app.heap.highlight(ids); app.stack.highlight(id);
  }

  function showSelection() {
    const n = app.state.view && app.state.view.nodes.find((x) => x.id === app.state.selected);
    app.inspector.showObject(n, n ? Timeline.referrers(app.state.view, n.id) : []);
  }

  function selectObject(id) {
    if (app.state.selected === id) { clearSelection(); return; }
    app.state.selected = id;
    app.heap.select(id);
    showSelection();
    applyHighlight();
    if (!canHover()) { const p = qs('#svh-object-panel'); p.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
  }

  function clearSelection() {
    app.state.selected = null;
    app.heap.select(null);
    app.inspector.showObject(null);
    applyHighlight();
  }
});
