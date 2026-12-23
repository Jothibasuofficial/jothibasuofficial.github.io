/** Keyboard shortcuts and the first screen. */
JB.module('pg.devopsTycoon.main.shortcuts', (JB) => (app) => {
  const NS = JB.pg.devopsTycoon;
  const sc = JB.shortcuts;

  sc.register({ key: 'space', label: 'Start / pause / resume', run: app.primary, when: app.free });
  sc.register({ key: 'r', label: 'Restart scenario', run: () => { if (app.sim.phase !== 'briefing') app.restart(false); }, when: app.free });
  sc.register({ key: ['1', '2', '3', '4'], label: 'Target node 1–4 (again to release)', run: (e) => { const n = app.sim.nodes[Number(e.key) - 1]; if (n) app.select(n.id); }, when: app.free });
  sc.register({ key: '0', label: 'Global mode (release target)', run: () => app.sim.select(null), when: app.free });
  sc.register({ key: 'escape', label: 'Release target', hidden: true, run: () => app.sim.select(null), when: () => app.free() && !!app.sim.target });
  app.sim.commands.list.forEach((c) => sc.register({ key: c.key, label: c.label, group: 'Commands', run: () => app.command(c.id), when: app.free }));
  sc.register({ key: 'k', label: 'Acknowledge HQ command', run: () => app.comms.acknowledge(), when: app.free });
  sc.register({ key: 'h', label: 'SRE leaderboard', run: () => app.dialog.toggle() });
  sc.register({ key: 'enter', label: 'Initialize command center', hidden: true, run: app.start, when: () => app.free() && app.sim.phase === 'briefing' && !(document.activeElement && document.activeElement.closest('button, a')) });

  /* ---------- boot ---------- */
  app.paintPhase();
  app.paintTarget();
  app.showBest();
  app.layers.showBriefing();

  NS.app = { sim: app.sim, board: app.board, store: app.store, hud: app.hud, nodes: app.nodes, chart: app.chart, deck: app.deck, log: app.log, comms: app.comms, layers: app.layers, dialog: app.dialog, start: app.start, restart: app.restart, command: app.command, select: app.select };
});
