/** Shared by the unit tests of mern-lifecycle-map. */
const JB = require('../../tests/helpers/jb').load('mern-lifecycle-map');

const ns = JB.pg.mernLifecycleMap;
const { NODES, ORDER, LINKS, SERVER_ROWS, KINDS, LAYOUTS } = ns.nodes;
const SC = ns.scenarios;
const TL = ns.timeline;
const { worldAt } = ns.world;
const G = ns.geometry;
const Lifecycle = ns.Lifecycle;

module.exports = { ns, NODES, ORDER, LINKS, SERVER_ROWS, KINDS, LAYOUTS, SC, TL, worldAt, G, Lifecycle };
