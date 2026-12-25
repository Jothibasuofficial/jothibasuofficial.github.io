soon(function initFilters() {
  const domains = ['All', ...new Set(P.map(p => p.domain))];
  const box = document.getElementById('proj-filters');
  box.innerHTML = domains.map(d => `<button type="button" class="chip" data-d="${esc(d)}"><i class="fa-solid ${DOM_ICON[d] || 'fa-tag'}"></i> ${esc(d)}</button>`).join('');
  document.getElementById('proj-q').addEventListener('input', e => { view.q = e.target.value.trim(); renderProjects(); });
  box.addEventListener('click', e => { const b = e.target.closest('.chip'); if (b) { view.domain = b.dataset.d; renderProjects(); } });
  document.getElementById('tech-pill').addEventListener('click', () => { view.tech = null; renderProjects(); });
  renderProjects(true);
});
