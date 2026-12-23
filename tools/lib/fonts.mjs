/** The two text fonts, their @font-face rules and a fallback of the same size. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import subsetFont from 'subset-font';
import { pkg, put } from './site.mjs';

const FONTS = [];
export async function fonts() {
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
export const fontCss = (base) => FONTS.map((f) => `@font-face{font-family:'${f.family}';font-style:normal;font-weight:${f.weight};font-display:swap;src:url(${base}${f.file}) format('woff2');unicode-range:${f.range}}`).join('') + FALLBACK;
