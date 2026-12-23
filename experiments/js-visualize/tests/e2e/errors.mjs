import { app } from './kit.mjs';

export default async function (t) {
  const { page, assert, step } = t;
  await step('editing marks the run stale; Tab indents; reset restores the example', async () => {
    await page.click('.jsv-ed-input');
    await page.eval(`(() => { const t = document.querySelector('.jsv-ed-input'); t.setSelectionRange(0, 0); })()`);
    await page.press('Tab');
    assert.ok(await page.eval(`document.querySelector('.jsv-ed-input').value.startsWith('  //')`), 'Tab inserts two spaces');
    await page.waitFor(`!document.querySelector('#stale').hidden`, 2000);
    await page.press('Escape');
    await page.click('#reset-code');
    await page.waitFor(`document.querySelector('.jsv-ed-input').value.startsWith('// 7.') && document.querySelector('#stale').hidden`, 2000);
  });

  await step('syntax errors are reported with the line, in the editor and the console', async () => {
    await page.type('.jsv-ed-input', 'let a = 1;\nlet b = ;');
    await page.eval(`document.querySelector('.jsv-ed-input').dispatchEvent(new Event('input'))`);
    await page.eval('document.activeElement.blur()');
    await page.press('m');
    await page.waitFor(`document.querySelector('.jsv-ed-band.is-error:not([hidden])')`, 3000);
    assert.match(await page.text('#console'), /SyntaxError: Unexpected token ';' \(line 2/);
    assert.match(await page.text('#action-desc'), /SyntaxError on line 2/);
    assert.equal(await page.eval(`document.querySelector('.jsv-ed-gutter .is-error').textContent`), '2');
  });

  await step('runtime errors and infinite loops are contained', async () => {
    await page.type('.jsv-ed-input', 'function f() {\n  return missing + 1;\n}\nf();\nwhile (true) {}');
    await page.eval(`document.querySelector('.jsv-ed-input').dispatchEvent(new Event('input'))`);
    await page.eval('document.activeElement.blur()');
    await page.press('m');
    await page.press('End');
    await page.waitFor(`/Uncaught ReferenceError: missing is not defined/.test(document.querySelector('#console').textContent)`, 3000);
    await page.type('.jsv-ed-input', 'let n = 0;\nwhile (true) { n++; }');
    await page.eval(`document.querySelector('.jsv-ed-input').dispatchEvent(new Event('input'))`);
    await page.eval('document.activeElement.blur()');
    await page.press('m');
    await page.press('End');
    await page.waitFor(`/infinite loop/.test(document.querySelector('#action-desc').textContent)`, 5000);
  });

  await step('preferences persist across reloads (example, language, speed)', async () => {
    await page.press('9');
    await page.click('#lang [data-value="ta"]');
    await t.go();
    assert.equal(await page.eval(`document.querySelector('#preset').value`), 'errors');
    assert.equal(await page.eval(`${app}.lang`), 'ta');
    assert.equal(await page.eval(`${app}.player.speed`), 0.5);
    await page.click('#lang [data-value="en"]');
    await page.press('1');
  });
}
