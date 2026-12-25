// POINTER EFFECTS: the letters of the two companies and of the footer, orbs in the hero, card glow, magnetic buttons.
// One frame loop that runs only while something is moving, so an idle page does no work.
(function () {
  if (matchMedia('(hover: none)').matches) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const orbs = document.querySelectorAll('.animate-orb, .animate-orb-delayed');
  const mags = [...document.querySelectorAll('.magnetic-wrap')].map(el => ({ el, x: 0, y: 0, tx: 0, ty: 0 }));
  const lerp = (a, b, t) => a + (b - a) * t;
  let mx = 0, my = 0, target = null, live = false, moved = false, raf = 0, hero = true;

  new IntersectionObserver(es => { hero = es[0].isIntersecting; document.body.classList.toggle('hero-away', !hero); }).observe(document.getElementById('hero-bg'));

  const names = document.querySelector('.founded'), foot = document.getElementById('foot-name');
  const words = [liftLetters(names, names.querySelectorAll('b'), { reach: 130, lift: 10, when: () => hero && names.classList.contains('on') }), liftLetters(foot, foot.querySelectorAll('span'), { reach: 230, lift: 26, when: () => !hero })];
  function cardGlow() {
    const card = target && target.closest && target.closest('.theme-card'); if (!card) return;
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mouse-x', `${mx - r.left}px`); card.style.setProperty('--mouse-y', `${my - r.top}px`);
  }
  function aim() {
    mags.map(m => m.el.getBoundingClientRect()).forEach((r, i) => {
      const m = mags[i], dx = mx - (r.left + r.width / 2), dy = my - (r.top + r.height / 2);
      const near = live && r.width && Math.hypot(dx, dy) < Math.max(r.width, r.height) * 0.75 + 24;
      m.tx = near ? dx * 0.16 : 0; m.ty = near ? dy * 0.22 : 0;
    });
  }
  function frame() {
    let busy = false;
    if (moved) {
      moved = false; busy = true;
      words.forEach(near => near(mx, my)); cardGlow(); if (!calm) aim();
      if (hero) { const ox = (mx - innerWidth / 2) / innerWidth * 30, oy = (my - innerHeight / 2) / innerHeight * 30; orbs.forEach((orb, i) => { const d = i ? -1 : 1; orb.style.transform = `translate(${ox * d}px, ${oy * d}px)`; }); }
    }
    if (!calm) {
      mags.forEach(m => {
        if (Math.abs(m.x - m.tx) < .02 && Math.abs(m.y - m.ty) < .02) { if (!m.tx && !m.ty && m.el.style.translate) m.el.style.translate = ''; return; }
        m.x = lerp(m.x, m.tx, 0.16); m.y = lerp(m.y, m.ty, 0.16); busy = true; m.el.style.translate = `${m.x.toFixed(2)}px ${m.y.toFixed(2)}px`;
      });
    }
    raf = busy ? requestAnimationFrame(frame) : 0;
  }
  const wake = () => { if (!raf) raf = requestAnimationFrame(frame); };
  window.addEventListener('mousemove', e => {
    mx = e.clientX; my = e.clientY; target = e.target; moved = true;
    live = true; wake();
  }, { passive: true });
  document.addEventListener('mouseleave', () => { live = false; mags.forEach(m => { m.tx = m.ty = 0; }); wake(); });
})();
