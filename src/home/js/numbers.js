// THE NUMBERS: pressing one swaps the set below it (html/numbers.html, css/numbers.css). The blocks do not
// just appear: each new one grows out of the old ones that stood in its place, so eleven years become two companies.
(function () {
  const box = document.getElementById('nums'), keys = [...box.querySelectorAll('.nums-line button')], sets = [...box.querySelectorAll('.nums-set')];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let now = 0, tour = 0;

  // The page lists the years up to the last edit. Later ones are added here, "Today" moves to the newest,
  // and "10+" grows in steps of five (15+ from 2031), so the hero is right in any year without an edit.
  const years = sets[0], yearOf = li => +li.querySelector('b').textContent, thisYear = new Date().getFullYear();
  const today = years.lastElementChild.querySelector('span'), first = yearOf(years.firstElementChild);
  for (let y = yearOf(years.lastElementChild) + 1; y <= thisYear; y++) years.insertAdjacentHTML('beforeend', `<li><b>${y}</b></li>`);
  years.lastElementChild.append(today);
  keys[0].textContent = Math.max(10, Math.floor((thisYear - first) / 5) * 5) + '+';

  sets.forEach(s => [...s.children].forEach((li, i, all) => li.style.setProperty('--p', (i / (all.length - 1)).toFixed(3))));

  /** Where block n of `count` starts from: its share of one old block, or all the old blocks it replaces. */
  function origin(old, n, count) {
    const first = Math.floor(n * old.length / count), r = old[first];
    if (count >= old.length) {
      const mates = [...Array(count).keys()].filter(k => Math.floor(k * old.length / count) === first), w = r.width / mates.length;
      return { left: r.left + w * mates.indexOf(n), top: r.top, width: w, height: r.height };
    }
    const group = old.slice(first, Math.max(first + 1, Math.floor((n + 1) * old.length / count)));
    const left = Math.min(...group.map(g => g.left)), top = Math.min(...group.map(g => g.top));
    return { left, top, width: Math.max(...group.map(g => g.right)) - left, height: Math.max(...group.map(g => g.bottom)) - top };
  }

  function show(i) {
    if (i === now) return;
    const old = [...sets[now].children].map(li => li.getBoundingClientRect());
    keys.forEach((k, n) => k.setAttribute('aria-pressed', n === i));
    sets.forEach((s, n) => s.classList.toggle('on', n === i));
    now = i;
    if (calm || !document.body.animate) return;
    const blocks = [...sets[i].children], spots = blocks.map(li => li.getBoundingClientRect()); // read everything, then move
    blocks.forEach((li, n) => {
      const a = origin(old, n, blocks.length), b = spots[n];
      li.animate([{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.width / b.width}, ${a.height / b.height})` }, { transform: 'none' }],
        { duration: 620, delay: n * 12, easing: 'cubic-bezier(.3, 1.15, .4, 1)', fill: 'backwards' });
    });
  }

  // The hero plays by itself, number by number, round and round. A press or a tap gives the visitor time to look,
  // then it goes on. It waits while they point at the blocks, use the keyboard here, or cannot see the hero.
  const BEAT = 3800, REST = 12000, stage = document.getElementById('nums-stage'), mouse = matchMedia('(hover: hover)');
  let seen = false;
  const busy = () => document.hidden || document.querySelector('#case-study-modal.active') || box.querySelector(':focus-visible') || (mouse.matches && stage.matches(':hover'));
  const plan = wait => { clearTimeout(tour); if (seen && !calm) tour = setTimeout(() => { if (!busy()) show((now + 1) % sets.length); plan(BEAT); }, wait); };
  keys.forEach((k, i) => k.addEventListener('click', () => { show(i); plan(REST); }));
  box.addEventListener('pointerdown', () => plan(REST));
  new IntersectionObserver(es => { seen = es[es.length - 1].isIntersecting; plan(BEAT); }, { threshold: .35 }).observe(stage);
})();
