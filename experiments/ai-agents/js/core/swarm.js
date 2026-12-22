/**
 * Swarm: a simulated team of agents for the last lesson. Bugs arrive, coders fix
 * them, and depending on the plan a critic and a tester check the fix and send
 * bad ones back. Pure: advance it with step(seconds); pass a seeded rng in tests.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.aiAgents.Swarm', function () {
    const PLANS = { coders: ['coder'], tester: ['coder', 'tester'], full: ['coder', 'critic', 'tester'] };
    const SECONDS = { coder: 4, critic: 1.6, tester: 2 };
    const CATCHES = { critic: 0.8, tester: 0.8 };
    const PRICE = 0.01;          // a second of one agent's work, in dollars
    const ARRIVALS = 36 / 60;    // bugs a second
    const FIRST_TRY = 0.35;      // share of first fixes that are broken
    const RETRY = 0.15;          // share of second tries that are still broken
    const MAX_WAITING = 24;      // more than this and people stop reporting
    const WINDOW = 60;

    class Swarm {
      constructor(opts) {
        const o = Object.assign({ plan: 'coders', size: 4, rng: Math.random }, opts);
        this.rng = o.rng; this.now = 0; this.owed = 0; this.nextId = 1;
        this.queues = { coder: [], critic: [], tester: [] };
        this.shipped = []; this.spent = []; this.agents = [];
        this.setTeam(o.plan, o.size);
      }

      /** Share `size` agents over the plan's roles. Work in progress goes back to its queue. */
      setTeam(plan, size) {
        if (!PLANS[plan]) throw new RangeError('Unknown plan "' + plan + '"');
        this.plan = plan; this.size = size; this.stages = PLANS[plan];
        this.agents.forEach((a) => { if (a.task) this.queues[a.role].unshift(a.task); });
        const checkers = Math.max(1, Math.round(size * 0.2));
        this.agents = [];
        this.stages.forEach((role) => {
          const n = role === 'coder' ? size - checkers * (this.stages.length - 1) : checkers;
          for (let i = 0; i < n; i++) this.agents.push({ id: role + i, role, task: null, left: 0 });
        });
        ['critic', 'tester'].forEach((role) => { if (!this.stages.includes(role)) this.queues[role].splice(0).forEach((t) => this.pass(t, role)); });
      }

      count(role) { return this.agents.filter((a) => a.role === role).length; }

      /** Move a task on after `role`, or ship it after the last stage. */
      pass(task, role) {
        const order = ['coder', 'critic', 'tester'];
        const next = order.slice(order.indexOf(role) + 1).find((r) => this.stages.includes(r));
        if (next) this.queues[next].push(task);
        else this.shipped.push({ id: task.id, t: this.now, broken: task.broken });
      }

      finish(agent) {
        const task = agent.task;
        agent.task = null;
        this.spent.push({ t: this.now, cost: SECONDS[agent.role] * PRICE });
        if (agent.role === 'coder') { task.broken = this.rng() < (task.tries ? RETRY : FIRST_TRY); task.tries++; this.pass(task, 'coder'); return; }
        if (task.broken && this.rng() < CATCHES[agent.role]) { task.back = true; this.queues.coder.unshift(task); return; }
        this.pass(task, agent.role);
      }

      step(dt) {
        for (let left = Math.min(dt, 5); left > 1e-9; left -= 0.1) {
          const d = Math.min(0.1, left);
          this.now += d;
          this.owed += ARRIVALS * d;
          for (; this.owed >= 1; this.owed--) if (this.queues.coder.length < MAX_WAITING) this.queues.coder.push({ id: this.nextId++, tries: 0, broken: false, back: false });
          this.agents.forEach((a) => {
            if (a.task && (a.left -= d) <= 0) this.finish(a);
            if (!a.task && this.queues[a.role].length) { a.task = this.queues[a.role].shift(); a.task.back = false; a.left = SECONDS[a.role] * (0.8 + this.rng() * 0.4); }
          });
        }
        const old = this.now - WINDOW;
        this.shipped = this.shipped.filter((x) => x.t > old);
        this.spent = this.spent.filter((x) => x.t > old);
      }

      metrics() {
        const n = this.shipped.length, broken = this.shipped.filter((x) => x.broken).length;
        return {
          fixed: Math.round((n * 60) / Math.min(WINDOW, this.now || 1)),
          broken: n ? Math.round((broken / n) * 100) : 0,
          waiting: this.queues.coder.length + this.queues.critic.length + this.queues.tester.length,
          cost: n ? this.spent.reduce((a, b) => a + b.cost, 0) / n : 0,
        };
      }
    }
    Swarm.PLANS = PLANS;
    return Swarm;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
