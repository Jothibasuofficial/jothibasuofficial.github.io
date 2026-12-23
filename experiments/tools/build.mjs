#!/usr/bin/env node
/**
 * Build: zero-dependency, deterministic.
 *
 *   node tools/build.mjs          write every generated file of the Labs and of ../assets/dist
 *   node tools/build.mjs --check  exit 1 if any generated file is stale (CI / pre-commit)
 *
 * Each folder lists its parts in bundle.json; ../tools/lib/bundle.mjs joins them. index.html also gets
 * its cards, filters, stats and JSON-LD from the catalogue (../assets/js/playgrounds/*).
 * Generated files are committed, so the site works on GitHub Pages and from file:// as it is.
 */
import { existsSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { outputsOf, save } from '../../tools/lib/bundle.mjs';
import { loadCatalog } from './lib/catalogue.mjs';
import { cardHTML, filtersHTML, statsHTML, inject } from './lib/markup.mjs';
import { jsonLd } from './lib/json-ld.mjs';

const EXP = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = join(EXP, '..');

function fillIn(html, catalog) {
  const regions = { jsonld: jsonLd(catalog), stats: statsHTML(catalog), filters: filtersHTML(catalog), cards: catalog.all().map(cardHTML).join('\n') };
  return Object.entries(regions).reduce((page, [name, content]) => inject(page, name, content), html);
}

/** Write (or, with check, compare) every generated file. Returns the stale ones and the catalogue. */
export function build({ check = false, log } = {}) {
  const opts = { root: SITE, check, log };
  const assets = new Map([...outputsOf(SITE)].filter(([file]) => file.includes('dist'))); // index.html of the site: ../../tools/build.mjs
  const stale = save(assets, opts); // first: the catalogue is one of them
  for (const d of readdirSync(EXP).sort()) if (d !== 'home' && existsSync(join(EXP, d, 'bundle.json'))) stale.push(...save(outputsOf(join(EXP, d)), opts));
  const catalog = loadCatalog();
  const home = outputsOf(join(EXP, 'home')), index = join(EXP, 'index.html');
  home.set(index, fillIn(home.get(index), catalog));
  return { stale: [...stale, ...save(home, opts)], catalog };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const check = process.argv.includes('--check');
  const { stale, catalog } = build({ check });
  if (check && stale.length) { console.error('✗ Generated files are stale: ' + stale.join(', ') + '\n  Run `npm run build` and commit the result.'); process.exit(1); }
  console.log(check ? '✓ Generated files are up to date' : `✓ Build complete (${catalog.live().length} live playgrounds)`);
}
