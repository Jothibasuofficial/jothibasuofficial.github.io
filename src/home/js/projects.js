
    // ===== PROJECTS + CASE STUDY (data: assets/js/projects/) =====
    const P = PROJECT_CATALOG;
    const byId = id => P.find(p => p.id === id);
    const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const ICON_LEGACY = { 'React Native': 'react-native', 'Angular': 'angular', 'Node.js': 'nodejs', 'MySQL': 'mysql', 'MongoDB': 'mongodb', 'Redis': 'redis', 'Docker': 'docker', 'Kubernetes': 'kubernets', 'Google Cloud': 'google-cloud', 'AWS': 'aws', 'DigitalOcean': 'digitalocean', 'HTML5': 'html', 'CSS3': 'css', 'Bootstrap': 'bootstrap', 'jQuery': 'jquery', 'JavaScript': 'javascript', 'Java': 'java', 'Photoshop': 'photoshop', 'Illustrator': 'illustrator', 'Sketch': 'sketch', 'After Effects': 'after-effects', 'WebRTC': 'webrtc' };
    const techsOf = p => [].concat(...Object.values(p.stack));
    const usage = t => P.filter(p => techsOf(p).includes(t)).length;
    const view = { domain: 'All', tech: null, q: '' };
    const DOM_ICON = { All: 'fa-border-all', Finance: 'fa-chart-line', Healthcare: 'fa-heart-pulse', 'Event Management': 'fa-ticket', Fintech: 'fa-building-columns', 'Web Development': 'fa-code' };
    const KIND_ICON = { SaaS: 'fa-cloud', Mobile: 'fa-mobile-screen-button', Web: 'fa-globe' };
    const haystack = p => [p.name, p.category, p.summary, p.domain, p.platform, p.keywords.join(' '), techsOf(p).join(' ')].join(' ').toLowerCase();

    // Right-sized WebP copies made by tools/build.mjs. A new image without copies yet falls back to the original.
    const pic = (src, sizes) => `<img src="${webImage(src, 960)}" srcset="${webImage(src, 480)} 480w, ${webImage(src, 960)} 960w" sizes="${sizes}" data-src="${src}"${/\.gif$/.test(src) ? ` data-live="${webImage(src, "live")}"` : ""} alt="" loading="lazy" decoding="async" onerror="picFail(this)">`;
    function picFail(img) { img.onerror = null; img.removeAttribute('srcset'); img.src = img.dataset.src; }

    // GIFs start as a still frame; the animation is fetched once the picture is really on screen.
    const liveObs = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return; const img = e.target; liveObs.unobserve(img);
      const next = new Image(); next.onload = () => { img.removeAttribute('srcset'); img.src = next.src; }; next.src = img.dataset.live;
    }), { threshold: .5 });
    function goLive(root) { if (!matchMedia('(prefers-reduced-motion: reduce)').matches && !(navigator.connection && navigator.connection.saveData)) root.querySelectorAll('img[data-live]').forEach(i => liveObs.observe(i)); }
    goLive(document);

    // --- Project grid ---
    function renderProjects() {
      const list = P.filter(p => (view.domain === 'All' || p.domain === view.domain) && (!view.tech || techsOf(p).includes(view.tech)) && (!view.q || view.q.toLowerCase().split(/\s+/).every(w => haystack(p).includes(w))));
      const grid = document.getElementById('project-grid');
      grid.innerHTML = list.map((p, i) => `
        <button type="button" class="theme-card brand-glow pcard group" style="animation-delay:${i * 70}ms" onclick="openCaseStudy('${p.id}')" aria-label="Open case study: ${esc(p.name)}">
          <div class="cover">${pic(p.cover, "(max-width: 767px) 88vw, 380px")}<span class="kind"><i class="fa-solid ${KIND_ICON[p.kind] || 'fa-cube'}"></i> ${esc(p.kind)}</span></div>
          <h3>${esc(p.name)}</h3>
          <div class="cat">${esc(p.category)}</div>
          <p class="sum">${esc(p.summary)}</p>
          <div class="mini"><span><i class="fa-solid ${DOM_ICON[p.domain] || 'fa-tag'}"></i> ${esc(p.domain)}</span>${p.keywords.slice(0, 2).map(k => `<span>${esc(k)}</span>`).join('')}</div>
          <span class="go">Read case study <i class="fa-solid fa-arrow-right-long"></i></span>
        </button>`).join('');
      document.getElementById('proj-count').textContent = `${list.length} of ${P.length} projects` + (view.tech ? ` using ${view.tech}` : '') + (view.q ? ` matching “${view.q}”` : '');
      const pill = document.getElementById('tech-pill');
      pill.hidden = !view.tech;
      pill.innerHTML = view.tech ? `<i class="fa-solid fa-filter"></i> ${esc(view.tech)} <i class="fa-solid fa-xmark"></i>` : '';
      document.querySelectorAll('#proj-filters .chip').forEach(c => { const on = c.dataset.d === view.domain; c.classList.toggle('active', on); c.setAttribute('aria-pressed', on); });
    }
