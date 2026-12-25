/** robots.txt, sitemap.xml and the two llms files: the site in plain text for AI assistants, which rarely run scripts. */
import { HOME, LABS, productUrl } from './facts.mjs';

const robots = () => `# Everyone is welcome, search engines and AI assistants alike.
# The site in plain text: ${HOME}llms.txt (short) and ${HOME}llms-full.txt (complete)
User-agent: *
Allow: /

Sitemap: ${HOME}sitemap.xml
`;
const sitemap = (pages) => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${pages.map((p) => `  <url><loc>${p.url}</loc><image:image><image:loc>${p.image}</image:loc></image:image></url>`).join('\n')}
</urlset>
`;

const intro = ({ person }) => `# ${person.name}\n\n> ${person.role} at Smart Audit. ${person.tagline.replace(/ · /g, ', ')}.\n\n${person.bio}\n`;
const links = (title, items) => `\n## ${title}\n\n${items.map(([name, url, text]) => `- [${name}](${url}): ${text}`).join('\n')}\n`;
const profiles = ({ person: { links: l } }) => links('Profiles', [['LinkedIn', l.linkedin, 'work history and contact'], ['GitHub', l.github, 'open source'], ['Medium', l.medium, 'articles']]);
const articles = (f) => links('Articles', f.articles.map((a) => [a.title, a.url, a.desc]));

const short = (f) => intro(f)
  + links('Products', f.products.map((p) => [p.name, productUrl(p), `${p.category}. ${p.tagline}.`]))
  + links('Interactive playgrounds', [['All playgrounds', LABS, 'the collection'], ...f.live.map((e) => [e.name, LABS + e.path, e.summary])])
  + articles(f) + profiles(f)
  + links('Optional', [['Everything in one file', HOME + 'llms-full.txt', 'career, every product in detail, and course lessons']]);

const bullets = (title, items) => (items && items.length ? `\n${title}:\n${items.map((i) => `- ${i}`).join('\n')}\n` : '');
const product = (p) => `\n### ${p.name}\n\n${p.summary}\n\n- Type: ${p.category} (${p.platform})\n- Field: ${p.domain}\n- Role: ${p.role}\n${p.link ? `- Website: ${p.link}\n` : ''}- Built with: ${Object.values(p.stack).flat().join(', ')}\n`
  + bullets('What it does', p.features.map(([name, text]) => `${name}: ${text}`)) + bullets('Responsibilities', p.responsibilities) + bullets('Engineering', p.engineering);
const playground = (lessons) => (e) => `\n### ${e.name}\n\n${e.summary}\n\n- Open: ${LABS}${e.path}\n- Topics: ${[e.category, ...e.tags].join(', ')}\n`
  + (e.course ? lessons(e).map((lv) => bullets(`Lessons, ${lv.name}`, lv.lessons.map(([, title]) => title))).join('') : '');

const full = (f, lessons) => intro(f) + `\n${f.person.philosophy}\n`
  + `\n## Focus\n\n${f.person.focus.map(([name, text]) => `- ${name}: ${text}`).join('\n')}\n`
  + `\n## Career\n\n${f.career.map((c) => `- ${c.role}, ${c.company} (${c.period})`).join('\n')}\n`
  + `\n## Products\n${f.products.map(product).join('')}`
  + `\n## Interactive playgrounds\n\nFree, no sign-up, everything runs in the browser.\n${f.live.map(playground(lessons)).join('')}`
  + articles(f) + profiles(f);

/** File name and content of each. `lessons(entry)` gives the levels and lessons of a course. */
export const crawlerFiles = (facts, pages, lessons) => ({ 'robots.txt': robots(), 'sitemap.xml': sitemap(pages), 'llms.txt': short(facts), 'llms-full.txt': full(facts, lessons) });
