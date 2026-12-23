/** What the board and the game report. */
JB.module('pg.kineticXox.main.gameEvents', (JB) => (app) => {
  const NS = JB.pg.kineticXox;
  const cfg = NS.config;
  const R = NS.rules;

  /* ---------- game events -> views ---------- */
  app.game.on('move', (m) => {
    app.board.placed(m.index, m.mark);
    app.synth.impact();
    if (!app.game.over) app.hud.announce(app.name(m.mark) + ' placed ' + m.mark + ' at ' + R.describe(m.index) + '. ' + app.name(app.game.turn) + ' to move.');
    app.refresh();
    app.maybeAi();
  });

  app.game.on('end', (r) => {
    app.cancelAi();
    const sb = app.scores[app.prefs.mode];
    sb.record(r.winner);
    app.store.set('scores.' + app.prefs.mode, sb.toJSON());
    app.board.celebrate(r);
    app.hud.scores(sb.toJSON(), r.winner);
    const t = cfg.copy.toast;
    if (r.winner === 'draw') { app.synth.draw(); JB.toast(t.draw, { type: 'info', icon: 'fa-handshake' }); }
    else {
      app.synth.win();
      if (app.prefs.mode === 'pvp') JB.toast(t.pvpWin(r.winner), { type: 'success', icon: 'fa-trophy' });
      else if (r.winner === app.HUMAN) JB.toast(t.humanWin, { type: 'success', icon: 'fa-trophy' });
      else JB.toast(t.aiWin, { type: 'info', icon: 'fa-robot' });
    }
    app.hud.announce((r.winner === 'draw' ? 'Draw.' : app.name(r.winner) + ' wins.') + ' Press Enter or N for a new round.');
    app.refresh();
  });

  /* ---------- view events -> actions ---------- */
  app.board.on('press', (p) => app.play(p.index));
  app.board.on('gesture', () => { if (!app.hud.gateOpen) { app.synth.unlock(); app.hud.audio(app.synth.status); } });
  let lastWhoosh = 0;
  app.board.on('sweep', (s) => {
    const now = performance.now();
    if (s.speed > cfg.audio.hoverSpeed && now - lastWhoosh > cfg.audio.hoverThrottle) {
      lastWhoosh = now;
      app.synth.hover(s.speed, app.game.turn);
    }
  });
  app.hud.on('enter', app.enter);
  app.hud.on('again', app.newRound);
  app.synth.on('status', (s) => app.hud.audio(s));
});
