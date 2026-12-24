/**
 * Clean addresses: links point at folders ("../", "caching/"), so visitors never see index.html.
 *
 *   location.href = JB.address.page('../caching/')      use this when a script opens a page
 *
 * An old link that still ends in index.html works, and the address bar drops it. Opened from disk
 * (file://) a folder shows a list of files instead, so there the file name is put back.
 */
JB.module('address', () => {
  const inPage = typeof document !== 'undefined' && typeof location !== 'undefined';
  const onDisk = inPage && location.protocol === 'file:';
  const withFile = (path) => path.replace(/^([^?#]*\/)(?=[?#]|$)/, '$1index.html');
  const page = (path) => (onDisk ? withFile(path) : path);

  if (onDisk) {
    addEventListener('click', (e) => {
      const a = e.target.closest && e.target.closest('a[href]');
      if (a && a.protocol === 'file:' && a.pathname.endsWith('/')) a.setAttribute('href', withFile(a.getAttribute('href')));
    }, true);
  } else if (inPage && location.pathname.endsWith('/index.html')) {
    history.replaceState(history.state, '', location.pathname.replace(/index\.html$/, '') + location.search + location.hash);
  }
  return { page, withFile };
});
