/** Keyboard shortcuts and the first run. */
JB.module('pg.attentionSandbox.main.shortcuts', (JB) => (app) => {
  const NS = JB.pg.attentionSandbox;
  const config = NS.config;
  const headsData = NS.heads;
  const sc = JB.shortcuts;
  const T = config.TEMPERATURE;

  sc.register({ key: '/', label: 'Focus the sentence input', group: app.G, run: () => { app.input.focus(); app.input.select(); } });
  sc.register({ key: 'r', label: 'Run the pipeline', group: app.G, run: () => app.run() });
  headsData.HEADS.forEach((hd) => sc.register({ key: hd.key, label: 'Head: ' + hd.name, group: app.G, run: () => app.applyPatch({ head: hd.id }, true) }));
  sc.register({ key: ['=', '+'], label: 'Raise temperature (flatter)', group: app.G, run: () => app.applyPatch({ temperature: app.model.state.temperature + 0.25 }, true) });
  sc.register({ key: ['-', '_'], label: 'Lower temperature (sharper)', group: app.G, run: () => app.applyPatch({ temperature: Math.max(T.min, app.model.state.temperature - 0.25) }, true) });
  sc.register({ key: 'm', label: 'Toggle causal mask', group: app.G, run: () => app.applyPatch({ causal: !app.model.state.causal }, true) });
  sc.register({ key: 't', label: 'Cycle tokenizer', group: app.G, run: () => {
    const ids = config.TOKENIZERS.map((t) => t.id);
    app.applyPatch({ tokenizer: ids[(ids.indexOf(app.model.state.tokenizer) + 1) % ids.length] }, true);
  } });
  sc.register({ key: 'arrowright', label: 'Inspect next token', group: app.G, run: () => app.stepFocus(1) });
  sc.register({ key: 'arrowleft', label: 'Inspect previous token', group: app.G, run: () => app.stepFocus(-1) });
  sc.register({ key: 'escape', label: 'Clear token focus', group: app.G, run: () => { app.focus.pinned = -1; app.focus.hover = -1; app.focus.cell = null; app.paintFocus(); } });
  sc.register({ key: 'p', label: 'Next preset sentence', group: app.G, run: app.nextPreset });
  sc.register({ key: 'c', label: 'Copy matrix as CSV', group: app.G, run: app.copyCSV });
  sc.register({ key: '0', label: 'Reset to defaults', group: app.G, run: app.reset });

  /* ---------- boot ---------- */
  NS.app = { model: app.model, focus: app.focus, runner: app.runner, log: app.log, current: app.current, run: app.run, copyCSV: app.copyCSV, reset: app.reset, lastCopy: null, views: { controls: app.controls, strip: app.strip, map: app.map, flow: app.flow, heat: app.heat, inspector: app.inspector } };
  app.input.value = app.model.state.text;
  app.render(null);
  app.log.add('INFO', 'Sandbox kernel ready: ' + app.model.dims.dModel + '-d toy embeddings, ' + headsData.PATTERN_IDS.length + ' heads, d_k = ' + app.model.dims.dK);
  setTimeout(() => app.run({ quiet: true }), 200);
});
