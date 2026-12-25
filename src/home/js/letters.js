// Words whose letters rise and turn pink near the pointer. Screen readers still get the whole word.
// liftLetters(root, words, { reach, lift, when() }) returns near(x, y), to be called when the pointer has moved (hero.js).
function liftLetters(root, words, { reach, lift, when }) {
  words.forEach(b => {
    const text = b.textContent;
    b.innerHTML = `<span class="sr-only">${text}</span><span aria-hidden="true">${text.split(' ').map(w => `<span class="word">${[...w].map(l => `<i>${l}</i>`).join('')}</span>`).join(' ')}</span>`;
  });
  const chars = [...root.querySelectorAll('i')];
  let lit = false;
  return function near(x, y) {
    const on = when(); if (!on && !lit) return;
    const box = root.getBoundingClientRect(); if (!lit && (y < box.top - reach || y > box.bottom + reach)) return;
    const spots = chars.map(c => [box.left + c.offsetLeft + c.offsetWidth / 2, box.top + c.offsetTop + c.offsetHeight / 2]); // read everything first, then write
    lit = false;
    chars.forEach((c, i) => {
      const power = on ? (reach - Math.hypot(x - spots[i][0], y - spots[i][1])) / reach : 0;
      if (power > 0) { lit = true; c.style.color = 'var(--accent-pink)'; c.style.transform = `translateY(${power * -lift}px) scale(${1 + power * .15})`; }
      else if (c.style.transform) { c.style.color = ''; c.style.transform = ''; }
    });
  };
}
