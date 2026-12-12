/** Unit tests: OSI Model Explorer data + core (run: node --test osi-model/tests/). */
const test = require('node:test');
const assert = require('node:assert/strict');
const JB = require('../../tests/helpers/jb');
require('../js/data/layers.js');
require('../js/data/scenarios.js');
require('../js/data/copy.js');
require('../js/core/pdu.js');
require('../js/core/timeline.js');
require('../js/core/transmission.js');
require('../js/core/dwdm.js');

const M = JB.pg.osiModel;
const { Pdu, Transmission, timeline, dwdm, layers, scenarios, copy } = M;
const https = scenarios.byId('https');
const dns = scenarios.byId('dns');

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

/* ---------------------------------------------------------------- encapsulation */
test('HTTPS request: real header sizes at every layer', () => {
  const snaps = Pdu.encapsulate(https, false);
  assert.deepEqual(snaps.map((p) => p.layer), [7, 6, 5, 4, 3, 2, 1]);
  assert.deepEqual(snaps.map((p) => p.size), [72, 94, 94, 114, 134, 152, 152]);
  assert.deepEqual(snaps.map((p) => p.name), ['Data', 'Data', 'Data', 'Segment', 'Packet', 'Frame', 'Bits']);
  const full = snaps[6];
  assert.equal(full.wireBytes, 160);
  assert.equal(full.overhead, 22 + 20 + 20 + 18 + 8);
  assert.equal(full.encrypted, true);
  assert.equal(full.segments, 1);
  assert.ok(full.fitsMtu());
  assert.equal(full.level(3).fields.find((f) => f[0] === 'Total length')[1], '134 B');
  assert.equal(full.level(6).fields.find((f) => f[0] === 'Length')[1], '89 B');
  assert.equal(full.level(5).virtual, true);
  assert.equal(full.level(5).header, 0);
  assert.equal(Math.round(full.efficiency * 100), 45);
});

test('DNS request: UDP datagram, no TLS, no padding needed', () => {
  const full = Pdu.encapsulate(dns, false)[6];
  assert.deepEqual(full.summary(), { layer: 1, name: 'Bits', size: 91, wire: 99, levels: [7, 6, 5, 4, 3, 2, 1] });
  assert.equal(Pdu.nameFor(4, full.level(4)), 'Datagram');
  assert.equal(full.encrypted, false);
  assert.equal(full.level(4).fields.find((f) => f[0] === 'Length')[1], '53 B');
  assert.equal(full.level(2).padding, 0);
});

test('HTTPS response: TCP segments at the MSS and the frame hits exactly 1518 B', () => {
  const full = Pdu.encapsulate(https, true)[6];
  assert.equal(full.segments, 13);
  assert.equal(full.level(4).total, 1480);
  assert.equal(full.level(3).total, 1500);
  assert.equal(full.size, 1518);
  assert.ok(full.fitsMtu(1500));
  assert.ok(!full.fitsMtu(1400));
  assert.equal(full.appBytes, 1460);
  assert.match(full.level(4).fields.find((f) => f[0] === 'Segment')[1], /1 of 13/);
  assert.equal(full.level(3).fields.find((f) => f[0] === 'Source')[1], '185.199.108.153');
});

test('Ethernet pads payloads shorter than 46 B', () => {
  let p = Pdu.create({ text: 'hi' });
  for (let n = 7; n >= 3; n--) p = p.wrap(n, { name: 'L' + n, header: n === 4 ? 8 : n === 3 ? 20 : 0, virtual: n >= 5 });
  assert.equal(p.size, 30);
  p = p.wrap(2, { name: 'Ethernet II', header: 14, trailer: 4 });
  assert.equal(p.outer.padding, 16);
  assert.equal(p.size, 64); // the classic minimum Ethernet frame
});

test('wrap/unwrap enforce strict ordering and immutability', () => {
  const p = Pdu.create({ text: 'x' });
  assert.throws(() => p.wrap(4, { name: 'TCP', header: 20 }), /expected layer 7/);
  assert.throws(() => p.unwrap(), /nothing to remove/);
  assert.throws(() => p.wrap(7), /missing header/);
  const q = p.wrap(7, { name: 'App' });
  assert.equal(p.depth, 0);
  assert.equal(q.depth, 1);
  assert.ok(Object.isFrozen(q) && Object.isFrozen(q.levels));
  const full = Pdu.encapsulate(https, false)[6];
  assert.throws(() => full.wrap(0, { name: 'x' }), RangeError);
});

