import { APP, PAGE, clickCell } from './kit.mjs';

export default async function (t) {
  const { page, url, assert, step } = t;
  await step('sound switch, music switch, theme track and tempo work and persist', async () => {
    await page.click('#kx-sound');
    assert.equal(await page.eval(`${APP}.synth.muted`), true);
    assert.equal((await page.text('#kx-audio')).trim(), 'Muted');
    await page.press('m');
    assert.equal(await page.eval(`${APP}.synth.muted`), false);
    assert.equal(await page.eval(`document.getElementById('kx-sound').checked`), true);
    await page.click('#kx-sound');
    await page.click('#kx-music');
    assert.equal(await page.eval(`${APP}.synth.music`), false);
    await page.press('t');
    assert.equal(await page.eval(`document.getElementById('kx-track').value`), '1');
    assert.equal(await page.eval(`${APP}.synth.seq.current.name`), 'Hero Whistle');
    await page.eval(`(() => { const r = document.getElementById('kx-tempo'); r.value = '1.5'; r.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    assert.equal((await page.text('#kx-tempo-val')).trim(), '1.5×');
    assert.equal(await page.eval(`${APP}.synth.seq.tempo`), 1.5);

    await page.goto(url(PAGE), { waitFor: 'jb' });
    await page.waitFor(`${APP}`);
    const p = await page.eval(`({ muted: ${APP}.synth.muted, music: ${APP}.synth.music, sound: document.getElementById('kx-sound').checked, track: document.getElementById('kx-track').value, tempo: ${APP}.synth.seq.tempo, mode: ${APP}.prefs.mode, ai: ${APP}.scores.ai.rounds })`);
    assert.deepEqual(p, { muted: true, music: false, sound: false, track: '1', tempo: 1.5, mode: 'ai', ai: 1 });
    await page.click('#kx-enter');
    assert.equal((await page.text('#kx-audio')).trim(), 'Muted', 'muted preference survives the gate');
  });

  await step('scores are kept per mode and can be reset', async () => {
    assert.equal((await page.text('[data-score="X"]')).trim(), '0', 'AI-mode scoreboard');
    await page.press('g');
    assert.equal(await page.eval(`${APP}.prefs.mode`), 'pvp');
    assert.equal((await page.text('[data-score="X"]')).trim(), '1', 'pvp score kept from earlier');
    await page.click('#kx-reset-scores');
    assert.equal((await page.text('[data-score="X"]')).trim(), '0');
    assert.equal((await page.text('[data-score="draw"]')).trim(), '0');
    assert.deepEqual(await page.eval(`JSON.parse(localStorage.getItem('jb.kinetic-xox:scores.pvp'))`), { X: 0, O: 0, draw: 0 });
  });

  await step('canvas colours follow the theme tokens', async () => {
    const before = await page.eval(`${APP}.board.colors.bg`);
    await page.click('[data-theme-toggle]');
    await page.sleep(100);
    const after = await page.eval(`${APP}.board.colors.bg`);
    assert.notEqual(before, after);
    assert.equal(after, await page.eval(`getComputedStyle(document.documentElement).getPropertyValue('--jb-bg').trim()`));
    await page.click('[data-theme-toggle]');
  });

  await step('prefers-reduced-motion: calmer physics, no shake', async () => {
    await page.viewport({ width: 1440, height: 900, reducedMotion: true });
    await page.goto(url(PAGE), { waitFor: 'jb' });
    await page.waitFor(`${APP}`);
    const r = await page.eval(`({ reduced: ${APP}.board.reduced, force: ${APP}.board.grid.opts.force, damping: ${APP}.board.grid.opts.damping, cfg: JB.pg.kineticXox.config.physics.force })`);
    assert.equal(r.reduced, true);
    assert.ok(r.force < r.cfg && r.damping > 10);
    await page.click('#kx-enter');
    await clickCell(page, 4);
    assert.equal(await page.eval(`${APP}.board.shake`), 0);
    await page.viewport({ width: 1440, height: 900, reducedMotion: false });
  });
}
