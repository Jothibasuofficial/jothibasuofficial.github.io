import { E } from './kit.mjs';

export default async function (spec) {
  const { page, assert, shot, step } = spec;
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
    await spec.blur();
    await page.press('Home');
    assert.equal((await spec.st()).status, 'idle');
    await page.press('End');
    assert.equal((await spec.st()).status, 'complete');
    await page.press('r');
    assert.equal((await spec.st()).status, 'idle');
    assert.equal(await page.count('#log > div:not(.boot)'), 0, 'log resets to the boot lines');
  });

  await step('scenario "Load profile" (chip): GET, JWT middleware, index seek, profile card', async () => {
    await page.click('#scenarios [data-scenario="profile"]');
    assert.equal((await spec.st()).scenario, 'profile');
    assert.match(await page.eval('location.search'), /scenario=profile/);
    assert.equal((await page.text('#http-method')).trim(), 'GET');
    assert.match(await page.text('#code'), /requireAuth/);
    assert.equal(await page.count('#steps button'), 11);
    await page.eval(`${E}.seekStep(5)`);
    assert.ok(await page.exists('#map .doc.target'), 'index seek highlights the matched document');
    assert.ok(await page.exists('#map .row.done'), 'auth middleware row marked done');
    assert.match(await page.text('#log'), /EXECUTING INDEX SEEK/);
    await spec.blur();
    await page.press('End');
    assert.equal((await page.text('#http-status')).trim(), '200');
    assert.match(await page.text('#map .name'), /Jothibasu/);
  });

  await step('scenario "Duplicate" (key 3): unique index rejects, 409, inline error, danger states', async () => {
    await spec.blur();
    await page.press('3');
    assert.equal((await spec.st()).scenario, 'duplicate');
    await page.press('End');
    assert.equal((await page.text('#http-status')).trim(), '409');
    assert.equal(await page.eval(`document.querySelector('#http-status').dataset.ok`), 'false');
    assert.match((await page.text('#status')).trim(), /Complete · error/);
    assert.ok(await page.exists('#map .doc.conflict'));
    assert.match(await page.text('#map .err-t'), /Email already registered/);
    assert.ok(await page.count('#log > div.err') >= 3);
    await shot('error');
    await page.press('1');
    assert.equal((await spec.st()).scenario, 'register');
  });
}
