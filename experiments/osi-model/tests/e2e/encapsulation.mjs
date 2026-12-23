import { APP, step, nestDepth } from './kit.mjs';

export default async function (t) {
  const { page, assert, shot } = t;
  await t.step('step forward: the browser types the URL and the console starts the handshake', async () => {
    await t.blur();
    await page.press('ArrowRight');
    await page.waitFor(`${step} && ${step}.id === 'input'`, 2000);
    await page.waitFor(`document.querySelector('#osi-url').textContent === 'jothibasuofficial.github.io'`, 4000);
    assert.equal(await page.text('#osi-pdu-id'), 'SERVICE_HANDSHAKE_INITIATED');
    assert.equal(await page.text('#osi-status-text'), 'ESTABLISHING_SESSION_CONTINUITY');
    await page.waitFor(`${APP}.tx.state === 'paused'`, 4000);
    assert.ok(await page.count('#osi-log > div') >= 1);
    assert.equal(await page.text('#osi-step-count'), '01/21');
  });

  await t.step('encapsulation: each step wraps one more header around the payload (L7 → L1)', async () => {
    const expect = [[1, 'L7_APPLICATION_TIER', 72], [2, 'L6_PRESENTATION_TIER', 94], [3, 'L5_SESSION_TIER', 94], [4, 'L4_TRANSPORT_TIER', 114], [5, 'L3_NETWORK_TIER', 134], [6, 'L2_DATA_LINK_TIER', 152], [7, 'L1_PHYSICAL_TIER', 160]];
    for (const [depth, id, bytes] of expect) {
      await page.click('#osi-next');
      await page.waitFor(`${nestDepth} === ${depth}`, 3000);
      assert.equal(await page.text('#osi-pdu-id'), id);
      assert.equal(await page.text('#osi-status-text'), 'ABSTRACTING_SERVICE_LAYERS');
      await page.waitFor(`document.querySelector('#osi-k-bytes').textContent === '${bytes.toLocaleString('en-US')}'`, 2000);
      await page.waitFor(`${APP}.tx.state === 'paused'`, 4000);
      assert.equal(await page.count(`#osi-ladder-client .osi-rung.is-active[data-layer="${8 - depth}"]`), 1);
      assert.equal(await page.count(`.osi-layer[data-layer="${8 - depth}"][data-active="encap"]`), 1);
      if (depth === 2) assert.equal(await page.count('#osi-nest .osi-payload.is-enc'), 1, 'TLS encrypts the payload');
      if (depth === 4) await shot('encap-l4');
    }
    assert.equal(await page.count('#osi-nest .osi-lv.is-virtual'), 1, 'L5 adds no bytes');
    assert.equal(await page.count('#osi-nest .osi-bitline'), 1);
    assert.match(await page.text('#osi-tag'), /Bits · 160 B/);
    assert.equal(await page.text('#osi-mtu-text'), '134 / 1,500 B');
    assert.match(await page.text('#osi-bits-text'), /^1010101010/);
    assert.equal(await page.eval(`document.querySelector('#osi-packet').classList.contains('is-visible')`), true);
    assert.equal(await page.eval(`document.querySelector('#osi-stack').classList.contains('dir-down')`), true);
    assert.equal(await page.eval(`document.querySelector('#osi-browser').dataset.state`), 'loading');
  });

  await t.step('header tab in the encapsulation view selects its layer', async () => {
    await page.click('#osi-nest .osi-lv-tab[data-layer="3"]');
    assert.match(await page.text('#osi-hdr-title'), /IPv4/);
    assert.match(await page.text('#osi-hdr-badge'), /In this PDU/);
    assert.match(await page.text('#osi-fields'), /Total length\s*134 B/);
    assert.equal(await page.count('#osi-nest .osi-lv.is-selected[data-layer="3"]'), 1);
    await t.blur();
    await page.press('Escape');
  });

  await t.step('step back restores the previous PDU instantly', async () => {
    await t.blur();
    await page.press('ArrowLeft');
    await page.waitFor(`${nestDepth} === 6`, 2000);
    assert.equal(await page.text('#osi-k-bytes'), '152');
    await page.press('ArrowRight');
    await page.waitFor(`${nestDepth} === 7 && ${APP}.tx.state === 'paused'`, 4000);
  });
}
