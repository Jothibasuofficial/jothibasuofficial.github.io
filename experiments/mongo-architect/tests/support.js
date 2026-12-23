/** Shared by the unit tests of mongo-architect. */
const JB = require('../../tests/helpers/jb').load('mongo-architect');

const MA = JB.pg.mongoArchitect;
const { literal, queryParser, planner, cost, advisor, presets, stages, Architect } = MA;
const stagesOf = (r) => r.plan.nodes.filter((n) => !n.inner).map((n) => n.stage);
const node = (r, stage) => r.plan.nodes.find((n) => n.stage === stage && !n.inner);

module.exports = { literal, queryParser, planner, cost, advisor, presets, stages, Architect, stagesOf, node };
