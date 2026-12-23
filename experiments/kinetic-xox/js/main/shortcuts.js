/** Keyboard shortcuts. */
JB.module('pg.kineticXox.main.shortcuts', (JB) => (app) => {
  const NS = JB.pg.kineticXox;
  const cfg = NS.config;
  const { tracks } = NS.tracks;
  const sc = JB.shortcuts;

  sc.register({ key: ['enter', 'space'], label: 'Place a mark at the focus cell', when: app.boardKeysOk, run: () => { if (app.hud.gateOpen) { app.enter(); return; } app.keyPlay(app.board.focusCell); } });
  app.key({ key: 'n', label: 'New round', run: () => { app.enter(); app.newRound(); } });
  app.key({ key: 'u', label: 'Undo last move', run: app.undo });
  app.key({ key: 'g', label: 'Switch game mode (2 players / vs AI)', run: () => app.setMode(app.prefs.mode === 'ai' ? 'pvp' : 'ai') });
  app.key({ key: 'l', label: 'Cycle AI level', run: () => { const ids = cfg.levels.map((l) => l.id); app.setLevel(ids[(ids.indexOf(app.prefs.level) + 1) % ids.length]); } });
  app.key({ key: 'm', label: 'Mute / unmute sound', run: () => { app.enter(); app.setMuted(!app.prefs.muted); JB.toast(app.prefs.muted ? 'Sound off' : 'Sound on', { icon: app.prefs.muted ? 'fa-volume-xmark' : 'fa-volume-high' }); } });
  app.key({ key: 'b', label: 'Background music on / off', run: () => { app.enter(); app.setMusic(!app.prefs.music); } });
  app.key({ key: 't', label: 'Next music theme', run: () => { app.setTrack(app.prefs.track + 1); JB.toast('Theme: ' + tracks[app.prefs.track].name, { icon: 'fa-music' }); } });
});
