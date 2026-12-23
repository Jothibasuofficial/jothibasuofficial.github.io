import { app, logs } from './kit.mjs';

export default async function (t) {
  const { page, assert, step } = t;
  await step('scrubber seeks the timeline', async () => {
    await page.eval(`(() => { const r = document.querySelector('#scrub'); r.value = 2; r.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    await page.waitFor(`${app}.session.index === 2`, 2000);
    assert.equal((await page.text('[data-step-now]')).trim().length > 0, true);
  });

  await step('automated walkthrough plays, shows the auto badge and pauses', async () => {
    await page.click('[data-speed] [data-value="4"]');
    await page.waitFor(`${app}.player.speed === 4`, 2000);
    await page.click('#visualize');
    await page.waitFor(`document.querySelector('#mode-dialog.open')`, 3000);
    await page.click('#mode-dialog [data-mode="auto"]');
    await page.waitFor(`${app}.player.playing && !document.querySelector('#auto-badge').hidden`, 3000);
    await page.waitFor(`${app}.session.index >= 2`, 4000);
    await page.click('#play-btn');
    await page.waitFor(`!${app}.player.playing && document.querySelector('#auto-badge').hidden`, 2000);
    assert.equal(await page.eval(`document.querySelector('#play-btn').getAttribute('aria-pressed')`), 'false');
  });

  await step('keyboard: arrows, Home/End, space, s (speed), numbers (examples), mod+Enter', async () => {
    await page.eval('document.activeElement.blur()');
    await page.press('Home');
    await page.waitFor(`${app}.session.index === 0`, 2000);
    await page.press('ArrowRight'); await page.press('ArrowRight');
    await page.waitFor(`${app}.session.index === 2`, 2000);
    await page.press('ArrowLeft');
    await page.waitFor(`${app}.session.index === 1`, 2000);
    await page.press('End');
    await page.waitFor(`!${app}.session.canNext`, 2000);
    await page.press(' ');
    await page.waitFor(`${app}.player.playing`, 2000);
    await page.press(' ');
    await page.waitFor(`!${app}.player.playing`, 2000);
    await page.press('s');
    await page.waitFor(`${app}.player.speed === 0.5`, 2000);
    await page.press('2');
    await page.waitFor(`document.querySelector('#preset').value === 'loops'`, 2000);
    await page.press('Enter', { meta: true });
    await page.waitFor(`document.querySelector('#mode-dialog.open')`, 3000);
    await page.press('m');
    await page.waitFor(`!document.querySelector('#mode-dialog') && ${app}.session.total > 0`, 3000);
    await page.press('End');
    await page.waitFor(`${logs}.length === 2`, 2000);
    assert.deepEqual(await page.eval(logs), ['Executing: 🔮 Charge', 'Executing: 🛡️ Defend']);
  });
}
