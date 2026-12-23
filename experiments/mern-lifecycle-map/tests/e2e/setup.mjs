import { E } from './kit.mjs';

export default async function (spec) {
  const { page } = spec;
  const st = spec.st = () => page.eval(`${E}.state()`);
  const blur = spec.blur = () => page.eval('document.activeElement && document.activeElement.blur && document.activeElement.blur()');
}
