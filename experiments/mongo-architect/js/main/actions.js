/** What the visitor can do. */
JB.module('pg.mongoArchitect.main.actions', (JB) => (app) => {
  const { qs, qsa } = JB.dom;
  const MA = JB.pg.mongoArchitect;
  const { compact } = MA.cost;
  Object.assign(app, { loadPreset, analyze, setEditing, createFromAdvice, resetIndexes, copy, copyExplain });

  app.hl = (f) => { app.tree.highlight(f); qsa('.ma-legend-item', app.legend).forEach((b) => b.classList.toggle('is-on', b.dataset.family === f)); };

  function loadPreset(id) {
    if (app.editor.editable) setEditing(false);
    app.engine.loadPreset(id);
  }

  function analyze(reason) {
    app.engine.setText(app.editor.value);
    const r = app.engine.analyze(reason || 'run');
    app.editor.flash();
    if (reason === 'run' && r) JB.smallScreen.show(qs('.ma-plan'));
    if (reason === 'run' || reason === 'shortcut') {
      if (r) JB.toast('Plan analyzed: ' + r.metrics.stages + ' steps, ' + r.metrics.speed.toLowerCase(), { type: 'success', icon: 'fa-play' });
      else JB.toast('Fix the query first: ' + app.engine.error.message, { type: 'error' });
    }
    return r;
  }

  function setEditing(on) {
    app.editToggle.checked = on;
    app.editor.setEditable(on);
    app.modeBadge.textContent = on ? 'Editing' : 'Read-only';
    app.modeBadge.classList.toggle('accent', on);
    if (on) qs('#ma-editor').removeAttribute('data-tip'); else qs('#ma-editor').dataset.tip = 'Read-only example. Switch on Edit (E) to change it.';
  }

  function createFromAdvice(advice) {
    const a = advice || (app.engine.result && app.engine.result.advice.find((x) => !x.satisfied));
    if (!a) { JB.toast('Nothing to create: the indexes already fit this query', { type: 'info', icon: 'fa-circle-check' }); return; }
    const before = app.engine.result.metrics;
    app.freshIndex = { name: a.name };
    app.engine.createIndex(a.collection, a.key);
    const after = app.engine.result.metrics;
    const was = Math.max(before.examined, 1), now = Math.max(after.examined, 1);
    JB.toast('Created ' + a.name + (now < was ? ': ' + compact(Math.round(was / now)) + '× fewer reads' : ''), { type: 'success', icon: 'fa-wand-magic-sparkles', duration: 3200 });
  }

  function resetIndexes() {
    app.engine.resetIndexes();
    JB.toast('Indexes restored to the example', { icon: 'fa-rotate-left' });
  }

  /* ---------- clipboard ---------- */
  function copy(text, okMsg) {
    const fallback = () => {
      const ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
      document.body.appendChild(ta); ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      ta.remove();
      JB.toast(ok ? okMsg : 'Copy blocked by the browser', { type: ok ? 'success' : 'error', icon: ok ? 'fa-copy' : null });
    };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(() => JB.toast(okMsg, { type: 'success', icon: 'fa-copy' }), fallback);
    else fallback();
  }
  function copyExplain() {
    const e = app.engine.explain();
    if (!e) { JB.toast('Nothing to copy: the query does not parse', { type: 'error' }); return; }
    copy(JSON.stringify(e, null, 2), 'Simulated explain() JSON copied');
  }
});
