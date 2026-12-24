// LAYOUTS: visitors choose cards or a list for the projects and for the articles. Each section remembers its own choice.
// A <div class="layout-switch" data-for="id"> becomes the switch for the element with that id. The looks are in css/layouts.css.
const LAYOUTS = { cards: ['Cards', 'fa-table-cells-large'], list: ['List', 'fa-list'] };
const LIST_SIZES = '(max-width: 767px) 96px, 220px'; // how wide the pictures of a list are shown; cards keep their own

/** Call after the layout or the items change: fetches pictures of the right size. */
function relayout(root) {
  root.querySelectorAll('img[srcset]').forEach(img => { img.dataset.sizes = img.dataset.sizes || img.sizes; img.sizes = root.dataset.layout === 'list' ? LIST_SIZES : img.dataset.sizes; });
}

function initLayouts(box) {
  const root = document.getElementById(box.dataset.for), key = 'jb-layout-' + box.dataset.for;
  box.setAttribute('role', 'group'); box.setAttribute('aria-label', box.dataset.label);
  box.innerHTML = Object.entries(LAYOUTS).map(([id, [name, icon]]) => `<button type="button" data-id="${id}" aria-label="${name}" title="${name} view"><i class="fa-solid ${icon}"></i></button>`).join('');

  function show(id) {
    root.classList.add('relayout'); // no half-way transitions while everything moves
    root.dataset.layout = id;
    box.querySelectorAll('[data-id]').forEach(b => { const on = b.dataset.id === id; b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); });
    relayout(root);
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('relayout')));
  }
  box.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.dataset.id === root.dataset.layout) return;
    show(b.dataset.id);
    try { localStorage.setItem(key, b.dataset.id); } catch (e) {}
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) root.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2, .8, .2, 1)' });
  });

  let saved = null;
  try { saved = localStorage.getItem(key); } catch (e) {}
  show(LAYOUTS[saved] ? saved : 'cards');
}
document.querySelectorAll('.layout-switch').forEach(initLayouts);
