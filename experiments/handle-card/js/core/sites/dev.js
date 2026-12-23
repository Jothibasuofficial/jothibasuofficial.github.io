/** DEV: the profile and up to 100 articles. */
JB.module('pg.handleCard.sites.Dev', (JB) => {
  const Site = JB.require('pg.handleCard.sites.Site');
  const { activity, tally, sum, tidy, YEAR } = JB.require('pg.handleCard.profile');
  const API = 'https://dev.to/api/';

  class Dev extends Site {
    constructor() {
      super({ id: 'dev', name: 'DEV', icon: 'fa-brands fa-dev', home: 'dev.to/', valid: /^\w{1,30}$/, rule: 'Usernames use letters, numbers and underscores, up to 30 characters.', mark: 'heart',
        labels: { mix: 'Topics', top: 'Top articles', none: 'No articles yet' } });
    }

    async card(handle, api) {
      const id = encodeURIComponent(handle.toLowerCase());
      const user = await api.json(API + 'users/by_username?url=' + id);
      const posts = await api.json(API + 'articles?per_page=100&username=' + id), partial = posts.length >= 100;
      return this.model({
        login: user.username, name: user.name, bio: user.summary, place: user.location, website: user.website_url, avatar: user.profile_image,
        since: Number((/\d{4}/.exec(user.joined_at) || [])[0]) || null,
        stats: [{ n: posts.length, one: 'Article', many: 'Articles', partial }, { n: sum(posts, 'public_reactions_count'), one: 'Reaction', many: 'Reactions', partial }, { n: sum(posts, 'comments_count'), one: 'Comment', many: 'Comments', partial }],
        mix: tally(posts.flatMap((p) => p.tag_list)),
        top: posts.slice().sort((a, b) => b.public_reactions_count - a.public_reactions_count).slice(0, 3).map((p) => ({ name: tidy(p.title), score: p.public_reactions_count })),
        activity: activity(posts.map((p) => Date.parse(p.published_at)), api.now(), { unit: 'article', days: YEAR, full: partial }),
      });
    }
  }
  return Dev;
});
