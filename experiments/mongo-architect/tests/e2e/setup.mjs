export default async function (t) {
  const { page } = t;
  const blur = t.blur = () => page.eval(`document.activeElement && document.activeElement.blur && document.activeElement.blur()`);
}
