/**
 * Transformer Attention Map: composition root.
 * Wires the pure AttentionModel to the views (TokenStrip, EmbeddingMap,
 * AttentionFlow, Heatmap, Inspector, LogPanel), owns the shared focus state,
 * persists preferences and registers keyboard shortcuts.
 */
(function (JB) {
  'use strict';
  JB.dom.ready(function () {
    const { qs, esc, replay } = JB.dom;
    const NS = JB.pg.attentionSandbox;
    const config = NS.config;
    const headsData = NS.heads;
    const presets = NS.presets;
    const ui = NS.ui;

    /* ---------- state ---------- */
    const store = new JB.core.Store(config.STORE_KEY);
    const model = new NS.AttentionModel(store.get('state', null) || {});
    const clampSpeed = (v) => JB.math.clamp(Number(v) || config.SPEED.value, config.SPEED.min, config.SPEED.max);
    let speed = clampSpeed(store.get('speed', config.SPEED.value));

    /* ---------- views ---------- */
    const controls = new NS.Controls(qs('#as-controls')).mount();
    const strip = new NS.TokenStrip(qs('#as-tokens')).mount();
    const map = new NS.EmbeddingMap(qs('#as-map')).mount();
    const flow = new NS.AttentionFlow(qs('#as-flow')).mount();
    const heat = new NS.Heatmap(qs('#as-heat-panel')).mount();
    const inspector = new NS.Inspector(qs('#as-inspector')).mount();
    const log = new NS.LogPanel(qs('#as-log')).mount();
    const runner = new NS.PipelineRunner(qs('#as-progress')).mount();
    const status = qs('#as-status');
    const input = qs('#as-input');

    /* ---------- focus: hover (transient) > pinned (click / arrows); a heatmap cell overrides both ---------- */
    const focus = { hover: -1, pinned: -1, cell: null };
    const current = () => {
      const n = model.result.tokens.length;
      const f = focus.cell ? focus.cell.i : focus.hover >= 0 ? focus.hover : focus.pinned;
      return f >= 0 && f < n ? f : -1;
    };
    function paintFocus() {
      const r = model.result;
      const f = current();
      strip.setFocus(f, f >= 0 ? r.weights[f] : null, focus.pinned);
      map.setFocus(f);
      flow.setFocus(f);
      heat.setFocus(focus.cell ? -1 : f, focus.cell);
      inspector.show(f >= 0 ? model.rowStats(f) : null, r);
    }
    const onHover = (i) => { focus.hover = i; paintFocus(); };
    const onPick = (i) => { focus.hover = -1; focus.pinned = i < 0 || i === focus.pinned ? -1 : i; paintFocus(); };
    [strip, map, flow].forEach((v) => { v.on('hover', onHover); v.on('pick', onPick); });
    heat.on('cell', (c) => { focus.cell = c; paintFocus(); });
    heat.on('pick', onPick);

    function stepFocus(dir) {
      const n = model.result.tokens.length;
      if (!n) return;
      const from = current();
      focus.hover = -1; focus.cell = null;
      focus.pinned = from < 0 ? (dir > 0 ? 0 : n - 1) : (from + dir + n) % n;
      paintFocus();
    }

    /* ---------- render ---------- */
    function paintAnalogy() {
      const hd = headsData.byId(model.state.head);
      qs('#as-analogy-title').innerHTML = '<i class="fa-solid ' + esc(hd.analogy.icon) + '" aria-hidden="true"></i> ' + esc(hd.analogy.title);
      qs('#as-analogy-text').innerHTML = ui.emph(hd.analogy.text);
      qs('#as-how').textContent = hd.how;
      qs('#as-heat-head').textContent = hd.name;
      replay(qs('#as-analogy-body'), 'as-swap');
    }

    function render(changed) {
      const r = model.result;
      const n = r.tokens.length;
      if (focus.pinned >= n) focus.pinned = -1;
      if (focus.hover >= n) focus.hover = -1;
      if (focus.cell && (focus.cell.i >= n || focus.cell.j >= n)) focus.cell = null;
      controls.sync(model.state, speed);
      controls.setCount(n, r.total);
      strip.render(r);
      map.setData(r);
      flow.setData(r);
      heat.setData(r);
      inspector.summary(r, model.meanEntropy(), model.dims);
      if (!changed || changed.includes('head')) paintAnalogy();
      paintFocus();
      store.set('state', model.state);
    }
    model.on('change', ({ changed }) => render(changed));

    /* ---------- staged pipeline (Run / Enter) ---------- */
    const REVEAL = { tokenize: ['#as-tokens-panel'], embed: ['#as-map-stage'], attend: ['#as-flow-stage', '#as-heat-panel'] };
    const PENDING = Object.values(REVEAL).flat();
    function setStatus(busy) {
      status.classList.toggle('live', !busy);
      status.classList.toggle('accent', busy);
      status.lastElementChild.textContent = busy ? 'Computing…' : 'Attention kernel live';
    }
    runner.on('start', () => { setStatus(true); PENDING.forEach((s) => qs(s).classList.add('is-pending')); });
    runner.on('stage', (st) => {
      st.logs.forEach((l) => log.add(l.type, l.msg));
      (REVEAL[st.id] || []).forEach((s) => qs(s).classList.remove('is-pending'));
    });
    runner.on('done', () => setStatus(false));

    function run(opts) {
      model.set({ text: input.value });
      const plan = model.pipelinePlan();
      if (!plan) {
        PENDING.forEach((s) => qs(s).classList.remove('is-pending'));
        if (opts && opts.quiet) return;
        controls.shake();
        log.add('WARN', 'Nothing to tokenize: the sentence is empty.');
        JB.toast('Type a sentence first', { type: 'error' });
        return;
      }
      if (runner.busy) return;
      const n = model.result.tokens.length;
      runner.run(plan, speed).then((ok) => {
        if (ok && !(opts && opts.quiet)) JB.toast('Attention computed for ' + n + ' token' + (n === 1 ? '' : 's'), { type: 'success' });
      });
    }

    /* ---------- intents ---------- */
    let tempLog = 0;
    function applyPatch(patch, viaKey) {
      const prev = model.state;
      if (!model.set(patch)) return;
      const s = model.state;
      const n = model.result.tokens.length;
      if (prev.head !== s.head) {
        const hd = headsData.byId(s.head);
        log.add('MATRIX', 'Lens view re-indexed: [' + s.head.toUpperCase() + '] ' + hd.name);
        if (viaKey) JB.toast('Head ' + hd.key + ': ' + hd.name, { icon: hd.icon });
      }
      if (prev.tokenizer !== s.tokenizer) {
        const tk = config.TOKENIZERS.find((t) => t.id === s.tokenizer);
        log.add('COMPUTE', 'Tokenizer → ' + tk.label + ': ' + n + ' token' + (n === 1 ? '' : 's'));
        if (viaKey) JB.toast('Tokenizer: ' + tk.label, { icon: 'fa-puzzle-piece' });
      }
      if (prev.causal !== s.causal) {
        log.add('MATRIX', s.causal ? 'Causal mask on: each token sees only itself and earlier tokens' : 'Causal mask off: every token sees the whole sentence');
        if (viaKey) JB.toast(s.causal ? 'Causal mask on' : 'Causal mask off', { icon: 'fa-mask' });
      }
      if (prev.temperature !== s.temperature) {
        clearTimeout(tempLog);
        tempLog = setTimeout(() => log.add('COMPUTE', 'Temperature T = ' + model.state.temperature.toFixed(2) + (model.state.temperature < 1 ? ' (sharper)' : model.state.temperature > 1 ? ' (flatter)' : ' (neutral)')), 400);
        if (viaKey) JB.toast('Temperature ' + s.temperature.toFixed(2), { icon: 'fa-temperature-half' });
      }
    }

    let presetIdx = presets.findIndex((p) => p.text === model.state.text);
    function loadPreset(id) {
      const idx = presets.findIndex((p) => p.id === id);
      if (idx < 0) return;
      const p = presets[idx];
      presetIdx = idx;
      focus.pinned = -1; focus.hover = -1; focus.cell = null;
      input.value = p.text;
      log.add('INFO', 'Preset loaded: “' + p.label + '”');
      run({ quiet: true });
      JB.toast(p.label + ': ' + p.note, { icon: 'fa-wand-magic-sparkles' });
    }
    const nextPreset = () => loadPreset(presets[(presetIdx + 1) % presets.length].id);

    function legacyCopy(text) {
      const ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      ta.remove();
      return ok;
    }
    async function copyCSV() {
      const n = model.result.tokens.length;
      if (!n) { JB.toast('Nothing to copy yet', { type: 'error' }); return false; }
      const csv = model.toCSV();
      let ok = false;
      try {
        if (!navigator.clipboard) throw new Error('no clipboard');
        // Some browsers leave the promise pending while a permission prompt is open; do not hang the UI on it.
        await Promise.race([navigator.clipboard.writeText(csv), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 1200))]);
        ok = true;
      } catch (e) { ok = legacyCopy(csv); }
      NS.app.lastCopy = csv;
      log.add(ok ? 'SUCCESS' : 'WARN', ok ? 'Copied the ' + n + '×' + n + ' weight matrix as CSV' : 'Clipboard unavailable; CSV kept in JB.pg.attentionSandbox.app.lastCopy');
      JB.toast(ok ? 'Copied ' + n + '×' + n + ' matrix as CSV' : 'Clipboard blocked by the browser', { type: ok ? 'success' : 'error' });
      return ok;
    }

    function reset() {
      focus.pinned = -1; focus.hover = -1; focus.cell = null;
      speed = config.SPEED.value;
      store.set('speed', speed);
      model.reset();
      input.value = model.state.text;
      render(null);
      presetIdx = 0;
      log.add('INFO', 'Sandbox reset to defaults');
      JB.toast('Reset to defaults', { icon: 'fa-rotate-left' });
    }

    controls.on('text', (text) => model.set({ text }));
    controls.on('run', () => run());
    controls.on('preset', loadPreset);
    controls.on('patch', (p) => applyPatch(p, false));
    controls.on('speed', (v) => { speed = clampSpeed(v); store.set('speed', speed); });
    qs('#as-next-preset').addEventListener('click', nextPreset);
    qs('#as-copy').addEventListener('click', copyCSV);
    qs('#as-reset').addEventListener('click', reset);
    qs('#as-log-clear').addEventListener('click', () => { log.clear(); JB.toast('Log cleared', { icon: 'fa-broom' }); });
    input.addEventListener('keydown', (e) => { if (e.key === 'Escape') input.blur(); });
    JB.theme.onChange(() => map.refreshColors());

    /* ---------- keyboard ---------- */
    const sc = JB.shortcuts;
    const G = 'Attention map';
    const T = config.TEMPERATURE;
    sc.register({ key: '/', label: 'Focus the sentence input', group: G, run: () => { input.focus(); input.select(); } });
    sc.register({ key: 'r', label: 'Run the pipeline', group: G, run: () => run() });
    headsData.HEADS.forEach((hd) => sc.register({ key: hd.key, label: 'Head: ' + hd.name, group: G, run: () => applyPatch({ head: hd.id }, true) }));
    sc.register({ key: ['=', '+'], label: 'Raise temperature (flatter)', group: G, run: () => applyPatch({ temperature: model.state.temperature + 0.25 }, true) });
    sc.register({ key: ['-', '_'], label: 'Lower temperature (sharper)', group: G, run: () => applyPatch({ temperature: Math.max(T.min, model.state.temperature - 0.25) }, true) });
    sc.register({ key: 'm', label: 'Toggle causal mask', group: G, run: () => applyPatch({ causal: !model.state.causal }, true) });
    sc.register({ key: 't', label: 'Cycle tokenizer', group: G, run: () => {
      const ids = config.TOKENIZERS.map((t) => t.id);
      applyPatch({ tokenizer: ids[(ids.indexOf(model.state.tokenizer) + 1) % ids.length] }, true);
    } });
    sc.register({ key: 'arrowright', label: 'Inspect next token', group: G, run: () => stepFocus(1) });
    sc.register({ key: 'arrowleft', label: 'Inspect previous token', group: G, run: () => stepFocus(-1) });
    sc.register({ key: 'escape', label: 'Clear token focus', group: G, run: () => { focus.pinned = -1; focus.hover = -1; focus.cell = null; paintFocus(); } });
    sc.register({ key: 'p', label: 'Next preset sentence', group: G, run: nextPreset });
    sc.register({ key: 'c', label: 'Copy matrix as CSV', group: G, run: copyCSV });
    sc.register({ key: '0', label: 'Reset to defaults', group: G, run: reset });

    /* ---------- boot ---------- */
    NS.app = { model, focus, runner, log, current, run, copyCSV, reset, lastCopy: null, views: { controls, strip, map, flow, heat, inspector } };
    input.value = model.state.text;
    render(null);
    log.add('INFO', 'Sandbox kernel ready: ' + model.dims.dModel + '-d toy embeddings, ' + headsData.PATTERN_IDS.length + ' heads, d_k = ' + model.dims.dK);
    setTimeout(() => run({ quiet: true }), 200);
  });
})(globalThis.JB);
