/** Labels that follow the simulation. */
JB.module('pg.devopsTycoon.main.paint', (JB) => (app) => {
  const NS = JB.pg.devopsTycoon;
  const { replay } = JB.dom;
  const F = NS.format;
  Object.assign(app, { showBest, paintPhase, paintTarget });

  function showBest() {
    const b = app.board.best();
    app.best.textContent = b ? F.clock(b.uptime) : '--:--';
  }

  /* ---------- engine -> page ---------- */
  function paintPhase() {
    const p = app.sim.phase;
    app.main.dataset.phase = p;
    const label = { briefing: 'Start', running: 'Pause', paused: 'Resume', won: 'Play again', lost: 'Play again' }[p];
    const icon = { briefing: 'fa-play', running: 'fa-pause', paused: 'fa-play', won: 'fa-rotate-right', lost: 'fa-rotate-right' }[p];
    app.runBtn.querySelector('[data-label]').textContent = label;
    app.runBtn.querySelector('i').className = 'fa-solid ' + icon;
    app.runBtn.setAttribute('aria-label', label + ' simulation');
    app.restartBtn.disabled = p === 'briefing';
    app.chartState.hidden = p !== 'paused';
  }
  function paintTarget() {
    const n = app.sim.node(app.sim.target);
    app.targetLabel.innerHTML = n ? '<i class="fa-solid fa-crosshairs" aria-hidden="true"></i>' + JB.dom.esc(n.id.toUpperCase()) : 'Global mode';
    app.targetLabel.setAttribute('aria-label', n ? 'Target: ' + n.id.toUpperCase() : 'Global mode');
    app.targetLabel.classList.toggle('accent', !!n);
    app.modeHint.textContent = n ? 'Targeting ' + n.region.short : 'Target a node';
    app.modeHint.classList.toggle('is-set', !!n);
    replay(app.targetLabel, 'dt-pop');
  }
});
