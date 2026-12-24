/**
 * GitHub: the user, up to 100 of their repositories and up to 100 public events.
 * The calendar and the activity overview of a profile are public, but GitHub does not let other pages read them. Two free
 * services pass them on: github-contributions-api (the calendar) and Jina Reader (the overview, straight from the profile).
 */
JB.module('pg.handleCard.sites.GitHub', (JB) => {
  const Site = JB.require('pg.handleCard.sites.Site');
  const { activity, tally, sum } = JB.require('pg.handleCard.profile');
  const { calendar, overview } = JB.require('pg.handleCard.year');
  const API = 'https://api.github.com/users/', CALENDAR = 'https://github-contributions-api.jogruber.de/v4/', READER = 'https://r.jina.ai/https://github.com/users/';
  const ONLY = { 'x-respond-with': 'html', 'x-target-selector': '[data-percentages]' }; // the one element that is needed

  class GitHub extends Site {
    constructor() {
      super({ id: 'github', name: 'GitHub', icon: 'fa-brands fa-github', home: 'github.com/', extras: ['calendar', 'overview'], years: true, valid: /^[a-z\d][a-z\d_-]{0,38}$/i, rule: 'Usernames use letters, numbers and hyphens, up to 39 characters.',
        labels: { mix: 'Languages', top: 'Top repositories', none: 'No public repositories yet' },
        limit: 'hourly limit', why: 'Without a sign-in, GitHub allows 60 requests an hour from one network, enough for about 20 new cards.' });
    }

    problem(status, header) {
      const wait = Number(header('retry-after')), reset = Number(header('x-ratelimit-reset'));
      if (status === 429 || (status === 403 && (wait || header('x-ratelimit-remaining') === '0'))) return { kind: 'rate-limit', wait: wait || 60, until: wait ? 0 : reset * 1000 };
      return super.problem(status, header);
    }

    async card(handle, api) {
      const id = API + encodeURIComponent(handle);
      const user = await api.json(id); // first and alone: an unknown name costs one request, not three
      const [repos, events] = await Promise.all([
        user.public_repos ? api.json(id + '/repos?per_page=100&sort=pushed') : [],
        api.maybe(id + '/events/public?per_page=100'), // the card is still true without it
      ]);
      return this.shape(user, repos, events, api.now());
    }

    /** As on the profile, private work included when its owner shows that. An owner can also turn the overview off. */
    year(handle, year, api) {
      const who = encodeURIComponent(handle);
      return {
        calendar: api.extra(CALENDAR + who + '?y=' + (year || 'last')).then((r) => {
          const all = r && r.status === 200 && JSON.parse(r.text);
          return all ? calendar(all.contributions.map((d) => ({ at: Date.parse(d.date), n: d.count, level: d.level })), api.now(), { year, total: all.total[year || 'lastYear'] }) : undefined;
        }).catch(api.missing),
        overview: api.extra(READER + who + '/contributions' + (year ? '?from=' + year + '-01-01&to=' + year + '-12-31' : ''), ONLY).then((r) => {
          if (r && r.status === 422) return null; // the profile has no such element
          const found = r && r.status === 200 && /data-percentages="([^"]+)"/.exec(r.text);
          return found ? overview(JSON.parse(found[1].replace(/&quot;/g, '"'))) : undefined;
        }).catch(api.missing),
      };
    }

    shape(user, repos, events, now) {
      const own = repos.filter((r) => !r.fork), partial = user.public_repos > repos.length; // only the 100 most recently updated are read
      const ranked = own.slice().sort((a, b) => b.stargazers_count - a.stargazers_count || Date.parse(b.pushed_at) - Date.parse(a.pushed_at));
      const avatar = user.avatar_url ? user.avatar_url + (user.avatar_url.includes('?') ? '&' : '?') + 's=288' : '';
      return this.model({
        login: user.login, name: user.name, bio: user.bio, place: user.location, website: user.blog, avatar,
        since: new Date(user.created_at).getUTCFullYear(),
        stats: [{ n: user.followers, one: 'Follower', many: 'Followers' }, { n: user.public_repos, one: 'Repo', many: 'Repos' }, { n: sum(own, 'stargazers_count'), one: 'Star', many: 'Stars', partial }],
        note: partial ? 'Stars are counted from the 100 most recently updated repositories.' : '',
        mix: tally(own.map((r) => r.language)),
        top: ranked.slice(0, 3).map((r) => ({ name: r.name, score: r.stargazers_count, note: r.language || '' })),
        activity: events && activity(events.map((e) => Date.parse(e.created_at)), now, { unit: 'event', full: events.length >= 100 }),
      });
    }
  }
  return GitHub;
});
