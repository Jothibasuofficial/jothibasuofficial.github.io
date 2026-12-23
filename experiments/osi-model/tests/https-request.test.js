/** Unit tests: osi-model, https request. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { Pdu, https, dns } = require('./support');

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
