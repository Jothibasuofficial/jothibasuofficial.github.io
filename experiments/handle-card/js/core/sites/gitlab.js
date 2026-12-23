/** GitLab: public projects by stars, the languages of the five most starred, and up to 100 events. */
JB.module('pg.handleCard.sites.GitLab', (JB) => {
  const Site = JB.require('pg.handleCard.sites.Site');
  const { activity, shares, sum } = JB.require('pg.handleCard.profile');
  const API = 'https://gitlab.com/api/v4/';

  class GitLab extends Site {
    constructor() {
      super({ id: 'gitlab', name: 'GitLab', icon: 'fa-brands fa-gitlab', home: 'gitlab.com/', valid: /^[a-z\d_][\w.-]{0,60}$/i, rule: 'Usernames use letters, numbers, dots, hyphens and underscores.',
        labels: { mix: 'Languages', top: 'Top projects', none: 'No public projects yet' }, pictures: false });
    }

    async card(handle, api) {
      const [user] = await api.json(API + 'users?username=' + encodeURIComponent(handle));
      if (!user) api.fail('not-found');
      const [projects, events] = await Promise.all([api.page(API + 'users/' + user.id + '/projects?per_page=100&order_by=star_count'), api.maybe(API + 'users/' + user.id + '/events?per_page=100')]);
      const own = projects.body.filter((p) => !p.forked_from_project), total = Number(projects.header('x-total')) || projects.body.length;
      const languages = await Promise.all(own.slice(0, 5).map((p) => api.maybe(API + 'projects/' + p.id + '/languages')));
      const parts = new Map();
      languages.forEach((l) => Object.entries(l || {}).forEach(([name, percent]) => parts.set(name, (parts.get(name) || 0) + percent)));
      return this.model({
        login: user.username, name: user.name,
        stats: [{ n: total, one: 'Project', many: 'Projects' }, { n: sum(own, 'star_count'), one: 'Star', many: 'Stars', partial: total > projects.body.length }, { n: sum(own, 'forks_count'), one: 'Fork', many: 'Forks', partial: total > projects.body.length }],
        mix: shares([...parts]),
        top: own.slice(0, 3).map((p) => ({ name: p.name, score: p.star_count })),
        activity: events && activity(events.map((e) => Date.parse(e.created_at)), api.now(), { unit: 'event', full: events.length >= 99 }), // sometimes one short of a page
      });
    }
  }
  return GitLab;
});
