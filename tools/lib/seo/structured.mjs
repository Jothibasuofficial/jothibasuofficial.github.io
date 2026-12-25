/** What search engines and AI assistants read about the person, the products and the playgrounds (schema.org). */
import { HOME, LABS, absolute, productUrl } from './facts.mjs';

const ME = { '@id': HOME + '#jothibasu' };
const list = (items) => ({ '@type': 'ItemList', numberOfItems: items.length, itemListElement: items.map((item, i) => ({ '@type': 'ListItem', position: i + 1, item })) });
const app = { applicationCategory: 'EducationalApplication', operatingSystem: 'Any (modern web browser)', isAccessibleForFree: true, inLanguage: 'en' };

const me = ({ person }) => ({
  '@type': 'Person', ...ME, name: person.name, url: HOME, image: absolute(person.avatar), jobTitle: person.role, description: person.bio,
  worksFor: { '@type': 'Organization', name: 'Smart Audit', url: 'https://smartaudit.co' }, knowsAbout: person.focus.map(([name]) => name),
  sameAs: ['linkedin', 'github', 'githubWork', 'medium', 'twitter', 'facebook'].map((k) => person.links[k]),
});
const site = { '@type': 'WebSite', '@id': HOME + '#site', url: HOME, name: 'Jothibasu', inLanguage: 'en', publisher: ME };
export const playgroundLd = (e) => ({ '@type': e.course ? ['WebApplication', 'Course'] : 'WebApplication', name: e.name, description: e.summary, url: LABS + e.path, ...app, keywords: e.tags.join(', '), author: ME, ...(e.course ? { provider: ME } : {}) });
const productLd = (p) => ({ '@type': p.mobile ? 'MobileApplication' : 'SoftwareApplication', name: p.name, description: p.summary, applicationCategory: p.domain, operatingSystem: p.platform, keywords: p.keywords.join(', '), url: productUrl(p), creator: ME });
const crumbs = (...steps) => ({ '@type': 'BreadcrumbList', itemListElement: steps.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) });

const GRAPH = {
  home: (f) => [me(f), site, { '@type': 'ProfilePage', url: HOME, mainEntity: ME, isPartOf: { '@id': site['@id'] } }, { ...list(f.products.map(productLd)), name: 'Production ecosystems by Jothibasu' }, { ...list(f.articles.map((a) => ({ '@type': 'Article', headline: a.title, description: a.desc, url: a.url, author: ME }))), name: 'Articles by Jothibasu' }],
  labs: (f, page) => [me(f), { '@type': 'CollectionPage', name: page.name, url: page.url, description: page.description, author: ME, isPartOf: { '@id': site['@id'] }, mainEntity: list(f.live.map(playgroundLd)) }],
  playground: (f, page) => [me(f), { ...playgroundLd(page.entry), description: page.description, image: page.image }, crumbs([f.person.name, HOME], ['Playgrounds', LABS], [page.entry.name, page.url])],
};
export const structured = (facts, page) => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': GRAPH[page.kind](facts, page) }).replace(/</g, '\\u003c')}</script>`;
