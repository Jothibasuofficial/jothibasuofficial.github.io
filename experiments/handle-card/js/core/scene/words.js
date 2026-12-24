/** Fitting and setting text. */
JB.module('pg.handleCard.parts.SceneWords', (JB) => {
  const { fade, TRACK } = JB.require('pg.handleCard.parts.SceneKit');

  class CardSceneWords {
    constructor(m, opts, measure) { this.m = m; this.opts = opts; this.measure = measure; }

    on(id) { return this.shape.fits.includes(id) && this.opts.show.includes(id); }

    /* ---------- words ---------- */
    clip(text, size, weight, max) {
      if (this.measure(text, size, weight) <= max) return text;
      const chars = Array.from(text);
      while (chars.length && this.measure(chars.join('').trimEnd() + '…', size, weight) > max) chars.pop();
      return chars.join('').trimEnd() + '…';
    }

    wrap(text, size, weight, max, lines) {
      const out = []; let line = '';
      const words = text.split(' ');
      for (let i = 0; i < words.length; i++) {
        const next = line ? line + ' ' + words[i] : words[i];
        if (!line || this.measure(next, size, weight) <= max) { line = next; continue; }
        if (out.length === lines - 1) { line = [line].concat(words.slice(i)).join(' '); break; }
        out.push(line); line = words[i];
      }
      return out.concat(line).map((l) => this.clip(l, size, weight, max));
    }

    /** One line of text; returns its width. */
    say(text, x, y, size, weight, fill, o) {
      const { anchor = 'start', max = Infinity } = o || {};
      const s = this.clip(text, size, weight, max), w = this.measure(s, size, weight);
      const left = anchor === 'end' ? x - w : anchor === 'middle' ? x - w / 2 : x;
      if (this.m.pending || this.hush) this.nodes.push({ type: 'rect', x: left, y: y - size * 0.72, w, h: size * 0.72, r: size * 0.2, fill: this.quiet });
      else this.nodes.push({ type: 'text', x, y, text: s, size, weight, fill, anchor });
      return w;
    }

    rect(x, y, w, h, r, fill) { return this.nodes.push({ type: 'rect', x, y, w, h, r, fill }); }

    rule(x1, x2, y) { return this.rect(x1, y, x2 - x1, 1.5, 0, { line: [x1, 0, x2, 0], stops: [[0, this.hair], [0.75, this.hair], [1, fade(this.t.text, 0.02)]] }); }

    headlineSize(max, largest) { return Math.min(largest, max / (this.measure(this.m.login, 100, 800) / 100 + TRACK * this.m.login.length)); }

    headline(x, y, size, anchor) {
      // letter spacing also trails the last letter, so centred text is nudged by half of it
      this.nodes.push({ type: 'text', role: 'handle', x: anchor === 'middle' ? x + size * TRACK / 2 : x - size * 0.03, y, text: this.m.login, size, weight: 800, anchor, track: TRACK, fill: { line: [0, y - size * 0.75, 0, y + size * 0.2], stops: [[0, this.t.ink[0]], [1, this.t.ink[1]]] } });
    }
  }

  return CardSceneWords;
});
