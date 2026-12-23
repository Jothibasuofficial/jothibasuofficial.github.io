/** Unit tests: osi-model, timeline. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { timeline, layers, copy, https, dns } = require('./support');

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
