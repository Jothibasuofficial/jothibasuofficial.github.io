/** Markup of the Labs home page that is made from the catalogue. */
import { courseLevels } from './catalogue.mjs';

export const SITE = 'https://jothibasuofficial.github.io/experiments/';
const LABEL = { live: 'Live', soon: 'Coming soon', planned: 'Planned' };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** Progress bar of a course card, as a first-time visitor sees it. home/js/ui/course-cards.js fills it in. */
function courseHTML(e) {
  const levels = courseLevels(e);
  const count = levels.reduce((n, lv) => n + lv.lessons.length, 0);
  return `<span class="pg-course" data-course="${esc(JSON.stringify(levels))}"><span class="pg-bar" aria-hidden="true">${levels.map((lv) => `<i style="--w:${lv.lessons.length}"></i>`).join('')}</span><small>${count} short lessons in ${levels.length} levels</small></span>\n    `;
}

export function cardHTML(e) {
  const live = e.status === 'live';
  const label = LABEL[e.status];
  const badges = (live ? `<span class="jb-badge live"><i></i>${label}</span>` : `<span class="jb-badge">${label}</span>`) + (e.isNew ? '<span class="jb-badge new">New</span>' : '');
  const inner = `
    <div class="pg-card-top"><span class="pg-ic" aria-hidden="true"><i class="fa-solid ${esc(e.icon)}"></i></span><span class="pg-badges">${badges}</span></div>
    <span class="pg-cat">${esc(e.category)}</span>
    <h3>${esc(e.name)}</h3>
    <p>${esc(e.summary)}</p>
    <ul class="pg-tags" role="list">${e.tags.map((t) => `<li class="jb-tag">${esc(t)}</li>`).join('')}</ul>
    ${live && e.course ? courseHTML(e) : ''}${live ? `<span class="pg-cta">${esc(e.cta)} <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></span>` : '<span class="pg-cta off"><i class="fa-solid fa-flask" aria-hidden="true"></i> In the lab</span>'}`;
  const body = live
    ? `<a class="pg-card" href="${esc(e.path)}" data-spotlight data-tilt="3" aria-label="${esc(e.name)}: ${esc(e.cta)}">${inner}\n  </a>`
    : `<div class="pg-card soon" data-spotlight aria-label="${esc(e.name)} (${label})">${inner}\n  </div>`;
  return `<li class="pg-item" data-id="${esc(e.id)}" data-cat="${esc(e.category)}" data-status="${e.status}" style="--c:${esc(e.color)}" data-reveal>\n  ${body}\n</li>`;
}

export function filtersHTML(catalog) {
  return catalog.categories().map((c, i) =>
    `<button type="button" class="jb-chip${i ? '' : ' active'}" data-cat="${esc(c.name)}" aria-pressed="${i ? 'false' : 'true'}">${esc(c.name)} <b>${c.count}</b></button>`).join('');
}

export function statsHTML(catalog) {
  const live = catalog.live().length;
  const topics = catalog.categories().length - 1;
  const lab = catalog.all().length - live;
  return [[live, 'Live playgrounds'], [topics, 'Topic areas'], [0, 'Installs or sign-ups'], [lab, 'In the lab']]
    .map(([n, l]) => `<div><b data-count-up="${n}">${n}</b><span>${l}</span></div>`).join('');
}

/** Replace the text between <!-- gen:NAME --> and <!-- /gen:NAME --> markers. */
export function inject(html, name, content) {
  const re = new RegExp(`(<!-- gen:${name} -->)[\\s\\S]*?(<!-- /gen:${name} -->)`);
  if (!re.test(html)) throw new Error(`index.html is missing the <!-- gen:${name} --> region`);
  return html.replace(re, `$1\n${content}\n$2`);
}
