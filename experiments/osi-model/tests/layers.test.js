/** Unit tests: osi-model, layers. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { layers, scenarios, copy, Pdu } = require('./support');

/* ---------------------------------------------------------------- data */
test('layers: seven layers L7→L1 with complete reference content', () => {
  assert.deepEqual(layers.list.map((l) => l.num), [7, 6, 5, 4, 3, 2, 1]);
  layers.list.forEach((l) => {
    ['name', 'tier', 'label', 'desc', 'pdu', 'addressing', 'devices', 'encap', 'decap'].forEach((k) => assert.ok(typeof l[k] === 'string' && l[k].length > 2, `L${l.num}.${k}`));
    assert.ok(l.examples.length >= 4, `L${l.num} examples`);
  });
  assert.equal(layers.byNum(4).name, 'Transport');
  assert.equal(layers.byNum(9), null);
  assert.equal(layers.consoleId(2), 'L2_DATA_LINK_TIER');
  assert.equal(layers.byNum(1).pdu, 'Bits');
});

test('scenarios: every scenario defines all seven layers and a response', () => {
  assert.deepEqual(scenarios.ids, ['https', 'dns']);
  scenarios.list.forEach((s) => {
    for (let n = 1; n <= 7; n++) assert.ok(s.levels[n] && s.levels[n].name, `${s.id} L${n}`);
    assert.ok(s.response && s.response.tag);
    assert.ok(s.client.ip && s.server.ip);
  });
  assert.equal(scenarios.byId('nope'), null);
});

test('copy: durations exist for every timeline phase and speeds are positive', () => {
  ['input', 'encap', 'transit', 'decap', 'process', 'respond', 'return', 'deliver', 'render'].forEach((k) => assert.ok(copy.durations[k] > 0, k));
  assert.ok(copy.speeds.every((s) => s > 0));
  assert.equal(copy.wavelengths.length, 4);
  copy.wavelengths.forEach((w) => assert.match(w.token, /^--jb-/));
});

/* ---------------------------------------------------------------- byte maths */
test('Pdu helpers: UTF-8, DNS name and message sizes', () => {
  assert.equal(Pdu.utf8Bytes('abc'), 3);
  assert.equal(Pdu.utf8Bytes('é'), 2);
  assert.equal(Pdu.utf8Bytes('→'), 3);
  assert.equal(Pdu.qnameBytes('jothibasuofficial.github.io'), 29); // 18 + 7 + 3 + root
  assert.equal(Pdu.qnameBytes('example.com.'), 13);
  assert.equal(Pdu.dnsBytes('jothibasuofficial.github.io', 0), 45);
  assert.equal(Pdu.dnsBytes('jothibasuofficial.github.io', 1), 61);
  assert.equal(Pdu.segmentsFor(1460), 1);
  assert.equal(Pdu.segmentsFor(1461), 2);
  assert.equal(Pdu.PREAMBLE.length, 64);
  assert.ok(Pdu.PREAMBLE.endsWith('10101011'));
});

test('Pdu.bits and Pdu.cipher are deterministic', () => {
  assert.equal(Pdu.bits(7, 32), Pdu.bits(7, 32));
  assert.match(Pdu.bits(7, 32), /^[01]{32}$/);
  assert.notEqual(Pdu.bits(7, 32), Pdu.bits(8, 32));
  assert.equal(Pdu.cipher('hello world', 3), Pdu.cipher('hello world', 3));
  assert.match(Pdu.cipher('hello world', 3), /^[0-9a-f ]+$/);
});
