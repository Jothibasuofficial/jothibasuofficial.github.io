/** The numbers of the home page (src/home/html/numbers.html), counted and listed from the two catalogues. */
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** `projects` and `playgrounds` are the joined catalogue scripts. Returns the text of each gen: region. */
export function numberRegions(projects, playgrounds) {
  const { products, all } = new Function(`${projects}\n;${playgrounds}\n;return { products: PROJECT_CATALOG, all: PLAYGROUND_CATALOG };`)();
  const labs = all.filter((e) => e.status === 'live');
  return {
    'product-count': products.length,
    products: products.map((p) => `<li><button type="button" onclick="openCaseStudy('${esc(p.id)}')"><small>${esc(p.domain)}</small>${esc(p.name)}</button></li>`).join('\n'),
    'lab-count': labs.length,
    labs: labs.map((e) => `<li><a href="experiments/${esc(e.path)}"><i class="fa-solid ${esc(e.icon)}" aria-hidden="true"></i>${esc(e.name)}</a></li>`).join('\n'),
  };
}
