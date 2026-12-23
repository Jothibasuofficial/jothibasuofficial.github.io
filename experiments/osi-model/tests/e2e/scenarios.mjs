import { APP } from './kit.mjs';

export default async function (t) {
  const { page, assert, shot } = t;
  await t.step('reset button returns to the idle console', async () => {
    await page.press('ArrowRight');
    await page.click('#osi-reset');
    assert.equal(await page.eval(`${APP}.tx.state`), 'idle');
    assert.equal(await page.text('#osi-status-text'), 'ARCHITECTURE_STABLE');
    await page.waitFor(`/Trace reset/.test(document.querySelector('.jb-toasts')?.textContent || '')`, 2000);
  });

  await t.step('DNS scenario: UDP datagram, resolver, NOERROR answer', async () => {
    await page.click('#osi-scenario [data-value="dns"]');
    assert.equal(await page.text('#osi-server-ip'), '1.1.1.1');
    assert.equal(await page.eval(`document.querySelector('[data-value="dns"]').getAttribute('aria-pressed')`), 'true');
    assert.match(await page.text('#osi-layer-4-body'), /In this DNS trace/);
    await page.eval(`${APP}.tx.seek(${APP}.steps.findIndex(s => s.id === 'transit'))`);
    assert.equal(await page.text('#osi-k-bytes'), '99');
    await page.eval(`${APP}.tx.seek(4)`);
    assert.match(await page.text('#osi-tag'), /Datagram · 53 B/);
    assert.match(await page.text('#osi-fields'), /UDP|53/);
    await t.blur();
    await page.press('End');
    assert.equal(await page.text('#osi-status-text'), 'NOERROR');
    assert.match(await page.text('#osi-page'), /185\.199\.108\.153/);
    await shot('dns');
    await page.press('s');
    assert.equal(await page.eval(`${APP}.state.scenario.id`), 'https');
  });

  await t.step('speed cycles with F; follow switch toggles and persists', async () => {
    await t.blur();
    const before = await page.eval(`${APP}.tx.speed`);
    await page.press('f');
    assert.notEqual(await page.eval(`${APP}.tx.speed`), before);
    await page.click('.osi-follow .jb-switch');
    assert.equal(await page.eval(`localStorage.getItem('jb.osi-model:follow')`), 'false');
    await page.click('.osi-follow .jb-switch');
    assert.equal(await page.eval(`localStorage.getItem('jb.osi-model:follow')`), 'true');
  });

  await t.step('public IP lookup is opt-in and handles success and failure', async () => {
    await page.eval(`window.__fetch = window.fetch; window.fetch = () => Promise.resolve({ ok: true, json: () => Promise.resolve({ ip: '203.0.113.7' }) })`);
    await page.click('#osi-ip');
    await page.waitFor(`document.querySelector('#osi-client-ip').textContent === '203.0.113.7'`, 3000);
    await page.eval(`window.fetch = () => Promise.reject(new Error('offline'))`);
    await page.click('#osi-ip');
    await page.waitFor(`document.querySelector('#osi-client-ip').textContent === '127.0.0.1 (localhost)'`, 3000);
    await page.eval(`window.fetch = window.__fetch`);
  });
}
