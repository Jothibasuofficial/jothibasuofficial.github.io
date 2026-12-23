/** Mode, level, sound and music. */
JB.module('pg.kineticXox.main.settings', (JB) => (app) => {
  const NS = JB.pg.kineticXox;
  const cfg = NS.config;
  const { tracks } = NS.tracks;
  Object.assign(app, { setMode, setLevel, setMuted, setMusic, setTrack, setTempo });

  function setMode(mode, quiet) {
    if (!cfg.modes.some((m) => m.id === mode)) return;
    const changed = mode !== app.prefs.mode;
    app.prefs.mode = mode;
    app.store.set('mode', mode);
    app.modeSeg.set(mode);
    app.el.levelWrap.hidden = mode !== 'ai';
    if (mode === 'ai') app.levelSeg.place();
    app.hud.setMode(mode);
    app.hud.scores(app.scores[mode].toJSON());
    if (changed && !quiet) {
      app.cancelAi();
      app.game.reset();
      app.board.clear();
      JB.toast(mode === 'ai' ? 'vs AI · ' + app.level().label : '2 players · pass and play', { icon: mode === 'ai' ? 'fa-robot' : 'fa-user-group' });
    }
    app.refresh();
  }

  function setLevel(id, quiet) {
    if (!cfg.levels.some((l) => l.id === id)) return;
    app.prefs.level = id;
    app.store.set('level', id);
    app.levelSeg.set(id);
    if (!quiet) JB.toast('AI level: ' + app.level().label, { icon: 'fa-gauge-high' });
  }

  function setMuted(on) {
    app.prefs.muted = !!on;
    app.store.set('muted', app.prefs.muted);
    app.el.sound.checked = !app.prefs.muted;
    app.synth.setMuted(app.prefs.muted);
    app.hud.audio(app.synth.status);
  }

  function setMusic(on) {
    app.prefs.music = !!on;
    app.store.set('music', app.prefs.music);
    app.el.music.checked = app.prefs.music;
    app.synth.setMusic(app.prefs.music);
  }

  function setTrack(i) {
    app.prefs.track = ((i % tracks.length) + tracks.length) % tracks.length;
    app.store.set('track', app.prefs.track);
    app.el.track.value = String(app.prefs.track);
    app.synth.setTrack(app.prefs.track);
  }

  function setTempo(v) {
    app.prefs.tempo = app.synth.setTempo(v);
    app.store.set('tempo', app.prefs.tempo);
    app.el.tempo.value = String(app.prefs.tempo);
    app.el.tempoVal.textContent = app.prefs.tempo.toFixed(1) + '×';
    const { min, max } = cfg.audio.tempo;
    app.el.tempo.style.setProperty('--fill', (((app.prefs.tempo - min) / (max - min)) * 100).toFixed(1) + '%');
  }
});
