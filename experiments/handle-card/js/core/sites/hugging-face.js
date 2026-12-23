/** Hugging Face: the profile, and the models, datasets and spaces it published. */
JB.module('pg.handleCard.sites.HuggingFace', (JB) => {
  const Site = JB.require('pg.handleCard.sites.Site');
  const { activity, shares, sum, YEAR } = JB.require('pg.handleCard.profile');
  const API = 'https://huggingface.co/api/';
  const KINDS = [['Models', 'models', 'numModels'], ['Datasets', 'datasets', 'numDatasets'], ['Spaces', 'spaces', 'numSpaces']];

  class HuggingFace extends Site {
    constructor() {
      super({ id: 'huggingface', name: 'Hugging Face', icon: 'fa-solid fa-face-smile', home: 'huggingface.co/', valid: /^[a-z\d][\w.-]{0,95}$/i, rule: 'Usernames use letters, numbers, dots, hyphens and underscores.', mark: 'heart',
        labels: { mix: 'Published', top: 'Most liked', none: 'Nothing published yet' } });
    }

    async card(handle, api) {
      const id = encodeURIComponent(handle), user = await api.json(API + 'users/' + id + '/overview');
      const lists = await Promise.all(KINDS.map(([, path, count]) => (user[count] ? api.json(API + path + '?limit=500&sort=likes&direction=-1&author=' + id) : [])));
      const all = lists.flat(), total = KINDS.reduce((s, [, , count]) => s + (user[count] || 0), 0);
      return this.model({
        login: user.user, name: user.fullname, bio: user.details, avatar: user.avatarUrl, since: user.createdAt ? new Date(user.createdAt).getUTCFullYear() : null,
        stats: [{ n: user.numFollowers || 0, one: 'Follower', many: 'Followers' }, { n: total, one: 'Repo', many: 'Repos' }, { n: sum(all, 'likes'), one: 'Like', many: 'Likes', partial: lists.some((l) => l.length >= 500) }],
        mix: shares(KINDS.map(([name, , count]) => [name, user[count] || 0])),
        top: all.slice().sort((a, b) => b.likes - a.likes).slice(0, 3).map((r) => ({ name: r.id.split('/').pop(), score: r.likes })),
        activity: activity(all.map((r) => Date.parse(r.createdAt)), api.now(), { unit: 'release', days: YEAR }),
      });
    }
  }
  return HuggingFace;
});
