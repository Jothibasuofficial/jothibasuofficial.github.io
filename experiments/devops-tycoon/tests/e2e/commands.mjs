import { S, T } from './kit.mjs';

export default async function (spec) {
  const { page, assert, step } = spec;
  await step('B: Process Enterprise Batch earns $150, floats a delta and starts its cooldown bar', async () => {
    await spec.key('1');
    const before = await page.eval(`${S}.budget`);
    await spec.key('b');
    assert.equal(await page.eval(`${S}.budget`), before + 150);
    assert.match(await spec.lastLog(), /\[REVENUE\] \$150 earned via US-East \(Virginia\)\./);
    assert.ok(await page.eval(`document.querySelector('#budget-display').classList.contains('dt-pop')`), 'credits value pops');
    await page.waitFor(`document.querySelector('[data-cmd="processJobs"]').classList.contains('is-cooling') && parseFloat(document.querySelector('[data-cmd="processJobs"]').style.getPropertyValue('--p')) > 0`, T);
    await spec.key('b');
    assert.equal(await page.eval(`${S}.budget`), before + 150, 'cooldown blocks a second batch');
  });

  await step('A / click: Auto-Scale buys +30% capacity on the target', async () => {
    await spec.key('3');
    await page.click('[data-cmd="autoScale"]');
    assert.equal(await page.eval(`Math.round(${S}.node('in-chennai').capacity)`), 1300);
    assert.match(await spec.lastLog(), /\[PROVISION\] IN-Chennai \(Edge Hub\) capacity buffed/);
    // the tag shows effective capacity (capacity minus overload degradation)
    await page.waitFor(`(() => { const s = ${S}; const n = s.node('in-chennai'); return document.querySelector('[data-node="in-chennai"] [data-f="cap"]').textContent === Math.round(s.effective(n)).toLocaleString('en-US') + ' rps' && s.effective(n) > 1000; })()`, T);
  });

  await step('C: Edge Caching shows a countdown badge on the node and an active bar on the button', async () => {
    await spec.key('c');
    assert.match(await spec.lastLog(), /\[EDGE\] Caching layer hot on IN-Chennai/);
    await page.waitFor(`!document.querySelector('[data-node="in-chennai"] [data-b="cache"]').hidden`, T);
    assert.ok(await page.eval(`document.querySelector('[data-cmd="caching"]').classList.contains('is-active')`));
    await spec.key('c');
    assert.match(await page.eval(`[...document.querySelectorAll('.jb-toast')].map(t => t.textContent).join('|')`), /already active/);
  });

  await step('F: Flush Buffers sheds the queue and cools down for 20 s', async () => {
    await page.eval(`${S}.node('in-chennai').backlog = 400; ${S}.node('in-chennai').degradation = 0.2`);
    await spec.key('f');
    assert.equal(await page.eval(`${S}.node('in-chennai').degradation`), 0);
    assert.match(await spec.lastLog(), /\[MAINTENANCE\] Buffers purged on IN-Chennai/);
    assert.ok(await page.eval(`${S}.cooldowns.flush > 19`));
  });
}
