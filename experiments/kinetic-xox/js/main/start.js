/** Saved choices and the first picture. */
JB.module('pg.kineticXox.main.start', (JB) => (app) => {
  const NS = JB.pg.kineticXox;
  const { tracks } = NS.tracks;

  /* ---------- boot ---------- */
  app.el.track.innerHTML = tracks.map((t, i) => '<option value="' + i + '">' + JB.dom.esc(t.name) + '</option>').join('');
  app.el.sound.checked = !app.prefs.muted;
  app.el.music.checked = app.prefs.music;
  app.synth.setMuted(app.prefs.muted);
  app.synth.setMusic(app.prefs.music);
  app.setTrack(app.prefs.track);
  app.setTempo(app.prefs.tempo);
  app.setLevel(app.prefs.level, true);
  app.setMode(app.prefs.mode, true);
  app.hud.audio(app.synth.status);
  app.refresh();

  NS.app = { game: app.game, board: app.board, synth: app.synth, scope: app.scope, hud: app.hud, store: app.store, prefs: app.prefs, scores: app.scores, play: app.play, newRound: app.newRound, undo: app.undo, setMode: app.setMode, setLevel: app.setLevel, setMuted: app.setMuted, setMusic: app.setMusic, setTrack: app.setTrack, setTempo: app.setTempo, enter: app.enter };
});
