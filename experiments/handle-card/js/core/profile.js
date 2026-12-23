/** Profile: turns GitHub's public API answers into the small model a card needs. Pure. */
JB.module('pg.handleCard.profile', (JB) => {
  const O = JB.require('pg.handleCard.options');
  const DAY = 864e5;

  /** 950 -> "950", 1234 -> "1.2k", 240123 -> "240k" */
  function compact(n) {
    for (const [size, unit] of [[1e6, 'M'], [1e3, 'k']]) {
      if (n >= size * 0.9995) { const v = n / size; return (v < 99.95 ? String(Math.max(1, Math.floor(v * 10) / 10)) : String(Math.round(v))) + unit; }
    }
    return String(n);
  }
  const plural = (n, one, many) => compact(n) + ' ' + (n === 1 ? one : many);

  /** Share of repositories by main language: the top three, then the rest together. */
  function languages(repos) {
    const count = new Map();
    repos.forEach((r) => { if (r.language) count.set(r.language, (count.get(r.language) || 0) + 1); });
    const list = [...count].sort((a, b) => b[1] - a[1]);
    const total = list.reduce((s, x) => s + x[1], 0);
    const top = list.slice(0, 3).map(([name, n]) => ({ name, share: n / total }));
    const rest = list.slice(3).reduce((s, x) => s + x[1], 0);
    if (rest) top.push({ name: 'Other', share: rest / total });
    return top;
  }

  /**
   * Events counted into equal steps, oldest first. GitHub returns at most 100 per request, so for a very
   * busy account the bezel covers the time those 100 events span instead of the full 30 days.
   */
  function activity(events, now) {
    const times = events.map((e) => Date.parse(e.created_at)).filter((t) => t <= now && t > now - 30 * DAY);
    const capped = events.length >= 100;
    const span = capped ? Math.max(now - Math.min(...times, now), 36e5) : 30 * DAY;
    const steps = new Array(O.columns).fill(0);
    times.forEach((t) => { steps[Math.max(0, O.columns - 1 - Math.floor((now - t) / span * O.columns))]++; });
    return { steps, total: times.length, capped, days: Math.max(1, Math.round(span / DAY)) };
  }

  function shape(user, repos, events, now) {
    const own = repos.filter((r) => !r.fork);
    const ranked = own.slice().sort((a, b) => b.stargazers_count - a.stargazers_count || Date.parse(b.pushed_at) - Date.parse(a.pushed_at));
    return {
      login: user.login,
      name: (user.name || '').trim() || user.login,
      bio: (user.bio || '').replace(/\s+/g, ' ').trim(),
      place: (user.location || '').trim(),
      since: new Date(user.created_at).getUTCFullYear(),
      avatar: user.avatar_url,
      followers: user.followers,
      repos: user.public_repos,
      stars: own.reduce((s, r) => s + r.stargazers_count, 0),
      starsPartial: user.public_repos > repos.length, // only the 100 most recently updated are read
      languages: languages(own),
      top: ranked.slice(0, 3).map((r) => ({ name: r.name, stars: r.stargazers_count, language: r.language || '' })),
      activity: events ? activity(events, now) : null,
    };
  }

  const starsText = (m) => compact(m.stars) + (m.starsPartial ? '+' : '');

  function activityText(a) {
    if (!a) return 'Recent activity is not available';
    if (!a.total) return 'No public activity in the last 30 days';
    if (a.capped) return 'Last 100 public events, over ' + (a.days === 1 ? '1 day' : a.days + ' days');
    return plural(a.total, 'public event', 'public events') + ' in the last 30 days';
  }

  /** Plain text for chats and posts; also what a screen reader hears for the card. */
  function summary(m, show) {
    const on = (id) => !show || show.includes(id);
    const lines = [(m.name === m.login ? m.login : m.name + ' (@' + m.login + ')') + ' on GitHub since ' + m.since];
    if (on('bio') && m.bio) lines.push(m.bio);
    if (on('stats')) lines.push([plural(m.followers, 'follower', 'followers'), plural(m.repos, 'public repository', 'public repositories'), starsText(m) + (m.stars === 1 && !m.starsPartial ? ' star' : ' stars')].join(', '));
    if (on('languages') && m.languages.length) lines.push('Languages: ' + m.languages.map((l) => l.name + ' ' + Math.round(l.share * 100) + '%').join(', '));
    if (on('repos') && m.top.length) lines.push('Top repositories: ' + m.top.map((r) => r.name).join(', '));
    if (on('activity')) lines.push(activityText(m.activity));
    return lines.join('\n');
  }

  return { shape, languages, activity, compact, starsText, activityText, summary };
});
