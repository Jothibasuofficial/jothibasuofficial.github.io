/** Drawing one step. */
JB.module('pg.jsVisualize.main.render', (JB) => (app) => {
  const P = JB.pg.jsVisualize;
  const { qs } = JB.dom;
  const { narrate, ui } = P.narrator;
  Object.assign(app, { renderStep, showError, setStale });

  const t = app.t = (key, params) => ui(app.lang, key, params);

  /* ---------- rendering ---------- */
  function renderStep(step, prevStep) {
    app.editor.setErrorLine(null);
    app.editor.setActiveLine(step ? step.line : null, step ? step.phase : '');
    app.lineNo.textContent = step && step.line ? String(step.line) : '--';
    if (step && step.line && (!prevStep || prevStep.line !== step.line)) JB.dom.replay(app.lineBadge, 'jsv-pop');
    app.narration.show(step
      ? { text: narrate(step, app.lang), type: step.type, phase: step.phase, phaseLabel: t('phase.' + step.phase) }
      : { text: t('descInit'), type: 'idle', animate: false });
    app.stack.render(step);
    app.memory.render(step);
    app.loop.render(step);
    app.consoleView.render(step ? step.logs : []);
    app.transport.render({ index: app.session.index, total: app.session.total, playing: app.player.playing });
  }

  function showError(err) {
    const msg = t('syntaxError', { name: err.name, line: err.line, message: err.message });
    renderStep(null);
    app.editor.setErrorLine(err.line || null);
    app.lineNo.textContent = err.line ? String(err.line) : '--';
    app.narration.show({ text: msg, type: 'error', phaseLabel: err.name, phase: 'error' });
    app.consoleView.render([{ id: 'parse-error', level: 'error', text: err.name + ': ' + err.message + (err.line ? ' (line ' + err.line + ':' + err.col + ')' : ''), line: err.line }]);
    JB.dom.replay(qs('#editor'), 'jb-anim-shake');
    JB.toast(err.line ? t('toastSyntax', { line: err.line }) : err.message, { type: 'error' });
  }

  function setStale(v) {
    app.stale = v;
    app.staleBadge.hidden = !v;
    if (v) JB.dom.replay(app.staleBadge, 'jsv-pop');
  }
});
