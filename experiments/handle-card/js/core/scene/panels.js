/** The year of contributions, and the activity overview. */
JB.module('pg.handleCard.parts.ScenePanels', (JB) => {
  const { fade } = JB.require('pg.handleCard.parts.SceneKit');
  const { calendarText, percent } = JB.require('pg.handleCard.year');
  const CardSceneFacts = JB.require('pg.handleCard.parts.SceneFacts');
  const LEVELS = [0, 0.32, 0.55, 0.78, 1]; // strength of the foil for a quiet to a busy day

  class CardScenePanels extends CardSceneFacts {
    /** Draws a panel, in quiet blocks while its facts are on their way. */
    panel(id, draw) { this.hush = !!this.m.pending || (this.m.waiting || []).includes(id); const out = draw(); this.hush = false; return out; }

    weeks() { return Math.ceil(this.m.calendar.levels.length / 7); }

    /** One square a day, a column for each week. All squares of a level are one path. `x`, `y`: top left; `step`: from day to day. */
    calendarGrid(x, y, step) {
      const s = step * 0.8, r = s * 0.24, days = ['', '', '', '', ''], n = (v) => v.toFixed(1), turn = (dx, dy) => 'a' + n(r) + ' ' + n(r) + ' 0 0 1 ' + n(dx * r) + ' ' + n(dy * r);
      const square = 'h' + n(s - 2 * r) + turn(1, 1) + 'v' + n(s - 2 * r) + turn(-1, 1) + 'h' + n(2 * r - s) + turn(-1, -1) + 'v' + n(2 * r - s) + turn(1, -1) + 'z';
      Array.from(this.m.calendar.levels).forEach((level, i) => { if (level !== '-') days[level] += 'M' + n(x + Math.floor(i / 7) * step + r) + ' ' + n(y + (i % 7) * step) + square; });
      const foil = this.foil(x, y, x + this.weeks() * step, y);
      days.forEach((d, level) => {
        if (d) this.nodes.push({ type: 'path', role: 'calendar', d, x: 0, y: 0, scale: 1, fill: level ? { line: foil.line, stops: foil.stops.map(([at, c]) => [at, fade(c, LEVELS[level])]) } : fade(this.t.text, 0.1) });
      });
    }

    /** Four arms from a centre, as on a GitHub profile. `r`: the length of an arm that stands for everything. */
    overviewArms(cx, cy, r, size) {
      const o = this.m.overview, arms = [[0, -1], [1, 0], [0, 1], [-1, 0]], quiet = this.hush;
      const path = (d, stroke, width, opacity) => this.nodes.push({ type: 'path', role: 'calendar', d, x: 0, y: 0, scale: 1, stroke, width, opacity });
      const to = (i, share) => (cx + arms[i][0] * r * share).toFixed(1) + ' ' + (cy + arms[i][1] * r * share).toFixed(1);
      path('M' + to(0, 1) + 'L' + to(2, 1) + 'M' + to(3, 1) + 'L' + to(1, 1), this.t.text, 1.5, 0.3);
      if (!quiet) {
        const most = Math.max(...o.map((k) => k.share)), d = 'M' + o.map((k, i) => to(i, k.share / most)).join('L') + 'Z', foil = this.foil(cx - r, cy - r, cx + r, cy + r);
        this.nodes.push({ type: 'path', role: 'calendar', d, x: 0, y: 0, scale: 1, fill: { line: foil.line, stops: foil.stops.map(([at, c]) => [at, fade(c, 0.28)]) } });
        path(d, foil, 2.5, 1);
        path(o.map((k, i) => 'M' + to(i, k.share / most) + 'h.01').join(''), foil, 8, 1);
      }
      const words = (i) => percent(o[i]) + ' ' + o[i].name;
      this.say(words(0), cx, cy - r - 9, size, 500, this.t.muted, { anchor: 'middle' });
      this.say(words(2), cx, cy + r + 9 + size * 0.74, size, 500, this.t.muted, { anchor: 'middle' });
      [[1, 'start', 1], [3, 'end', -1]].forEach(([i, anchor, side]) => {
        this.say(percent(o[i]), cx + side * (r + 12), cy - 3, size, 700, this.t.text, { anchor });
        this.say(o[i].name, cx + side * (r + 12), cy + size, size, 500, this.t.muted, { anchor });
      });
    }

    /** The same as four columns: a bar over a share over its name. `y`: baseline of the names. */
    overviewRow(x, y, w, big, small, gap) {
      const col = (w - gap * 3) / 4, h = small * 0.34, top = y - small * 1.5 - big * 0.74 - h * 3.4, foil = this.foil(x, 0, x + w, 0);
      const list = [3, 0, 2, 1].map((i) => this.m.overview[i]); // commits first when read as a row
      list.forEach((k, i) => {
        const at = x + i * (col + gap);
        this.rect(at, top, col, h, h / 2, fade(this.t.text, 0.12));
        if (k.share && !this.hush) this.rect(at, top, Math.max(h, col * k.share), h, h / 2, foil);
        this.say(percent(k), at, y - small * 1.5, big, 700, this.t.text);
        this.say(k.name, at, y, small, 500, this.t.muted, { max: col });
      });
      return top;
    }

    /** The band of the wide shape. `y`: its top. */
    panelRow(x, y, w) {
      const step = 13.4, size = 18, year = this.hasCalendar && this.weeks() * step, both = this.hasCalendar && this.hasOverview;
      if (this.hasCalendar) this.panel('calendar', () => {
        this.calendarGrid(both ? x : x + w - year, y + (both ? 48 : 39), step);
        if (both) { this.say(calendarText(this.m.calendar), x, y + 34, size, 500, this.t.muted, { max: year }); return; }
        this.say(this.m.calendar.total.toLocaleString('en-US'), x, y + 84, 42, 700, this.t.text);
        this.say(calendarText(this.m.calendar).replace(/^\S+ /, ''), x, y + 114, size, 500, this.t.muted, { max: w - year - 40 });
      });
      if (this.hasOverview) this.panel('overview', () => (both ? this.overviewArms(x + w - 166, y + 87, 42, 16) : this.overviewRow(x, y + 121, w, 34, size, 40)));
    }
  }

  return CardScenePanels;
});
