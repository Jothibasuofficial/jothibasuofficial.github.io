/** Buttons and switches. */
JB.module('pg.kineticXox.main.controlEvents', (JB) => (app) => {
  const sc = JB.shortcuts;

  app.modeSeg.on('change', (v) => app.setMode(v));
  app.levelSeg.on('change', (v) => app.setLevel(v));

  app.el.next.addEventListener('click', () => { app.enter(); app.newRound(); });
  app.el.undo.addEventListener('click', app.undo);
  app.el.resetScores.addEventListener('click', () => {
    app.scores[app.prefs.mode].reset();
    app.store.set('scores.' + app.prefs.mode, app.scores[app.prefs.mode].toJSON());
    app.hud.scores(app.scores[app.prefs.mode].toJSON());
    JB.toast('Scores reset', { icon: 'fa-eraser' });
  });
  app.el.sound.addEventListener('change', () => { app.enter(); app.setMuted(!app.el.sound.checked); });
  app.el.music.addEventListener('change', () => { app.enter(); app.setMusic(app.el.music.checked); });
  app.el.track.addEventListener('change', () => app.setTrack(parseInt(app.el.track.value, 10) || 0));
  app.el.tempo.addEventListener('input', () => app.setTempo(parseFloat(app.el.tempo.value)));

  JB.theme.onChange(() => { app.board.recolor(); });
  if (app.mq) {
    const onMotion = () => { app.board.setReducedMotion(app.reduced()); app.scope.opts.reducedMotion = app.reduced(); };
    if (app.mq.addEventListener) app.mq.addEventListener('change', onMotion); else if (app.mq.addListener) app.mq.addListener(onMotion);
  }
  app.boardKeysOk = () => { const a = document.activeElement; return !a || a === document.body || a === app.board.canvas || a.id === 'kx-stage'; };
  const keyPlay = app.keyPlay = (i) => { app.board.setFocus(i); app.play(i); };
  // JB.dom.isTyping() treats any focused <input> as typing, which would swallow M / N / 1-9 right after
  // clicking a switch. Letter and digit keys therefore opt in to inputs and stand down only for real text entry.
  const TEXTY = /^(text|search|email|url|tel|password|number|date|time|datetime-local|month|week)$/;
  const notTextEntry = () => { const a = document.activeElement; if (!a) return true; if (a.isContentEditable || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT') return false; return a.tagName !== 'INPUT' || !TEXTY.test(a.type); };
  const key = app.key = (def) => sc.register(Object.assign({ allowInInputs: true, when: notTextEntry }, def));
  key({ key: ['1', '2', '3', '4', '5', '6', '7', '8', '9'], label: 'Place a mark in cell 1–9 (reading order)', run: (e) => keyPlay(parseInt(e.key, 10) - 1) });
  [['arrowup', 'up'], ['arrowdown', 'down'], ['arrowleft', 'left'], ['arrowright', 'right']].forEach(([k, dir], n) => {
    sc.register({ key: k, label: 'Move the focus cell', hidden: n > 0, run: () => { if (document.activeElement !== app.board.canvas) app.board.canvas.focus({ preventScroll: true }); app.board.moveFocus(dir); } });
  });
});
