/** Codeberg: the user, up to 50 repositories and the contribution calendar. */
JB.module('pg.handleCard.sites.Codeberg', (JB) => {
  const Site = JB.require('pg.handleCard.sites.Site');
  const { activity, tally, sum } = JB.require('pg.handleCard.profile');
  const { calendar } = JB.require('pg.handleCard.year');
  const API = 'https://codeberg.org/api/v1/users/';

  class Codeberg extends Site {
    constructor() {
      super({ id: 'codeberg', name: 'Codeberg', icon: 'fa-solid fa-mountain', home: 'codeberg.org/', valid: /^[a-z\d_][\w.-]{0,39}$/i, rule: 'Usernames use letters, numbers, dots, hyphens and underscores, up to 40 characters.',
        labels: { mix: 'Languages', top: 'Top repositories', none: 'No public repositories yet' }, pictures: false, extras: ['calendar'] });
    }

    async card(handle, api) {
      const id = API + encodeURIComponent(handle), user = await api.json(id);
      const [repos, days] = await Promise.all([api.page(id + '/repos?limit=50'), api.maybe(id + '/heatmap')]);
      const own = repos.body.filter((r) => !r.fork), total = Number(repos.header('x-total-count')) || repos.body.length;
      return this.model({
        login: user.login, name: user.full_name, bio: user.description, place: user.location, website: user.website, since: new Date(user.created).getUTCFullYear(),
        stats: [{ n: user.followers_count, one: 'Follower', many: 'Followers' }, { n: total, one: 'Repo', many: 'Repos' }, { n: sum(own, 'stars_count'), one: 'Star', many: 'Stars', partial: total > repos.body.length }],
        mix: tally(own.map((r) => r.language)),
        top: own.sort((a, b) => b.stars_count - a.stars_count).slice(0, 3).map((r) => ({ name: r.name, score: r.stars_count, note: r.language })),
        activity: days && activity(days.flatMap((d) => new Array(d.contributions).fill(d.timestamp * 1000)), api.now(), { unit: 'contribution' }),
        calendar: days && calendar(days.map((d) => ({ at: d.timestamp * 1000, n: d.contributions })), api.now()),
      });
    }
  }
  return Codeberg;
});
