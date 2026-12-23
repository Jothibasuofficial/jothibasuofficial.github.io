import { app } from './kit.mjs';

export default async function (t) {
  const { page, url } = t;
  const go = t.go = async () => {
    await page.goto(url('js-visualize/index.html'), { waitFor: 'jb' });
    await page.waitFor(`window.${app}`, 5000);
  };
}
