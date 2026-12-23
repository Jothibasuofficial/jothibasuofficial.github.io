/** The three shapes. */
JB.module('pg.handleCard.parts.SceneShapes', (JB) => {
  const CardSceneFacts = JB.require('pg.handleCard.parts.SceneFacts');

  class CardSceneShapes extends CardSceneFacts {
    /* ---------- shapes ---------- */
    wide() {
      const P = 64, floor = this.details ? 454 : this.H, f = this.details ? 1 : 1.16;
      const R = this.details ? 196 : 250, cx = this.W - P - R + (this.details ? 0 : 6), cy = floor / 2 + (this.details ? 6 : 0), w = cx - R - 52 - P;
      this.medallion(cx, cy, R);

      const name = 25 * f, big = this.headlineSize(w, 104 * f), small = 20 * f, lead = 30 * f, num = 42 * f, label = 17.5 * f;
      const bio = this.on('bio') && this.m.bio ? this.wrap(this.m.bio, small, 500, w, 2) : [];
      const rows = [name * 0.74, 20 * f + big * 0.76, big * 0.24 + small * 0.9 + 10 * f + (bio.length ? (bio.length - 1) * lead : 0), bio.length ? lead + 4 * f : 0, this.stats.length ? 38 * f + num * 0.74 + label * 1.6 : 0];
      let y = (floor - rows.reduce((a, b) => a + b, 0)) / 2 + (this.details ? 6 : 0);
      this.say(this.above, P, y += rows[0], name, 600, this.t.text, { max: w });
      this.headline(P, y += rows[1], big);
      y += rows[2];
      bio.forEach((l, i) => this.say(l, P, y - (bio.length - 1 - i) * lead, small, 500, this.t.text));
      this.say(this.meta, P, y += rows[3], small * (bio.length ? 0.92 : 1), 500, this.t.muted, { max: w });
      if (this.stats.length) this.statRow(P, y + rows[4] - label * 1.6, w, num, label, 40 * f, 1);

      if (this.details) { this.rule(P, this.W - P, floor + 4); this.detailRow(P, [500, 529, 555, 581].map((v) => v - 2), this.W - P * 2, 18, 72); }
    }

    portrait() {
      const P = 80, w = this.W - P * 2, mid = this.W / 2;
      let floor = this.H - 84;
      if (this.details) {
        const ys = [0, 1, 2, 3].map((i) => this.H - 78 - (3 - i) * 45);
        this.detailRow(P, ys, w, 30, 64);
        floor = ys[0] - 68;
        this.rule(P, this.W - P, floor);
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
