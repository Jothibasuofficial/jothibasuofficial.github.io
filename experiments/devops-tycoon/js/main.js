/**
 * DevOps Load Simulator: composition root.
 * Wires the pure engine (core/simulation.js) to the views (ui/*), drives it from
 * the shared ticker, persists the scenario + leaderboard, and registers shortcuts.
 * Nothing here simulates or renders on its own; it only connects pieces.
 */
(function (JB) {
  'use strict';
  JB.dom.ready(function () {
    const NS = JB.pg.devopsTycoon;
    const { qs, replay } = JB.dom;
    const F = NS.format;
    const store = new JB.core.Store('jb.devops-tycoon');
    const newSeed = () => ((Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0);

    /* ---------- state ---------- */
    const saved = store.get('scenario', 'surge');
    const sim = new NS.Simulation({ seed: newSeed(), scenario: NS.scenarios.byId(saved) ? saved : 'surge' });
    const board = new NS.Leaderboard(store, { legacy: new JB.core.Store('') });

    /* ---------- views ---------- */
    const main = qs('#main');
    const hud = new NS.Hud(main, { sim }).mount();
    const nodes = new NS.NodeGrid(qs('#nodes'), { sim }).mount();
    const chart = new NS.TrafficChart(qs('#traffic-chart'), { sim }).mount();
    const deck = new NS.CommandDeck(qs('#commands'), { sim }).mount();
    const log = new NS.OpsLog(qs('#console-output'), { sim }).mount();
    const comms = new NS.CommsBar(qs('#comms'), { sim, advise: NS.advise }).mount();
    const layers = new NS.Layers(qs('#workspace'), { sim }).mount();
    const dialog = new NS.LeaderboardDialog(qs('#leaderboard-modal'), { board, scenarios: sim.scenarios }).mount();

    const runBtn = qs('#btn-run');
    const restartBtn = qs('#btn-restart');
    const targetLabel = qs('#target-label');
    const modeHint = qs('#command-mode-hint');
    const chartState = qs('#chart-state');
    const best = qs('#best-uptime-display');

    /* ---------- actions ---------- */
    function start() {
      if (sim.phase === 'briefing') { sim.start(); layers.hideAll(); JB.toast('Command center online', { type: 'success', icon: 'fa-satellite-dish' }); }
    }
    function restart(toBriefing) {
      sim.reset(sim.scenario.id, newSeed());
      if (toBriefing) { layers.showBriefing(); return; }
      sim.start();
      layers.hideAll();
      JB.toast('Matrix rebooted', { type: 'info', icon: 'fa-power-off' });
    }
    function primary() {
      if (sim.phase === 'briefing') start();
      else if (sim.ended) restart(false);
      else if (sim.togglePause()) JB.toast(sim.phase === 'paused' ? 'Paused' : 'Resumed', { icon: sim.phase === 'paused' ? 'fa-pause' : 'fa-play', duration: 1200 });
    }
    function chooseScenario(id) {
      if (sim.phase !== 'briefing' || id === sim.scenario.id) { layers.selectScenario(sim.scenario.id); return; }
      store.set('scenario', id);
      sim.reset(id, newSeed());
      layers.selectScenario(id);
    }
    function select(id) {
      sim.select(id);
    }
    function command(id) {
      const r = sim.run(id);
      if (r.ok) JB.toast(sim.commands.byId[id].label + (r.node ? ' · ' + sim.node(r.node).region.short : ''), { type: 'success', icon: sim.commands.byId[id].icon, duration: 1600 });
      else {
        JB.toast(r.message, { type: 'error' });
        if (r.reason === 'target') replay(qs('.dt-nodes-panel'), 'dt-need');
      }
      return r;
    }
    function showBest() {
      const b = board.best();
      best.textContent = b ? F.clock(b.uptime) : '--:--';
    }

    /* ---------- engine -> page ---------- */
    function paintPhase() {
      const p = sim.phase;
      main.dataset.phase = p;
      const label = { briefing: 'Start', running: 'Pause', paused: 'Resume', won: 'Play again', lost: 'Play again' }[p];
      const icon = { briefing: 'fa-play', running: 'fa-pause', paused: 'fa-play', won: 'fa-rotate-right', lost: 'fa-rotate-right' }[p];
      runBtn.querySelector('[data-label]').textContent = label;
      runBtn.querySelector('i').className = 'fa-solid ' + icon;
      runBtn.setAttribute('aria-label', label + ' simulation');
      restartBtn.disabled = p === 'briefing';
      chartState.hidden = p !== 'paused';
    }
    function paintTarget() {
      const n = sim.node(sim.target);
      targetLabel.innerHTML = n ? '<i class="fa-solid fa-crosshairs" aria-hidden="true"></i>' + JB.dom.esc(n.id.toUpperCase()) : 'Global mode';
      targetLabel.setAttribute('aria-label', n ? 'Target: ' + n.id.toUpperCase() : 'Global mode');
      targetLabel.classList.toggle('accent', !!n);
      modeHint.textContent = n ? 'Targeting ' + n.region.short : 'Target a node';
      modeHint.classList.toggle('is-set', !!n);
      replay(targetLabel, 'dt-pop');
    }
    sim.on('phase', paintPhase);
    sim.on('reset', () => { paintPhase(); paintTarget(); });
    sim.on('target', paintTarget);
    sim.on('hint', () => JB.toast('New orders from HQ', { icon: 'fa-headset', duration: 1800 }));
    sim.on('end', (res) => {
      const rank = board.add({ uptime: res.uptime, scenario: res.scenario, won: res.won, date: new Date().toLocaleDateString() });
      showBest();
      replay(best, 'dt-pop');
      layers.showResult(res, rank);
      JB.toast(res.won ? 'System stable' : 'Critical failure', { type: res.won ? 'success' : 'error' });
      layers.lastRank = rank;
    });

    /* ---------- page -> engine ---------- */
    runBtn.addEventListener('click', primary);
    restartBtn.addEventListener('click', () => restart(false));
    qs('#btn-board').addEventListener('click', () => dialog.open());
    qs('#log-clear').addEventListener('click', () => log.clear());
    nodes.on('select', select);
    deck.on('run', command);
    layers.on('scenario', chooseScenario);
    layers.on('start', start);
    layers.on('reboot', () => restart(false));
    layers.on('scenarios', () => restart(true));
    layers.on('board', () => dialog.open(layers.lastRank));

    /* ---------- loop ---------- */
    JB.core.ticker.add((dt) => {
      sim.tick(dt);
      hud.sync(false, dt);
      nodes.frame(dt);
      chart.frame(dt);
      deck.frame();
      comms.frame(dt);
    });

    /* ---------- shortcuts (reserved: ?, [, ], shift+d) ---------- */
    const sc = JB.shortcuts;
    const free = () => !dialog.isOpen;
    sc.register({ key: 'space', label: 'Start / pause / resume', run: primary, when: free });
    sc.register({ key: 'r', label: 'Restart scenario', run: () => { if (sim.phase !== 'briefing') restart(false); }, when: free });
    sc.register({ key: ['1', '2', '3', '4'], label: 'Target node 1–4 (again to release)', run: (e) => { const n = sim.nodes[Number(e.key) - 1]; if (n) select(n.id); }, when: free });
    sc.register({ key: '0', label: 'Global mode (release target)', run: () => sim.select(null), when: free });
    sc.register({ key: 'escape', label: 'Release target', hidden: true, run: () => sim.select(null), when: () => free() && !!sim.target });
    sim.commands.list.forEach((c) => sc.register({ key: c.key, label: c.label, group: 'Commands', run: () => command(c.id), when: free }));
    sc.register({ key: 'k', label: 'Acknowledge HQ command', run: () => comms.acknowledge(), when: free });
    sc.register({ key: 'h', label: 'SRE leaderboard', run: () => dialog.toggle() });
    sc.register({ key: 'enter', label: 'Initialize command center', hidden: true, run: start, when: () => free() && sim.phase === 'briefing' && !(document.activeElement && document.activeElement.closest('button, a')) });

    /* ---------- boot ---------- */
    paintPhase();
    paintTarget();
    showBest();
    layers.showBriefing();

    NS.app = { sim, board, store, hud, nodes, chart, deck, log, comms, layers, dialog, start, restart, command, select };
  });
})(globalThis.JB);
