// THE LOGO, ALIVE: its own tiles fly in and build the J and the o. The loose ones at the two tips keep drifting, all of
// them move away from a pointer, a tap bursts them apart, and holding
// it turns them into butterflies (mark-flight.js). 
(function () {
  const box = document.getElementById('mark'), canvas = box.querySelector('canvas'), c = canvas.getContext('2d');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, W = 835, H = 685, PAD = .3;
  const n = (s, i, len) => parseInt(s.substr(i, len), 36);
  const read = (s, side) => Array.from({ length: s.length / 7 }, (_, k) => {
    const i = k * 7, x = n(s, i, 2) / 1.5, y = n(s, i + 2, 2) / 1.5, a = (n(s, i + 6, 1) - 18) * 3 * Math.PI / 180;
    const loose = Math.max(0, Math.min(1, side < 0 ? (300 - y) / 260 : (360 - y) / 300 * Math.max(0, (x - 560) / 240))); // how near the tip
    return { x, y, a, w: n(s, i + 4, 1) / 4, h: n(s, i + 5, 1) / 4, loose, px: x, py: y, vx: 0, vy: 0, spin: 0, wait: 0, grow: 1, side };
  });
  const letters = [read(MARK_TILES.j, -1), read(MARK_TILES.o, 1)], tiles = letters.flat();
  const HOLD = 1500, still = document.createElement('canvas'), touch = matchMedia('(pointer: coarse)').matches;
  let ink = [], scale = 1, rest = false, skip = 0, raf = 0, last = 0, seen = false, hand = null, held = 0, flight = null, flew = false, drift = 1;

  const colours = () => { const s = getComputedStyle(document.documentElement); ink = ['--accent-blue', '--accent-pink'].map(v => s.getPropertyValue(v)); rest = false; if (flight) ghost(); else draw(0); wake(); };
  function size() {
    const r = canvas.getBoundingClientRect(), sharp = Math.min(devicePixelRatio || 1, touch ? 1.5 : 2);
    canvas.width = r.width * sharp; canvas.height = r.height * sharp; scale = canvas.width / (W * (1 + PAD * 2)); rest = false; if (!flight) draw(0);
  }
  /** Draws the tiles `pick` accepts. Once all are at rest only the drifting tips are drawn anew, over a picture of the others. */
  function draw(t, pick, to = c) {
    if (!ink.length) return;
    const c = to; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, canvas.width, canvas.height);
    if (rest && to !== still.getContext('2d')) c.drawImage(still, 0, 0);
    const ox = W * PAD * scale, oy = H * PAD * scale;
    letters.forEach((list, k) => {
      c.fillStyle = ink[k];
      for (const p of list) {
        if (pick && !pick(p)) continue;
        const sway = calm ? 0 : p.loose * p.loose * drift, x = p.px + Math.sin(t * 1.1 + p.y * .02 + p.x * .012) * 15 * sway * p.side, y = p.py + Math.cos(t * .9 + p.x * .02) * 11 * sway;
        const a = p.a + p.spin, w = p.w * p.grow, h = p.h * p.grow; // plain rectangles: far cheaper than one path of a thousand corners
        if (!a) { c.setTransform(scale, 0, 0, scale, ox, oy); c.fillRect(x - w, y - h, w * 2, h * 2); continue; }
        const cos = Math.cos(a) * scale, sin = Math.sin(a) * scale;
        c.setTransform(cos, sin, -sin, cos, ox + x * scale, oy + y * scale); c.fillRect(-w, -h, w * 2, h * 2);
      }
    });
  }
  const drifts = p => p.loose > .12;
  function frame(now) {
    if (flight || !ink.length) { raf = 0; return; }
    raf = seen ? requestAnimationFrame(frame) : 0;
    drift = Math.min(1, drift + (now - last) / 2500); // after a landing the tips start to sway again little by little
    if (rest && !hand && !held) { if (++skip % 2) draw(now / 1000, drifts); last = now; return; } // the slow drift needs only every other frame
    rest = false;
    const dt = Math.min(.033, (now - last) / 1000); last = now;
    const charge = held ? Math.min(1, (now - held) / HOLD) : 0; // the longer it is held, the more it trembles
    if (charge === 1) { takeOff(); return; }
    let moving = !!hand || !!held;
    for (const p of tiles) {
      if (p.wait > 0) { p.wait -= dt; moving = true; continue; }
      p.grow = Math.min(1, p.grow + dt * 3.5);
      if (held) { p.vx += (Math.random() - .5) * 9000 * charge * dt * (1 + charge); p.vy += (Math.random() - .5) * 9000 * charge * dt * (1 + charge); }
      else if (hand) { // the pointer pushes the tiles around it
        const dx = p.px - hand.x, dy = p.py - hand.y, d = Math.hypot(dx, dy) || 1;
        if (d < 120) { const push = (1 - d / 120) * 5200 * dt / d; p.vx += dx * push; p.vy += dy * push; }
      }
      p.vx += ((p.x - p.px) * 42 - p.vx * 7.5) * dt; p.vy += ((p.y - p.py) * 42 - p.vy * 7.5) * dt;
      p.px += p.vx * dt; p.py += p.vy * dt; p.spin *= Math.exp(-3.2 * dt);
      if (Math.abs(p.vx) + Math.abs(p.vy) > 1.5 || Math.abs(p.x - p.px) + Math.abs(p.y - p.py) > .4 || Math.abs(p.spin) > .01) moving = true;
    }
    if (!moving) {
      tiles.forEach(p => { p.px = p.x; p.py = p.y; p.vx = p.vy = p.spin = 0; });
      still.width = canvas.width; still.height = canvas.height; draw(0, p => !drifts(p), still.getContext('2d')); rest = true;
    }
    draw(now / 1000, rest ? drifts : null);
  }
  function wake() { if (!raf && seen && !calm) { last = performance.now(); raf = requestAnimationFrame(frame); } }

  const say = calm ? () => {} : markHold(box, { free: () => !flight, began: () => { flew = false; held = performance.now(); hand = null; rest = false; wake(); }, ended: () => { held = 0; } });
  function takeOff() {
    held = 0; flew = true; hand = null; if (navigator.vibrate) navigator.vibrate(25);
    flight = markFlight(box, letters, () => ink, say, () => {
      flight = null; tiles.forEach(p => { p.px = p.x; p.py = p.y; p.vx = (p.x - 420) * .5; p.vy = (p.y - 340) * .5; p.spin = 0; p.wait = 0; p.grow = 1; }); // a small breath as it closes
      drift = 0; rest = false; say('All home', 1800); draw(performance.now() / 1000); wake();
    });
    tiles.forEach(p => { p.px = p.x; p.py = p.y; p.spin = 0; p.grow = 1; }); ghost();
  }
  /** What stays behind while the tiles are away: a faint picture of the logo. */
  function ghost() { drift = 0; c.globalAlpha = .13; draw(0); c.globalAlpha = 1; }

  // Arriving: each letter blows in from its own tip and fills from the foot up
  if (!calm) tiles.forEach(p => { p.grow = 0; p.px = p.x + p.side * (60 + Math.random() * 150); p.py = p.y - 40 - Math.random() * 150; p.spin = (Math.random() - .5) * 6; p.wait = .1 + (1 - p.y / H) * .7 + Math.random() * .25; });

  const at = e => { const r = box.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; };
  addEventListener('pointermove', e => { if (seen && !held && !flight) { const h = at(e); hand = h.x > -120 && h.x < W + 120 && h.y > -120 && h.y < H + 120 ? h : null; } }, { passive: true });
  ['pointerup', 'pointercancel'].forEach(ev => addEventListener(ev, e => { if (e.pointerType !== 'mouse') hand = null; }, { passive: true }));
  document.addEventListener('mouseleave', () => { hand = null; });
  box.addEventListener('click', e => {
    if (calm || flight || flew) return; const h = at(e);
    tiles.forEach(p => { const dx = p.px - h.x, dy = p.py - h.y, d = Math.hypot(dx, dy) || 1, kick = (1200 + Math.random() * 2400) * Math.exp(-d / 520); p.vx += dx / d * kick; p.vy += dy / d * kick; p.spin += (Math.random() - .5) * 7; });
    rest = false; wake();
  });
  new IntersectionObserver(es => { seen = es[es.length - 1].isIntersecting; wake(); }).observe(box);
  new MutationObserver(colours).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  new ResizeObserver(size).observe(box);
  soon(colours); // after the first paint: asking for a colour now would make the browser lay out the page an extra time
})();
