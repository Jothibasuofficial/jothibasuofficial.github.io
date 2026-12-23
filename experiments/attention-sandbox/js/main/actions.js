/** What the visitor can do. */
JB.module('pg.attentionSandbox.main.actions', (JB) => (app) => {
  const { qs } = JB.dom;
  const NS = JB.pg.attentionSandbox;
  const config = NS.config;
  const headsData = NS.heads;
  const presets = NS.presets;
  Object.assign(app, { run, applyPatch, loadPreset, reset });

  function run(opts) {
    app.model.set({ text: app.input.value });
    const plan = app.model.pipelinePlan();
    if (!plan) {
      app.PENDING.forEach((s) => qs(s).classList.remove('is-pending'));
      if (opts && opts.quiet) return;
      app.controls.shake();
      app.log.add('WARN', 'Nothing to tokenize: the sentence is empty.');
      JB.toast('Type a sentence first', { type: 'error' });
      return;
    }
    if (app.runner.busy) return;
    const n = app.model.result.tokens.length;
    app.runner.run(plan, app.speed).then((ok) => {
      if (ok && !(opts && opts.quiet)) JB.toast('Attention computed for ' + n + ' token' + (n === 1 ? '' : 's'), { type: 'success' });
    });
  }
  function applyPatch(patch, viaKey) {
    const prev = app.model.state;
    if (!app.model.set(patch)) return;
    const s = app.model.state;
    const n = app.model.result.tokens.length;
    if (prev.head !== s.head) {
      const hd = headsData.byId(s.head);
      app.log.add('MATRIX', 'Lens view re-indexed: [' + s.head.toUpperCase() + '] ' + hd.name);
      if (viaKey) JB.toast('Head ' + hd.key + ': ' + hd.name, { icon: hd.icon });
    }
    if (prev.tokenizer !== s.tokenizer) {
      const tk = config.TOKENIZERS.find((t) => t.id === s.tokenizer);
      app.log.add('COMPUTE', 'Tokenizer → ' + tk.label + ': ' + n + ' token' + (n === 1 ? '' : 's'));
      if (viaKey) JB.toast('Tokenizer: ' + tk.label, { icon: 'fa-puzzle-piece' });
    }
    if (prev.causal !== s.causal) {
      app.log.add('MATRIX', s.causal ? 'Causal mask on: each token sees only itself and earlier tokens' : 'Causal mask off: every token sees the whole sentence');
      if (viaKey) JB.toast(s.causal ? 'Causal mask on' : 'Causal mask off', { icon: 'fa-mask' });
    }
    if (prev.temperature !== s.temperature) {
      clearTimeout(app.tempLog);
      app.tempLog = setTimeout(() => app.log.add('COMPUTE', 'Temperature T = ' + app.model.state.temperature.toFixed(2) + (app.model.state.temperature < 1 ? ' (sharper)' : app.model.state.temperature > 1 ? ' (flatter)' : ' (neutral)')), 400);
      if (viaKey) JB.toast('Temperature ' + s.temperature.toFixed(2), { icon: 'fa-temperature-half' });
    }
  }
  function loadPreset(id) {
    const idx = presets.findIndex((p) => p.id === id);
    if (idx < 0) return;
    const p = presets[idx];
    app.presetIdx = idx;
    app.focus.pinned = -1; app.focus.hover = -1; app.focus.cell = null;
    app.input.value = p.text;
    app.log.add('INFO', 'Preset loaded: “' + p.label + '”');
    run({ quiet: true });
    JB.toast(p.label + ': ' + p.note, { icon: 'fa-wand-magic-sparkles' });
  }
  app.nextPreset = () => loadPreset(presets[(app.presetIdx + 1) % presets.length].id);

  function reset() {
    app.focus.pinned = -1; app.focus.hover = -1; app.focus.cell = null;
    app.speed = config.SPEED.value;
    app.store.set('speed', app.speed);
    app.model.reset();
    app.input.value = app.model.state.text;
    app.render(null);
    app.presetIdx = 0;
    app.log.add('INFO', 'Sandbox reset to defaults');
    JB.toast('Reset to defaults', { icon: 'fa-rotate-left' });
  }
});
