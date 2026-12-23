/** Unit tests: handle-card, svg. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { profile, svg, NOW, USER, REPOS, EVENTS, layouts, draw } = require('./support');

/* ---------------------------------------------------------------- svg */
test('svg: profile text and picture are escaped', () => {
  const m = profile.shape({ ...USER, name: '<img src=x onerror=alert(1)>', bio: '"><script>' }, REPOS, EVENTS, NOW);
  const out = svg(draw(m, layouts[0]), { label: '"<label>', picture: 'data:x"onload="y' });
  assert.doesNotMatch(out, /<img|<script|"onload="/);
  assert.match(out, /&lt;img src=x/);
  assert.match(out, /aria-label="&quot;&lt;label&gt;"/);
});
