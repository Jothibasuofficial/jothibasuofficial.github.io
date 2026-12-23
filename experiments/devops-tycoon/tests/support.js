/** Shared by the unit tests of devops-tycoon. */
const JB = require('../../tests/helpers/jb').load('devops-tycoon');

const NS = JB.pg.devopsTycoon;
const { Simulation, Leaderboard, advise, format: F } = NS;
const running = (opts) => { const s = new Simulation(Object.assign({ seed: 7 }, opts)); s.start(); return s; };
const collect = (sim, type) => { const out = []; sim.on(type, (e) => out.push(e)); return out; };

module.exports = { JB, NS, Simulation, Leaderboard, advise, F, running, collect };
