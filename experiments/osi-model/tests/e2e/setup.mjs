import { APP } from './kit.mjs';

export default async function (t) {
  const { page } = t;
  const url = t.at = t.url('osi-model/index.html');
  const blur = t.blur = () => page.eval('document.activeElement && document.activeElement.blur && document.activeElement.blur()');
  const fresh = t.fresh = async (q = '') => {
    await page.eval(`(() => { Object.keys(localStorage).filter(k => k.startsWith('jb.osi-model')).forEach(k => localStorage.removeItem(k)); })()`);
    await page.goto(url + q, { waitFor: 'jb' });
    await page.waitFor(`window.${APP}`, 5000);
  };
}
