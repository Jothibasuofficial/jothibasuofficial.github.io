/** What every page with the shared header must do. */
import assert from 'node:assert/strict';

export async function shellChecks({ page, entry, shot, step }) {
  await step('mounts the shared header with breadcrumb and prev/next', async () => {
    assert.ok(await page.exists('header.jb-top .jb-crumbs'), 'missing .jb-top header');
    assert.equal((await page.text('.jb-crumbs .here')).trim(), entry.name);
    assert.equal(await page.count('[data-nav]'), 2);
  });
  await step('uses the shared design system (no Tailwind CDN, shared bundle loaded)', async () => {
    const r = await page.eval(`({ tw: !!document.querySelector('script[src*="tailwind"]'), css: !!document.querySelector('link[href*="shared/dist/jb.css"]'), font: getComputedStyle(document.body).fontFamily })`);
    assert.equal(r.tw, false, 'Tailwind CDN script still present');
    assert.ok(r.css, 'shared/dist/jb.css not linked');
    assert.match(r.font, /Plus Jakarta Sans/);
  });
  await step('theme toggle switches and persists', async () => {
    const before = await page.eval(`document.documentElement.classList.contains('dark')`);
    await page.click('[data-theme-toggle]');
    await page.waitFor(`document.documentElement.classList.contains('dark') !== ${before}`, 3000); // the page follows the sunset
    const after = await page.eval(`document.documentElement.classList.contains('dark')`);
    assert.notEqual(after, before);
    assert.equal(await page.eval(`localStorage.getItem('jb-portfolio-theme')`), after ? 'dark' : 'light');
    await shot(after ? 'dark' : 'light');
    await page.click('[data-theme-toggle]');
  });
  await step('share button opens its menu and Esc closes it', async () => {
    await page.click('[data-share]');
    await page.waitFor(`document.querySelectorAll('.jb-share-menu [data-share-to]').length === 5`, 3000);
    await shot('share');
    await page.press('Escape');
    await page.waitFor(`!document.querySelector('.jb-share-menu')`, 3000);
  });
  await step('"?" opens the shortcuts sheet and Esc closes it', async () => {
    await page.eval('document.activeElement && document.activeElement.blur && document.activeElement.blur()');
    await page.eval(`document.body.focus()`);
    await page.press('?', { shift: true });
    await page.waitFor(`document.querySelector('.jb-dialog[aria-label="Keyboard shortcuts"]')`, 3000);
    await page.press('Escape');
    await page.waitFor(`!document.querySelector('.jb-dialog[aria-label="Keyboard shortcuts"]')`, 3000);
  });
}
