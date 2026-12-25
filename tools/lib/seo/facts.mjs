/**
 * Everything the site knows about itself, read from the data the pages already use. Nothing is written twice:
 * the person, career and articles come from the macOS view, products and playgrounds from their catalogues.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

export const HOME = 'https://jothibasuofficial.github.io/';
export const LABS = HOME + 'experiments/';

/** `read(path)` gives a file of the site; the build passes the freshly joined catalogues with it. */
export function siteFacts(root, read = (p) => readFileSync(join(root, p), 'utf8')) {
  const data = 'experiments/os-portfolio/js/data/';
  const files = ['assets/dist/projects.js', 'assets/dist/playgrounds.js', data + 'portfolio-data.js', ...readdirSync(join(root, data + 'portfolio-data')).sort().map((f) => data + 'portfolio-data/' + f)];
  const facts = new Function('JB', files.map(read).join('\n;') + '\n;return { person: PERSON, career: EXPERIENCE, articles: ARTICLES, products: PROJECT_CATALOG, playgrounds: PLAYGROUND_CATALOG };')({ address: { page: (p) => p } }); // the one helper these files expect
  facts.live = facts.playgrounds.filter((e) => e.status === 'live');
  return facts;
}

/** A path of the macOS view ("../../assets/…") as a full address. */
export const absolute = (path) => new URL(path.replace(/^(\.\.\/)+/, ''), HOME).href;
/** A product's own site, or its case study here. */
export const productUrl = (p) => p.link || `${HOME}#project/${p.id}`;
