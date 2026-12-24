/** Year: a contribution calendar and what the contributions were. Pure. */
JB.module('pg.handleCard.year', () => {
  const DAY = 864e5;

  /**
   * Days with contributions [{ at: ms, n, level }] as weeks: { year, total, levels }. Without a `year`, the last twelve months.
   * `levels` has one digit from 0 to 4 for each day and starts on a Sunday; days before 1 January are '-'. A site that has
   * no levels of its own gets them from its busiest day. `total` is what the site itself counts, when it says so.
   */
  function calendar(days, now, { year = null, total } = {}) {
    const last = Math.floor((year ? Date.UTC(year, 11, 31) : now) / DAY), first = year ? Date.UTC(year, 0, 1) / DAY : last - 364, start = first - (first + 4) % 7; // day 0 was a Thursday
    const blank = year ? first - start : 0; // squares before 1 January
    const count = new Array(last - start + 1).fill(0), level = [];
    days.forEach((d) => { const i = Math.floor(d.at / DAY) - start; if (i >= blank && i < count.length) { count[i] += d.n; level[i] = d.level; } });
    const peak = Math.max(...count, 1);
    return { year, total: total == null ? count.reduce((s, n) => s + n, 0) : total, levels: count.map((n, i) => (i < blank ? '-' : Math.min(4, level[i] == null ? Math.ceil(4 * n / peak) : level[i]))).join('') };
  }

  /** Shares of the four kinds of work from { name: percent }, or null when there was none. Clockwise from the top, as on GitHub. */
  const KINDS = ['Code review', 'Issues', 'Pull requests', 'Commits'];
  function overview(percents) {
    const list = KINDS.map((name) => ({ name, share: (Number(percents[name]) || 0) / 100 }));
    return list.some((k) => k.share) ? list : null;
  }

  const calendarText = (c) => c.total.toLocaleString('en-US') + (c.total === 1 ? ' contribution' : ' contributions') + ' in ' + (c.year || 'the last year');
  const percent = (part) => (part.share && part.share < 0.01 ? '<1%' : Math.round(part.share * 100) + '%');

  return { calendar, overview, calendarText, percent, KINDS };
});
