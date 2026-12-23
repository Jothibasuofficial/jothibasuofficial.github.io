/** Unit tests: mern-lifecycle-map, world. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { TL, SC, worldAt } = require('./support');

const endOf = (sc, id) => { const tl = TL.build(sc.steps); return tl[sc.steps.findIndex((s) => s.id === id)].end; };

test('world: registration completes with a stored document, 201 and a success UI', () => {
  const sc = SC.byId('register');
  const w = worldAt(sc, null, Infinity);
  assert.equal(w.complete, true);
  assert.equal(w.index, sc.steps.length - 1);
  assert.equal(w.ui, 'success');
  assert.equal(w.message, 'Account created!');
  assert.equal(w.db.added, 1);
  assert.equal(w.http.status, 201);
  assert.deepEqual(w.visited.sort(), ['browser', 'database', 'network', 'server']);
  assert.deepEqual(w.serverDone, ['parse', 'controller', 'respond']);
  assert.equal(w.logs.length, sc.steps.length + 2, 'start line + one per step + finish line');
  assert.equal(w.logs[0].text, 'Initializing user registration pipeline...');
  assert.equal(w.logs[w.logs.length - 1].text, 'Full-Stack Lifecycle Simulation Finished.');
  assert.ok(w.logs.some((l) => l.text === '[SERVER] POST /api/auth/register - Processing'));
  assert.ok(w.logs.some((l) => l.text === '[DB] COMMITTING TO USERS...'));
  assert.ok(w.logs.some((l) => l.text === '[BROWSER] Account Created!'));
});

test('world: profile uses an index seek and renders the profile', () => {
  const sc = SC.byId('profile');
  const w = worldAt(sc, null, endOf(sc, 'query'));
  assert.equal(w.db.seek, true);
  assert.equal(w.db.target, 1);
  assert.equal(w.db.added, 0, 'reads never write');
  const end = worldAt(sc, null, Infinity);
  assert.equal(end.http.status, 200);
  assert.equal(end.message, 'Jothibasu');
  assert.equal(end.db.seek, false, 'transient highlight clears once the step is over');
  assert.ok(end.logs.some((l) => l.text === '[DB] EXECUTING INDEX SEEK...'));
});

test('world: duplicate email ends in a handled 409', () => {
  const sc = SC.byId('duplicate');
  const w = worldAt(sc, null, Infinity);
  assert.equal(w.db.conflict, true);
  assert.equal(w.db.added, 0);
  assert.equal(w.http.status, 409);
  assert.equal(w.ui, 'error');
  assert.equal(w.outcome, 'error');
  assert.ok(w.logs.filter((l) => l.level === 'err').length >= 3);
  assert.equal(w.logs[w.logs.length - 1].level, 'warn');
});

test('world: pure and deterministic (same input, same output; input not mutated)', () => {
  const sc = SC.byId('register');
  const before = JSON.stringify(sc);
  for (const t of [0, 333, 4321, 9999, Infinity]) assert.deepEqual(worldAt(sc, null, t), worldAt(sc, null, t));
  assert.equal(JSON.stringify(sc), before);
});
