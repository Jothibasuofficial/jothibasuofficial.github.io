/**
 * The light that travels with a theme change, on one canvas above the page:
 *   night  a violet and pink edge, stars that light up behind it, a few shooting stars
 *   day    a golden edge, sunbeams and drifting sparks
 * `at` is where it starts, `far` how far it must travel, `progress()` how far it is (0 to 1).
 */
JB.module('themeSkyPaint', () => {
  const EDGE = {
    night: [[0, '110,150,255,0'], [.5, '110,150,255,.16'], [.8, '255,82,189,.4'], [.94, '255,226,247,.95'], [1, '255,82,189,0']],
    day: [[0, '255,190,60,0'], [.5, '255,190,60,.22'], [.8, '255,120,90,.42'], [.94, '255,250,225,.95'], [1, '255,170,40,0']],
  };
  const TINT = { night: ['255,255,255', '190,206,255', '255,176,226'], day: ['255,176,32', '255,122,89', '238,30,158'] };
  const AFTERGLOW = 1500; // ms the last lights need once the edge has passed
  const any = (list) => list[Math.floor(Math.random() * list.length)];
  const between = (a, b) => a + Math.random() * (b - a);

  function glint(c, x, y, r) {
    c.beginPath(); c.moveTo(x, y - r);
    c.quadraticCurveTo(x, y, x + r, y); c.quadraticCurveTo(x, y, x, y + r); c.quadraticCurveTo(x, y, x - r, y); c.quadraticCurveTo(x, y, x, y - r);
    c.fill();
  }

  return function paint(at, far, dark) {
    const w = innerWidth, h = innerHeight, sharp = Math.min(devicePixelRatio || 1, 1.5), kind = dark ? 'night' : 'day';
    const el = document.createElement('canvas'), c = el.getContext('2d');
    el.className = 'theme-sky'; el.width = w * sharp; el.height = h * sharp; el.setAttribute('aria-hidden', 'true');
    const lights = Array.from({ length: Math.round(Math.max(50, Math.min(140, w * h / 9000))) }, () => {
      const x = between(0, w), y = between(0, h);
      return { x, y, far: Math.hypot(x - at.x, y - at.y), size: Math.random() < .16 ? between(9, 15) : between(2.5, 6), life: between(700, 1400), tint: any(TINT[kind]), born: 0 };
    });
    const shots = dark ? [0, 1, 2].map((i) => { const x = (between(.05, .2) + i * .26) * w, y = between(.05, .3) * h; return { x, y, far: Math.hypot(x - at.x, y - at.y) + 20, wait: i * 170, len: between(.16, .26) * w, born: 0 }; }) : [];
    let start = 0, passed = 0, raf = 0, ended = false;

    function edge(p, r) {
      const wide = 90 + r * .22, fill = c.createRadialGradient(at.x, at.y, Math.max(0, r - wide), at.x, at.y, r + 18);
      EDGE[kind].forEach(([stop, ink]) => fill.addColorStop(stop, `rgba(${ink})`));
      c.globalAlpha = Math.min(1, p * 8) * Math.min(1, (1 - p) * 5); c.fillStyle = fill; c.fillRect(0, 0, w, h);
    }
    function beams(t, r) {
      const strength = Math.min(1, t / 260) * Math.max(0, 1 - t / 1700); if (!strength) return;
      const reach = Math.max(1, r * .95), fill = c.createRadialGradient(at.x, at.y, 0, at.x, at.y, reach);
      fill.addColorStop(0, 'rgba(255,196,64,.55)'); fill.addColorStop(.45, 'rgba(255,176,60,.2)'); fill.addColorStop(1, 'rgba(255,176,60,0)');
      c.globalAlpha = strength; c.fillStyle = fill; c.beginPath();
      for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2 + t / 5200, wide = i % 2 ? .07 : .035; c.moveTo(at.x, at.y); c.arc(at.x, at.y, reach, a - wide, a + wide); }
      c.fill();
    }
    function light(s, now, r) {
      if (!s.born) { if (r < s.far) return; s.born = now; }
      const age = (now - s.born) / s.life; if (age >= 1) return;
      const glow = Math.sin(Math.PI * Math.pow(age, .6)); c.globalAlpha = glow; c.fillStyle = `rgb(${s.tint})`;
      if (dark) glint(c, s.x, s.y, s.size * (.4 + glow * .6));
      else { const push = 1 + age * 60 / Math.max(60, s.far); c.beginPath(); c.arc(at.x + (s.x - at.x) * push, at.y + (s.y - at.y) * push, s.size * .42 * glow, 0, 7); c.fill(); }
    }
    function shot(s, now, r) {
      if (!s.born) { if (r < s.far) return; s.born = now + s.wait; }
      const p = (now - s.born) / 520; if (p <= 0 || p >= 1) return;
      const head = 1 - Math.pow(1 - p, 2), x = s.x + s.len * 1.6 * head, y = s.y + s.len * .8 * head, tail = s.len * .6 * Math.sin(Math.PI * p);
      const ink = c.createLinearGradient(x, y, x - tail, y - tail / 2); ink.addColorStop(0, '#fff'); ink.addColorStop(1, 'rgba(160,180,255,0)');
      c.globalAlpha = Math.sin(Math.PI * p); c.strokeStyle = ink; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(x - tail, y - tail / 2); c.stroke();
    }
    function end() { ended = true; cancelAnimationFrame(raf); el.remove(); }

    return {
      end,
      show() { if (!ended) document.body.appendChild(el); }, // a change that was cut short may end before it is shown
      play(progress) {
        const frame = (now) => {
          start = start || now; const t = now - start, p = progress(t), r = p * far;
          if (p >= 1 && !passed) passed = now;
          if (passed && now - passed > AFTERGLOW) return end();
          c.setTransform(sharp, 0, 0, sharp, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, w, h);
          if (!dark) beams(t, r);
          lights.forEach((s) => light(s, now, r)); shots.forEach((s) => shot(s, now, r));
          if (p < 1) edge(p, r);
          raf = requestAnimationFrame(frame);
        };
        raf = requestAnimationFrame(frame);
      },
    };
  };
});
