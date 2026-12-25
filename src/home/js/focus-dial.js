// THE DIAL: four rings a visitor can drag, flick or tap. Each has weight: it spins on, slows down, and clicks into
// place when its gap comes close to the light. The light stops at the first ring that is out of line.
// ringDial(el, { onMove(level), onOpen() }) returns { aim(targets), shuffle() }. Look: css/focus-dial.css.
function ringDial(dial, { onMove, onOpen }) {
  const R = [92, 140, 188, 236], REACH = [.345, .53, .715, .9, 1], CATCH = 13, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rings = [...dial.querySelectorAll('.fo-ring')].map(el => ({ el, a: parseFloat(el.style.getPropertyValue('--from')), v: 0, goal: null }));
  let raf = 0, last = 0, held = null, level = -1;
  const near = a => ((a + 180) % 360 + 360) % 360 - 180; // -180 to 180, 0 is in line

  function draw() {
    // A ring that only rushes past does not count, and one that has clicked in may swing a little
    rings.forEach(r => { r.open = Math.abs(near(r.a)) < (r.open ? 9 : 2) && (r.goal === 0 || Math.abs(r.v) < 5 || (held && held.ring === r && r.a === 0)); r.el.style.transform = `rotate(${r.a.toFixed(2)}deg)`; r.el.classList.toggle('on', r.open); });
    const shut = rings.findIndex(r => !r.open), now = shut < 0 ? 4 : shut;
    if (now === level) return;
    if (now > level && level >= 0 && held && navigator.vibrate) navigator.vibrate(12);
    const opened = now === 4 && level >= 0;
    level = now; dial.dataset.step = level; dial.style.setProperty('--reach', REACH[level]);
    onMove(level); if (opened) { onOpen(); if (!calm) burst(); }
  }
  function frame(t) {
    const dt = Math.min(.032, (t - last) / 1000 || .016); last = t;
    let busy = false;
    rings.forEach(r => {
      if (held && held.ring === r) return;
      if (r.goal === null) { // rolling free: friction, and the catch near the gap
        r.v *= Math.exp(-1.7 * dt); r.a += r.v * dt;
        if (Math.abs(near(r.a)) < CATCH && Math.abs(r.v) < 150) r.goal = 0; else if (Math.abs(r.v) < 3) r.v = 0;
      }
      if (r.goal !== null) { // a spring pulls it to its place
        const off = near(r.a - r.goal); r.v += (-off * 95 - r.v * 13) * dt; r.a += r.v * dt;
        if (Math.abs(off) < .15 && Math.abs(r.v) < 2) { r.a = r.goal; r.v = 0; r.goal = null; }
      }
      if (r.v || r.goal !== null) busy = true;
    });
    draw(); raf = busy ? requestAnimationFrame(frame) : 0;
  }
  function wake() {
    if (calm) { rings.forEach(r => { if (r.goal === null && Math.abs(near(r.a)) < CATCH) r.goal = 0; if (r.goal !== null) r.a = r.goal; r.v = 0; r.goal = null; }); draw(); return; }
    if (!raf) { last = 0; raf = requestAnimationFrame(frame); }
  }

  /** Light leaving the dial: a ring of light and sparks. */
  function burst() {
    const add = (cls, frames, opts) => { const el = document.createElement('i'); el.className = cls; dial.append(el); el.animate(frames, { fill: 'both', ...opts }).finished.then(() => el.remove(), () => el.remove()); };
    [0, 130].forEach(delay => add('fo-wave', [{ transform: 'scale(.2)', opacity: .9 }, { transform: 'scale(1.12)', opacity: 0 }], { duration: 900, delay, easing: 'cubic-bezier(.2,.7,.3,1)' }));
    for (let i = 0; i < 26; i++) {
      const a = i / 26 * 360 + Math.random() * 12, far = 48 + Math.random() * 16;
      add('fo-spark' + (i % 3 ? '' : ' pink'), [{ transform: `rotate(${a}deg) translateX(30cqw) scaleX(.3)`, opacity: 0 }, { opacity: 1, offset: .25 }, { transform: `rotate(${a}deg) translateX(${far}cqw) scaleX(1)`, opacity: 0 }], { duration: 700 + Math.random() * 500, easing: 'cubic-bezier(.15,.7,.3,1)' });
    }
  }

  const spot = e => { const b = dial.getBoundingClientRect(), x = e.clientX - b.left - b.width / 2, y = e.clientY - b.top - b.height / 2, r = Math.hypot(x, y) / b.width * 520; return { angle: Math.atan2(y, x) * 180 / Math.PI, core: r < 62, i: r < 62 || r > 268 ? -1 : R.reduce((best, v, i) => (Math.abs(v - r) < Math.abs(R[best] - r) ? i : best), 0) }; };
  const warm = i => rings.forEach((r, n) => r.el.classList.toggle('hot', n === i));
  function shuffle() { rings.forEach((r, i) => { r.goal = (i % 2 ? 1 : -1) * (50 + Math.random() * 110); r.v = (i % 2 ? 1 : -1) * 700; }); wake(); }

  dial.addEventListener('pointerdown', e => {
    const s = spot(e); if (s.core) { dial.dispatchEvent(new Event('core')); return; } if (s.i < 0) return;
    const ring = rings[s.i]; ring.goal = null; ring.v = 0; held = { ring, angle: s.angle, raw: ring.a, t: e.timeStamp, way: 0 };
    dial.setPointerCapture(e.pointerId); warm(s.i); dial.classList.add('held');
  });
  dial.addEventListener('pointermove', e => {
    const s = spot(e); if (!held) { warm(s.i); return; }
    const d = near(s.angle - held.angle), dt = Math.max(4, e.timeStamp - held.t) / 1000, ring = held.ring;
    held.raw += d; held.way += Math.abs(d); held.angle = s.angle; held.t = e.timeStamp;
    ring.v = ring.v * .6 + d / dt * .4;
    ring.a = Math.abs(near(held.raw)) < 4 ? 0 : held.raw; draw(); // it clicks into the gap under the finger
  });
  const letGo = e => {
    if (!held) return; const { ring, way, t } = held; held = null; dial.classList.remove('held'); if (e.pointerType !== 'mouse') warm(-1);
    if (e.timeStamp - t > 90) ring.v = 0;
    if (way < 4 && e.type === 'pointerup') { if (Math.abs(near(ring.a)) < 2) { ring.a = 0; ring.v = 900; } else ring.goal = 0; } // a tap: spin it, or turn it into line
    ring.v = Math.max(-1100, Math.min(1100, ring.v)); wake();
  };
  dial.addEventListener('pointerup', letGo); dial.addEventListener('pointercancel', letGo);
  dial.addEventListener('pointerleave', () => { if (!held) warm(-1); });
  draw();
  return { shuffle, aim(goals) { rings.forEach((r, i) => { if (!held || held.ring !== r) r.goal = goals[i]; }); wake(); } };
}
