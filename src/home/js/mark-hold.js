// Pressing and holding the logo, and the line of text under it. A finger or mouse that wanders off lets go.
// markHold(box, { free(), began(), ended() }) returns say(text, ms): shows the line, for a while or until the next call.
function markHold(box, { free, began, ended }) {
  const note = document.createElement('span'), touch = matchMedia('(pointer: coarse)').matches;
  note.className = 'mark-say'; note.setAttribute('aria-hidden', 'true'); box.append(note);
  let quiet = 0, from = null;
  const say = (text, stay) => { clearTimeout(quiet); if (text) note.textContent = text; note.classList.toggle('on', !!text); if (stay) quiet = setTimeout(() => say(''), stay); };
  const letGo = () => { if (from) { from = null; ended(); } };

  box.addEventListener('pointerdown', e => { if (!free() || e.button) return; from = e; say(''); began(); });
  addEventListener('pointermove', e => { if (from && Math.hypot(e.clientX - from.clientX, e.clientY - from.clientY) > 14) letGo(); }, { passive: true });
  ['pointerup', 'pointercancel', 'blur'].forEach(ev => addEventListener(ev, letGo));
  box.addEventListener('contextmenu', e => { if (touch) e.preventDefault(); });
  box.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && free()) say('Press and hold', 2600); });
  if (touch) setTimeout(() => { if (free() && !from) say('Press and hold', 4000); }, 3500);
  return say;
}
