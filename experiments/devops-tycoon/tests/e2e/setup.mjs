export default async function (spec) {
  const { page } = spec;
  const blur = () => page.eval('document.activeElement && document.activeElement.blur && document.activeElement.blur()');
  const key = spec.key = async (k, mods) => { await blur(); await page.press(k, mods); };
  const lastLog = spec.lastLog = () => page.eval(`[...document.querySelectorAll('#console-output .dt-line span')].map(s => s.textContent).slice(-6).join('\\n')`);
}
