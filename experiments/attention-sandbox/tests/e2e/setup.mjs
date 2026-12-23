import { blur } from './kit.mjs';

export default async function (t) {
  const { page, url } = t;
  const fresh = t.fresh = async (opts) => {
    await page.eval(`localStorage.removeItem('jb.attention-sandbox:state'); localStorage.removeItem('jb.attention-sandbox:speed')`);
    await page.goto(url('attention-sandbox/index.html'), { waitFor: 'jb' });
    await page.waitFor(`!document.querySelector('.is-pending') && document.querySelector('#as-progress').getAttribute('aria-valuenow') === '100'`, 5000);
    if (opts && opts.blur) await page.eval(blur);
  };
}
