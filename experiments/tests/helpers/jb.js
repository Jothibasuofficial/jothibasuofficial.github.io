/**
 * Unit-test helper: the catalogue and the shared runtime, exactly as a page gets them.
 *   const JB = require('../../tests/helpers/jb');               the JB namespace
 *   const JB = require('../../tests/helpers/jb').load('osi-model');   plus that playground's data and core
 */
const { join } = require('node:path');
const { load, run, EXP } = require('../../tools/lib/load.cjs');

run(join(EXP, '..', 'assets', 'dist', 'playgrounds.js'));
run(join(EXP, 'shared', 'dist', 'jb.js'));

const JB = globalThis.JB;
Object.defineProperty(JB, 'load', { value: load, enumerable: false });
module.exports = JB;
