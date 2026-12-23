import { S, T } from './kit.mjs';

export default async function (spec) {
  const { page, assert, shot, step } = spec;
  await step('insufficient funds is refused with the original copy', async () => {
    await page.eval(`${S}.budget = 10`);
    await page.click('[data-cmd="routeDharmapuri"]');
    assert.match(await spec.lastLog(), /INSUFFICIENT FUNDS\./);
    assert.ok(await page.eval(`document.querySelector('[data-cmd="routeDharmapuri"]').classList.contains('is-broke')`));
  });

  await step('V + L: DR vault routing and the Predictive Load Balancer activate', async () => {
    await page.eval(`${S}.budget = 5000`);
    await spec.key('v');
    await spec.key('l');
    assert.ok(await page.eval(`${S}.effects.routeDharmapuri > 14 && ${S}.effects.aiBalancer > 39`));
    assert.match(await spec.lastLog(), /\[GLOBAL\] DR Vault absorbing overflow\.[\s\S]*\[SYSTEM\] Predictive AI Balancer Online\./);
    await page.waitFor(`!document.querySelector('[data-node="in-dharmapuri"] [data-b="vault"]').hidden`, T);
  });

  await step('S: chaos spike raises traffic on the target node', async () => {
    await spec.key('2');
    await spec.key('s');
    assert.equal(await page.eval(`${S}.spikes.length`), 1);
    assert.equal(await page.eval(`${S}.spikes[0].region`), 'eu-west');
    assert.match(await spec.lastLog(), /\[TRAFFIC\] Chaos drill: \+2,500 req\/s on EU-West/);
  });

  await step('HQ comms: hint appears inline, is logged, and K acknowledges it', async () => {
    const dbg = await page.eval(`(() => { ${S}.nodes.forEach(n => n.capacity = 1e5); const before = ${S}.elapsed; ${S}.advance(Math.max(0, 5.1 - before)); return JSON.stringify({ before, after: ${S}.elapsed, phase: ${S}.phase, hints: [...${S}.hintsShown], mode: document.querySelector('#comms').dataset.mode }); })()`);
    await page.waitFor(`document.querySelector('#comms').dataset.mode === 'hq'`, T).catch(() => { throw new Error('no HQ message: ' + dbg); });
    assert.match(await page.text('#comms'), /HQ comms link[\s\S]*We need capital/);
    assert.match(await page.eval(`[...document.querySelectorAll('#console-output .dt-line.hq span')].map(s => s.textContent).join()`), /HQ COMMS: SRE: We need capital/);
    await spec.key('k');
    await page.waitFor(`document.querySelector('#comms').dataset.mode !== 'hq' && document.querySelector('[data-ack]').hidden`, T);
  });

  await step('SRE advisor recommends a fix when a node is dropping; node shakes on the incident', async () => {
    await page.eval(`${S}.effects.routeDharmapuri = 0; ${S}.effects.aiBalancer = 0; ${S}.budget = 2000; ${S}.nodes.forEach(n => { if (!n.region.vault) n.capacity = 200; })`);
    await page.waitFor(`document.querySelector('[data-node="in-chennai"]').dataset.state === 'down'`, T);
    await page.waitFor(`document.querySelector('#comms').dataset.mode === 'advisor'`, T);
    assert.match(await page.text('#comms [data-comms-text]'), /Auto-Scale|DR Vault|Flush|Caching/);
    assert.match(await page.eval(`[...document.querySelectorAll('#console-output .dt-line span')].map(s => s.textContent).join()`), /\[INCIDENT\] .* saturated: dropping/);
    assert.ok(await page.eval(`${S}.dropped > 0 && parseFloat(document.querySelector('#packet-loss').textContent) > 0`));
    await shot('incident');
  });
}