test('decapsulate peels L1→L7 and restores every intermediate size', () => {
  const up = Pdu.decapsulate(Pdu.encapsulate(https, false)[6]);
  assert.deepEqual(up.map((p) => p.layer), [2, 3, 4, 5, 6, 7, null]);
  assert.deepEqual(up.map((p) => p.size), [152, 134, 114, 94, 94, 72, 72]);
  assert.equal(up[6].name, 'Data');
  assert.equal(up[6].encrypted, false);
});

/* ---------------------------------------------------------------- timeline */
test('timeline: 21-step round trip with consistent anchors and copy', () => {
  const steps = timeline.build(https, layers, copy);
  assert.equal(steps.length, 1 + 7 + 1 + 7 + 5);
  assert.deepEqual(steps.map((s) => s.index), steps.map((_, i) => i));
  assert.deepEqual(steps.slice(1, 8).map((s) => s.to), ['client-7', 'client-6', 'client-5', 'client-4', 'client-3', 'client-2', 'client-1']);
  assert.deepEqual(steps.slice(9, 16).map((s) => s.to), ['server-1', 'server-2', 'server-3', 'server-4', 'server-5', 'server-6', 'server-7']);
  steps.slice(1).forEach((s, i) => assert.equal(s.from, steps[i].to, `step ${s.id} starts where ${steps[i].id} ended`));
  assert.equal(steps[1].console.pdu, 'L7_APPLICATION_TIER');
  assert.equal(steps[4].console.status, 'ABSTRACTING_SERVICE_LAYERS');
  assert.equal(steps[9].console.status, 'SERVICE_RECONSTITUTION');
  assert.equal(steps[8].console.status, 'DWDM_PROPAGATION_ACTIVE');
  assert.equal(steps.at(-1).console.status, '200 OK');
  assert.match(steps.find((s) => s.id === 'process').console.detail, /13 TCP segments/);
  assert.match(steps[4].log, /TCP \+20 B header → 114 B/);
  assert.match(steps[3].log, /no header bytes/);
  assert.ok(steps.every((s) => s.duration > 0 && s.label && s.log));
  assert.equal(timeline.totalDuration(steps), steps.reduce((n, s) => n + s.duration, 0));
});

test('timeline: DNS scenario overrides the final status', () => {
  const steps = timeline.build(dns, layers, copy);
  assert.equal(steps.at(-1).console.status, 'NOERROR');
  assert.equal(steps.find((s) => s.id === 'transit').pdu.wireBytes, 99);
});

test('timeline: per-frame helpers walk the response through every layer', () => {
  const steps = timeline.build(https, layers, copy);
  const respond = steps.find((s) => s.id === 'respond');
  const deliver = steps.find((s) => s.id === 'deliver');
  const enc4 = steps.find((s) => s.id === 'encap-4');
  assert.equal(respond.frames.length, 7);
  assert.deepEqual([0, 0.2, 0.5, 0.99, 1].map((t) => timeline.layerAt(respond, t)), [7, 6, 4, 1, 1]);
  assert.deepEqual([0, 0.5, 1].map((t) => timeline.layerAt(deliver, t)), [1, 4, 7]);
  assert.equal(timeline.pduAt(respond, 0).layer, 7);
  assert.equal(timeline.pduAt(respond, 1).layer, 1);
  assert.equal(timeline.pduAt(deliver, 1).layer, null);
  assert.equal(timeline.pduAt(enc4, 0.3), enc4.pdu);
  assert.equal(timeline.pduAt(null, 0), null);
  assert.equal(timeline.frameIndex(enc4, 0.5), -1);
  assert.equal(timeline.layerAt(enc4, 0.5), 4);
  assert.equal(timeline.directionOf(enc4), 'down');
  assert.equal(timeline.directionOf(deliver), 'up');
  assert.equal(timeline.directionOf(steps.find((s) => s.id === 'transit')), null);
});

test('timeline.rungState: active and completed layers on both stacks', () => {
  const steps = timeline.build(https, layers, copy);
  const at = (id, t) => timeline.rungState(steps.find((s) => s.id === id), t || 0);
  assert.deepEqual(at('encap-4').client, { active: 4, done: [5, 6, 7], mode: 'encap' });
  assert.deepEqual(at('decap-3').server, { active: 3, done: [1, 2], mode: 'decap' });
  assert.deepEqual(at('decap-3').client.done, [1, 2, 3, 4, 5, 6, 7]);
  assert.equal(at('transit').client.active, null);
  assert.deepEqual(at('deliver', 0.5).client, { active: 4, done: [1, 2, 3], mode: 'decap' });
  assert.deepEqual(at('input'), { client: { active: null, done: [], mode: null }, server: { active: null, done: [], mode: null } });
  assert.deepEqual(timeline.rungState(null, 0).client, { active: null, done: [], mode: null });
});

