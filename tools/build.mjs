#!/usr/bin/env node
/**
 * Site build: turns big sources into the small files visitors download.
 *
 *   cd tools && npm install        once
 *   npm run build                  after adding a Tailwind class, an icon or a project image
 *   npm run check                  exits 1 if something is stale (nothing is written)
 * The commit hook (../.githooks/pre-commit, switched on by npm install) runs the build for you.
 *
 * Makes
 *   ../index.html                  the <!-- build:head --> block: fonts, the icons this page uses, Tailwind CSS
 *   ../assets/css/fonts-icons.css       fonts + every icon used on the site, for the Labs pages
 *   ../assets/fonts/*              the font files, shared by every page
 *   ../assets/images/web/*         right-sized WebP copies (originals are never touched)
 *   images.json                    fingerprint of the original behind each copy, to notice a replaced image
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, mkdtempSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, join, extname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import postcss from 'postcss';
import sharp from 'sharp';
import subsetFont from 'subset-font';

const HERE = dirname(fileURLToPath(import.meta.url));
const SITE = process.env.SITE || join(HERE, '..');
const CHECK = process.argv.includes('--check');
const require = createRequire(import.meta.url);
const pkg = (name) => join(HERE, 'node_modules', name);
const at = (p) => join(SITE, p);
const text = (p) => readFileSync(at(p), 'utf8');
const stale = [], wrote = [];

function put(path, data) {
  const buf = Buffer.isBuffer(data) ? data : Buffer.from(data);
  if (existsSync(at(path)) && readFileSync(at(path)).equals(buf)) return;
  if (CHECK) { stale.push(path); return; }
  mkdirSync(dirname(at(path)), { recursive: true }); writeFileSync(at(path), buf); wrote.push(`${path} (${(buf.length / 1024).toFixed(1)} KB)`);
}
function walk(dir, ok, out = []) {
  for (const e of readdirSync(at(dir), { withFileTypes: true })) {
    if (/^(node_modules|artifacts|tests|dist|\..*)$/.test(e.name)) continue;
    const p = `${dir}/${e.name}`;
    if (e.isDirectory()) walk(p, ok, out); else if (ok.test(e.name)) out.push(p);
  }
  return out;
}

/* ------------------------------------------------------------------ images */
const { PROJECT_CATALOG, webImage } = new Function(text('assets/js/projects.js') + ';return { PROJECT_CATALOG, webImage }')();
const IMAGES = []; // [source, width]; an animated GIF also gets a 'live' copy, its other sizes are still frames
for (const p of PROJECT_CATALOG) {
  for (const w of [480, 960]) IMAGES.push([p.cover, w]);
  for (const s of p.images) for (const w of [480, 960, 2000]) IMAGES.push([s, w]);
}
for (const s of ['engineering.jpeg', 'time.gif', 'c_lang.jpg']) for (const w of [480, 960]) IMAGES.push([`2019/img/blog/${s}`, w]);
for (const s of ['linked-list.png', 'lifi.jpg']) IMAGES.push([`2019/img/blog/${s}`, 160]);
for (const s of ['strakin.png', '121Event.jpg', 'search_anything.png', 'pega.png', 'acceletrade.png', 'hcl.png', 'accenture.png', 'mphasis.png']) IMAGES.push([`2019/img/testimonials/${s}`, 120]);
IMAGES.push(['2019/img/logo.png', 96]);
for (const s of new Set(IMAGES.map(([s]) => s).filter((s) => s.endsWith('.gif')))) IMAGES.push([s, 'live']);

const MADE = 'tools/images.json';
const sha = (file) => createHash('sha1').update(readFileSync(at(file))).digest('hex').slice(0, 12);

