/**
 * Unit-test helper: loads the catalogue and the shared runtime bundle into Node
 * exactly as a page does, and returns the JB namespace.
 *   const JB = require('../../tests/helpers/jb');          // from <playground>/tests/
 *   require('../js/core/engine.js');                       // then your own modules
 * `npm run check` guarantees shared/dist/jb.js matches shared/js sources.
 */
const path = require('node:path');
require(path.join(__dirname, '..', '..', '..', 'assets', 'js', 'playgrounds.js'));
require(path.join(__dirname, '..', '..', 'shared', 'dist', 'jb.js'));
module.exports = globalThis.JB;
