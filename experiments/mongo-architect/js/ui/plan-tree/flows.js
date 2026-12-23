/** Documents moving up the tree. */
JB.module('pg.mongoArchitect.parts.PlanTreeFlows', (JB) => {
  const stages = JB.require('pg.mongoArchitect.stages');
  const PlanTreeLinks = JB.require('pg.mongoArchitect.parts.PlanTreeLinks');

  class PlanTreeFlows extends PlanTreeLinks {
    /* ------------------------------------------------------------ flow particles */
    buildFlows(linkSel) {
      this.gFlow.selectAll('*').remove();
      this.flows = [];
      if (this.reduce || !linkSel) return;
      const self = this;
      linkSel.each(function (l) {
        const n = l.target.data.nReturned;
        if (!n || !this.isConnected) return;
        const count = Math.max(1, Math.min(5, Math.round(Math.log10(n + 1))));
        const len = this.getTotalLength();
        const dots = [];
        for (let i = 0; i < count; i++) dots.push({ p: i / count, el: self.gFlow.append('circle').attr('class', 'ma-dot-flow').attr('r', 2.6).attr('data-tone', stages.info(l.target.data.stage).tone).node() });
        self.flows.push({ path: this, len, dots, speed: 0.22 + Math.min(0.35, Math.log10(n + 1) * 0.05) });
      });
    }

    tickFlow(dt) {
      if (!this.flows || !this.flows.length || this.reduce || !this.visible) return;
      this.flowAcc += dt;
      if (this.flowAcc < 1 / 30) return; // ~30 fps is plenty for ambient particles and halves repaint cost
      dt = this.flowAcc;
      this.flowAcc = 0;
      this.flows.forEach((f) => {
        if (!f.path.isConnected) return;
        f.dots.forEach((d) => {
          d.p = (d.p + dt * f.speed) % 1;
          const pt = f.path.getPointAtLength(f.len * (1 - d.p));
          d.el.setAttribute('cx', pt.x);
          d.el.setAttribute('cy', pt.y);
          d.el.style.opacity = String(Math.sin(Math.PI * d.p));
        });
      });
    }
  }

  return PlanTreeFlows;
});
