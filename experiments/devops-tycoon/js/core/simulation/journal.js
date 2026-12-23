/** The log and orders that wait their turn. */
JB.module('pg.devopsTycoon.parts.SimulationJournal', (JB) => {
  const SimulationState = JB.require('pg.devopsTycoon.parts.SimulationState');

  const LEVEL = { ok: 'ok', info: 'info', warn: 'warn', err: 'err', hq: 'hq', sys: 'sys' };

  class SimulationJournal extends SimulationState {
    /* ------------------------------------------------------------ operator API */

    node(id) { return this.nodes.find((n) => n.id === id) || null; }

    /** Add queued work to a node (batch jobs). Anything beyond the queue limit is dropped immediately. */
    _enqueue(n, amount) {
      const limit = this.effective(n) * this.rules.queueSeconds;
      const room = Math.max(0, limit - n.backlog);
      const take = Math.min(room, amount);
      n.backlog += take;
      this.stats.droppedTotal += amount - take;
      if (take > 0) n.utilization = 1;
    }

    log(level, text) {
      const entry = { level: LEVEL[level] || 'info', text, t: this.elapsed };
      this.emit('log', entry);
      return entry;
    }
  }

  return SimulationJournal;
});
