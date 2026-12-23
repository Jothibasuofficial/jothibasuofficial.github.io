import { APP, step, nestDepth } from './kit.mjs';

export default async function (t) {
  const { page, assert, shot } = t;
  await t.step('transit: the packet crosses the fiber as DWDM light pulses', async () => {
    await page.click('#osi-next');
    await page.waitFor(`${step}.id === 'transit'`, 2000);
    assert.equal(await page.text('#osi-status-text'), 'DWDM_PROPAGATION_ACTIVE');
    assert.equal(await page.eval(`document.querySelector('.osi-fiber').classList.contains('is-fwd')`), true);
    await page.waitFor(`document.querySelectorAll('.osi-fiber-pulses rect').length > 20`, 2000);
    await shot('transit');
    await page.waitFor(`${APP}.tx.state === 'paused'`, 5000);
  });

  await t.step('decapsulation on the server: headers peel off L1 → L7', async () => {
    for (let n = 1; n <= 7; n++) {
      await page.click('#osi-next');
      await page.waitFor(`${step}.id === 'decap-${n}'`, 2000);
      assert.equal(await page.text('#osi-status-text'), 'SERVICE_RECONSTITUTION');
      await page.waitFor(`${nestDepth} === ${7 - n}`, 3000);
      assert.equal(await page.count(`#osi-ladder-server .osi-rung.is-active[data-layer="${n}"]`), 1);
      assert.equal(await page.count(`.osi-layer[data-layer="${n}"][data-active="decap"]`), 1);
      await page.waitFor(`${APP}.tx.state === 'paused'`, 4000);
    }
    assert.equal(await page.eval(`document.querySelector('#osi-rack').dataset.state`), 'busy');
    assert.equal(await page.eval(`document.querySelector('#osi-stack').classList.contains('dir-up')`), true);
    assert.equal(await page.count('#osi-nest .osi-payload:not(.is-enc)'), 1, 'payload decrypted');
  });

  await t.step('play / pause with Space, then the response returns and the page renders (4× speed)', async () => {
    await page.click('#osi-speed [data-value="4"]');
    assert.equal(await page.eval(`${APP}.tx.speed`), 4);
    await t.blur();
    await page.press('Space');
    await page.waitFor(`${APP}.tx.state === 'playing'`, 2000);
    assert.match(await page.text('#osi-play'), /Pause/);
    await page.press('Space');
    assert.equal(await page.eval(`${APP}.tx.state`), 'paused');
    assert.match(await page.text('#osi-status'), /Paused/);
    await page.press('Space');
    await page.waitFor(`${step}.id === 'respond'`, 5000);
    await page.waitFor(`${step}.id === 'return'`, 5000);
    assert.equal(await page.eval(`document.querySelector('.osi-fiber').classList.contains('is-back')`), true);
    assert.equal(await page.eval(`document.querySelector('#osi-packet').classList.contains('is-response')`), true);
    assert.equal(await page.text('#osi-status-text'), 'REVERSE_TRAVERSAL_PATH');
    assert.equal(await page.text('#osi-mtu-text'), '1,500 / 1,500 B');
    assert.match(await page.text('#osi-seg-text'), /Segment 1 of 13/);
    await page.waitFor(`${APP}.tx.state === 'done'`, 8000);
    assert.equal(await page.text('#osi-status-text'), '200 OK');
    assert.equal(await page.text('#osi-pdu-id'), 'AUDIT_SUCCESSFUL');
    assert.equal(await page.eval(`document.querySelector('#osi-browser').dataset.state`), 'page');
    assert.match(await page.text('#osi-page'), /Jothibasu/);
    assert.equal(await page.eval(`document.querySelector('#osi-rack').dataset.state`), 'ok');
    assert.match(await page.text('#osi-play'), /Replay/);
    assert.match(await page.text('#osi-status'), /Delivered · 200 OK/);
    await page.waitFor(`/200 OK/.test(document.querySelector('.jb-toasts')?.textContent || '')`, 3000);
    assert.ok(await page.count('#osi-log > div') >= 21);
    await shot('done');
  });

  await t.step('scrubber seeks to any step; Home / End jump to the ends', async () => {
    await page.eval(`(() => { const r = document.querySelector('#osi-scrub'); r.value = '4'; r.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    assert.equal(await page.eval(`${APP}.tx.index`), 4);
    assert.equal(await page.text('#osi-pdu-id'), 'L4_TRANSPORT_TIER');
    await page.waitFor(`${nestDepth} === 4`, 2000);
    await t.blur();
    await page.press('End');
    assert.equal(await page.eval(`${APP}.tx.state`), 'done');
    await page.press('Home');
    assert.equal(await page.eval(`${APP}.tx.state`), 'idle');
    assert.equal(await page.count('#osi-nest .osi-nest-empty'), 1);
  });
}
