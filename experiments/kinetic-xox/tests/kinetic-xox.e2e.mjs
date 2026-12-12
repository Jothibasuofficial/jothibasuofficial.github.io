/**
 * E2E: Kinetic XOX Arena. Run from experiments/:  node tests/e2e/run.mjs kinetic-xox --shots
 * Plays real games through pointer events on the canvas (hit-testing included),
 * then drives the keyboard, AI mode, audio controls, persistence and reduced motion.
 */
const APP = 'JB.pg.kineticXox.app';
const PAGE = 'kinetic-xox/index.html';

/** Real mouse click at the rest centre of cell i on the canvas. */
async function clickCell(page, i) {
  const p = await page.eval(`${APP}.board.cellClientPoint(${i})`);
  await page.mouse('mouseMoved', p.x - 6, p.y - 4);
  await page.mouse('mouseMoved', p.x, p.y);
  await page.mouse('mousePressed', p.x, p.y, { button: 'left', clickCount: 1 });
  await page.mouse('mouseReleased', p.x, p.y, { button: 'left', clickCount: 1 });
  await page.sleep(90);
}
const boardState = (page) => page.eval(`${APP}.game.board.map(v => v || '.').join('')`);

export default async function ({ page, url, assert, shot, step }) {
  await step('fresh load: the interaction gate covers the arena and audio waits for a gesture', async () => {
    await page.eval(`Object.keys(localStorage).filter(k => k.startsWith('jb.kinetic-xox')).forEach(k => localStorage.removeItem(k))`);
    await page.goto(url(PAGE), { waitFor: 'jb' });
    await page.waitFor(`${APP}`);
    assert.equal(await page.eval(`document.getElementById('kx-gate').classList.contains('is-hidden')`), false);
    assert.equal(await page.eval(`${APP}.synth.unlocked`), false, 'no AudioContext before a gesture');
    assert.equal((await page.text('#kx-audio')).trim(), 'Waiting');
    assert.equal(await page.count('#kx-track option'), 4);
    assert.equal(await page.count('script[src*="tailwind"], link[href*="shared.css"], script[src$="shared.js"]'), 0);
  });

  await step('entering the arena hides the gate and brings audio online', async () => {
    await page.click('#kx-enter');
    await page.waitFor(`document.getElementById('kx-gate').classList.contains('is-hidden')`, 3000);
    assert.equal(await page.eval(`${APP}.synth.unlocked`), true);
    assert.equal((await page.text('#kx-audio')).trim(), 'Online');
  });

  await step('hovering warps the spring grid and shows a ghost of the next mark', async () => {
    await clickCell(page, -1).catch(() => {});
    const p = await page.eval(`${APP}.board.cellClientPoint(0)`);
    await page.mouse('mouseMoved', p.x + 20, p.y + 10);
    await page.mouse('mouseMoved', p.x, p.y);
    await page.sleep(250);
    assert.equal(await page.eval(`${APP}.board.hover`), 0);
    assert.ok(await page.eval(`${APP}.board.grid.maxDisplacement() > 0.01`), 'lattice deformed under the cursor');
    assert.equal(await page.eval(`${APP}.board.canvas.style.cursor`), 'pointer');
  });

  await step('a full two-player game via real canvas clicks: X wins the top row', async () => {
    for (const i of [0, 3, 1, 4, 2]) await clickCell(page, i);
    assert.equal(await boardState(page), 'XXXOO....');
    assert.equal(await page.eval(`${APP}.game.winner`), 'X');
    assert.deepEqual(await page.eval(`[...${APP}.game.line]`), [0, 1, 2]);
    assert.match(await page.text('#kx-status [data-text]'), /Player X wins/);
    assert.equal(await page.eval(`document.getElementById('kx-status').dataset.state`), 'win');
    assert.equal((await page.text('[data-score="X"]')).trim(), '1');
    await page.waitFor(`[...document.querySelectorAll('.jb-toast')].some(t => /X takes the round/.test(t.textContent))`, 2000);
    assert.ok(await page.eval(`${APP}.board.burst.alive > 0`), 'confetti burst');
    await page.sleep(500);
  });
  await shot('win');

  await step('clicking the board after a result starts a new round (without placing a mark)', async () => {
    await clickCell(page, 4);
    assert.equal(await boardState(page), '.........');
    assert.equal(await page.eval(`${APP}.game.winner`), null);
    assert.equal((await page.text('#kx-round')).trim(), '2');
  });

  await step('occupied cells are rejected; a draw is detected and scored', async () => {
    await clickCell(page, 0);
    await clickCell(page, 0);
    assert.equal(await page.eval(`${APP}.game.moves`), 1, 'second click on an occupied cell is ignored');
    for (const i of [1, 2, 4, 3, 5, 7, 6, 8]) await clickCell(page, i);
    assert.equal(await page.eval(`${APP}.game.winner`), 'draw');
    assert.equal((await page.text('[data-score="draw"]')).trim(), '1');
    assert.equal((await page.text('#kx-status [data-text]')).trim(), 'Draw');
  });

  await step('keyboard play: N, number keys, arrows + Enter, U to undo', async () => {
    await page.press('n');
    assert.equal(await page.eval(`${APP}.game.moves`), 0);
    await page.press('5');
    assert.equal(await boardState(page), '....X....');
    await page.press('ArrowUp');
    assert.equal(await page.eval(`document.activeElement.id`), 'kx-board');
    assert.equal(await page.eval(`${APP}.board.focusCell`), 1);
    assert.equal(await page.eval(`${APP}.board.showFocus`), true, 'visible focus cell');
    await page.press('Enter');
    assert.equal(await boardState(page), '.O..X....');
    await page.press('ArrowLeft');
    await page.press('Enter');
    assert.equal(await boardState(page), 'XO..X....');
    await page.press('u');
    assert.equal(await boardState(page), '.O..X....');
    assert.equal(await page.eval(`${APP}.game.turn`), 'X');
    await page.click('#kx-undo');
    assert.equal(await boardState(page), '....X....');
  });

  await step('vs AI mode: level picker appears, the minimax answers, and it cannot be beaten', async () => {
    await page.click('#kx-mode [data-value="ai"]');
    assert.equal(await page.eval(`document.getElementById('kx-level').hidden`), false);
    assert.equal((await page.text('[data-label="X"]')).trim(), 'You');
    assert.equal((await page.text('[data-label="O"]')).trim(), 'AI');
    assert.equal(await page.eval(`${APP}.game.moves`), 0, 'switching mode starts a fresh round');
    await page.click('#kx-level [data-value="unbeatable"]');
    await clickCell(page, 0);
    assert.match(await page.text('#kx-status [data-text]'), /thinking/);
    await clickCell(page, 4);   // clicking during the AI's turn is refused
    await page.waitFor(`${APP}.game.moves === 2`, 3000);
    assert.equal(await page.eval(`${APP}.game.board[4]`), 'O', 'perfect reply to a corner opening is the centre');
    for (let n = 0; n < 5 && !(await page.eval(`${APP}.game.over`)); n++) {
      const i = await page.eval(`${APP}.game.board.findIndex(v => !v)`);
      await clickCell(page, i);
      await page.waitFor(`${APP}.game.over || ${APP}.game.turn === 'X'`, 3000);
    }
    assert.ok(await page.eval(`${APP}.game.over`));
    assert.notEqual(await page.eval(`${APP}.game.winner`), 'X', 'the unbeatable AI never loses');
    assert.equal(await page.eval(`localStorage.getItem('jb.kinetic-xox:mode')`), 'ai');
  });
  await shot('ai');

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
