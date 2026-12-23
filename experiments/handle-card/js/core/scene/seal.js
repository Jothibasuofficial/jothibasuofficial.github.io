/** The medallion. */
JB.module('pg.handleCard.parts.SceneSeal', (JB) => {
  const seal = JB.require('pg.handleCard.seal');
  const { fade } = JB.require('pg.handleCard.parts.SceneKit');
  const CardSceneWords = JB.require('pg.handleCard.parts.SceneWords');

  class CardSceneSeal extends CardSceneWords {
    foil(x1, y1, x2, y2) { return { line: [x1, y1, x2, y2], stops: this.t.foil.map((c, i) => [i / (this.t.foil.length - 1), c]) }; }

    /* ---------- seal ---------- */
    medallion(cx, cy, R) {
      const metal = this.foil(-R * 0.75, -R * 0.75, R * 0.75, R * 0.75);
      const line = (d, stroke, width, opacity, role) => this.nodes.push({ type: 'path', role, d, x: cx, y: cy, scale: 1, stroke, width, opacity });
      const circle = (r) => 'M' + r.toFixed(1) + ' 0A' + r.toFixed(1) + ' ' + r.toFixed(1) + ' 0 1 1 ' + (-r).toFixed(1) + ' 0A' + r.toFixed(1) + ' ' + r.toFixed(1) + ' 0 1 1 ' + r.toFixed(1) + ' 0Z';
      const active = this.on('activity') && this.m.activity;
      const edge = active ? 0.82 : 0.97, u = R / 200;
      const rings = seal.weave(this.m.login, R * 0.43, R * edge);
      rings.forEach((d, i) => line(d, this.m.pending ? this.t.text : metal, 0.95 * u, (this.m.pending ? 0.16 : 0.42 + 0.5 * Math.abs(Math.sin(i * 0.55))), 'weave'));
      if (active) {
        // two layers so quiet days recede behind busy ones
        const marks = seal.bezel(this.m.activity.steps, R * 0.875, R);
        [[false, 0.3], [true, 1]].forEach(([is, o]) => {
          const d = marks.filter((x) => x.on === is).map((x) => x.d).join('');
          if (d) line(d, this.m.pending ? this.t.text : metal, 2.3 * u, this.m.pending ? 0.2 : o, 'bezel');
        });
      }
      const face = R * 0.365;
      line(circle(face + 7 * u), this.m.pending ? this.t.text : metal, 1.6 * u, this.m.pending ? 0.2 : 0.95);
      this.nodes.push({ type: 'avatar', x: cx, y: cy, r: face, fill: this.m.pending ? this.quiet : fade(this.t.text, 0.12), letter: this.m.pending ? '' : this.m.login[0].toUpperCase(), ink: this.t.text });
    }
  }

  return CardSceneSeal;
});
