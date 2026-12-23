
    // --- Case study modal ---
    const modal = document.getElementById('case-study-modal');
    const scroller = document.getElementById('modal-inner');
    const content = document.getElementById('modal-content');
    let curId = null, lastFocus = null, spyObs = null, lbIdx = 0, lbImgs = [];
    const SECTIONS = [['cs-overview', 'Overview', 'fa-circle-info'], ['cs-caps', 'Capabilities', 'fa-list-check'], ['cs-eng', 'Engineering', 'fa-gears'], ['cs-stack', 'Stack', 'fa-layer-group'], ['cs-shots', 'Screens', 'fa-image']];

    const TECH_NAMES = [...new Set([].concat(...P.map(techsOf)))].sort((a, b) => b.length - a.length);
    const techIn = { icon: techIcon, find: s => TECH_NAMES.filter(n => { const re = new RegExp('(^|[^\\w])' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\w])', 'i'), hit = re.test(s); if (hit) s = s.replace(re, '$1'); return hit; }).slice(0, 4) };
    function techIcon(t) { const m = TECH_META[t] || {}; return m.svg ? `<img src="2019/img/brands/${m.svg}.svg" alt="" loading="lazy" decoding="async">` : m.fa ? `<i class="${m.fa} ti"></i>` : `<span class="mono">${esc(t.charAt(0))}</span>`; }
    function techChip(t) {
      const n = usage(t);
      return `<button type="button" class="tech" data-tech="${esc(t)}" title="${n} project${n > 1 ? 's' : ''} use${n > 1 ? '' : 's'} ${esc(t)}. Click to filter.">${techIcon(t)}${esc(t)}${n > 1 ? `<small>×${n}</small>` : ''}</button>`;
    }
    function related(p) {
      const mine = techsOf(p);
      return P.filter(q => q.id !== p.id).map(q => {
        const shared = techsOf(q).filter(t => mine.includes(t));
        return { q, shared, score: shared.length * 2 + (q.domain === p.domain ? 4 : 0) + (q.kind === p.kind ? 1 : 0) };
      }).sort((a, b) => b.score - a.score).slice(0, 3);
    }
    function toast(msg) { const t = document.getElementById('cs-toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 1800); }

    function caseHTML(p, i) {
      const prev = P[(i - 1 + P.length) % P.length], next = P[(i + 1) % P.length];
      const rel = related(p);
      const mail = `mailto:jothibasuofficial@gmail.com?subject=${encodeURIComponent('Discussing ' + p.name)}&body=${encodeURIComponent('Hi Jothibasu,\n\nI read the ' + p.name + ' case study and would like to talk about ')}`;
      const stage = `<div class="cs-stage story" style="--pc:${p.color}" role="img" aria-label="Animated story of ${esc(p.name)}">${storyArt(p)}</div>`;
      return `
      <header id="cs-top">
        <div class="cs-kick"><span><i class="fa-solid ${DOM_ICON[p.domain] || 'fa-tag'}"></i> ${esc(p.domain)}</span><span><i class="fa-solid ${KIND_ICON[p.kind] || 'fa-cube'}"></i> ${esc(p.kind)}</span><span><i class="fa-solid ${p.mobile ? 'fa-mobile-screen' : 'fa-display'}"></i> ${esc(p.platform)}</span></div>
        <h2 class="cs-h1" id="cs-title">${esc(p.name)}</h2>
        <p class="cs-tag">${esc(p.tagline)}</p>
        <div class="cs-cta">
          ${p.link ? `<a class="primary" href="${p.link}" target="_blank" rel="noopener"><i class="fa-solid fa-arrow-up-right-from-square"></i> ${esc(p.linkLabel)}</a>` : ''}
          ${p.altLink ? `<a href="${p.altLink}" target="_blank" rel="noopener"><i class="fa-brands fa-apple"></i> ${esc(p.altLabel)}</a>` : ''}
          ${p.demo ? `<a href="${p.demo}" target="_blank" rel="noopener"><i class="fa-brands fa-youtube"></i> Watch demo</a>` : ''}
          <a href="${mail}"><i class="fa-regular fa-comments"></i> Discuss this project</a>
        </div>
        ${stage}
      </header>
      <div class="cs-grid">
        <div>
          <section class="cs-sec" id="cs-overview"><h2><i class="fa-solid fa-circle-info"></i> Overview</h2>
            <p class="cs-lead">${esc(p.summary)}</p>
            <ul class="cs-own">${p.responsibilities.map(r => `<li><i class="fa-solid fa-circle"></i><span>${esc(r)}</span></li>`).join('')}</ul>
            <div class="cs-kw" aria-label="Keywords">${p.keywords.map(k => `<button type="button" data-kw="${esc(k)}"><i class="fa-solid fa-hashtag"></i>${esc(k)}</button>`).join('')}</div>
          </section>
          <section class="cs-sec" id="cs-caps"><h2><i class="fa-solid fa-list-check"></i> Capabilities</h2>
            ${CaseSections.caps(p, esc)}
          </section>
          <section class="cs-sec" id="cs-eng"><h2><i class="fa-solid fa-gears"></i> Engineering highlights</h2>
            ${CaseSections.eng(p, esc, techIn)}
          </section>
          <section class="cs-sec" id="cs-stack"><h2><i class="fa-solid fa-layer-group"></i> Technology stack</h2>
            <div class="cs-stack">${Object.entries(p.stack).map(([k, v]) => `<div class="cs-layer"><h3>${esc(k)}</h3><div class="cs-tech">${v.map(techChip).join('')}</div></div>`).join('')}</div>
            <p class="cs-hint"><i class="fa-solid fa-wand-magic-sparkles"></i> Tap any technology to see every project built with it.</p>
          </section>
          <section class="cs-sec" id="cs-shots"><h2><i class="fa-solid fa-image"></i> Screens</h2>
            <div class="cs-shots ${p.mobile ? 'mob' : ''}">${p.images.map((im, k) => `<button type="button" data-lb="${k}" aria-label="View screenshot ${k + 1}">${pic(im, "(max-width: 640px) 90vw, 260px")}</button>`).join('')}</div>
          </section>
        </div>
        <aside class="cs-side">
          <h3>At a glance</h3>
          <ul class="cs-facts">
            <li><span><i class="fa-solid fa-user-tie"></i> Role</span><span>${esc(p.role).replace(/-/g, '\u2011')}</span></li>
            <li><span><i class="fa-solid ${DOM_ICON[p.domain] || 'fa-tag'}"></i> Domain</span><span>${esc(p.domain)}</span></li>
            <li><span><i class="fa-solid ${p.mobile ? 'fa-mobile-screen' : 'fa-display'}"></i> Platform</span><span>${esc(p.platform)}</span></li>
            <li><span><i class="fa-solid ${KIND_ICON[p.kind] || 'fa-cube'}"></i> Type</span><span>${esc(p.kind)}</span></li>
            <li><span><i class="fa-solid fa-microchip"></i> Technologies</span><span>${techsOf(p).length}</span></li>
          </ul>
          <div class="cs-cta">
            ${p.link ? `<a class="primary" href="${p.link}" target="_blank" rel="noopener">${esc(p.linkLabel)} <i class="fa-solid fa-arrow-up-right-from-square"></i></a>` : ''}
            <a href="${mail}">Discuss this project</a>
          </div>
        </aside>
      </div>
      <section class="cs-sec" style="margin-top:2rem"><h2><i class="fa-solid fa-compass"></i> You might also explore</h2>
        <div class="cs-rel">${rel.map(r => `<button type="button" data-open="${r.q.id}">${pic(r.q.cover, "(max-width: 960px) 88vw, 340px")}<b>${esc(r.q.name)}</b><span>${esc(r.q.tagline)}</span><em>${r.shared.length ? 'Shares ' + esc(r.shared.slice(0, 3).join(', ')) : esc(r.q.domain)}</em></button>`).join('')}</div>
      </section>
      <div class="cs-pn">
        <button type="button" data-open="${prev.id}"><small>← Previous</small><b>${esc(prev.name)}</b></button>
        <button type="button" data-open="${next.id}"><small>Next →</small><b>${esc(next.name)}</b></button>
      </div>`;
    }
