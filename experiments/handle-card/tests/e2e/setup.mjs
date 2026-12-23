/** Runs in the page before its own scripts. window.gh.mode: 'ok' | 'limit' | 'offline'. */
function stub() {
  const real = window.fetch.bind(window);
  const ago = (d) => new Date(Date.now() - d * 864e5).toISOString();
  const people = {
    mira: { login: 'Mira', name: 'Mira <b>S</b>', bio: 'Compiler engineer.', location: 'Copenhagen', followers: 24013, public_repos: 2, created_at: '2011-01-20T10:00:00Z' },
    jothibasuofficial: { login: 'Jothibasuofficial', name: 'Jothi Basu', bio: null, location: null, followers: 4, public_repos: 2, created_at: '2016-03-30T17:20:40Z' },
    newbie: { login: 'newbie', name: null, bio: null, location: null, followers: 0, public_repos: 0, created_at: '2026-01-01T00:00:00Z' },
  };
  const gh = window.gh = { mode: 'ok', calls: 0, wait: 0 };
  gh.sites = { // the first match answers
    'dev.to/api/users/by_username?url=ada': { username: 'ada', name: 'Ada L', summary: 'Notes on engines', website_url: 'https://ada.example/', joined_at: 'Dec 30, 2019', profile_image: 'https://avatars.githubusercontent.com/u/9' },
    'dev.to/api/users/': { error: 'not found' },
    'dev.to/api/articles': [{ title: 'An analytical engine', public_reactions_count: 70, comments_count: 4, tag_list: ['node'], published_at: ago(20) }],
    'gitlab.com/api/v4/users?username=ada': [{ id: 7, username: 'ada', name: 'Ada L' }],
    'gitlab.com/api/v4/users/7/projects': [{ id: 1, name: 'engine', star_count: 41, forks_count: 3 }],
    'gitlab.com/api/v4/users/7/events': [{ created_at: ago(1) }],
    'gitlab.com/api/v4/projects/1/languages': { Ruby: 100 },
  };
  window.fetch = async (input, init) => {
    const url = new URL(input, location.href);
    if (url.hostname === 'avatars.githubusercontent.com') return real('data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="288" height="288"><rect width="288" height="288" fill="#0a7"/></svg>'));
    const other = Object.keys(gh.sites).find((part) => url.href.includes(part));
    if (other) return new Response(JSON.stringify(gh.sites[other]), { status: gh.sites[other].error ? 404 : 200 });
    if (url.hostname !== 'api.github.com') return real(input, init);
    gh.calls++;
    if (gh.wait) await new Promise((r) => setTimeout(r, gh.wait));
    if (gh.mode === 'offline') throw new TypeError('Failed to fetch');
    if (gh.mode === 'limit') return new Response('{}', { status: 403, headers: { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': String(Math.floor(Date.now() / 1000) + 1200) } });
    const [, , name, part] = url.pathname.split('/');
    const user = people[decodeURIComponent(name).toLowerCase()];
    if (!user) return new Response('{}', { status: 404 });
    const body = part === 'repos' ? [{ name: 'tinylex', language: 'Zig', stargazers_count: 845, pushed_at: ago(2), fork: false }, { name: 'sable', language: 'Rust', stargazers_count: 12, pushed_at: ago(3), fork: false }]
      : part === 'events' ? [1, 1, 4, 9, 20].map((d) => ({ created_at: ago(d) })) : { ...user, avatar_url: 'https://avatars.githubusercontent.com/u/1?v=4' };
    return new Response(JSON.stringify(user.public_repos || part !== 'events' ? body : []), { status: 200 });
  };
}

export default async function (t) {
  const { page, url } = t;
  const at = t.at = (q) => url('handle-card/index.html' + (q || ''));
  const ready = t.ready = (handle) => page.waitFor(`(document.querySelector('.hc-handle')||{}).textContent === '${handle}' && !document.querySelector('.hc-card.loading') && !document.querySelector('#hc-stage[aria-busy]')`, 8000);
  const open = t.open = async (q, handle) => { await page.goto(at(q && q + '&edit'), { waitFor: 'jb' }); await ready(handle); };
  const query = t.query = () => page.eval(`location.search.replace('&edit', '')`); // the editor marks its own address
  const viewBox = t.viewBox = () => page.eval(`document.querySelector('#hc-card svg').getAttribute('viewBox')`);
  const clipboard = t.clipboard = () => page.eval('window.copied');

  await page.s.send('Page.addScriptToEvaluateOnNewDocument', { source: `(${stub})();` + `Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t) => { if (window.noCopy) throw new Error('blocked'); window.copied = t; }, write: async (items) => { const b = await items[0].getType('image/png'); window.copiedImage = b.type + (b.size > 50000); } } });` });
}
