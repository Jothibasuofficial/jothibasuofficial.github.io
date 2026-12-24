/** Profile: the small, site-independent model behind a card, and the sums and words made from it. Pure. */
JB.module('pg.handleCard.profile', (JB) => {
  const O = JB.require('pg.handleCard.options');
  const { calendarText, percent } = JB.require('pg.handleCard.year');
  const DAY = 864e5, MONTH = 30, YEAR = 365;

  /** 950 -> "950", 1234 -> "1.2k", 240123 -> "240k" */
  function compact(n) {
    for (const [size, unit] of [[1e6, 'M'], [1e3, 'k']]) {
      if (n >= size * 0.9995) { const v = n / size; return (v < 99.95 ? String(Math.max(1, Math.floor(v * 10) / 10)) : String(Math.round(v))) + unit; }
    }
    return String(n);
  }

  const tidy = (text) => String(text == null ? '' : text).replace(/\s+/g, ' ').trim();

  /** HTML from a site as one tidy line of plain text. */
  const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
  function plain(text) {
    return String(text == null ? '' : text).replace(/<\/?(p|a|br|b|i|em|strong|ul|ol|li|code|pre|div|span|h\d|hr|blockquote)\b[^>]*>/gi, ' ')
      .replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (all, hex, dec, name) => (hex || dec ? String.fromCodePoint(Math.min(parseInt(hex || dec, hex ? 16 : 10), 0x10ffff)) : NAMED[name.toLowerCase()] || all))
      .replace(/\s+/g, ' ').replace(/ (?=[,.;:!?)])/g, '').trim();
  }

  const sum = (list, key) => list.reduce((s, x) => s + (Number(x[key]) || 0), 0);

  /** Shares of a whole from [name, amount] pairs: the top three, then the rest together. */
  function shares(pairs) {
    const list = pairs.filter(([name, n]) => name && n > 0).sort((a, b) => b[1] - a[1]), total = list.reduce((s, x) => s + x[1], 0);
    const top = list.slice(0, 3).map(([name, n]) => ({ name, share: n / total }));
    const rest = list.slice(3).reduce((s, x) => s + x[1], 0);
    return rest ? top.concat({ name: 'Other', share: rest / total }) : top;
  }
  function tally(names) {
    const count = new Map();
    names.forEach((name) => { if (name) count.set(name, (count.get(name) || 0) + 1); });
    return shares([...count]);
  }

  /**
   * Moments (in ms) counted into equal steps, oldest first. `full`: the site returned as many as it does in one
   * answer, so there may be more; the bezel then covers the time those span instead of all `days`.
   */
  function activity(times, now, { unit, days = MONTH, full = false }) {
    const known = times.filter((t) => t <= now && t > now - days * DAY);
    const span = full && known.length === times.length ? Math.max(now - Math.min(...known, now), 36e5) : days * DAY;
    const steps = new Array(O.columns).fill(0);
    known.forEach((t) => { steps[Math.max(0, O.columns - 1 - Math.floor((now - t) / span * O.columns))]++; });
    return { steps, unit, total: known.length, capped: span < days * DAY, days: Math.max(1, Math.round(span / DAY)) };
  }

  const count = (s) => compact(s.n) + (s.partial ? '+' : '');
  const label = (s) => (s.n === 1 && !s.partial ? s.one : s.many);
  const units = (a) => a.unit + (a.total === 1 && !a.capped ? '' : 's');
  const period = (a, short) => (a.days === YEAR ? (short ? '1 year' : '12 months') : a.days === 1 ? '1 day' : a.days + ' days');

  function activityText(a) {
    if (!a) return 'Recent activity is not available';
    if (!a.total) return 'No public activity in the last ' + period(a);
    if (a.capped) return 'Last ' + a.total + ' public ' + units(a) + ', over ' + period(a);
    return compact(a.total) + ' public ' + units(a) + ' in the last ' + period(a);
  }

  /** Plain text for chats and posts; also what a screen reader hears for the card. */
  function summary(m, site, show) {
    const on = (id) => !show || show.includes(id), here = (id) => on(id) && m[id] && !(m.waiting || []).includes(id);
    const lines = [(m.name === m.login ? m.login : m.name + ' (@' + m.login + ')') + ' on ' + site.name + (m.since ? ' since ' + m.since : '')];
    if (on('bio') && m.bio) lines.push(m.bio);
    if (on('stats')) lines.push(m.stats.map((s) => count(s) + ' ' + label(s).toLowerCase()).join(', '));
    if (on('languages') && m.mix.length) lines.push(site.labels.mix + ': ' + m.mix.map((l) => l.name + ' ' + Math.round(l.share * 100) + '%').join(', '));
    if (on('repos') && m.top.length) lines.push(site.labels.top + ': ' + m.top.map((r) => r.name).join(', '));
    if (here('calendar')) lines.push(calendarText(m.calendar));
    if (here('overview')) lines.push('Activity overview: ' + m.overview.slice().sort((a, b) => b.share - a.share).map((k) => k.name + ' ' + percent(k)).join(', '));
    if (on('activity')) lines.push(activityText(m.activity));
    return lines.join('\n');
  }

  return { compact, tidy, plain, sum, shares, tally, activity, count, label, units, period, activityText, summary, YEAR };
});
