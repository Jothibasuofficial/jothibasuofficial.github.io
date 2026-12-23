export default async function (t) {
  const { page } = t;
  const ev = t.ev = (s) => page.eval(s);
  const press = t.press = (k, m) => page.eval('document.activeElement && document.activeElement.blur()').then(() => page.press(k, m));
}
