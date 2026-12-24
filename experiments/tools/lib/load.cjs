/**
 * Runs browser files in Node, in the order of a playground's bundle.json, for tests and the build.
 *   load('osi-model')                          its data and core modules
 *   load('stack-vs-heap', 'js/ui/arrow-layer')     and the parts whose path contains one of the names
 */
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');

const EXP = join(__dirname, '..', '..');
const NO_PAGE_NEEDED = /js\/(data|core)\/|shared\/course\/(sim|art|likes)/;
const loaded = new Set();

function run(file) {
  if (loaded.has(file)) return;
  loaded.add(file);
  vm.runInThisContext("'use strict';" + readFileSync(file, 'utf8'), { filename: file });
}

function load(id, ...also) {
  const dir = join(EXP, id);
  const parts = JSON.parse(readFileSync(join(dir, 'bundle.json'), 'utf8'))['dist/app.js'];
  parts.filter((p) => NO_PAGE_NEEDED.test(p) || also.some((name) => p.includes(name))).forEach((p) => run(join(dir, p)));
  return globalThis.JB;
}

module.exports = { load, run, EXP };
