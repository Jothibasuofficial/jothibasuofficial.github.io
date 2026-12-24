/** Right-sized WebP copies of the project images, and the favicon. */
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { extname } from 'node:path';
import sharp from 'sharp';
import { CHECK, at, text, put, stale } from './site.mjs';

const { PROJECT_CATALOG, webImage } = new Function(text('assets/dist/projects.js') + ';return { PROJECT_CATALOG, webImage }')();
const IMAGES = []; // [source, width]; an animated GIF also gets a 'live' copy, its other sizes are still frames
for (const p of PROJECT_CATALOG) {
  for (const w of [480, 960]) IMAGES.push([p.cover, w]);
  for (const s of p.images) for (const w of [480, 960, 2000]) IMAGES.push([s, w]);
}
for (const s of ['engineering.jpeg', 'time.gif', 'c_lang.jpg']) for (const w of [480, 960]) IMAGES.push([`2019/img/blog/${s}`, w]);
for (const s of ['linked-list.png', 'lifi.jpg']) for (const w of [160, 480]) IMAGES.push([`2019/img/blog/${s}`, w]);
for (const s of ['strakin.png', '121Event.jpg', 'search_anything.png', 'pega.png', 'acceletrade.png', 'hcl.png', 'accenture.png', 'mphasis.png']) IMAGES.push([`2019/img/testimonials/${s}`, 120]);
IMAGES.push(['2019/img/logo.png', 96]);
for (const s of new Set(IMAGES.map(([s]) => s).filter((s) => s.endsWith('.gif')))) IMAGES.push([s, 'live']);

const MADE = 'tools/images.json';
const sha = (file) => createHash('sha1').update(readFileSync(at(file))).digest('hex').slice(0, 12);

export async function images() {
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