async function images() {
  const seen = new Set(), known = existsSync(at(MADE)) ? JSON.parse(text(MADE)) : {}, made = {}, prints = new Map();
  for (const [src, w] of IMAGES) {
    const out = webImage(src, w);
    if (seen.has(out)) continue; seen.add(out);
    if (!existsSync(at(src))) throw new Error(`Image not found: ${src}`);
    if (!prints.has(src)) prints.set(src, sha(src));
    made[out] = prints.get(src);
    if (existsSync(at(out)) && known[out] === made[out]) continue;
    if (CHECK) { stale.push(out); continue; }
    const gif = extname(src) === '.gif' && (w === 'live' || w === 2000);
    put(out, await sharp(at(src), { animated: gif, limitInputPixels: false }).resize({ width: w === 'live' ? 480 : w, withoutEnlargement: true }).webp({ quality: gif ? 50 : w === 2000 ? 84 : 78, effort: gif ? 4 : 6, smartSubsample: true }).toBuffer());
  }
  put(MADE, JSON.stringify(made, null, 1) + '\n');
  put('assets/images/favicon.png', await sharp(at('2019/img/favicon.png')).resize(64, 64, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png({ compressionLevel: 9, palette: true }).toBuffer());
}

/* ------------------------------------------------------------------- fonts */
const FONTS = [];
async function fonts() {
  for (const [id, family, name] of [['plus-jakarta-sans', 'Plus Jakarta Sans', 'jakarta'], ['jetbrains-mono', 'JetBrains Mono', 'mono']]) {
    const css = readFileSync(join(pkg(`@fontsource-variable/${id}`), 'index.css'), 'utf8');
    for (const set of ['latin-ext', 'latin']) {
      const face = css.split('@font-face').find((f) => f.includes(`${id}-${set}-wght-normal.woff2`));
      const range = /unicode-range:\s*([^;]+);/.exec(face)[1].replace(/\s+/g, ''), weight = /font-weight:\s*([^;]+);/.exec(face)[1];
      let file = readFileSync(join(pkg(`@fontsource-variable/${id}`), 'files', `${id}-${set}-wght-normal.woff2`));
      if (name === 'mono' && set === 'latin') file = await subsetFont(file, String.fromCodePoint(...Array.from({ length: 95 }, (_, i) => 32 + i)) + '©°±µ²³·×–—‘’“”•…→←↑↓✓', { targetFormat: 'woff2', variationAxes: { wght: { min: 400, max: 800 } } });
      put(`assets/fonts/${name}-${set}.woff2`, file);
      FONTS.push({ family, weight, file: `${name}-${set}.woff2`, range });
    }
  }
}
// Arial, resized to Jakarta's proportions: text does not jump when the real font arrives
const FALLBACK = [['Arial', 'Liberation Sans', '100 599', 107.2, 96.9, 20.7], ['Arial Bold', 'Liberation Sans Bold', '600 900', 100.9, 102.9, 22]].map(([a, b, w, size, up, down]) =>
  `@font-face{font-family:'Jakarta Fallback';font-weight:${w};src:local('${a}'),local('${b}');size-adjust:${size}%;ascent-override:${up}%;descent-override:${down}%;line-gap-override:0%}`).join('');
const fontCss = (base) => FONTS.map((f) => `@font-face{font-family:'${f.family}';font-style:normal;font-weight:${f.weight};font-display:swap;src:url(${base}${f.file}) format('woff2');unicode-range:${f.range}}`).join('') + FALLBACK;

/* ------------------------------------------------------------------- icons */
const FA = pkg('@fortawesome/fontawesome-free');
const faRoot = postcss.parse(readFileSync(join(FA, 'css/all.css'), 'utf8'));
const CODE = {}; // icon name -> character
faRoot.walkRules((r) => { const c = r.nodes?.find((d) => d.prop === 'content'); if (c && /:before/.test(r.selector) && !/duotone/.test(r.selector)) { const m = /"(?:\\([0-9a-f]+)|(.))"/i.exec(c.value); if (m) for (const s of r.selectors) { const n = /^\.fa-([a-z0-9-]+):{1,2}before$/.exec(s); if (n) CODE[n[1]] = m[1] ? String.fromCodePoint(parseInt(m[1], 16)) : m[2]; } } });

/** Icon names in some source text: "fa-bolt", plus any quoted word that is an icon name, since a few files add the "fa-" later. */
function iconsIn(src) {
  const names = new Set();
  for (const m of src.matchAll(/fa-([a-z0-9-]+)/g)) if (CODE[m[1]]) names.add(m[1]);
  for (const m of src.matchAll(/['"`]([a-z][a-z0-9-]{2,})['"`]/g)) if (CODE[m[1]]) names.add(m[1]);
  return names;
}
const HELPERS = /^\.(fa|fas|far|fab|fa-solid|fa-regular|fa-brands|fa-classic|fa-spin|fa-fw|fa-pulse)(:{1,2}before)?$/;
function iconCss(names, base) {
  const out = [];
  for (const n of faRoot.nodes) {
    if (n.type === 'atrule' && n.name === 'font-face' && /Font Awesome 6/.test(n.toString())) {
      const f = /fa-(solid-900|regular-400|brands-400)\.woff2/.exec(n.toString()); if (!f) continue;
      out.push(`@font-face{font-family:'Font Awesome 6 ${f[1].startsWith('brands') ? 'Brands' : 'Free'}';font-style:normal;font-weight:${f[1].slice(-3)};font-display:block;src:url(${base}icons-${f[1].split('-')[0]}.woff2) format('woff2')}`);
    } else if (n.type === 'atrule' && n.name === 'keyframes' && /^fa-spin$/.test(n.params)) out.push(n.toString());
    else if (n.type === 'rule' && !n.nodes.some((d) => d.prop === 'content')) {
      const keep = n.selectors.filter((s) => HELPERS.test(s) || /^:root/.test(s));
      if (keep.length) out.push(n.clone({ selectors: keep }).toString());
    }
  }
  const css = out.join('').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s*([{};:,])\s*/g, '$1').replace(/;}/g, '}').trim();
  return css + [...names].sort().map((n) => `.fa-${n}:before{content:"\\${CODE[n].codePointAt(0).toString(16)}"}`).join('');
}
async function icons(all, extra) {
  const chars = [...all].map((n) => CODE[n]).join('') + extra;
  for (const f of ['solid-900', 'regular-400', 'brands-400']) put(`assets/fonts/icons-${f.split('-')[0]}.woff2`, await subsetFont(readFileSync(join(FA, 'webfonts', `fa-${f}.woff2`)), chars, { targetFormat: 'woff2' }));
}

/* ---------------------------------------------------------------- tailwind */
function tailwind(sources) {
  const dir = mkdtempSync(join(tmpdir(), 'tw-')), file = join(dir, 'classes.html');
  writeFileSync(file, sources.join('\n'));
  const cli = join(pkg('@tailwindcss/cli'), 'dist/index.mjs');
  return execFileSync(process.execPath, [cli, '-i', '-', '--minify'], { cwd: HERE, input: `@import "tailwindcss" source(none);\n@source "${file}";`, stdio: ['pipe', 'pipe', 'ignore'] }).toString().trim();
}

/* --------------------------------------------------------------------- run */
const BLOCK = /(<!-- build:head[^>]*-->)[\s\S]*?(<!-- \/build:head -->)/;
await images();
await fonts();

const page = text('index.html');
if (!BLOCK.test(page)) throw new Error('index.html has lost its <!-- build:head --> block');
const own = page.replace(BLOCK, '');
const caseJs = ['projects', 'story-art', 'case-art', 'case-sections'].map((f) => text(`assets/js/${f}.js`));
const labs = [...walk('experiments', /\.(html|js|css)$/), 'assets/js/playgrounds.js'].map(text);
const mine = iconsIn([own, ...caseJs].join('\n')), all = new Set([...mine, ...iconsIn(labs.join('\n'))]);
const literal = [...new Set(labs.join('').match(/[\ue000-\uf8ff]/g) || [])].join('');

// a mistyped or newer icon name would show as an empty gap, so stop here instead
const notIcons = /^(solid|regular|brands|classic|spin|fw|pulse|beat|fade)$/;
const unknown = [...new Set([...[own, ...caseJs, ...labs].join('\n').matchAll(/fa-(?:solid|regular|brands) fa-([a-z0-9-]*[a-z0-9])(?=["' <])/g)].map((m) => m[1]))].filter((n) => !CODE[n] && !notIcons.test(n));
if (unknown.length) throw new Error('Not in Font Awesome 6.4: ' + unknown.join(', '));

await icons(all, literal);
put('assets/css/fonts-icons.css', '/* GENERATED by tools/build.mjs: fonts and icons shared by every page. */\n' + fontCss('../fonts/') + '\n' + iconCss(all, '../fonts/') + '\n');
const F = 'assets/fonts/';
put('index.html', page.replace(BLOCK, (_, a, b) => `${a}
  <link rel="preload" href="${F}jakarta-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="${F}icons-solid.woff2" as="font" type="font/woff2" crossorigin>
  <style>${fontCss(F)}${iconCss(mine, F)}</style>
  <style>${tailwind([own, ...caseJs])}</style>
  ${b}`));

if (CHECK && stale.length) { console.error('Out of date, run "npm run build":\n  ' + stale.join('\n  ')); process.exit(1); }
console.log(CHECK ? '✓ Site build is up to date' : wrote.length ? '✓ Wrote\n  ' + wrote.join('\n  ') : '✓ Nothing to do');
console.log(`  icons: ${mine.size} on the home page, ${all.size} in total`);
