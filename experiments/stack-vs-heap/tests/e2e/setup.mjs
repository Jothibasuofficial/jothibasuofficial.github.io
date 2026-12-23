const blur = `document.activeElement && document.activeElement.blur && document.activeElement.blur()`;

export default async function (t) {
  const { page } = t;
  const url = t.at = (q) => t.url('stack-vs-heap/index.html' + (q || ''));
  const key = t.key = async (k, mods) => { await page.eval(blur); await page.press(k, mods); };
}
