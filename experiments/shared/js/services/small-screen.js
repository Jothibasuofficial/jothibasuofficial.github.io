/**
 * Phones: a friendly note on pages that show a lot at once, and help to keep the result in view.
 *
 *   JB.smallScreen.notice('OSI Model Explorer')   "better on a bigger screen", once; the visitor can always go on
 *   JB.smallScreen.show(element)                  after a tap, scroll to what it changed (does nothing on a wide screen)
 *
 * Playgrounds marked `desktop: true` in assets/js/playgrounds get the note from boot.
 */
JB.module('smallScreen', () => {
  const KEY = 'jb-small-screen';
  const inPage = typeof document !== 'undefined' && typeof matchMedia === 'function';
  const matches = (query) => inPage && matchMedia(query).matches;
  const isPhone = () => matches('(max-width: 767px), (max-height: 480px) and (pointer: coarse)');
  const seen = () => { try { return localStorage.getItem(KEY) === 'ok'; } catch (e) { return false; } };
  const remember = () => { try { localStorage.setItem(KEY, 'ok'); } catch (e) { /* private mode: it asks again next time */ } };

  const DRAWING = '<svg viewBox="0 0 200 104" aria-hidden="true"><rect class="l" x="42" y="8" width="116" height="74" rx="8"/><path class="l" d="M26 92h148l-6 6H32z"/>' +
    '<rect class="p a" x="50" y="16" width="44" height="58" rx="4"/><rect class="p b" x="99" y="16" width="51" height="26" rx="4"/><rect class="p c" x="99" y="48" width="51" height="26" rx="4"/></svg>';

  async function sendLink(button) {
    const link = { title: document.title, url: location.href };
    if (navigator.share) { try { await navigator.share(link); } catch (e) { /* the visitor closed the sheet */ } return; }
    try { await navigator.clipboard.writeText(link.url); button.textContent = 'Link copied'; } catch (e) { button.textContent = 'Copy it from the address bar'; }
  }

  function notice(name) {
    if (!isPhone() || seen() || window.top !== window || document.querySelector('.big-note')) return null;
    const box = document.createElement('dialog');
    box.className = 'big-note';
    box.setAttribute('aria-labelledby', 'big-note-title');
    box.innerHTML = DRAWING + '<h2 id="big-note-title">Better on a bigger screen</h2><p></p>' +
      '<button type="button" class="go">Continue on this phone</button><button type="button" class="send">Send the link to my computer</button>';
    box.querySelector('p').textContent = name + ' shows a lot at once. It works here too, but on a computer you see everything side by side.';
    const [go, send] = box.querySelectorAll('button');
    go.addEventListener('click', () => box.close());
    send.addEventListener('click', () => sendLink(send));
    box.addEventListener('click', (e) => { if (e.target === box) box.close(); }); // a tap beside the note
    box.addEventListener('close', () => { remember(); box.remove(); });
    document.body.appendChild(box);
    if (box.showModal) box.showModal(); else box.remove();
    return box;
  }

  function show(el) {
    if (!el || !matches('(max-width: 900px)')) return;
    const top = el.getBoundingClientRect().top + scrollY - 76; // clear of the header that stays on top
    scrollTo({ top, behavior: matches('(prefers-reduced-motion: reduce)') ? 'auto' : 'smooth' });
  }

  return { notice, show, isPhone, KEY };
});
