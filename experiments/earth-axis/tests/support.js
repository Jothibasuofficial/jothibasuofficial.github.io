/** Shared by the unit tests of earth-axis. */
const assert = require('node:assert/strict');
const JB = require('../../tests/helpers/jb').load('earth-axis');

const { poles, places, config, copy, geo, drift, sun, CountryIndex, format, Explorer } = JB.pg.earthAxis;
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, (msg || '') + ' expected ' + b + ' ± ' + tol + ', got ' + a);

module.exports = { poles, places, config, copy, geo, drift, sun, CountryIndex, format, Explorer, near };
