/** Bluesky: the profile and the last 100 posts, replies and reposts. */
JB.module('pg.handleCard.sites.Bluesky', (JB) => {
  const Site = JB.require('pg.handleCard.sites.Site');
  const { activity, tally, sum, tidy } = JB.require('pg.handleCard.profile');
  const API = 'https://public.api.bsky.app/xrpc/app.bsky.';

  class Bluesky extends Site {
    constructor() {
      super({ id: 'bluesky', name: 'Bluesky', icon: 'fa-solid fa-cloud', home: 'bsky.app/profile/', valid: /^([a-z\d][a-z\d-]*\.)+[a-z][a-z\d-]*$/i, rule: 'Handles look like name.bsky.social, or a domain of your own.', hint: 'name.bsky.social', mark: 'heart',
        labels: { mix: 'Last 100 posts', top: 'Most liked lately', none: 'No posts yet' } });
    }

    /** "name" is short for name.bsky.social. */
    bare(text) { const name = super.bare(text); return /^[a-z\d-]{3,18}$/i.test(name) ? name + '.bsky.social' : name; }
    problem(status, header, body) { return status === 400 && /not found|resolve handle|invalid/i.test(body && body.message) ? { kind: 'not-found' } : super.problem(status, header); }

    /** The image server refuses other sites; the member's own data server does not. */
    async picture(user, api) {
      const file = (user.avatar || '').split('/').pop().split('@')[0];
      if (!file || !user.did.startsWith('did:plc:')) return '';
      const doc = await api.maybe('https://plc.directory/' + user.did);
      const server = doc && (doc.service || []).find((s) => s.id === '#atproto_pds');
      return server ? server.serviceEndpoint + '/xrpc/com.atproto.sync.getBlob?did=' + user.did + '&cid=' + file : '';
    }

    async card(handle, api) {
      const id = encodeURIComponent(handle), user = await api.json(API + 'actor.getProfile?actor=' + id);
      if ((user.labels || []).some((l) => l.val === '!no-unauthenticated')) api.fail('private');
      const [feed, avatar] = await Promise.all([api.maybe(API + 'feed.getAuthorFeed?limit=100&filter=posts_with_replies&actor=' + id), this.picture(user, api)]);
      const list = feed ? feed.feed : [], own = list.filter((x) => !x.reason).map((x) => x.post);
      return this.model({
        login: user.handle, name: user.displayName, bio: user.description, avatar, since: user.createdAt ? new Date(user.createdAt).getUTCFullYear() : null,
        stats: [{ n: user.followersCount || 0, one: 'Follower', many: 'Followers' }, { n: user.postsCount || 0, one: 'Post', many: 'Posts' }, { n: sum(own, 'likeCount'), one: 'Like', many: 'Likes', partial: (user.postsCount || 0) > own.length }],
        note: (user.postsCount || 0) > own.length ? 'Likes are counted from the last 100 posts, replies and reposts.' : '',
        mix: tally(list.map((x) => (x.reason ? 'Reposts' : x.post.record.reply ? 'Replies' : 'Own posts'))),
        top: own.slice().sort((a, b) => b.likeCount - a.likeCount).slice(0, 3).map((p) => ({ name: tidy(p.record.text) || 'A post without words', score: p.likeCount })),
        activity: feed && activity(list.map((x) => Date.parse(x.reason ? x.reason.indexedAt : x.post.record.createdAt)), api.now(), { unit: 'post', full: list.length >= 100 }),
      });
    }
  }
  return Bluesky;
});
