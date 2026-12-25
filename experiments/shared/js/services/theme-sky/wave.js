/**
 * The theme change on a phone or tablet: one ring of light passes over a page that has already changed.
 * It is a small picture that only grows and fades, so the graphics chip moves it alone. A page snapshot
 * and a full-screen canvas (index.js, paint.js) froze phones for a moment, and nothing here can.
 * `at` is where it starts and `far` how far it must travel.
 */
JB.module('themeSkyWave', () => {
  const SIZE = 240, LENGTH = 720; // px of the picture (see .theme-wave), ms

  return function wave(at, far, dark) {
    const el = document.createElement('div');
    el.className = 'theme-wave' + (dark ? ' night' : ''); el.setAttribute('aria-hidden', 'true');
    el.style.left = at.x - SIZE / 2 + 'px'; el.style.top = at.y - SIZE / 2 + 'px';
    document.body.appendChild(el);
    const grow = el.animate([{ transform: 'scale(.1)', opacity: 1 }, { opacity: .9, offset: .55 }, { transform: `scale(${(far * 2.2 / SIZE).toFixed(2)})`, opacity: 0 }], { duration: LENGTH, easing: 'cubic-bezier(.3,.1,.3,1)', fill: 'both' });
    return { over: grow.finished.catch(() => {}).then(() => el.remove()), end: () => grow.cancel() };
  };
});
