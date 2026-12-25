/**
 * Changing the theme is a sunset or a sunrise: the new theme spreads over the page from the button.
 * Used by the home page, the Labs and the macOS view.
 *
 *   JB.themeSky.run(change, { dark: true, from: button })   change() must switch the theme when called
 *
 * With reduced motion, in a hidden tab or outside a browser, change() simply runs. A browser without
 * View Transitions changes the colours at once and still gets the light passing over the page. A phone or
 * tablet also changes at once and gets a much lighter ring of light (wave.js), so a tap never has to wait.
 */
JB.module('themeSky', (JB) => {
  const paint = JB.require('themeSkyPaint'), wave = JB.require('themeSkyWave');
  const LENGTH = 1050, EASE = 'cubic-bezier(.55,0,.2,1)';
  const inPage = typeof document !== 'undefined' && typeof document.createElement === 'function' && typeof matchMedia === 'function';
  let tap = null, sky = null, turn = 0;
  if (inPage) addEventListener('pointerdown', (e) => { tap = { x: e.clientX, y: e.clientY, when: Date.now() }; }, { capture: true, passive: true });

  /** The button if it can be seen, else where the visitor just clicked, else the top right corner. */
  function origin(from) {
    const r = from && from.getBoundingClientRect ? from.getBoundingClientRect() : null;
    if (r && r.width && r.bottom > 0 && r.top < innerHeight) return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    return tap && Date.now() - tap.when < 1500 ? tap : { x: innerWidth - 48, y: 40 };
  }

  /** While the light travels the browser gives every click to the page itself: finish at once and pass it on. */
  function handOnClicks(move, over) {
    const root = document.documentElement;
    const onClick = (e) => {
      if (e.target !== root || !e.isTrusted) return;
      move.skipTransition();
      over().then(() => {
        const el = document.elementFromPoint(e.clientX, e.clientY); if (!el) return;
        const field = el.closest('a, button, input, select, textarea, [tabindex]'); if (field) field.focus({ preventScroll: true });
        el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window, clientX: e.clientX, clientY: e.clientY }));
      });
    };
    addEventListener('click', onClick, true);
    return () => removeEventListener('click', onClick, true);
  }

  /** Colour fades of hundreds of elements are switched off (sky-change) while the page takes its new colours. */
  function runOnTouch(change, at, far, dark, mine) {
    const root = document.documentElement;
    root.classList.add('sky-change'); change();
    const ring = wave(at, far, dark); sky = ring;
    ring.over.then(() => { if (mine === turn) root.classList.remove('sky-change'); });
  }

  function run(change, { dark, from } = {}) {
    if (!inPage || document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches) { change(); return; }
    const root = document.documentElement, mine = ++turn, at = origin(from);
    const far = Math.hypot(Math.max(at.x, innerWidth - at.x), Math.max(at.y, innerHeight - at.y)) + 20;
    if (sky) sky.end();
    if (matchMedia('(pointer: coarse)').matches) { runOnTouch(change, at, far, dark, mine); return; }
    const mySky = sky = paint(at, far, dark);
    if (!document.startViewTransition) {
      change(); mySky.show();
      mySky.play((t) => 1 - Math.pow(1 - Math.min(1, t / LENGTH), 3));
      return;
    }
    root.classList.add('sky-change');
    const move = document.startViewTransition(() => { change(); if (mine === turn) mySky.show(); });
    move.ready.then(() => {
      const circle = (r) => `circle(${r}px at ${at.x}px ${at.y}px)`;
      const grow = root.animate({ clipPath: [circle(0), circle(far)] }, { duration: LENGTH, easing: EASE, fill: 'both', pseudoElement: '::view-transition-new(root)' });
      let last = 0; // the canvas follows the very clock of the circle; once that is gone, the trip is over
      mySky.play((t) => { const p = grow.effect.getComputedTiming().progress; return (last = p === null || t > LENGTH * 3 ? 1 : Math.max(last, p)); });
    }).catch(() => mySky.end()); // skipped by the next click
    const over = move.finished.catch(() => {}).then(() => { stop(); if (mine === turn) root.classList.remove('sky-change'); });
    const stop = handOnClicks(move, () => over);
  }

  /** Sun that turns into a crescent moon; the look is in css/components/theme-sky.css. */
  let icons = 0;
  function icon() {
    const id = 'sm-' + (++icons);
    return '<svg class="theme-ico" viewBox="0 0 24 24" aria-hidden="true"><mask id="' + id + '"><path fill="#fff" d="M0 0h24v24H0z"/><circle class="sm-bite" cx="12" cy="12" r="8"/></mask>' +
      '<path class="sm-rays" d="M12 1.500v2.700M12 19.800v2.700M1.500 12h2.700M19.800 12h2.700M4.600 4.600l1.900 1.900M17.500 17.500l1.900 1.900M4.600 19.400l1.900-1.900M17.500 6.500l1.900-1.900"/>' +
      '<g mask="url(#' + id + ')"><circle class="sm-disc" cx="12" cy="12" r="9"/></g><path class="sm-star" d="M18 3q0 3 3 3q-3 0-3 3q0-3-3-3q3 0 3-3z"/><path class="sm-star two" d="M20.500 11q0 2 2 2q-2 0-2 2q0-2-2-2q2 0 2-2z"/></svg>';
  }

  return { run, icon };
});
