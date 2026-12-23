/** Stack Overflow: names are not unique there, so a name finds the member with the most reputation and the link keeps the number. */
JB.module('pg.handleCard.sites.StackOverflow', (JB) => {
  const Site = JB.require('pg.handleCard.sites.Site');
  const { activity, shares, plain, YEAR } = JB.require('pg.handleCard.profile');
  const API = 'https://api.stackexchange.com/2.3/users';
  const FIELDS = 'site=stackoverflow&filter=!)DlgOcSCFDnpn(pZf0LMaXEoOfqfeiy8hhg87ucPRCBuhV'; // a saved list of just the fields used here

  class StackOverflow extends Site {
    constructor() {
      super({ id: 'stackoverflow', name: 'Stack Overflow', icon: 'fa-brands fa-stack-overflow', home: 'stackoverflow.com/users/', valid: /^[^<>/\\?#&%]{1,40}$/, rule: 'Enter a display name, a user number or the address of the profile.', hint: 'name or number', mark: 'up',
        labels: { mix: 'Top tags', top: 'Top answers', none: 'No answers yet' },
        limit: 'daily limit', why: 'Without a sign-in, Stack Overflow allows 300 requests a day from one network, enough for about 75 new cards.' });
    }

    problem(status, header, body) {
      if (body && body.error_id === 502) return { kind: 'rate-limit', wait: Number((/(\d+) seconds/.exec(body.error_message) || [])[1]) || 3600 };
      return status === 400 ? { kind: 'not-found' } : super.problem(status, header);
    }

    async card(handle, api) {
      const found = await api.json(/^\d+$/.test(handle) ? API + '/' + handle + '?' + FIELDS : API + '?pagesize=1&order=desc&sort=reputation&inname=' + encodeURIComponent(handle) + '&' + FIELDS);
      const user = found.items[0];
      if (!user) api.fail('not-found');
      const ask = (what) => api.maybe(API + '/' + user.user_id + '/' + what + '&order=desc&' + FIELDS);
      const [answers, tags, posts] = await Promise.all([ask('answers?sort=votes&pagesize=3'), ask('tags?sort=popular&pagesize=10'), ask('posts?sort=creation&pagesize=100')]);
      return this.model({
        handle: String(user.user_id), login: plain(user.display_name), bio: plain(user.about_me), place: plain(user.location), website: user.website_url, avatar: user.profile_image, since: new Date(user.creation_date * 1000).getUTCFullYear(),
        stats: [{ n: user.reputation, one: 'Reputation', many: 'Reputation' }, { n: user.answer_count, one: 'Answer', many: 'Answers' }, { n: user.badge_counts.gold, one: 'Gold badge', many: 'Gold badges' }],
        mix: tags ? shares(tags.items.map((t) => [t.name, t.count])) : [],
        top: answers ? answers.items.map((a) => ({ name: plain(a.title), score: a.score })) : [],
        activity: posts && activity(posts.items.map((p) => p.creation_date * 1000), api.now(), { unit: 'post', days: YEAR, full: posts.has_more }),
      });
    }
  }
  return StackOverflow;
});
