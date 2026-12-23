/** Shared by the parts of this spec. */
export const APP = 'JB.pg.kineticXox.app';
export const PAGE = 'kinetic-xox/index.html';

/** Real mouse click at the rest centre of cell i on the canvas. */
export async function clickCell(page, i) {
  const p = await page.eval(`${APP}.board.cellClientPoint(${i})`);
  await page.mouse('mouseMoved', p.x - 6, p.y - 4);
  await page.mouse('mouseMoved', p.x, p.y);
  await page.mouse('mousePressed', p.x, p.y, { button: 'left', clickCount: 1 });
  await page.mouse('mouseReleased', p.x, p.y, { button: 'left', clickCount: 1 });
  await page.sleep(90);
}
export const boardState = (page) => page.eval(`${APP}.game.board.map(v => v || '.').join('')`);
