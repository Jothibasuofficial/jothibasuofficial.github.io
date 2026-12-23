import { APP, clickCell, boardState } from './kit.mjs';

export default async function (t) {
  const { page, assert, shot, step } = t;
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
}
