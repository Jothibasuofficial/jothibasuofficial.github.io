/** Answers in the shape the sites gave on 23 December 2026, cut down to the fields the cards read. */
const NOW = Date.parse('2026-12-23T12:00:00Z');
const iso = (days) => new Date(NOW - days * 864e5).toISOString(), secs = (days) => Math.floor(NOW / 1000 - days * 86400);
const PLC = 'did:plc:abc';
const post = (text, likeCount, days, more) => ({ post: { likeCount, record: { text, createdAt: iso(days), ...more } } });

/** [part of the address, body, headers] in the order they are tried. */
module.exports = [
  ['gitlab.com/api/v4/users?username=ada', [{ id: 7, username: 'ada', name: 'Ada L', avatar_url: 'https://gitlab.com/x.png' }]],
  ['gitlab.com/api/v4/users?username=', []],
  ['users/7/projects', [{ id: 1, name: 'engine', star_count: 41, forks_count: 3 }, { id: 2, name: 'notes', star_count: 2, forks_count: 0 }, { id: 3, name: 'copy', star_count: 900, forks_count: 9, forked_from_project: { id: 9 } }], { 'x-total': '3' }],
  ['users/7/events', [1, 2, 2].map((d) => ({ created_at: iso(d) }))],
  ['projects/1/languages', { Ruby: 90, Shell: 10 }], ['projects/2/languages', { Go: 100 }],

  ['codeberg.org/api/v1/users/ada/repos', [{ name: 'a', language: 'Go', stars_count: 1 }, { name: 'b', language: 'C', stars_count: 5 }, { name: 'c', language: 'C', stars_count: 99, fork: true }], { 'x-total-count': '120' }],
  ['codeberg.org/api/v1/users/ada/heatmap', [{ timestamp: secs(0.1), contributions: 3 }, { timestamp: secs(200), contributions: 8 }]],
  ['codeberg.org/api/v1/users/ada', { login: 'ada', full_name: '', description: 'Engines', location: 'London', website: 'ada.example', created: '2022-11-26T18:56:24+01:00', followers_count: 50 }],

  ['dev.to/api/users/by_username?url=ada', { username: 'ada', name: 'Ada', summary: ' Notes  on engines ', location: '', website_url: 'javascript:alert(1)', joined_at: 'Dec 30, 2019', profile_image: 'https://media2.dev.to/ada.webp' }],
  ['dev.to/api/articles', [{ title: 'Small', public_reactions_count: 2, comments_count: 1, tag_list: ['node'], published_at: iso(400) }, { title: 'Big', public_reactions_count: 70, comments_count: 4, tag_list: ['node', 'docker'], published_at: iso(20) }]],

  ['stackexchange.com/2.3/users/22/answers', { items: [{ title: 'What&#39;s <T> for?', score: 11946 }], has_more: true }],
  ['stackexchange.com/2.3/users/22/tags', { items: [{ name: 'c#', count: 30 }, { name: 'java', count: 10 }] }],
  ['stackexchange.com/2.3/users/22/posts', { items: [{ creation_date: secs(3) }, { creation_date: secs(90) }], has_more: false }],
  ['stackexchange.com/2.3/users', { items: [{ user_id: 22, display_name: 'Jon &amp; Co', reputation: 1530928, answer_count: 35807, badge_counts: { gold: 1 }, about_me: '<p>Author of <a href="x">C# in Depth</a>, and more</p>', location: 'Reading', website_url: 'http://csharpindepth.com', profile_image: 'https://www.gravatar.com/avatar/6', creation_date: 1222430705 }] }],

  ['huggingface.co/api/users/ada/overview', { user: 'ada', fullname: 'Ada', details: '<3 engines', avatarUrl: 'https://cdn-avatars.huggingface.co/a.webp', numFollowers: 9, numModels: 2, numDatasets: 0, numSpaces: 1, createdAt: '2019-11-23T17:38:57.000Z' }],
  ['huggingface.co/api/models', [{ id: 'ada/tiny', likes: 3, createdAt: iso(5) }, { id: 'ada/large', likes: 40, createdAt: iso(500) }]],
  ['huggingface.co/api/spaces', [{ id: 'ada/demo', likes: 9, createdAt: iso(9) }]],

  ['getProfile?actor=ada.bsky.social', { did: PLC, handle: 'ada.bsky.social', displayName: '', avatar: 'https://cdn.bsky.app/img/avatar/plain/did:plc:abc/bafk@jpeg', description: 'Hi', followersCount: 12, postsCount: 4, createdAt: '2023-05-01T00:00:00Z' }],
  ['getProfile?actor=hidden.bsky.social', { did: PLC, handle: 'hidden.bsky.social', labels: [{ val: '!no-unauthenticated' }] }],
  ['getAuthorFeed', { feed: [post('Hello\nworld', 7, 1), post('', 9, 2), post('yes', 0, 3, { reply: {} }), { ...post('theirs', 5000, 40), reason: { indexedAt: iso(4) } }] }],
  ['plc.directory/' + PLC, { service: [{ id: '#atproto_pds', serviceEndpoint: 'https://pds.example' }] }],

  ['firebaseio.com/v0/user/Ada.json', { id: 'Ada', karma: 157, about: 'Bug fixer.<p>More', created: 1160418092 }],
  ['firebaseio.com/v0/user/', null],
  ['algolia.com/api/v1/search?', { nbHits: 2, hits: [{ title: 'Low', points: 4, url: 'https://www.a.example/x' }, { title: 'High', points: 90, url: null }] }],
  ['algolia.com/api/v1/search_by_date', { nbHits: 2, hits: [{ created_at_i: secs(1) }, { created_at_i: secs(60) }] }],
];
