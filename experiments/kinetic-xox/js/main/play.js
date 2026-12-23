/** Turns, moves and the computer player. */
JB.module('pg.kineticXox.main.play', (JB) => (app) => {
  const NS = JB.pg.kineticXox;
  const cfg = NS.config;
  const R = NS.rules;
  Object.assign(app, { refresh, cancelAi, maybeAi, enter, play, newRound, undo });

  const level = app.level = () => cfg.levels.find((l) => l.id === app.prefs.level);
  const isAiTurn = () => app.prefs.mode === 'ai' && !app.game.over && app.game.turn === app.AI;
  const name = app.name = (mark) => cfg.players[app.prefs.mode][mark];

  function refresh() {
    app.hud.status({ turn: app.game.turn, over: app.game.over, winner: app.game.winner, thinking: app.thinking });
    app.hud.moves(app.game.moves);
    app.board.setTurn(app.game.turn, app.thinking || isAiTurn());
    app.el.undo.disabled = !app.game.moves || app.game.over || app.thinking;
  }

  function cancelAi() { clearTimeout(app.aiTimer); app.aiTimer = 0; app.thinking = false; }

  function maybeAi() {
    if (!isAiTurn()) return;
    app.thinking = true;
    refresh();
    app.aiTimer = setTimeout(() => {
      app.thinking = false;
      const i = NS.ai.chooseMove(app.game.board, app.AI, { blunder: level().blunder, rng: app.rand });
      if (!app.game.play(i)) refresh();
    }, app.reduced() ? cfg.motion.aiDelay / 2 : cfg.motion.aiDelay);
  }

  /** First gesture: dismiss the gate and unlock audio. Returns true if this call opened the arena. */
  function enter() {
    const opened = app.hud.hideGate();
    app.synth.unlock();
    app.hud.audio(app.synth.status);
    if (opened) app.board.canvas.focus({ preventScroll: true });
    return opened;
  }

  /* ---------- actions ---------- */
  function play(i) {
    enter();
    if (app.game.over) { newRound(); return; }
    if (i < 0) return;
    if (app.thinking || isAiTurn()) { app.board.deny(i); return; }
    if (!app.game.play(i)) {
      app.board.deny(i);
      app.synth.deny();
      app.hud.announce('That cell is taken: ' + R.describe(i));
    }
  }

  function newRound() {
    cancelAi();
    app.game.reset();
    app.board.clear();
    app.synth.impact();
    app.hud.announce('New round. ' + name(app.game.turn) + ' to move.');
    refresh();
    maybeAi();
  }

  function undo() {
    if (!app.game.moves || app.game.over) return;
    cancelAi();
    const steps = app.prefs.mode === 'ai' && app.game.last && app.game.last.mark === app.AI ? 2 : 1;
    app.game.undo(steps);
    if (isAiTurn()) app.game.undo(1);
    app.board.sync(app.game.board);
    app.hud.announce('Move undone. ' + name(app.game.turn) + ' to move.');
    refresh();
  }
});
