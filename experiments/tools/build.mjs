#!/usr/bin/env node
/**
 * Build: zero-dependency, deterministic.
 *
 *   node tools/build.mjs          write every generated file of the Labs and of ../assets/dist
 *   node tools/build.mjs --check  exit 1 if any generated file is stale (CI / pre-commit)
 *
 * Each folder lists its parts in bundle.json; ../tools/lib/bundle.mjs joins them. index.html also gets
 * its cards, filters and stats from the catalogue (../assets/js/playgrounds/*), and the site's own
 * index.html gets the numbers under its hero from both catalogues (../tools/lib/numbers.mjs).
 * Every page gets its search and sharing tags from ../tools/lib/seo/, which also writes robots.txt, sitemap.xml and llms.txt.
 * Generated files are committed, so the site works on GitHub Pages and from file:// as it is.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { outputsOf, save } from '../../tools/lib/bundle.mjs';
import { squeeze } from '../../tools/lib/page.mjs';
import { numberRegions } from '../../tools/lib/numbers.mjs';
import { courseLevels, loadCatalog } from './lib/catalogue.mjs';
import { inject } from '../../tools/lib/html.mjs';
import { projectCards } from '../../tools/lib/project-cards.mjs';
import { siteFacts } from '../../tools/lib/seo/facts.mjs';
import { pagesOf, withHead } from '../../tools/lib/seo/head.mjs';
import { crawlerFiles } from '../../tools/lib/seo/crawlers.mjs';
import { cardHTML, filtersHTML, statsHTML } from './lib/markup.mjs';

const EXP = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = join(EXP, '..');

const fillIn = (html, regions) => squeeze(Object.entries(regions).reduce((page, [name, content]) => inject(page, name, content), html));
const labsRegions = (catalog) => ({ stats: statsHTML(catalog), filters: filtersHTML(catalog), cards: catalog.all().map(cardHTML).join('\n') });

/** Write (or, with check, compare) every generated file. Returns the stale ones and the catalogue. */
export function build({ check = false, log } = {}) {
  const opts = { root: SITE, check, log };
  const site = outputsOf(SITE), front = join(SITE, 'index.html'), fresh = (p) => site.get(join(SITE, p)) || readFileSync(join(SITE, p), 'utf8');
  const facts = siteFacts(SITE, fresh), pages = pagesOf(facts), page = (id) => pages.find((p) => p.id === id);
  const cards = projectCards(fresh('assets/dist/projects.js'), fresh('src/home/js/project-card.js'));
  site.set(front, withHead(fillIn(site.get(front), { ...numberRegions(facts), 'project-cards': cards }), page('home'), facts));
  const stale = save(site, opts); // first: the catalogue is one of them
  const catalog = loadCatalog();
  for (const d of readdirSync(EXP).sort()) {
    if (d === 'home' || !existsSync(join(EXP, d, 'bundle.json'))) continue;
    const out = outputsOf(join(EXP, d)), index = join(EXP, d, 'index.html');
    if (page(d)) out.set(index, withHead(out.get(index) || readFileSync(index, 'utf8'), page(d), facts)); // a short page is written by hand; only its tags are filled in
    stale.push(...save(out, opts));
  }
  const home = outputsOf(join(EXP, 'home')), index = join(EXP, 'index.html');
  home.set(index, withHead(fillIn(home.get(index), labsRegions(catalog)), page('labs'), facts));
  const plain = new Map(Object.entries(crawlerFiles(facts, pages, courseLevels)).map(([name, content]) => [join(SITE, name), content]));
  return { stale: [...stale, ...save(home, opts), ...save(plain, opts)], catalog, pages };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const check = process.argv.includes('--check');
  const { stale, catalog } = build({ check });
  if (check && stale.length) { console.error('✗ Generated files are stale: ' + stale.join(', ') + '\n  Run `npm run build` and commit the result.'); process.exit(1); }
  console.log(check ? '✓ Generated files are up to date' : `✓ Build complete (${catalog.live().length} live playgrounds)`);
}
