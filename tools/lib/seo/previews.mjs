/**
 * The picture shown when a page is shared, 1200 x 630, one template for all. The home page shows the logo's own tiles
 * (src/home/js/mark-tiles.js); every other page shows its icon, broken into the same kind of tiles. Letters are drawn as
 * outlines from the site's font, so the picture is the same on every computer. A picture is only made again when its words,
 * its icon or this file change (previews.json keeps the fingerprints).
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import fontverter from 'fontverter';
import * as hb from 'harfbuzzjs';
import sharp from 'sharp';
import { CHECK, at, pkg, put, stale, text } from '../site.mjs';
import { PREVIEW } from './head.mjs';

const MADE = 'tools/previews.json', MARK = 'src/home/js/mark-tiles.js', BLUE = '#1447e6', PINK = '#ee1e9e', INK = '#11111c', SOFT = '#5a5a70';
const { width: W, height: H } = PREVIEW, LEFT = 76, COLUMN = 640;

/** A writer for one weight of the site's font: width(text, size) and path(text, size, x, y, colour). */
async function writer(weight) {
  const file = await fontverter.convert(readFileSync(join(pkg('@fontsource-variable/plus-jakarta-sans'), 'files/plus-jakarta-sans-latin-wght-normal.woff2')), 'truetype');
  const face = new hb.Face(new hb.Blob(new Uint8Array(file).buffer)), font = new hb.Font(face), em = face.upem;
  font.setVariations([new hb.Variation('wght', weight)]);
  const shape = (words) => { const b = new hb.Buffer(); b.addText(words); b.guessSegmentProperties(); hb.shape(font, b); const pos = b.getGlyphPositions(); return b.getGlyphInfos().map((g, i) => ({ id: g.codepoint, ...pos[i] })); };
  const tight = weight > 700 ? -0.03 * em : -0.008 * em;
  return {
    width: (words, size) => shape(words).reduce((sum, g) => sum + g.xAdvance + tight, 0) * size / em,
    path(words, size, x, y, colour) {
      let pen = 0;
      const glyphs = shape(words).map((g) => { const d = font.glyphToPath(g.id), p = `<path d="${d}" transform="translate(${(pen + g.xOffset).toFixed(0)} 0)"/>`; pen += g.xAdvance + tight; return d ? p : ''; }).join('');
      return `<g fill="${colour}" transform="translate(${x} ${y}) scale(${(size / em).toFixed(5)} ${(-size / em).toFixed(5)})">${glyphs}</g>`;
    },
  };
}
function wrap(words, size, font, most) {
  const lines = [''];
  for (const word of words.split(' ')) { const next = (lines.at(-1) + ' ' + word).trim(); if (font.width(next, size) <= COLUMN) lines[lines.length - 1] = next; else lines.push(word); }
  if (lines.length > most) { lines.length = most; while (font.width(lines[most - 1] + '…', size) > COLUMN) lines[most - 1] = lines[most - 1].replace(/ ?\S+$/, ''); lines[most - 1] = lines[most - 1].replace(/[\s,.:;]+$/, '') + '…'; }
  return lines;
}

const tile = (x, y, w, h, turn, colour) => `<rect x="${(x - w).toFixed(1)}" y="${(y - h).toFixed(1)}" width="${(w * 2).toFixed(1)}" height="${(h * 2).toFixed(1)}" fill="${colour}"${turn ? ` transform="rotate(${turn.toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"` : ''}/>`;
/** The logo, from the very tiles the hero animates. */
function logo(x, y, size) {
  const letters = new Function(text(MARK) + ';return MARK_TILES')(), k = size / 835, n = (s) => parseInt(s, 36);
  const draw = (all, colour) => all.match(/.{7}/g).map((t) => tile(x + n(t.slice(0, 2)) / 1.5 * k, y + n(t.slice(2, 4)) / 1.5 * k, n(t[4]) / 4 * k, n(t[5]) / 4 * k, (n(t[6]) - 18) * 3, colour)).join('');
  return draw(letters.j, BLUE) + draw(letters.o, PINK);
}
/** An icon as tiles. Those at its upper right come loose and drift away, like the tips of the logo. */
async function mosaic({ icon, color }, x, y, size, seed) {
  const N = 34, step = size / N, name = icon.replace('fa-', '') + '.svg', folder = ['solid', 'brands', 'regular'].find((f) => existsSync(join(pkg('@fortawesome/fontawesome-free'), 'svgs', f, name)));
  const { data, info } = await sharp(join(pkg('@fortawesome/fontawesome-free'), 'svgs', folder, name), { density: 600 }).resize(N, N, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let s = parseInt(createHash('sha1').update(seed).digest('hex').slice(0, 8), 16); const random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
  let out = '';
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    if (data[(r * N + c) * info.channels + 3] < 105) continue;
    const loose = Math.max(0, (c + (N - r)) / (2 * N) - 0.62) * 2.6, fly = loose * random(), half = step * 0.42 * (1 - fly * 0.6);
    out += tile(x + (c + 0.5) * step + fly * 95, y + (r + 0.5) * step - fly * 80, half, half, fly * 160 * (random() - 0.5), random() < loose * 0.45 ? PINK : color);
  }
  return out;
}

async function draw(page, bold, medium) {
  const { title, text: words, by } = page.card;
  let size = page.kind === 'home' ? 104 : 82; while (size > 50 && (wrap(title, size, bold, 9).length > 3 || title.split(' ').some((w) => bold.width(w, size) > COLUMN))) size -= 4;
  const heads = wrap(title, size, bold, 3), lines = wrap(words, 30, medium, page.kind === 'home' ? 4 : 3), high = heads.length * size * 1.06 + 26 + lines.length * 43;
  let y = Math.round((by ? H - 74 : H) / 2 - high / 2 + size * 0.8), svg = '';
  for (const line of heads) { svg += bold.path(line, size, LEFT, y, INK); y += size * 1.06; }
  y += 26 - size * 0.8 + 30; for (const line of lines) { svg += medium.path(line, 30, LEFT, y, SOFT); y += 43; }
  svg += page.card.icon ? await mosaic(page.card, 766, 120, 350, page.id) : logo(726, 142, 420);
  if (by) svg += logo(LEFT, H - 106, 60) + bold.path('Jothibasu', 28, LEFT + 76, H - 70, INK);
  return sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#fff"/>${svg}</svg>`)).png({ palette: true, colours: 128, compressionLevel: 9, effort: 10 }).toBuffer();
}

export async function previews(pages) {
  const template = readFileSync(fileURLToPath(import.meta.url), 'utf8') + text(MARK), known = existsSync(at(MADE)) ? JSON.parse(text(MADE)) : {}, made = {};
  let pens = null;
  for (const page of pages) {
    made[page.picture] = createHash('sha1').update(template + JSON.stringify([page.id, page.card])).digest('hex').slice(0, 12);
    if (existsSync(at(page.picture)) && known[page.picture] === made[page.picture]) continue;
    if (CHECK) { stale.push(page.picture); continue; }
    pens = pens || await Promise.all([writer(800), writer(500)]);
    put(page.picture, await draw(page, ...pens));
  }
  put(MADE, JSON.stringify(made, null, 1) + '\n');
}
