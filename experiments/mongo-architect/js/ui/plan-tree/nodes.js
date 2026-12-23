/** Drawing the stages. */
JB.module('pg.mongoArchitect.parts.PlanTreeNodes', (JB) => {
  const stages = JB.require('pg.mongoArchitect.stages');
  const { compact } = JB.require('pg.mongoArchitect.cost');
  const PlanTreeText = JB.require('pg.mongoArchitect.parts.PlanTreeText');

  const trunc = (s, n) => (s && s.length > n ? s.slice(0, n - 1) + '…' : s || '');

  class PlanTreeNodes extends PlanTreeText {
    enterNodes(c) {
      /* ---- nodes ---- */
      c.self = this;
      c.sel = this.gNodes.selectAll('g.ma-node').data(c.nodes, (d) => d.data.id);
      c.sel.exit().classed('is-leaving', true).attr('tabindex', null).transition(c.t).style('opacity', 0).remove();
      c.enter = c.sel.enter().append('g')
        .attr('class', 'ma-node is-entering')
        .attr('tabindex', 0).attr('role', 'button')
        .attr('transform', (d) => 'translate(' + (d.x - c.W / 2) + ',' + d.y + ')')
        .style('--d', (d) => (this.reduce ? 0 : (c.maxDepth - d.depth) * 110) + 'ms');
      const inner = c.enter.append('g').attr('class', 'ma-node-in');
      inner.append('rect').attr('class', 'ma-node-ring').attr('x', -5).attr('y', -5).attr('width', c.W + 10).attr('height', c.H + 10).attr('rx', 16);
      inner.append('rect').attr('class', 'ma-node-shadow').attr('x', 2).attr('y', 5).attr('width', c.W - 4).attr('height', c.H).attr('rx', 12);
      inner.append('rect').attr('class', 'ma-node-card').attr('width', c.W).attr('height', c.H).attr('rx', 12);
      inner.append('rect').attr('class', 'ma-node-tile').attr('x', 10).attr('y', 12).attr('width', 40).attr('height', 42).attr('rx', 9);
      inner.append('text').attr('class', 'ma-node-glyph').attr('x', 30).attr('y', 38).attr('text-anchor', 'middle');
      inner.append('text').attr('class', 'ma-node-title').attr('x', 60).attr('y', 25);
      inner.append('text').attr('class', 'ma-node-sub').attr('x', 60).attr('y', 41);
      inner.append('text').attr('class', 'ma-node-meta').attr('x', 60).attr('y', 55);
      inner.append('circle').attr('class', 'ma-node-alert-ring').attr('cx', c.W - 13).attr('cy', 13).attr('r', 4);
      inner.append('circle').attr('class', 'ma-node-alert').attr('cx', c.W - 13).attr('cy', 13).attr('r', 4);
      c.enter.on('mouseenter', function (e, d) { c.self.showTip(this, d.data); c.self.emit('hover', d.data); })
        .on('mouseleave', () => { this.hideTip(); this.emit('hover', null); })
        .on('focus', function (e, d) { c.self.showTip(this, d.data); })
        .on('blur', () => this.hideTip())
        .on('click', (e, d) => { e.stopPropagation(); this.select(d.data.id); });
      const leaving = Math.max(0, ...c.nodes.map((d) => (c.maxDepth - d.depth) * 110)) + 650;
      this.later(() => this.gNodes.selectAll('g.ma-node.is-entering').classed('is-entering', false), this.reduce ? 0 : leaving);
    }

    updateNodes(c) {
      const all = c.enter.merge(c.sel);
      all.each(function (d) {
        const n = d.data;
        const info = stages.info(n.stage);
        const g = c.d3.select(this);
        g.attr('data-stage', n.stage).attr('data-family', stages.family(n.stage)).attr('data-tone', info.tone).attr('data-risk', c.self.riskOf(n, info))
          .classed('is-inner', !!n.inner)
          .attr('aria-label', n.stage + (n.inner ? ' on ' + n.collection : '') + ': passes up ' + n.nReturned + ' documents' + c.self.examinedText(n, ', ') + '. Press Enter for the explanation.');
        g.select('.ma-node-glyph').text(info.glyph);
        g.select('.ma-node-title').text(n.stage === 'PROJECTION_COVERED' ? 'PROJECTION' : n.stage);
        g.select('.ma-node-sub').text(n.inner ? 'Per probe: ' + compact(n.perProbe) + (n.stage === 'IXSCAN' ? ' key' : ' docs') : 'Passes up: ' + compact(n.nReturned));
        g.select('.ma-node-meta').text(trunc(c.self.metaOf(n), 24));
      });
      c.sel.transition(c.t).attr('transform', (d) => 'translate(' + (d.x - c.W / 2) + ',' + d.y + ')');
      all.classed('is-selected', (d) => d.data.id === this.selectedId);
      if (this.selectedId && !this.byId.has(this.selectedId)) this.select(null);
    }
  }

  return PlanTreeNodes;
});
