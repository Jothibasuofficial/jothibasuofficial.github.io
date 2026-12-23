/** The medallion. */
JB.module('pg.handleCard.parts.SceneSeal', (JB) => {
  const seal = JB.require('pg.handleCard.seal');
  const { fade } = JB.require('pg.handleCard.parts.SceneKit');
  const CardSceneWords = JB.require('pg.handleCard.parts.SceneWords');

  class CardSceneSeal extends CardSceneWords {
    foil(x1, y1, x2, y2) { return { line: [x1, y1, x2, y2], stops: this.t.foil.map((c, i) => [i / (this.t.foil.length - 1), c]) }; }

    /* ---------- seal ---------- */
    medallion(cx, cy, R) {
      const metal = this.foil(-150, -150, 150, 150); // the seal is drawn in its own units, 200 to the rim
      const line = (d, stroke, width, opacity, role) => this.nodes.push({ type: 'path', role, d, x: cx, y: cy, scale: R / 200, stroke, width, opacity });
      const circle = (r) => 'M' + r.toFixed(1) + ' 0A' + r.toFixed(1) + ' ' + r.toFixed(1) + ' 0 1 1 ' + (-r).toFixed(1) + ' 0A' + r.toFixed(1) + ' ' + r.toFixed(1) + ' 0 1 1 ' + r.toFixed(1) + ' 0Z';
      const active = this.on('activity') && this.m.activity;
      seal.engrave(this.m.login, this.opts.pattern, 86, active ? 164 : 194).forEach((s) => line(s.d, this.m.pending ? this.t.text : metal, s.w, this.m.pending ? 0.16 : s.o, 'weave'));
      if (active) {
        // two layers so quiet days recede behind busy ones
        const marks = seal.bezel(this.m.activity.steps, 175, 200);
        [[false, 0.3], [true, 1]].forEach(([is, o]) => {
          const d = marks.filter((x) => x.on === is).map((x) => x.d).join('');
          if (d) line(d, this.m.pending ? this.t.text : metal, 2.3, this.m.pending ? 0.2 : o, 'bezel');
        });
      }
      const face = R * 0.365;
      line(circle(80), this.m.pending ? this.t.text : metal, 1.6, this.m.pending ? 0.2 : 0.95);
      this.nodes.push({ type: 'avatar', x: cx, y: cy, r: face, fill: this.m.pending ? this.quiet : fade(this.t.text, 0.12), letter: this.m.pending ? '' : this.m.login[0].toUpperCase(), ink: this.t.text });
    }
  }

  return CardSceneSeal;
});
