/** Every site a card can come from, in the order of the menu. GitHub is the default and stays out of links. */
JB.module('pg.handleCard.siteList', (JB) => {
  const { GitHub, GitLab, Codeberg, Dev, StackOverflow, HuggingFace, Bluesky, HackerNews } = JB.pg.handleCard.sites;
  const all = [GitHub, GitLab, Codeberg, Dev, StackOverflow, HuggingFace, Bluesky, HackerNews].map((Kind) => new Kind());
  const byId = (id) => all.find((s) => s.id === id) || all[0];
  /** The site a pasted address belongs to, or null. */
  const owner = (text) => all.find((s) => s.path(text) !== null) || null;
  return { all, byId, owner };
});