/* ---------------------------------------------------------------- state machine */
const mk = () => new Transmission(timeline.build(https, layers, copy));

test('Transmission: play runs through every step to done', () => {
  const tx = mk();
  const seen = [];
  const states = [];
  tx.on('step', (e) => seen.push(e.step.id));
  tx.on('state', (e) => states.push(e.state));
  let done = 0;
  tx.on('done', () => done++);
  assert.equal(tx.state, 'idle');
  assert.ok(tx.play());
  for (let i = 0; i < 2000 && tx.state !== 'done'; i++) tx.tick(50);
  assert.equal(tx.state, 'done');
  assert.equal(done, 1);
  assert.equal(seen.length, tx.steps.length);
  assert.deepEqual(states, ['playing', 'done']);
  assert.equal(tx.progress, 1);
});

test('Transmission: tick carries leftover time across step boundaries', () => {
  const tx = mk();
  tx.play();
  tx.tick(tx.steps[0].duration + tx.steps[1].duration + 10);
  assert.equal(tx.index, 2);
  assert.equal(tx.elapsed, 10);
});

test('Transmission: pause freezes time; speed scales it', () => {
  const tx = mk();
  tx.play();
  tx.tick(100);
  tx.pause();
  const e = tx.elapsed;
  tx.tick(1000);
  assert.equal(tx.elapsed, e);
  tx.setSpeed(2);
  tx.play();
  tx.tick(100);
  assert.equal(tx.elapsed, e + 200);
  assert.throws(() => tx.setSpeed(0), RangeError);
  assert.throws(() => tx.setSpeed(NaN), RangeError);
});

test('Transmission: next() plays exactly one step then pauses; prev() settles instantly', () => {
  const tx = mk();
  const events = [];
  tx.on('step', (e) => events.push([e.index, e.direction, e.instant]));
  tx.next();
  assert.equal(tx.state, 'stepping');
  tx.tick(99999);
  assert.equal(tx.index, 0);
  assert.equal(tx.state, 'paused');
  assert.equal(tx.t, 1);
  tx.next();
  tx.tick(99999);
  assert.equal(tx.index, 1);
  tx.prev();
  assert.equal(tx.index, 0);
  assert.equal(tx.t, 1);
  assert.deepEqual(events, [[0, 1, false], [1, 1, false], [0, -1, true]]);
  tx.prev();
  assert.equal(tx.state, 'idle');
  assert.equal(tx.index, -1);
  assert.equal(tx.prev(), false);
});

test('Transmission: seek jumps, clamps, and finishing via seek marks done', () => {
  const tx = mk();
  tx.seek(5);
  assert.equal(tx.index, 5);
  assert.equal(tx.state, 'paused');
  tx.seek(999);
  assert.equal(tx.index, tx.last);
  assert.equal(tx.state, 'done');
  assert.equal(tx.next(), false);
  tx.play(); // replay from the start after done
  assert.equal(tx.index, 0);
  assert.equal(tx.state, 'playing');
  tx.seek(-5);
  assert.equal(tx.state, 'idle');
});

test('Transmission: toggle and reset', () => {
  const tx = mk();
  let resets = 0;
  tx.on('reset', () => resets++);
  tx.toggle();
  assert.equal(tx.state, 'playing');
  tx.toggle();
  assert.equal(tx.state, 'paused');
  tx.toggle();
  assert.equal(tx.state, 'playing');
  tx.reset();
  assert.equal(tx.state, 'idle');
  assert.equal(resets, 1);
  assert.equal(tx.progress, 0);
  const empty = new Transmission([]);
  assert.equal(empty.play(), false);
  assert.equal(empty.next(), false);
});

/* ---------------------------------------------------------------- DWDM */
test('dwdm.plan: seeded, 8 bursts over 4 channels, 6-10 pulses per train', () => {
  const a = dwdm.plan({ seed: 160 });
  assert.deepEqual(a, dwdm.plan({ seed: 160 }));
  assert.notDeepEqual(a, dwdm.plan({ seed: 161 }));
  assert.ok(a.length >= 48 && a.length <= 80);
  assert.deepEqual([...new Set(a.map((p) => p.channel))].sort(), [0, 1, 2, 3]);
  assert.ok(a.every((p) => p.lane >= 0 && p.lane < 1 && p.duration >= 380 && p.duration <= 430));
  assert.ok(a.some((p) => p.jumbo) && a.some((p) => !p.jumbo));
  assert.equal(dwdm.span(a), Math.max(...a.map((p) => p.delay + p.duration)));
});
