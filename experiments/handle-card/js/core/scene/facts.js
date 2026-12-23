/** Numbers, shares and best work. */
JB.module('pg.handleCard.parts.SceneFacts', (JB) => {
  const { compact } = JB.require('pg.handleCard.profile');
  const { fade } = JB.require('pg.handleCard.parts.SceneKit');
  const CardSceneSeal = JB.require('pg.handleCard.parts.SceneSeal');

  const MARKS = { // what a score counts, 24 x 24
    star: 'M12 1.8l3.1 6.6 7.1.9-5.2 5 1.3 7.1L12 18l-6.3 3.4L7 14.3l-5.2-5 7.1-.9z',
    heart: 'M12 21.2C5.6 16.4 2 12.9 2 8.6 2 5.5 4.4 3.2 7.3 3.2c1.9 0 3.6 1 4.7 2.6 1.1-1.6 2.8-2.6 4.7-2.6 2.9 0 5.3 2.3 5.3 5.4 0 4.3-3.6 7.8-10 12.6z',
    up: 'M12 4.2l9.6 15.6H2.4z',
  };

  class CardSceneFacts extends CardSceneSeal {
    /** Numbers over labels from `x` in `dir`, made smaller together if they would not fit in `w`. `y`: baseline of the numbers. */
    statRow(x, y, w, big, small, gap, dir) {
      const width = ([v, l], k) => Math.max(this.measure(v, big * k, 700), this.measure(l, small, 500));
      const need = (k) => this.stats.reduce((s, e) => s + width(e, k), 0) + gap * k * (this.stats.length - 1);
      let k = 1;
      while (k > 0.5 && need(k) > w) k -= 0.02;
      const anchor = dir < 0 ? 'end' : 'start';
      let at = x;
      (dir < 0 ? this.stats.slice().reverse() : this.stats).forEach((e) => {
        this.say(e[0], at, y, big * k, 700, this.t.text, { anchor });
        this.say(e[1], at, y + small * 1.6, small, 500, this.t.muted, { anchor });
        at += (width(e, k) + gap * k) * dir;
      });
      return Math.abs(at - x) - gap * k;
    }

    percent(l) { return Math.round(l.share * 100) + '%'; }

    /** A bar over up to three rows; `ys` are four shared baselines. */
    languageColumn(x, ys, w, size) {
      const h = size * 0.45, gap = h * 0.35, room = w - gap * (this.m.mix.length - 1), y = ys[0] - size * 0.55;
      const inks = [this.t.foil[0], this.t.foil[1], this.t.foil[2], fade(this.t.text, 0.22)];
      let at = x;
      this.m.mix.forEach((l, i) => { const seg = room * l.share; this.rect(at, y, seg, h, Math.min(h / 2, seg / 2), this.m.pending ? this.quiet : inks[i]); at += seg + gap; });
      this.m.mix.slice(0, 3).forEach((l, i) => {
        const d = size * 0.56;
        if (!this.m.pending) this.rect(x, ys[i + 1] - d * 1.12, d, d, d / 2, inks[i]);
        const pw = this.say(this.percent(l), x + w, ys[i + 1], size, 500, this.t.muted, { anchor: 'end' });
        this.say(l.name, x + size * 1.15, ys[i + 1], size, 600, this.t.text, { max: w - pw - size * 2 });
      });
    }

    repoColumn(x, ys, w, size) {
      this.say(this.m.top.length ? this.site.labels.top : this.site.labels.none, x, ys[0], size, 500, this.t.muted, { max: w });
      this.m.top.forEach((r, i) => {
        const y = ys[i + 1];
        let used = 0;
        if (r.score) {
          used = this.say(compact(r.score), x + w, y, size, 600, this.t.text, { anchor: 'end' });
          if (!this.m.pending) this.nodes.push({ type: 'path', d: MARKS[this.site.mark], x: x + w - used - size * 1.14, y: y - size * 0.83, scale: size / 25, fill: this.t.foil[1] });
          used += size * 1.7;
        } else if (r.note) used = this.say(r.note, x + w, y, size, 500, this.t.muted, { anchor: 'end' }) + size;
        this.say(r.name, x, y, size, 600, this.t.text, { max: w - used });
      });
    }

    detailRow(x, ys, w, size, gap) {
      const both = this.hasLanguages && this.hasRepos, lw = both ? (w - gap) * 0.45 : w;
      if (this.hasLanguages) this.languageColumn(x, ys, lw, size);
      if (this.hasRepos) this.repoColumn(both ? x + lw + gap : x, ys, both ? w - lw - gap : w, size);
    }
  }

  return CardSceneFacts;
});
