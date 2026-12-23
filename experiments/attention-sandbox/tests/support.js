/** Shared by the unit tests of attention-sandbox. */
const assert = require('node:assert/strict');
const JB = require('../../tests/helpers/jb').load('attention-sandbox');

const NS = JB.pg.attentionSandbox;
const { config, heads, presets, tokenizer, linalg, patterns, embeddings, attention, AttentionModel } = NS;
const close = (a, b, eps, msg) => assert.ok(Math.abs(a - b) < (eps || 1e-9), (msg || '') + ` expected ${b}, got ${a}`);

module.exports = { JB, config, heads, presets, tokenizer, linalg, patterns, embeddings, attention, AttentionModel, close };
