// FOCUS: as each promise is reached, its ring turns into line. Visitors can also turn the rings themselves (focus-dial.js):
// Shuffle starts a round against the clock. Reaching the next promise ends the round and puts the rings in their place.
soon(function () {
  const el = document.getElementById('fo-dial'), say = document.getElementById('fo-say'), key = document.getElementById('fo-key');
  const items = [...document.querySelectorAll('.fo-item')], heads = items.map(i => i.querySelector('h3, .fo-rule'));
  const LINE = .6, AWAY = [-138, 96, -74, 154], HINT = 'Drag a ring to turn it';
  let step = -1, began = 0, best = Infinity;
  const mode = () => { key.textContent = began ? 'Line up' : 'Shuffle'; };

  const dial = ringDial(el, {
    onMove(level) { say.textContent = began ? `${level} of 4 let the light through` : HINT; },
    onOpen() {
      if (!began) return;
      const time = (performance.now() - began) / 1000, record = time < best && best < Infinity; began = 0; best = Math.min(best, time); mode();
      say.textContent = `All in line in ${time.toFixed(1)} s. ${record ? 'Your best yet.' : 'It ships.'}`;
    },
  });
  function press() {
    if (began) { began = 0; mode(); dial.aim([0, 0, 0, 0]); return; }
    began = performance.now(); mode(); say.textContent = 'Turn every gap to the light'; dial.shuffle();
  }
  key.addEventListener('click', press); el.addEventListener('core', press);

  function sync() {
    const now = heads.filter(h => h.getBoundingClientRect().top < innerHeight * LINE).length;
    if (now === step) return;
    step = now; began = 0; mode();
    dial.aim(AWAY.map((a, i) => (i < step ? 0 : a)));
    items.forEach((it, i) => it.classList.toggle('now', i === step - 1));
  }
  // It reports only when a heading crosses the reading line, so scrolling itself does no work
  const watch = new IntersectionObserver(sync, { rootMargin: `0px 0px -${Math.round((1 - LINE) * 100)}% 0px` });
  heads.forEach(h => watch.observe(h));
});
