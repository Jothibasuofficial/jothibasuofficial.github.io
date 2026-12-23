/** Shared by the unit tests of kinetic-xox. */
const JB = require('../../tests/helpers/jb').load('kinetic-xox');
const config = JB.require('pg.kineticXox.config');
const { tracks, sfx } = JB.require('pg.kineticXox.tracks');
const R = JB.require('pg.kineticXox.rules');
const ai = JB.require('pg.kineticXox.ai');
const Game = JB.require('pg.kineticXox.Game');
const SpringGrid = JB.require('pg.kineticXox.SpringGrid');

const board = (s) => s.split('').map((c) => (c === '.' ? null : c)); // 'XO.......' -> board

module.exports = { JB, config, tracks, sfx, R, ai, Game, SpringGrid, board };
