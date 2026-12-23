export default async function (t) {
  const { page, assert, shot } = t;
  await t.step('initial state: stack, ladders, idle console and empty encapsulation view', async () => {
    await t.fresh();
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
    await t.blur();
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
    await t.blur();
    await page.press('Escape');
  });
}
