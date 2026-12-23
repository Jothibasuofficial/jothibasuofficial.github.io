import { S, T } from './kit.mjs';

export default async function (spec) {
  const { page, assert, step } = spec;
  await step('a targeted command without a target is refused (log + shake + panel nudge)', async () => {
    await page.click('[data-cmd="autoScale"]');
    assert.match(await spec.lastLog(), /ERROR: Select a target node\./);
    assert.ok(await page.eval(`document.querySelector('[data-cmd="autoScale"]').classList.contains('dt-shake')`));
    assert.ok(await page.eval(`document.querySelector('[data-cmd="autoScale"]').classList.contains('needs-target')`));
  });

  await step('click targets a node (badge + aria-pressed), click again releases; 1-4 / 0 / Esc keys', async () => {
    await page.click('[data-node="us-east"]');
    assert.equal(await page.eval(`document.querySelector('[data-node="us-east"]').getAttribute('aria-pressed')`), 'true');
    assert.equal((await page.text('#target-label')).trim(), 'US-EAST');
    assert.match(await page.text('#command-mode-hint'), /Targeting US-East/);
    await page.click('[data-node="us-east"]');
    assert.equal(await page.eval(`${S}.target`), null);
    assert.equal((await page.text('#target-label')).trim(), 'Global mode');
    await spec.key('3');
    assert.equal(await page.eval(`${S}.target`), 'in-chennai');
    await spec.key('0');
    assert.equal(await page.eval(`${S}.target`), null);
    await spec.key('2');
    await spec.key('Escape');
    assert.equal(await page.eval(`${S}.target`), null);
  });

  await step('hovering a node reveals telemetry (ingress / dropped / queue wait / demand)', async () => {
    await page.hover('[data-node="eu-west"]');
    await page.waitFor(`parseFloat(getComputedStyle(document.querySelector('[data-node="eu-west"] .dt-tel')).opacity) > 0.9`, T);
    assert.match(await page.text('[data-node="eu-west"] .dt-tel'), /Ingress[\s\S]*Local dropped[\s\S]*Queue wait[\s\S]*Demand/);
  });
}
