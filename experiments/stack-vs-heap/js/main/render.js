/** Drawing one step. */
JB.module('pg.stackVsHeap.main.render', (JB) => (app) => {
  const { replay } = JB.dom;
  const P = JB.pg.stackVsHeap;
  const { config, narrator, layout } = P;
  Object.assign(app, { render, renderEmpty });

  function resolve(link) {
    const to = app.heap.card(link.to);
    if (link.from.type === 'field') return { from: app.heap.fieldPort(link.from.id, link.from.key), to, src: app.heap.card(link.from.id) };
    return { from: app.stack.port(link.from), to };
  }

  function placeHeap(v) {
    const w = app.heap.el.clientWidth || 300;
    const small = w < 400;
    const pad = config.layout.pad, gap = small ? 22 : config.layout.gapX;
    // Narrow screens: size cards so two columns fit; wide screens use the configured width.
    const cw = small ? Math.max(130, Math.min(config.layout.cardWidth, Math.floor((w - 2 * pad - gap) / 2))) : config.layout.cardWidth;
    app.heap.el.style.setProperty('--svh-card-w', cw + 'px');
    const heights = app.heap.sync(v ? v.nodes : []);
    app.heap.place(layout.layout(v ? v.nodes : [], { width: w, heights, cardWidth: cw, gapX: gap, mode: small ? 'masonry' : 'depth' }));
  }

  function render(e) {
    const v = app.timeline.view(e.index);
    app.state.view = v;
    if (!v) return;
    const nodesById = new Map(v.nodes.map((n) => [n.id, n]));
    app.stack.render(v, nodesById);
    placeHeap(v);
    app.arrows.set(v.links, resolve);
    app.arrows.follow(e.reason === 'load' ? 900 : 700);

    if (e.reason !== 'resize' && e.reason !== 'tidy') {
      const n = e.reason === 'sweep' ? narrator.sweep(app.state.swept) : narrator.describe(e.index > 0 ? app.timeline.view(e.index - 1) : null, v);
      app.inspector.narrate(n, e.reason === 'sweep' ? 'gc' : app.KIND[v.step.kind]);
    }
    if (!app.state.peak) app.state.peak = app.timeline.peakHeap();
    app.inspector.stats(v, app.state.peak);
    app.inspector.console(app.state.trace ? app.state.trace.console : [], v.step.index);
    if (v.step.line) app.editor.setActive(v.step.line, v.step.kind === 'call' ? v.step.line : v.step.endLine, v.step.kind === 'error' ? 'error' : 'run');
    else app.editor.clearActive();
    app.transport.update(e.index, v.size);

    const g = v.stats.garbageCount;
    app.gcBadge.className = 'jb-badge ' + (g ? 'new svh-pending' : 'live');
    app.gcBadge.innerHTML = g ? '<i class="fa-solid fa-ghost" aria-hidden="true"></i> GC: ' + g + (g === 1 ? ' block' : ' blocks') + ' pending' : '<i></i>GC: stable';
    if (e.reason !== 'resize') replay(app.gcBadge, 'jb-anim-pop');
    app.gcBtn.disabled = !g;

    if (app.state.selected != null && !nodesById.has(app.state.selected)) app.clearSelection();
    else if (app.state.selected != null) app.showSelection();
    app.applyHighlight();
  }

  function renderEmpty() {
    app.state.view = null;
    app.stack.clear(); app.heap.clear(); app.arrows.set([], resolve);
    app.transport.update(0, 0);
    app.inspector.stats(null, 0);
    app.inspector.console([], 0);
    app.gcBtn.disabled = true;
    app.gcBadge.className = 'jb-badge live'; app.gcBadge.innerHTML = '<i></i>GC: stable';
  }
  // Re-route pointers once card moves / alloc animations settle (they can outlast follow()).
  app.settle = (e) => { if (e.target.classList && e.target.classList.contains('svh-obj')) app.arrows.draw(); };
});
