/**
 * E2E: OSI Model Explorer. Run via `node tests/e2e/run.mjs osi-model --shots`.
 * Drives every feature in the README inventory: layer cards, ladders, playback
 * (play / pause / step / scrub / reset / speed), encapsulation + decapsulation,
 * the fiber link, scenarios, inspector, IP lookup, shortcuts, persistence, theme
 * repaint and reduced motion.
 */
const APP = 'JB.pg.osiModel.app';
const step = `${APP}.tx.step`;
const nestDepth = `document.querySelectorAll('#osi-nest .osi-lv').length`;

export default async function (t) {
  const { page, assert, shot } = t;
  const url = t.url('osi-model/index.html');
  const blur = () => page.eval('document.activeElement && document.activeElement.blur && document.activeElement.blur()');
  const fresh = async (q = '') => {
    await page.eval(`(() => { Object.keys(localStorage).filter(k => k.startsWith('jb.osi-model')).forEach(k => localStorage.removeItem(k)); })()`);
    await page.goto(url + q, { waitFor: 'jb' });
    await page.waitFor(`window.${APP}`, 5000);
  };

  await t.step('initial state: stack, ladders, idle console and empty encapsulation view', async () => {
    await fresh();
    assert.equal(await page.count('#osi-stack .osi-layer'), 7);
    assert.equal(await page.count('#osi-stack .osi-arrow'), 6);
    assert.equal(await page.count('.osi-rung'), 14);
    assert.equal(await page.text('#osi-status-text'), 'ARCHITECTURE_STABLE');
    assert.equal(await page.text('#osi-pdu-id'), 'SYSTEM_STATE_AWAITING_INITIALIZATION');
    assert.match(await page.text('#osi-detail'), /Bootstrapping Global Infrastructure Mapping System/);
    assert.match(await page.text('#osi-status'), /Nominal/);
    assert.match(await page.text('#osi-standby-text'), /Standby for Inbound Transaction/);
    assert.equal(await page.text('#osi-server-ip'), '185.199.108.153');
    assert.equal(await page.text('#osi-client-ip'), '192.0.2.10');
    assert.equal(await page.count('#osi-nest .osi-nest-empty'), 1);
    assert.equal(await page.eval(`document.querySelector('#osi-scrub').value`), '-1');
    assert.equal(await page.count('#osi-lambdas li'), 4);
    assert.equal(await page.eval(`document.querySelector('#osi-prev').disabled`), true);
    assert.equal(await page.eval(`document.querySelector('[data-value="https"]').getAttribute('aria-pressed')`), 'true');
  });

  await t.step('layer card expands with description, examples and trace detail; inspector follows', async () => {
    await page.click('#osi-layer-4-btn');
    await page.waitFor(`document.querySelector('#osi-layer-4-btn').getAttribute('aria-expanded') === 'true'`, 2000);
    const body = await page.text('#osi-layer-4-body');
    assert.match(body, /end-to-end communication services/);
    assert.match(body, /TCP/);
    assert.match(body, /In this HTTPS trace/);
    assert.match(body, /20 B header/);
    await page.waitFor(`document.querySelector('#osi-layer-4-body').getBoundingClientRect().height > 80`, 3000);
    assert.match(await page.text('#osi-hdr-title'), /TCP/);
    assert.match(await page.text('#osi-fields'), /Destination port\s*443/);
    assert.match(await page.text('#osi-hdr-badge'), /Not added yet/);
    await shot('layer-card');
    await page.click('#osi-layer-6-btn');
    assert.equal(await page.eval(`document.querySelectorAll('.osi-layer.is-open').length`), 1, 'accordion keeps one card open');
    await page.click('#osi-layer-6-btn');
    assert.equal(await page.count('.osi-layer.is-open'), 0);
  });

  await t.step('keyboard: 1-7 open a layer, arrows move between layers, Escape closes', async () => {
    await blur();
    await page.press('3');
    assert.equal(await page.count('.osi-layer[data-layer="3"].is-open'), 1);
    await page.press('ArrowUp');
    assert.equal(await page.count('.osi-layer[data-layer="4"].is-open'), 1);
    await page.press('ArrowDown');
    await page.press('ArrowDown');
    assert.equal(await page.count('.osi-layer[data-layer="2"].is-open'), 1);
    assert.match(await page.text('#osi-fields'), /EtherType/);
    await page.press('Escape');
    assert.equal(await page.count('.osi-layer.is-open'), 0);
  });

  await t.step('clicking a ladder rung opens that layer', async () => {
    await page.click('#osi-ladder-server .osi-rung[data-layer="5"]');
    assert.equal(await page.count('.osi-layer[data-layer="5"].is-open'), 1);
    assert.match(await page.text('#osi-hdr-title'), /Session/);
    await blur();
    await page.press('Escape');
  });

  await t.step('step forward: the browser types the URL and the console starts the handshake', async () => {
    await blur();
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
    await blur();
    await page.press('Escape');
  });

  await t.step('step back restores the previous PDU instantly', async () => {
    await blur();
    await page.press('ArrowLeft');
    await page.waitFor(`${nestDepth} === 6`, 2000);
    assert.equal(await page.text('#osi-k-bytes'), '152');
    await page.press('ArrowRight');
    await page.waitFor(`${nestDepth} === 7 && ${APP}.tx.state === 'paused'`, 4000);
  });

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
    await blur();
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
    await blur();
    await page.press('End');
    assert.equal(await page.eval(`${APP}.tx.state`), 'done');
    await page.press('Home');
    assert.equal(await page.eval(`${APP}.tx.state`), 'idle');
    assert.equal(await page.count('#osi-nest .osi-nest-empty'), 1);
  });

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
    await blur();
    await page.press('End');
    assert.equal(await page.text('#osi-status-text'), 'NOERROR');
    assert.match(await page.text('#osi-page'), /185\.199\.108\.153/);
    await shot('dns');
    await page.press('s');
    assert.equal(await page.eval(`${APP}.state.scenario.id`), 'https');
  });

  await t.step('speed cycles with F; follow switch toggles and persists', async () => {
    await blur();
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

  await t.step('SVG link colours come from tokens and repaint on theme change', async () => {
    const fill = `document.querySelector('.osi-fiber-pipe').getAttribute('fill')`;
    const a = await page.eval(fill);
    assert.equal(a, await page.eval(`getComputedStyle(document.documentElement).getPropertyValue('--jb-bg').trim()`));
    await page.click('[data-theme-toggle]');
    await page.sleep(100);
    const b = await page.eval(fill);
    assert.notEqual(a, b);
    assert.equal(b, await page.eval(`getComputedStyle(document.documentElement).getPropertyValue('--jb-bg').trim()`));
    await page.eval(`${APP}.tx.seek(5)`);
    await shot('dark-run');
    await page.click('[data-theme-toggle]');
  });

  await t.step('preferences persist across reloads; ?scenario= deep link', async () => {
    await page.click('#osi-scenario [data-value="dns"]');
    await page.goto(url, { waitFor: 'jb' });
    assert.equal(await page.eval(`${APP}.state.scenario.id`), 'dns');
    await page.goto(url + '?scenario=https', { waitFor: 'jb' });
    assert.equal(await page.eval(`${APP}.state.scenario.id`), 'https');
    await page.click('#osi-scenario [data-value="https"]');
  });

  await t.step('reduced motion: playback still completes, with no light pulses', async () => {
    await page.viewport({ width: 1440, height: 900, reducedMotion: true });
    await fresh();
    await page.click('#osi-speed [data-value="4"]');
    await page.click('#osi-play');
    await page.waitFor(`${step} && ${step}.id === 'transit'`, 8000);
    assert.equal(await page.count('.osi-fiber-pulses rect'), 0);
    await page.waitFor(`${APP}.tx.state === 'done'`, 12000);
    await page.viewport({ width: 1440, height: 900, reducedMotion: false });
    await fresh();
  });
}
