// One project card. The page draws it when a filter changes, and the build puts all of them into index.html, so search
// engines and AI assistants see the products without running a script (tools/lib/project-cards.mjs). No page is needed here.
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const DOM_ICON = { All: 'fa-border-all', Finance: 'fa-chart-line', Healthcare: 'fa-heart-pulse', 'Event Management': 'fa-ticket', Fintech: 'fa-building-columns', 'Web Development': 'fa-code', Education: 'fa-graduation-cap' };
const KIND_ICON = { SaaS: 'fa-cloud', Mobile: 'fa-mobile-screen-button', Web: 'fa-globe' };
// Right-sized WebP copies made by tools/build.mjs. A new image without copies yet falls back to the original.
const pic = (src, sizes) => `<img src="${webImage(src, 960)}" srcset="${webImage(src, 480)} 480w, ${webImage(src, 960)} 960w" sizes="${sizes}" data-src="${src}"${/\.gif$/.test(src) ? ` data-live="${webImage(src, "live")}"` : ""} width="960" height="600" alt="" loading="lazy" decoding="async" onerror="picFail(this)">`;
const projectCard = (p, i) => `
    <button type="button" class="theme-card brand-glow pcard group" style="animation-delay:${i * 70}ms" onclick="openCaseStudy('${p.id}')">
      <div class="cover">${pic(p.cover, "(max-width: 767px) 88vw, 380px")}<span class="kind"><i class="fa-solid ${KIND_ICON[p.kind] || 'fa-cube'}"></i> ${esc(p.kind)}</span></div>
      <h3>${esc(p.name)}</h3>
      <div class="cat">${esc(p.category)}</div>
      <p class="sum">${esc(p.summary)}</p>
      <div class="mini"><span><i class="fa-solid ${DOM_ICON[p.domain] || 'fa-tag'}"></i> ${esc(p.domain)}</span>${p.keywords.slice(0, 2).map(k => `<span>${esc(k)}</span>`).join('')}</div>
      <span class="go">Read case study <i class="fa-solid fa-arrow-right-long"></i></span>
    </button>`;
