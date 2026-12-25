// THE LOGO TAKES OFF: held long enough, neighbouring tiles fold into one small butterfly each. They fly to a few places in
// the hero and wait there. Touch a swarm and it flies home and becomes its part of the logo again. Started by mark.js.
// markFlight(box, letters, ink, say, done): `ink()` gives the two colours, `say(text)` the line under the logo.
function markFlight(box, letters, ink, say, done) {
  const hero = document.getElementById('hero'), sky = document.createElement('canvas'), c = sky.getContext('2d');
  const small = innerWidth < 1024, CELL = small ? 46 : 36, SPAN = small ? 11 : 14, TOUCH = small ? 70 : 88, WAIT = 30;
  const PLACES = small ? [[.86, .03], [.86, .36], [.2, .82], [.55, .99]] : [[.6, .02], [.93, .24], [.88, .6], [.56, 1], [.13, .8]];
  const rand = (a, b) => a + Math.random() * (b - a), ease = (v, to, speed, dt) => v + (to - v) * (1 - Math.exp(-speed * dt));
  sky.className = 'mark-sky'; sky.setAttribute('aria-hidden', 'true'); hero.append(sky);

  const UP = 90, width = document.documentElement.clientWidth, H = hero.getBoundingClientRect(), y0 = H.top - UP, // the sky begins a little above the hero
     B = box.getBoundingClientRect(), sharp = Math.min(devicePixelRatio || 1, small ? 1.25 : 1.5);
  const s = B.width / 835, ox = B.left, oy = B.top - y0, high = H.height + UP + 40;
  sky.style.left = -H.left + 'px'; sky.style.top = -UP + 'px'; sky.style.width = width + 'px'; sky.style.height = high + 'px'; sky.width = width * sharp; sky.height = high * sharp;

  // The places lie in the part of the hero that is on screen now, clear of the fixed header
  const top = Math.max(0, (small ? 150 : 84) - y0) + (small ? 62 : 84), foot = Math.min(high, innerHeight - y0) - (small ? 60 : 78);
  const swarms = PLACES.map(([x, y], i) => ({ i, x: Math.max(58, Math.min(width - 58, x * width)), y: top + Math.max(0, foot - top) * y, turn: rand(0, 6), home: false, went: 0, all: [] }));

  const tiles = letters.flatMap((list, k) => {
    const cells = new Map();
    list.forEach(p => {
      Object.assign(p, { hx: ox + p.x * s, hy: oy + p.y * s, fx: ox + p.px * s, fy: oy + p.py * s, ux: p.vx * s, uy: p.vy * s, m: 0, size: 1, ink: k, lead: null, down: false });
      const id = Math.floor(p.x / CELL) + '.' + Math.floor(p.y / CELL); if (cells.has(id)) p.lead = cells.get(id); else cells.set(id, p);
    });
    return list;
  });
  const flies = tiles.filter(p => !p.lead).sort((a, b) => a.ink - b.ink || a.y - b.y), rest = tiles.filter(p => p.lead);
  flies.forEach((p, n) => {
    const swarm = swarms[Math.floor(n / flies.length * swarms.length)], a = rand(0, 6.28), r = Math.sqrt(Math.random()) * (small ? 50 : 72);
    Object.assign(p, { swarm, ax: Math.cos(a) * r, ay: Math.sin(a) * r * .8, late: rand(0, .8), beat: rand(0, 6), pace: rand(9, 15), big: rand(.7, 1.2), curl: rand(-1, 1), dir: rand(-1, 1) }); swarm.all.push(p);
  });

  let raf = 0, last = performance.now(), age = 0, over = false;
  function step(dt) {
    let busy = false;
    for (const p of flies) {
      const w = p.swarm, going = w.home && w.went > p.late * .7;
      if (!w.home && age < p.late) { p.fx += rand(-.5, .5); p.fy += rand(-.5, .5); busy = true; continue; }
      const breeze = Math.sin(age * 1.3 + p.beat) * 9;
      const gx = going ? p.hx : w.x + Math.cos(age * .5 + w.turn) * 10 + p.ax * Math.cos(age * .35 * p.curl) - p.ay * Math.sin(age * .35 * p.curl) + breeze;
      const gy = going ? p.hy : w.y + Math.sin(age * .7 + w.turn) * 9 + p.ay * Math.cos(age * .35 * p.curl) + p.ax * Math.sin(age * .35 * p.curl) + breeze * .6;
      const dx = gx - p.fx, dy = gy - p.fy, d = Math.hypot(dx, dy) + 1e-6, near = Math.min(1, d / 160), pull = going ? 15 : 5.5, drag = going ? 7 : 4;
      const side = p.curl * near * 420; // a bow in the way there, and a flutter that dies down on landing
      p.ux += (dx * pull - p.ux * drag - dy / d * side + Math.sin(age * 5 + p.beat * 3) * 260 * near) * dt; p.uy += (dy * pull - p.uy * drag + dx / d * side + Math.cos(age * 6 + p.beat) * 260 * near) * dt;
      p.fx += p.ux * dt; p.fy += p.uy * dt;
      const fast = Math.hypot(p.ux, p.uy); if (fast > 30) { const want = Math.atan2(p.uy, p.ux) + Math.PI / 2; p.dir += Math.atan2(Math.sin(want - p.dir), Math.cos(want - p.dir)) * Math.min(1, dt * 7); }
      p.beat += dt * (p.pace + Math.min(10, fast / 30)) * .9;
      if (going && d < 26) p.down = true;
      p.m = ease(p.m, p.down ? 0 : 1, p.down ? 9 : 5, dt); if (p.down && p.m < .01) p.m = 0;
      if (!going || p.m > 0 || d > .4) busy = true; else { p.fx = p.hx; p.fy = p.hy; p.ux = p.uy = 0; }
    }
    for (const p of rest) { // the other tiles slip into their butterfly and come out again when it lands
      const l = p.lead;
      if (l.down) { p.size = ease(p.size, 1, 7, dt); p.fx = ease(p.fx, p.hx, 9, dt); p.fy = ease(p.fy, p.hy, 9, dt); if (1 - p.size > .01 || Math.abs(p.fx - p.hx) + Math.abs(p.fy - p.hy) > .4) busy = true; }
      else if (l.m > .02) { p.size = ease(p.size, 0, 6, dt); p.fx = ease(p.fx, l.fx, 10, dt); p.fy = ease(p.fy, l.fy, 10, dt); busy = true; }
    }
    swarms.forEach(w => { if (w.home) w.went += dt; });
    return busy;
  }

  function draw() {
    c.setTransform(sharp, 0, 0, sharp, 0, 0); c.clearRect(0, 0, width, high);
    ink().forEach((colour, k) => {
      const paint = (alpha, add) => { c.globalAlpha = alpha; c.beginPath(); for (const p of letters[k]) add(p); c.fill(); };
      c.fillStyle = colour;
      paint(1, p => { const f = p.lead ? p.size : 1 - p.m; if (f > .02) tilePath(c, p.fx, p.fy, p.a, p.w * s * f, p.h * s * f); });
      paint(.6, p => { if (!p.lead && p.m > .02) wingPath(c, p, SPAN, true); }); paint(.95, p => { if (!p.lead && p.m > .02) wingPath(c, p, SPAN, false); });
    });
    c.globalAlpha = 1;
  }

  const left = () => swarms.filter(w => !w.home).length;
  const tell = () => say(left() ? `${small ? 'Tap' : 'Catch'} the butterflies: ${swarms.length - left()} of ${swarms.length} home` : 'All home');
  function call(w) { if (!w || w.home) return; w.home = true; tell(); if (navigator.vibrate) navigator.vibrate(10); }
  const under = e => { if (over || age < 1.3) return null; const r = sky.getBoundingClientRect(); return swarms.find(w => !w.home && Math.hypot(e.clientX - r.left - w.x, e.clientY - r.top - w.y) < TOUCH); };
  const pass = e => call(under(e));
  // A tap meant for a swarm must not also press what lies below it
  let caught = 0;
  const press = e => { const w = under(e); if (w) { call(w); caught = e.timeStamp; } };
  const click = e => { if (caught && e.timeStamp - caught < 700) { e.preventDefault(); e.stopPropagation(); } caught = 0; };
  const resized = () => { if (document.documentElement.clientWidth !== width) end(); };
  const gaze = new IntersectionObserver(es => { if (!es[es.length - 1].isIntersecting) end(); });

  function end() {
    if (over) return; over = true; cancelAnimationFrame(raf); gaze.disconnect(); sky.remove();
    removeEventListener('pointermove', pass); removeEventListener('pointerdown', press, true); removeEventListener('click', click, true); removeEventListener('resize', resized);
    done();
  }
  function frame(now) {
    const dt = Math.min(.034, (now - last) / 1000); last = now; age += dt;
    if (age > WAIT && Math.floor((age - WAIT) / .8) > swarms.length - left() - 1) call(swarms.find(w => !w.home)); // nobody came: they find the way alone
    const busy = step(dt); draw();
    if (!left() && !busy) { end(); return; }
    raf = requestAnimationFrame(frame);
  }
  addEventListener('pointermove', pass, { passive: true }); addEventListener('pointerdown', press, true); addEventListener('click', click, true); addEventListener('resize', resized); gaze.observe(hero);
  tell(); draw(); raf = requestAnimationFrame(frame);
  return { swarms, get flying() { return !over; } }; // for tests
}
