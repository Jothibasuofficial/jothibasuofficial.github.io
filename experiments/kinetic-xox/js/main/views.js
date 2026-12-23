/** The game, its views and saved choices. */
JB.module('pg.kineticXox.main.views', (JB) => (app) => {
  const { qs } = JB.dom;
  const NS = JB.pg.kineticXox;
  const cfg = NS.config;
  const { tracks, sfx } = NS.tracks;

  const store = app.store = new JB.core.Store(cfg.storeNs);
  const mq = app.mq = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  const reduced = app.reduced = () => !!(mq && mq.matches);

  /* ---------- preferences (validated) ---------- */
  const pick = (v, list, fb) => (list.includes(v) ? v : fb);
  app.prefs = {
    mode: pick(store.get('mode', 'pvp'), cfg.modes.map((m) => m.id), 'pvp'),
    level: pick(store.get('level', 'unbeatable'), cfg.levels.map((l) => l.id), 'unbeatable'),
    muted: store.get('muted', false) === true,
    music: store.get('music', true) !== false,
    track: Math.max(0, Math.min(tracks.length - 1, parseInt(store.get('track', 0), 10) || 0)),
    tempo: JB.math.clamp(parseFloat(store.get('tempo', 1)) || 1, cfg.audio.tempo.min, cfg.audio.tempo.max),
  };
  app.scores = { pvp: new NS.Game.Scoreboard(store.get('scores.pvp')), ai: new NS.Game.Scoreboard(store.get('scores.ai')) };
  app.HUMAN = 'X';
  app.AI = 'O';

  /* ---------- modules ---------- */
  app.game = new NS.Game({ starter: 'X' });
  const board = app.board = new NS.BoardView(qs('#kx-stage'), { config: cfg, reducedMotion: reduced() }).mount();
  const synth = app.synth = new NS.Synth(null, { config: cfg, tracks, sfx }).mount();
  app.scope = new NS.ScopeView(qs('#kx-synth'), { synth, config: cfg, reducedMotion: reduced() }).mount();
  app.hud = new NS.Hud(qs('#main'), { config: cfg, board }).mount();
  app.modeSeg = new NS.Segmented(qs('#kx-mode')).mount();
  app.levelSeg = new NS.Segmented(qs('#kx-level')).mount();
  app.rand = JB.math.rng((Date.now() >>> 0) || 1);

  app.el = {
    undo: qs('#kx-undo'), next: qs('#kx-new'), resetScores: qs('#kx-reset-scores'),
    sound: qs('#kx-sound'), music: qs('#kx-music'), track: qs('#kx-track'), tempo: qs('#kx-tempo'), tempoVal: qs('#kx-tempo-val'),
    levelWrap: qs('#kx-level'),
  };

  /* ---------- state helpers ---------- */
  app.aiTimer = 0;
  app.thinking = false;
});
