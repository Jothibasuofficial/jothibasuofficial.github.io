/** Only the Font Awesome icons the site uses: their names, CSS and font files. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import postcss from 'postcss';
import subsetFont from 'subset-font';
import { pkg, put } from './site.mjs';

const FA = pkg('@fortawesome/fontawesome-free');
const faRoot = postcss.parse(readFileSync(join(FA, 'css/all.css'), 'utf8'));
const CODE = {}; // icon name -> character
faRoot.walkRules((r) => {
  const c = r.nodes?.find((d) => d.prop === 'content');
  if (!c || !/:before/.test(r.selector) || /duotone/.test(r.selector)) return;
  const m = /"(?:\\([0-9a-f]+)|(.))"/i.exec(c.value);
  for (const s of m ? r.selectors : []) {
    const n = /^\.fa-([a-z0-9-]+):{1,2}before$/.exec(s);
    if (n) CODE[n[1]] = m[1] ? String.fromCodePoint(parseInt(m[1], 16)) : m[2];
  }
});

/** Icon names in some source text: "fa-bolt", plus any quoted word that is an icon name, since a few files add the "fa-" later. */
export function iconsIn(src) {
  const names = new Set();
  for (const m of src.matchAll(/fa-([a-z0-9-]+)/g)) if (CODE[m[1]]) names.add(m[1]);
  for (const m of src.matchAll(/['"`]([a-z][a-z0-9-]{2,})['"`]/g)) if (CODE[m[1]]) names.add(m[1]);
  return names;
}
const HELPERS = /^\.(fa|fas|far|fab|fa-solid|fa-regular|fa-brands|fa-classic|fa-spin|fa-fw|fa-pulse)(:{1,2}before)?$/;
export function iconCss(names, base) {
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
export async function icons(all, extra) {
  const chars = [...all].map((n) => CODE[n]).join('') + extra;
  for (const f of ['solid-900', 'regular-400', 'brands-400']) put(`assets/fonts/icons-${f.split('-')[0]}.woff2`, await subsetFont(readFileSync(join(FA, 'webfonts', `fa-${f}.woff2`)), chars, { targetFormat: 'woff2' }));
}

/** A mistyped or newer icon name would show as an empty gap, so stop here instead. */
export function checkNames(sources) {
  const notIcons = /^(solid|regular|brands|classic|spin|fw|pulse|beat|fade)$/;
  const unknown = [...new Set([...sources.join('\n').matchAll(/fa-(?:solid|regular|brands) fa-([a-z0-9-]*[a-z0-9])(?=["' <])/g)].map((m) => m[1]))].filter((n) => !CODE[n] && !notIcons.test(n));
  if (unknown.length) throw new Error('Not in Font Awesome 6.4: ' + unknown.join(', '));
}
