/**
 * The part of <head> that search engines, link previews and AI crawlers read. A page only writes its own <title> and
 * description, and <!-- gen:seo --><!-- /gen:seo --> where the rest goes: address, preview card and structured data.
 */
import { esc, plain, inject } from '../html.mjs';
import { HOME, LABS } from './facts.mjs';
import { structured } from './structured.mjs';

export const PREVIEW = { width: 1200, height: 630 };
const find = (html, re, what, url) => { const m = re.exec(html); if (!m) throw new Error(`${url} needs a ${what}`); return plain(m[1]).trim(); };

/** The pages of the site: where they are, and what their preview shows (drawn by previews.mjs). */
export function pagesOf({ person, live }) {
  const page = (id, kind, url, card, entry) => ({ id, kind, url, entry, card, picture: `assets/images/og/${id}.png`, image: `${HOME}assets/images/og/${id}.png` });
  return [
    page('home', 'home', HOME, { title: person.name, text: `${person.role} at Smart Audit. ${person.tagline.replace(/ · /g, ', ')}.` }),
    page('labs', 'labs', LABS, { title: 'Learn how software really works', text: `${live.length} interactive playgrounds. Free, in your browser.`, icon: 'fa-flask', color: '#1447e6', by: true }),
    ...live.map((e) => page(e.id, 'playground', LABS + e.path, { title: e.name, text: e.summary, icon: e.icon, color: e.color, by: true }, e)),
  ];
}

export function headOf(html, page, facts) {
  const title = find(html, /<title>([\s\S]*?)<\/title>/, '<title>', page.url), description = find(html, /<meta name="description" content="([^"]*)"/, 'description', page.url);
  const full = { ...page, name: title.split(' | ')[0], description };
  const og = { 'og:type': page.kind === 'home' ? 'profile' : 'website', 'og:site_name': facts.person.name, 'og:locale': 'en_US', 'og:title': title, 'og:description': description, 'og:url': page.url,
    'og:image': page.image, 'og:image:type': 'image/png', 'og:image:width': PREVIEW.width, 'og:image:height': PREVIEW.height, 'og:image:alt': `${page.card.title}: ${page.card.text}` };
  return [
    '<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">', `<meta name="author" content="${esc(facts.person.name)}">`,
    `<link rel="canonical" href="${page.url}">`, `<link rel="alternate" type="text/markdown" title="This site for AI assistants" href="${HOME}llms.txt">`,
    ...Object.entries(og).map(([k, v]) => `<meta property="${k}" content="${esc(v)}">`),
    '<meta name="twitter:card" content="summary_large_image">', `<meta name="twitter:site" content="@${facts.person.links.twitter.split('/').pop()}">`, // titles, text and picture: X reads the og: tags
    structured(facts, full),
  ].join('\n');
}
export const withHead = (html, page, facts) => inject(html, 'seo', headOf(html, page, facts));
