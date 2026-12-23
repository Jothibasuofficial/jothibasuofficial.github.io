    (function initFilters() {
      const domains = ['All', ...new Set(P.map(p => p.domain))];
      const box = document.getElementById('proj-filters');
      box.innerHTML = domains.map(d => `<button type="button" class="chip" data-d="${esc(d)}"><i class="fa-solid ${DOM_ICON[d] || 'fa-tag'}"></i> ${esc(d)}</button>`).join('');
      document.getElementById('proj-q').addEventListener('input', e => { view.q = e.target.value.trim(); renderProjects(); });
      box.addEventListener('click', e => { const b = e.target.closest('.chip'); if (b) { view.domain = b.dataset.d; renderProjects(); } });
      document.getElementById('tech-pill').addEventListener('click', () => { view.tech = null; renderProjects(); });
      renderProjects();
    })();

    // Structured data for search engines (built from the catalogue)
    (function () {
      const ld = { '@context': 'https://schema.org', '@type': 'ItemList', name: 'Production ecosystems by Jothibasu', itemListElement: P.map((p, i) => ({ '@type': 'ListItem', position: i + 1, item: { '@type': p.mobile ? 'MobileApplication' : 'SoftwareApplication', name: p.name, description: p.summary, applicationCategory: p.domain, operatingSystem: p.platform, keywords: p.keywords.join(', '), url: location.origin + location.pathname + '#project/' + p.id } })) };
      const el = document.createElement('script'); el.type = 'application/ld+json'; el.textContent = JSON.stringify(ld); document.head.appendChild(el);
    })();
