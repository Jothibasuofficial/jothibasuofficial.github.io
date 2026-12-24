/** The three shapes. */
JB.module('pg.handleCard.parts.SceneShapes', (JB) => {
  const CardScenePanels = JB.require('pg.handleCard.parts.ScenePanels');

  const { calendarText } = JB.require('pg.handleCard.year');

  class CardSceneShapes extends CardScenePanels {
    /* ---------- shapes ---------- */
    wide() {
      const P = 64, BAND = 170, low = this.details || this.panels, floor = low ? 454 : this.H, f = low ? 1 : 1.16;
      const R = low ? 196 : 250, cx = this.W - P - R + (low ? 0 : 6), cy = floor / 2 + (low ? 6 : 0), w = cx - R - 52 - P;
      this.medallion(cx, cy, R);

      const name = 25 * f, big = this.headlineSize(w, 104 * f), small = 20 * f, lead = 30 * f, num = 42 * f, label = 17.5 * f;
      const bio = this.on('bio') && this.m.bio ? this.wrap(this.m.bio, small, 500, w, 2) : [];
      const rows = [name * 0.74, 20 * f + big * 0.76, big * 0.24 + small * 0.9 + 10 * f + (bio.length ? (bio.length - 1) * lead : 0), bio.length ? lead + 4 * f : 0, this.stats.length ? 38 * f + num * 0.74 + label * 1.6 : 0];
      let y = (floor - rows.reduce((a, b) => a + b, 0)) / 2 + (low ? 6 : 0);
      this.say(this.above, P, y += rows[0], name, 600, this.t.text, { max: w });
      this.headline(P, y += rows[1], big);
      y += rows[2];
      bio.forEach((l, i) => this.say(l, P, y - (bio.length - 1 - i) * lead, small, 500, this.t.text));
      this.say(this.meta, P, y += rows[3], small * (bio.length ? 0.92 : 1), 500, this.t.muted, { max: w });
      if (this.stats.length) this.statRow(P, y + rows[4] - label * 1.6, w, num, label, 40 * f, 1);

      let top = floor + 4;
      if (this.panels) { this.rule(P, this.W - P, top); this.panelRow(P, top, this.W - P * 2); top += BAND; }
      if (this.details) { this.rule(P, this.W - P, top); this.detailRow(P, [40, 69, 95, 121].map((v) => top + v), this.W - P * 2, 18, 72); }
      if (this.panels && this.details) this.H += BAND; // one band fits, two need a taller card
    }

    portrait() {
      const P = 80, w = this.W - P * 2, mid = this.W / 2, step = this.hasCalendar ? w / this.weeks() : 0;
      const need = (this.hasCalendar ? step * 7 + 41 : 0) + (this.hasOverview ? 92 : 0) + (this.hasCalendar && this.hasOverview ? 46 : 0) + 94;
      if (this.panels) this.H += Math.round(this.details ? need : Math.max(0, need - 300)); // hidden details leave their room
      let floor = this.H - 84;
      if (this.details) {
        const ys = [0, 1, 2, 3].map((i) => this.H - 78 - (3 - i) * 45);
        this.detailRow(P, ys, w, 30, 64);
        floor = ys[0] - 68;
        this.rule(P, this.W - P, floor);
        floor -= 48;
      }
      if (this.panels) {
        if (this.hasOverview) floor = this.panel('overview', () => this.overviewRow(P, floor, w, 34, 25, 32)) - (this.hasCalendar ? 46 : 0);
        if (this.hasCalendar) this.panel('calendar', () => { floor -= step * 7; this.calendarGrid(P, floor, step); this.say(calendarText(this.m.calendar), P, floor -= 20, 29, 500, this.t.muted, { max: w }); floor -= 21; });
        this.rule(P, this.W - P, floor -= 46);
        floor -= 48;
      }
      if (this.stats.length) {
        const step = w / this.stats.length;
        const num = Math.min(62, ...this.stats.map(([v]) => 62 * (step - 34) / this.measure(v, 62, 700)));
        const small = Math.max(21, Math.min(28, ...this.stats.map(([, l]) => 28 * (step - 12) / this.measure(l, 28, 500))));
        this.stats.forEach(([v, l], i) => { const x = P + step * (i + 0.5); this.say(v, x, floor - 46, num, 700, this.t.text, { anchor: 'middle' }); this.say(l, x, floor, small, 500, this.t.muted, { anchor: 'middle', max: step - 12 }); });
        floor -= 46 + 62 * 0.74 + 40;
      }
      const big = this.headlineSize(w, 124);
      const bio = this.on('bio') && this.m.bio ? this.wrap(this.m.bio, 32, 500, w, 2) : [];
      const text = 28 + 24 + big + 30 + (bio.length ? bio.length * 45 + 6 : 0) + 24;
      const R = Math.min(330, (floor - text - 38 - 58) / 2);
      const top = 58 + (floor - 58 - text - 38 - R * 2) / 2;
      this.medallion(mid, top + R, R);
      let y = top + R * 2 + 38 + 28;
      this.say(this.above, mid, y, 36, 600, this.t.text, { anchor: 'middle', max: w });
      this.headline(mid, y += 24 + big * 0.78, big, 'middle');
      y += big * 0.22 + 30 + 14;
      bio.forEach((l, i) => this.say(l, mid, y + i * 45, 32, 500, this.t.text, { anchor: 'middle' }));
      this.say(this.meta, mid, y + (bio.length ? bio.length * 45 + 4 : 0), 29, 500, this.t.muted, { anchor: 'middle', max: w });
    }

    strip() {
      const R = 122, cx = 40 + R, mid = this.H / 2, x = cx + R + 40, right = this.W - 56;
      this.medallion(cx, mid, R);
      const used = this.stats.length ? this.statRow(right, mid + 8, 470, 46, 20, 38, -1) + 48 : 0;
      const w = right - used - x, big = this.headlineSize(w, 92);
      const top = mid - (24 * 0.74 + 16 + big * 0.98) / 2;
      this.say(this.above, x, top + 18, 24, 600, this.t.muted, { max: w });
      this.headline(x, top + 18 + 16 + big * 0.76, big);
    }
  }

  return CardSceneShapes;
});
