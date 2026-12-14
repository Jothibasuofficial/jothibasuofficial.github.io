/** E2E: MERN Lifecycle Map. Run: node tests/e2e/run.mjs mern-lifecycle-map --shots */
const APP = 'JB.pg.mernLifecycleMap.app';
const E = APP + '.engine';
const PAGE = 'mern-lifecycle-map/index.html';

export default async function ({ page, url, assert, shot, step }) {
  const st = () => page.eval(`${E}.state()`);
  const blur = () => page.eval('document.activeElement && document.activeElement.blur && document.activeElement.blur()');

  await step('loads at standby with the registration scenario, code, boot logs and 14 steps', async () => {
    await page.eval(`localStorage.removeItem('jb.mern-lifecycle-map:scenario'); localStorage.removeItem('jb.mern-lifecycle-map:speed'); localStorage.removeItem('jb.mern-lifecycle-map:autoPause')`);
    await page.goto(url(PAGE), { waitFor: 'jb' });
    await page.waitFor(`window.${APP}`);
    assert.equal(await page.count('script[src*="tailwind"]'), 0);
    assert.equal(await page.count('script[src*="d3"]'), 0, 'D3 is no longer needed');
    assert.equal(await page.count('#scenarios .jb-chip'), 3);
    assert.equal(await page.eval(`document.querySelector('#scenarios [data-scenario="register"]').getAttribute('aria-pressed')`), 'true');
    assert.equal((await page.text('#status')).trim(), 'Standby');
    assert.equal((await page.text('#step-count')).trim(), 'Step 0 / 14');
    assert.equal(await page.count('#code .ln'), 23);
    assert.equal(await page.count('#log .boot'), 3);
    assert.equal(await page.count('#steps button'), 14);
    assert.equal(await page.count('#map [data-node]'), 4);
    assert.equal((await page.text('#insight-title')).trim(), 'Architectural awareness');
    assert.equal((await page.text('#play span')).trim(), 'Run simulation');
    assert.equal(await page.eval(`document.querySelector('#map').dataset.layout`), 'wide');
  });

  await step('Run simulation types into the form, lights nodes and moves the packet with easing', async () => {
    await page.click('#play');
    assert.equal((await st()).status, 'running');
    await page.waitFor(`document.querySelector('#map .caret.on')`, 3000);
    await page.waitFor(`${E}.index >= 3 && document.querySelector('#map .mlm-packet.on')`, 8000);
    assert.ok(await page.exists('#map .mlm-node.is-active'));
    await shot('running');
    // packet position is eased along the lane: sample it deterministically at 20% / 50% / 80%
    const at = (f) => page.eval(`(() => { const e = ${E}, s = e.tl[3]; e.pause(); e.seek(s.start + s.duration * ${f}); return +document.querySelector('#map .mlm-packet').getAttribute('transform').match(/translate\\(([\\d.]+)/)[1]; })()`);
    const [x1, x2, x3] = [await at(0.2), await at(0.5), await at(0.8)];
    assert.ok(x1 < x2 && x2 < x3, 'packet travels browser → network');
    assert.ok(Math.abs((x2 - x1) - (x3 - x2)) < 0.01, 'symmetric in-out easing around the midpoint');
    await page.eval(`${E}.play()`);
    assert.ok(await page.exists('#map .mlm-flow.on.request'));
    assert.equal((await page.text('#status')).trim(), 'Running');
    assert.ok(await page.count('#log > div:not(.boot)') >= 4, 'logs stream in');
    assert.ok(await page.exists('#code .ln.hot') || (await st()).index === 3);
  });

  await step('Space pauses and resumes; the play button reflects the state', async () => {
    await blur();
    await page.press(' ');
    assert.equal((await st()).status, 'paused');
    assert.equal((await page.text('#play span')).trim(), 'Resume');
    assert.equal((await page.text('#status')).trim(), 'Paused');
    const t = (await st()).t;
    await page.sleep(250);
    assert.equal((await st()).t, t, 'time frozen while paused');
    await page.press(' ');
    assert.equal((await st()).status, 'running');
    await page.press(' ');
  });

  await step('step buttons and arrow keys move one step; insight, payload and step list follow', async () => {
    await page.eval(`${E}.reset()`);
    await page.click('[data-act="forward"]');
    assert.equal((await st()).index, 0);
    assert.equal((await page.text('#insight-title')).trim(), 'Type the email');
    assert.equal((await page.text('#insight-kind')).trim(), 'onChange event');
    assert.equal((await page.text('#payload-label')).trim(), 'React state · form');
    assert.match(await page.text('#payload'), /jothibasu@example\.com/);
    await blur();
    await page.press('ArrowRight');
    await page.press('ArrowRight');
    assert.equal((await st()).index, 2);
    assert.equal((await page.text('#insight-title')).trim(), 'Submit the form');
    assert.match(await page.text('#payload'), /Content-Type/);
    assert.equal(await page.eval(`document.querySelector('#steps button[aria-current="step"]').dataset.i`), '2');
    assert.equal(await page.count('#steps button.done'), 3);
    assert.deepEqual(await page.eval(`[...document.querySelectorAll('#code .ln.hot')].map(l => +l.dataset.line)`), [8, 9, 10, 11]);
    assert.match(await page.text('#map .btn-t'), /Creating/);
    await page.press('ArrowLeft');
    assert.equal((await st()).index, 1);
    await page.click('[data-act="back"]');
    await page.click('[data-act="back"]');
    assert.equal((await st()).status, 'idle');
    assert.equal(await page.eval(`document.querySelector('[data-act="back"]').disabled`), true);
  });

  await step('scrubbing the timeline is deterministic and removes logs when going back', async () => {
    const total = await page.eval(`${E}.total`);
    await page.eval(`(() => { const r = document.querySelector('#scrub'); r.value = ${Math.round(total * 0.6)}; r.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    const mid = await st();
    assert.ok(mid.index >= 7 && mid.index <= 9, 'mid-timeline step ' + mid.index);
    const logsMid = await page.count('#log > div:not(.boot)');
    assert.equal(logsMid, mid.index + 2, 'start line + one per step');
    await page.eval(`(() => { const r = document.querySelector('#scrub'); r.value = 1500; r.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    assert.equal((await st()).index, 1);
    assert.equal(await page.count('#log > div:not(.boot)'), 3);
    assert.ok(parseFloat(await page.eval(`document.querySelector('#scrub').style.getPropertyValue('--fill')`)) > 0);
    assert.equal(await page.count('#ticks i'), 13);
  });

  await step('clicking a step in the list jumps there', async () => {
    await page.click('#steps button[data-i="8"]');
    assert.equal((await st()).index, 8);
    assert.equal((await page.text('#insight-title')).trim(), 'Write the document');
    assert.ok(await page.exists('#map .doc.new'), 'new document is in the collection');
    assert.match(await page.text('#log'), /\[DB\] COMMITTING TO USERS\.\.\./);
  });

  await step('clicking a map node jumps to its first step, with a tooltip on hover and a toast', async () => {
    await page.hover('#map [data-node="server"]');
    await page.waitFor(`!document.querySelector('#node-tip').hidden && /Node \\+ Express/.test(document.querySelector('#node-tip').textContent)`, 2000);
    await page.click('#map [data-node="server"]');
    assert.equal((await st()).index, 4, 'first step that reaches the server');
    await page.waitFor(`/Jumped to Node \\+ Express/.test(document.querySelector('.jb-toasts')?.textContent || '')`, 2000);
    await page.eval(`document.querySelector('#map [data-node="database"]').focus()`);
    await page.press('Enter');
    assert.equal((await st()).index, 7);
    assert.ok(await page.exists('#map [data-node="database"].is-active'));
  });

  await step('speed control (segmented + "s" key) scales playback and persists', async () => {
    await page.click('#speed [data-speed="2"]');
    assert.equal((await st()).speed, 2);
    assert.ok(await page.eval(`parseFloat(document.querySelector('#speed .jb-seg-thumb').style.width) > 0`));
    await blur();
    await page.press('s');
    assert.equal((await st()).speed, 4);
    assert.equal(await page.eval(`localStorage.getItem('jb.mern-lifecycle-map:speed')`), '4');
  });

  await step('"pause each step" stops playback at every boundary ("p" key and switch)', async () => {
    await page.eval(`${E}.reset()`);
    await page.click('.mlm-auto .jb-switch');
    assert.equal((await st()).autoPause, true);
    await blur();
    await page.press(' ');
    await page.waitFor(`${E}.status === 'paused'`, 4000);
    const s1 = await st();
    assert.equal(s1.index, 0);
    assert.equal(s1.t, await page.eval(`${E}.tl[0].end`));
    await page.press('p');
    assert.equal((await st()).autoPause, false);
  });

  await step('full registration run completes: success UI, 201, finish log, success toast', async () => {
    await page.eval(`${E}.reset()`);
    await page.press(' ');
    await page.waitFor(`${E}.status === 'complete'`, 12000);
    assert.equal((await page.text('#status')).trim(), 'Complete');
    assert.equal((await page.text('#http-status')).trim(), '201');
    assert.match(await page.text('#map .ok-t'), /Account created!/);
    assert.ok(await page.exists('#map .ok.on'));
    assert.match(await page.text('#log'), /Full-Stack Lifecycle Simulation Finished\./);
    assert.match(await page.text('#log'), /\[BROWSER\] Account Created!/);
    assert.equal(await page.eval(`document.querySelector('#insight-done').hidden`), false);
    assert.equal((await page.text('#play span')).trim(), 'Replay');
    await page.waitFor(`/Round trip complete · 201 Created/.test(document.querySelector('.jb-toasts')?.textContent || '')`, 2000);
    assert.equal(await page.count('#map [data-node].is-visited'), 4);
    await shot('complete');
  });

  await step('Home / End / R jump to standby, the end, and restart', async () => {
    await blur();
    await page.press('Home');
    assert.equal((await st()).status, 'idle');
    await page.press('End');
    assert.equal((await st()).status, 'complete');
    await page.press('r');
    assert.equal((await st()).status, 'idle');
    assert.equal(await page.count('#log > div:not(.boot)'), 0, 'log resets to the boot lines');
  });

  await step('scenario "Load profile" (chip): GET, JWT middleware, index seek, profile card', async () => {
    await page.click('#scenarios [data-scenario="profile"]');
    assert.equal((await st()).scenario, 'profile');
    assert.match(await page.eval('location.search'), /scenario=profile/);
    assert.equal((await page.text('#http-method')).trim(), 'GET');
    assert.match(await page.text('#code'), /requireAuth/);
    assert.equal(await page.count('#steps button'), 11);
    await page.eval(`${E}.seekStep(5)`);
    assert.ok(await page.exists('#map .doc.target'), 'index seek highlights the matched document');
    assert.ok(await page.exists('#map .row.done'), 'auth middleware row marked done');
    assert.match(await page.text('#log'), /EXECUTING INDEX SEEK/);
    await blur();
    await page.press('End');
    assert.equal((await page.text('#http-status')).trim(), '200');
    assert.match(await page.text('#map .name'), /Jothibasu/);
  });

  await step('scenario "Duplicate" (key 3): unique index rejects, 409, inline error, danger states', async () => {
    await blur();
    await page.press('3');
    assert.equal((await st()).scenario, 'duplicate');
    await page.press('End');
    assert.equal((await page.text('#http-status')).trim(), '409');
    assert.equal(await page.eval(`document.querySelector('#http-status').dataset.ok`), 'false');
    assert.match((await page.text('#status')).trim(), /Complete · error/);
    assert.ok(await page.exists('#map .doc.conflict'));
    assert.match(await page.text('#map .err-t'), /Email already registered/);
    assert.ok(await page.count('#log > div.err') >= 3);
    await shot('error');
    await page.press('1');
    assert.equal((await st()).scenario, 'register');
  });

  await step('SVG colours follow the theme tokens', async () => {
    const stroke = () => page.eval(`getComputedStyle(document.querySelector('#map [data-node="browser"] .frame')).fill`);
    const grad = () => page.eval(`document.querySelector('#mlm-grad-req stop').getAttribute('stop-color')`);
    const before = [await stroke(), await grad()];
    await page.click('[data-theme-toggle]');
    await page.sleep(500);
    const after = [await stroke(), await grad()];
    assert.notEqual(before[0], after[0], 'node fill re-themed');
    assert.notEqual(before[1], after[1], 'packet gradient re-read from tokens');
    await page.click('[data-theme-toggle]');
  });

  await step('deep link ?scenario=duplicate selects that scenario', async () => {
    await page.goto(url(PAGE + '?scenario=duplicate'), { waitFor: 'jb' });
    await page.waitFor(`window.${APP}`);
    assert.equal(await page.eval(`document.querySelector('#scenarios [data-scenario="duplicate"]').getAttribute('aria-pressed')`), 'true');
  });

  await step('reduced motion: no in-between frames (each step shows its settled result)', async () => {
    await page.viewport({ width: 1440, height: 900, reducedMotion: true });
    await page.goto(url(PAGE + '?scenario=register'), { waitFor: 'jb' });
    await page.waitFor(`window.${APP}`);
    assert.equal(await page.eval(`${APP}.reduced`), true);
    await page.eval(`${E}.seek(${E}.tl[0].duration / 3)`);
    assert.equal(await page.text('#map .val'), 'jothibasu@example.com', 'typing shown complete, not animated');
    await page.viewport({ width: 1440, height: 900, reducedMotion: false });
  });

  await step('mobile (390px): tall map layout and usable transport', async () => {
    await page.viewport({ width: 390, height: 844, mobile: true });
    await page.goto(url(PAGE), { waitFor: 'jb' });
    await page.waitFor(`window.${APP}`);
    assert.equal(await page.eval(`document.querySelector('#map').dataset.layout`), 'tall');
    await page.click('#play');
    await page.sleep(1500);
    assert.equal((await st()).status, 'running');
    await shot('mobile-running');
    await page.click('#play');
    assert.ok(await page.eval('document.documentElement.scrollWidth - innerWidth') <= 1);
  });
}
