// ENDORSEMENTS: point at a name, press it, use the arrow keys, or swipe the words (html/testimonials.html, css/voices.css).
soon(function () {
  const box = document.getElementById('voices'), names = [...box.querySelectorAll('.voices-who button')], says = [...box.querySelectorAll('.voices-say figure')];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let now = 0, wait = 0, from = null;

  function show(i) {
    i = (i + says.length) % says.length; if (i === now) return; now = i;
    names.forEach((b, n) => b.setAttribute('aria-pressed', n === i));
    says.forEach((s, n) => s.classList.toggle('on', n === i));
    if (!calm) says[i].querySelector('blockquote').animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2, .8, .2, 1)' });
  }
  names.forEach((b, i) => {
    b.addEventListener('click', () => show(i));
    b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { clearTimeout(wait); wait = setTimeout(() => show(i), 90); } });
    b.addEventListener('pointerleave', () => clearTimeout(wait));
    b.addEventListener('keydown', e => {
      const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!step) return;
      e.preventDefault(); show(now + step); names[now].focus();
    });
  });
  const words = box.querySelector('.voices-say');
  words.addEventListener('pointerdown', e => { from = e.pointerType === 'mouse' ? null : e; });
  words.addEventListener('pointerup', e => { if (from && Math.abs(e.clientX - from.clientX) > 45) show(now + (e.clientX < from.clientX ? 1 : -1)); from = null; });
  words.addEventListener('pointercancel', () => { from = null; });
});
