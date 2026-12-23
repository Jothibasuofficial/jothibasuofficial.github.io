
    // The drawings and case-study styles load when the projects come near, or when a card is hovered, focused or touched.
    let caseFiles = null;
    function loadCase() {
      const add = (tag, attrs) => new Promise((ok, no) => { const el = Object.assign(document.createElement(tag), attrs); el.onload = ok; el.onerror = () => { el.remove(); no(new Error('Could not load ' + (attrs.src || attrs.href))); }; document.head.appendChild(el); });
      return caseFiles || (caseFiles = Promise.all([add('link', { rel: 'stylesheet', href: 'assets/dist/case-study.css' }), ...['story-art', 'case-study'].map(f => add('script', { src: `assets/dist/${f}.js` }))]).then(() => { caseFiles.ready = true; }, e => { caseFiles = null; throw e; }));
    }
    const warmCase = () => loadCase().catch(() => {});
    (function () {
      const grid = document.getElementById('project-grid');
      ['pointerover', 'focusin', 'touchstart'].forEach(ev => grid.addEventListener(ev, warmCase, { passive: true, once: true }));
      new IntersectionObserver((es, o) => { if (es.some(e => e.isIntersecting)) { o.disconnect(); (window.requestIdleCallback || setTimeout)(warmCase); } }, { rootMargin: '300px' }).observe(grid);
    })();

    let wanted = null;
    function openCaseStudy(id, fromHistory) {
      const i = P.findIndex(p => p.id === id); if (i < 0) return;
      if (!caseFiles || !caseFiles.ready) {
        const card = document.querySelector(`.pcard[onclick*="'${id}'"]`); if (card) card.classList.add('wait');
        wanted = id;
        loadCase().then(() => { if (wanted === id) openCaseStudy(id, fromHistory); }, () => toast('Could not load. Please try again.')).finally(() => { if (card) card.classList.remove('wait'); });
        return;
      }
      wanted = null;
      const p = P[i], wasOpen = modal.classList.contains('active');
      if (!wasOpen) lastFocus = document.activeElement;
      curId = id;
      content.innerHTML = caseHTML(p, i);
      content.classList.remove('swap'); void content.offsetWidth; content.classList.add('swap');
      document.getElementById('cs-pos').textContent = `${String(i + 1).padStart(2, '0')} / ${String(P.length).padStart(2, '0')}`;
      document.getElementById('cs-spy').innerHTML = SECTIONS.map(([sid, l, ic]) => `<button type="button" data-go="${sid}"><i class="fa-solid ${ic}"></i> ${l}</button>`).join('');
      lbImgs = p.images;
      modal.classList.add('active'); modal.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      scroller.scrollTo({ top: 0, behavior: 'auto' });
      document.title = `${p.name} · Case Study | Jothibasu`;
      if (!fromHistory) { const h = '#project/' + id; if (wasOpen) history.replaceState(history.state && { cs: id }, '', h); else history.pushState({ cs: id }, '', h); }
      setupSpy(); goLive(content); CaseSections.mount(scroller); updateProgress();
      if (!wasOpen) setTimeout(() => document.getElementById('cs-close').focus({ preventScroll: true }), 60);
    }
    function closeCaseStudy(fromHistory) {
      wanted = null;
      if (!modal.classList.contains('active')) return;
      modal.classList.remove('active'); modal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = ''; document.title = 'Jothibasu | Co-Founder & CTSO';
      if (spyObs) spyObs.disconnect();
      CaseSections.unmount();
      if (!fromHistory && history.state && history.state.cs) history.back(); else if (!fromHistory) history.replaceState(null, '', location.pathname + location.search);
      curId = null;
      if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    }
    function step(d) { const i = P.findIndex(p => p.id === curId); openCaseStudy(P[(i + d + P.length) % P.length].id); }

    function setupSpy() {
      if (spyObs) spyObs.disconnect();
      const btns = [...document.querySelectorAll('#cs-spy button')];
      spyObs = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) btns.forEach(b => b.classList.toggle('on', b.dataset.go === e.target.id)); }), { root: scroller, rootMargin: '-30% 0px -60% 0px' });
      SECTIONS.forEach(([sid]) => { const el = document.getElementById(sid); if (el) spyObs.observe(el); });
    }
    function updateProgress() {
      const max = scroller.scrollHeight - scroller.clientHeight;
      document.getElementById('cs-progress').style.transform = `scaleX(${max > 0 ? Math.min(1, scroller.scrollTop / max) : 0})`;
    }
