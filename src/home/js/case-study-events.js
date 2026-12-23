    scroller.addEventListener('scroll', updateProgress, { passive: true });

    // In-modal find: filters both sections and marks the matches
    content.addEventListener('input', e => { if (e.target.id === 'cs-q') CaseSections.find(e.target.value.trim()); });

    // Delegated clicks
    modal.addEventListener('click', e => {
      const t = e.target;
      if (t.closest('#cs-close')) return closeCaseStudy();
      if (t.closest('#cs-prev')) return step(-1);
      if (t.closest('#cs-next')) return step(1);
      if (t.closest('#cs-share')) { const url = location.origin + location.pathname + '#project/' + curId; (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(() => toast('Link copied'), () => toast(url)); return; }
      const go = t.closest('[data-go]'); if (go) { document.getElementById(go.dataset.go).scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
      const op = t.closest('[data-open]'); if (op) return openCaseStudy(op.dataset.open);
      const tc = t.closest('[data-tech]'); if (tc) { view.tech = tc.dataset.tech; view.domain = 'All'; closeCaseStudy(); renderProjects(); document.getElementById('projects').scrollIntoView({ behavior: 'smooth' }); toast(`Showing projects using ${view.tech}`); return; }
      const kw = t.closest('[data-kw]'); if (kw) { view.q = kw.dataset.kw; view.domain = 'All'; view.tech = null; document.getElementById('proj-q').value = view.q; closeCaseStudy(); renderProjects(); document.getElementById('projects').scrollIntoView({ behavior: 'smooth' }); toast(`Searching “${view.q}”`); return; }
      const lb = t.closest('[data-lb]'); if (lb) return openLightbox(+lb.dataset.lb);
    });

    // Lightbox
    const lbEl = document.getElementById('cs-lightbox'), lbImg = document.getElementById('lb-img');
    function showLb() { lbImg.dataset.src = lbImgs[lbIdx]; lbImg.onerror = () => picFail(lbImg); lbImg.src = webImage(lbImgs[lbIdx], 2000); document.getElementById('lb-cap').textContent = `${byId(curId).name} · ${lbIdx + 1} / ${lbImgs.length}`; }
    function openLightbox(i) { lbIdx = i; showLb(); lbEl.hidden = false; lbEl.querySelector('.lb-x').focus(); }
    function closeLightbox() { lbEl.hidden = true; }
    lbEl.addEventListener('click', e => { if (e.target.closest('.lb-x') || e.target === lbEl) closeLightbox(); else if (e.target.closest('.lb-p')) { lbIdx = (lbIdx - 1 + lbImgs.length) % lbImgs.length; showLb(); } else if (e.target.closest('.lb-n')) { lbIdx = (lbIdx + 1) % lbImgs.length; showLb(); } });

    // Keyboard: Esc, arrows, focus trap
    document.addEventListener('keydown', e => {
      if (!modal.classList.contains('active')) return;
      const typing = /INPUT|TEXTAREA/.test(document.activeElement.tagName);
      if (!lbEl.hidden) {
        if (e.key === 'Escape') { e.stopPropagation(); closeLightbox(); } else if (e.key === 'ArrowLeft') { lbIdx = (lbIdx - 1 + lbImgs.length) % lbImgs.length; showLb(); } else if (e.key === 'ArrowRight') { lbIdx = (lbIdx + 1) % lbImgs.length; showLb(); }
        return;
      }
      if (e.key === 'Escape') { if (typing && document.activeElement.value) { document.activeElement.value = ''; document.activeElement.dispatchEvent(new Event('input', { bubbles: true })); } else closeCaseStudy(); }
      else if (!typing && e.key === 'ArrowLeft') step(-1);
      else if (!typing && e.key === 'ArrowRight') step(1);
      else if (!typing && e.key === '/') { e.preventDefault(); const q = document.getElementById('cs-q'); if (q) { document.getElementById('cs-caps').scrollIntoView({ behavior: 'smooth' }); q.focus({ preventScroll: true }); } }
      else if (e.key === 'Tab') {
        const f = [...modal.querySelectorAll('a[href],button:not(:disabled),input')].filter(x => x.offsetParent !== null);
        if (!f.length) return; const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });

    // Deep links + browser back/forward
    function syncFromHash(fromHistory) { const m = location.hash.match(/^#project\/([\w-]+)/); if (m && byId(m[1])) openCaseStudy(m[1], true); else { wanted = null; if (modal.classList.contains('active')) closeCaseStudy(true); } }
    window.addEventListener('popstate', () => syncFromHash(true));
    if (location.hash) syncFromHash(true);
