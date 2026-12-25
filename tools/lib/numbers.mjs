/** The numbers of the home page (src/home/html/numbers.html), counted and listed from the two catalogues. */
import { esc } from './html.mjs';

/** `products` and `labs` come from seo/facts.mjs. Returns the text of each gen: region. */
export function numberRegions({ products, live: labs }) {
  return {
    'product-count': products.length,
    products: products.map((p) => `<li><button type="button" onclick="openCaseStudy('${esc(p.id)}')"><small>${esc(p.domain)}</small>${esc(p.name)}</button></li>`).join('\n'),
    'lab-count': labs.length,
    labs: labs.map((e) => `<li><a href="experiments/${esc(e.path)}"><i class="fa-solid ${esc(e.icon)}" aria-hidden="true"></i>${esc(e.name)}</a></li>`).join('\n'),
  };
}
