/** Drawing the links and their counts. */
JB.module('pg.mongoArchitect.parts.PlanTreeLinks', (JB) => {
  const stages = JB.require('pg.mongoArchitect.stages');
  const { compact } = JB.require('pg.mongoArchitect.cost');
  const PlanTreeNodes = JB.require('pg.mongoArchitect.parts.PlanTreeNodes');

  const linkPath = (s, t, h) => {
    const y0 = s.y + h, y1 = t.y, my = (y0 + y1) / 2;
    return 'M' + s.x + ',' + y0 + 'C' + s.x + ',' + my + ' ' + t.x + ',' + my + ' ' + t.x + ',' + y1;
  };

  class PlanTreeLinks extends PlanTreeNodes {
    drawLinks(c) {
      /* ---- links ---- */
      c.lid = (l) => l.source.data.id + '>' + l.target.data.id;
      const width = (l) => 1.5 + Math.min(5, Math.log10(l.target.data.nReturned + 1) * 0.85);
      const lsel = this.gLinks.selectAll('path.ma-link').data(c.links, c.lid);
      lsel.exit().classed('is-leaving', true).transition(c.t).style('opacity', 0).remove();
      const lenter = lsel.enter().append('path').attr('class', 'ma-link').attr('d', (l) => linkPath(l.source, l.target, c.H));
      lsel.transition(c.t).attr('d', (l) => linkPath(l.source, l.target, c.H)).attr('stroke-width', width);
      lenter.attr('stroke-width', width).classed('is-inner', (l) => !!l.target.data.inner)
        .each(function (l) {
          if (c.self.reduce) return;
          const len = this.getTotalLength();
          const delay = (c.maxDepth - l.target.depth) * 110 + 160;
          c.d3.select(this).attr('stroke-dasharray', len + ' ' + len).attr('stroke-dashoffset', len)
            .transition().delay(delay).duration(520).ease(c.d3.easeCubicOut).attr('stroke-dashoffset', 0)
            .on('end', function () { c.d3.select(this).attr('stroke-dasharray', null).attr('stroke-dashoffset', null); });
        });
      c.allLinks = lenter.merge(lsel);
      c.allLinks.attr('data-tone', (l) => stages.info(l.target.data.stage).tone).attr('data-src', (l) => l.source.data.id).attr('data-dst', (l) => l.target.data.id);
    }

    drawFlowLabels(c) {
      /* ---- flow labels at link midpoints ("data flows up") ---- */
      const mid = (l) => ({ x: (l.source.x + l.target.x) / 2, y: (l.source.y + c.H + l.target.y) / 2 });
      const fsel = this.gLabels.selectAll('g.ma-flow-label').data(c.links, c.lid);
      fsel.exit().classed('is-leaving', true).transition(c.t).style('opacity', 0).remove();
      const fenter = fsel.enter().append('g').attr('class', 'ma-flow-label').attr('transform', (l) => 'translate(' + mid(l).x + ',' + mid(l).y + ')').style('opacity', 0);
      fenter.append('text').attr('text-anchor', 'middle').attr('dy', '0.35em');
      fenter.transition().delay((l) => (this.reduce ? 0 : (c.maxDepth - l.target.depth) * 110 + 420)).duration(this.dur(300)).style('opacity', 1);
      fsel.transition(c.t).attr('transform', (l) => 'translate(' + mid(l).x + ',' + mid(l).y + ')');
      fenter.merge(fsel).select('text').text((l) => '↑ ' + compact(l.target.data.nReturned));
    }
  }

  return PlanTreeLinks;
});
