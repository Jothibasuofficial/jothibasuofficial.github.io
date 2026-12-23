/** Hacker News: the member, their best 100 stories and their last 100 stories and comments. */
JB.module('pg.handleCard.sites.HackerNews', (JB) => {
  const Site = JB.require('pg.handleCard.sites.Site');
  const { activity, tally, sum, plain } = JB.require('pg.handleCard.profile');
  const SEARCH = 'https://hn.algolia.com/api/v1/', SLIM = '&hitsPerPage=100&attributesToHighlight=none&attributesToRetrieve=title,points,url,created_at_i';

  class HackerNews extends Site {
    constructor() {
      super({ id: 'hackernews', name: 'Hacker News', icon: 'fa-brands fa-hacker-news', home: 'news.ycombinator.com/user?id=', valid: /^[\w-]{2,15}$/, rule: 'Usernames use letters, numbers, hyphens and underscores, 2 to 15 characters.', mark: 'up', caseful: true, pictures: 'none',
        labels: { mix: 'Sites shared', top: 'Top stories', none: 'No stories yet' } });
    }

    async card(handle, api) {
      const user = await api.json('https://hacker-news.firebaseio.com/v0/user/' + encodeURIComponent(handle) + '.json');
      if (!user) api.fail('not-found');
      const [best, latest] = await Promise.all([api.json(SEARCH + 'search?tags=story,author_' + handle + SLIM), api.maybe(SEARCH + 'search_by_date?tags=(story,comment),author_' + handle + SLIM)]);
      const stories = best.hits.slice().sort((a, b) => b.points - a.points);
      const place = (url) => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch (e) { return ''; } };
      return this.model({
        login: user.id, bio: plain(user.about), since: new Date(user.created * 1000).getUTCFullYear(),
        stats: [{ n: user.karma, one: 'Karma', many: 'Karma' }, { n: best.nbHits, one: 'Story', many: 'Stories' }, { n: sum(stories, 'points'), one: 'Point', many: 'Points', partial: best.nbHits > stories.length }],
        mix: tally(stories.map((s) => place(s.url))),
        top: stories.slice(0, 3).map((s) => ({ name: s.title, score: s.points })),
        activity: latest && activity(latest.hits.map((h) => h.created_at_i * 1000), api.now(), { unit: 'post', full: latest.nbHits > 100 }),
      });
    }
  }
  return HackerNews;
});
