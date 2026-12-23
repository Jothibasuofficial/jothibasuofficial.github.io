/** Keyboard shortcuts and the first plan. */
JB.module('pg.mongoArchitect.main.shortcuts', (JB) => (app) => {
  const MA = JB.pg.mongoArchitect;
  const sc = JB.shortcuts;

  sc.register({ key: 'r', label: 'Analyze flow (re-run the planner)', run: () => app.analyze('shortcut') });
  sc.register({ key: 'mod+enter', label: 'Analyze while editing', allowInInputs: true, run: () => app.analyze('shortcut') });
  sc.register({ key: 'e', label: 'Toggle edit mode', run: () => app.setEditing(!app.editor.editable) });
  sc.register({ key: 'escape', label: 'Leave the editor / close the explanation', allowInInputs: true, when: () => document.activeElement === app.editor.ta || !!app.detail.current, run: () => { if (document.activeElement === app.editor.ta) { app.editor.ta.blur(); app.setEditing(false); } else app.tree.select(null); } });
  sc.register({ key: 'i', label: 'Create the recommended index', run: () => app.createFromAdvice() });
  sc.register({ key: 'x', label: 'Reset indexes to the example', run: app.resetIndexes });
  sc.register({ key: 'c', label: 'Copy explain() JSON', run: app.copyExplain });
  sc.register({ key: ['=', '+'], label: 'Zoom in', run: () => app.tree.zoomBy(1.25) });
  sc.register({ key: '-', label: 'Zoom out', run: () => app.tree.zoomBy(0.8) });
  sc.register({ key: '0', label: 'Fit the plan to view', run: () => app.tree.reset() });
  sc.register({ key: 'g', label: 'Focus the plan root (then arrow keys walk the tree)', run: () => { const r = app.engine.result; if (r) app.tree.focusNode(r.plan.root.id); } });

  /* ---------- go ---------- */
  const fromUrl = new URLSearchParams(location.search).get('preset');
  const start = [fromUrl, app.store.get('preset')].find((id) => id && MA.presets.byId(id)) || MA.presets.DEFAULT_ID;
  app.engine.loadPreset(start);
  MA.app = { engine: app.engine, tree: app.tree, editor: app.editor, detail: app.detail, indexes: app.indexes, metrics: app.metrics, presetBar: app.presetBar, loadPreset: app.loadPreset, analyze: app.analyze, setEditing: app.setEditing };
});
