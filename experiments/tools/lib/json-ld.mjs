/** What search engines read about the Labs: the list of live playgrounds. */
import { SITE } from './markup.mjs';

export function jsonLd(catalog) {
  const live = catalog.live();
  const ld = {
    '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Interactive Engineering Playgrounds by Jothibasu', url: SITE,
    description: 'Free, browser-based interactive playgrounds that visualize JavaScript runtimes, memory, databases, networking, DevOps, AI and more.',
    author: { '@type': 'Person', name: 'Jothibasu', url: 'https://jothibasuofficial.github.io/', sameAs: ['https://www.linkedin.com/in/jothibasuofficial/', 'https://github.com/jothibasuofficial', 'https://medium.com/@jothibasuofficial'] },
    mainEntity: {
      '@type': 'ItemList', numberOfItems: live.length,
      itemListElement: live.map((e, i) => ({ '@type': 'ListItem', position: i + 1, item: { '@type': 'WebApplication', name: e.name, description: e.summary, url: SITE + e.path, applicationCategory: 'EducationalApplication', operatingSystem: 'Any (modern web browser)', isAccessibleForFree: true, keywords: e.tags.join(', '), author: { '@type': 'Person', name: 'Jothibasu' } } })),
    },
  };
  return `<script type="application/ld+json">${JSON.stringify(ld)}</script>`;
}
