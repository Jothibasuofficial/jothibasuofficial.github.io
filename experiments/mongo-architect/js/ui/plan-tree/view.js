/** Zoom, selection and tips. */
JB.module('pg.mongoArchitect.parts.PlanTreeView', (JB) => {
  const { esc } = JB.require('dom');
  const stages = JB.require('pg.mongoArchitect.stages');
  const PlanTreeFlows = JB.require('pg.mongoArchitect.parts.PlanTreeFlows');

  class PlanTreeView extends PlanTreeFlows {
    /* ------------------------------------------------------------ zoom */
    fit(animate) {
      if (!this.bounds || !this.svg) return;
      const r = this.svgEl.getBoundingClientRect();
      const w = r.width || 600, h = r.height || 400;
      const b = this.bounds;
      const bw = b.x1 - b.x0, bh = b.y1 - b.y0;
      const k = Math.max(0.4, Math.min(1, (w - 40) / bw, (h - 40) / bh));
      const tx = w / 2 - ((b.x0 + b.x1) / 2) * k;
      const ty = Math.max(20, (h - bh * k) / 2);
      const tr = this.d3.zoomIdentity.translate(tx, ty).scale(k);
      this.userZoomed = false;
      (animate && !this.reduce ? this.svg.transition('zoom').duration(450).ease(this.d3.easeCubicOut) : this.svg).call(this.zoom.transform, tr);
    }
    zoomBy(f) { if (!this.svg) return; this.userZoomed = true; (this.reduce ? this.svg : this.svg.transition('zoom').duration(220)).call(this.zoom.scaleBy, f); }
    reset() { this.fit(true); }

    /* ------------------------------------------------------------ selection, tooltip, keys */
    select(id) {
      this.selectedId = id;
      if (!this.svg) return;
      this.gNodes.selectAll('g.ma-node').classed('is-selected', (d) => d.data.id === id);
      this.gLinks.selectAll('path.ma-link').classed('is-active', function () { return !!id && (this.dataset.src === id || this.dataset.dst === id); });
      const d = id && this.byId.get(id);
      this.emit('select', d ? d.data : null);
    }

    nodeEl(id) { return this.svg ? this.gNodes.selectAll('g.ma-node').filter((d) => d.data.id === id).node() : null; }

    focusNode(id) { const el = this.nodeEl(id); if (el) el.focus(); }

    onKey(e) {
      const g = e.target.closest && e.target.closest('.ma-node');
      if (!g) return;
      const d = this.d3.select(g).datum();
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.select(d.data.id); return; }
      let to = null;
      if (e.key === 'ArrowUp') to = d.parent;
      else if (e.key === 'ArrowDown') to = d.children && d.children[0];
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        const row = [...this.byId.values()].filter((x) => x.depth === d.depth).sort((a, b) => a.x - b.x);
        to = row[row.indexOf(d) + (e.key === 'ArrowLeft' ? -1 : 1)];
      } else if (e.key === 'Home') to = this.byId.values().next().value;
      if (to) { e.preventDefault(); this.focusNode(to.data.id); }
    }

    showTip(g, n) {
      if (!this.tip || g.classList.contains('is-leaving')) return;
      const info = stages.info(n.stage);
      const rows = [['Passes up', n.nReturned]];
      if (n.stage !== 'IXSCAN' && n.stage !== 'COLLSCAN') rows.push(['Receives', n.input]);
      if (n.keysExamined) rows.push(['Keys examined', n.keysExamined]);
      if (n.docsExamined) rows.push(['Docs examined', n.docsExamined]);
      if (n.stage === 'LOOKUP') rows.push(['Join reads', n.lookupDocs]);
      this.tip.innerHTML = '<div class="ma-tip-head" data-tone="' + info.tone + '"><i class="fa-solid ' + info.icon + '" aria-hidden="true"></i><b>' + esc(n.stage) + '</b>' + (n.inner ? '<span class="jb-badge">inner side · ' + esc(n.collection) + '</span>' : '') + '</div>' +
        '<dl>' + rows.map((r) => '<dt>' + r[0] + '</dt><dd>' + JB.math.formatNumber(r[1]) + '</dd>').join('') + '</dl>' +
        (n.indexName ? '<div class="ma-tip-ix"><i class="fa-solid fa-key" aria-hidden="true"></i>' + esc(n.indexName) + '</div>' : '') +
        '<div class="ma-tip-hint">' + (n.inner ? 'Runs once per joined document' : 'Click for the code review') + '</div>';
      this.tip.hidden = false;
      const host = this.el.getBoundingClientRect();
      const card = g.querySelector('.ma-node-card').getBoundingClientRect();
      const tw = this.tip.offsetWidth, th = this.tip.offsetHeight;
      let x = card.left + card.width / 2 - host.left - tw / 2;
      x = Math.max(8, Math.min(host.width - tw - 8, x));
      let y = card.top - host.top - th - 10;
      let below = false;
      if (y < 8) { y = card.bottom - host.top + 10; below = true; }
      this.tip.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)';
      this.tip.classList.toggle('below', below);
      requestAnimationFrame(() => this.tip.classList.add('show'));
    }

    hideTip() { if (this.tip) { this.tip.classList.remove('show'); this.tip.hidden = true; } }

    /** Legend hover: dim everything except one stage family. */
    highlight(family) {
      if (!this.svg) return;
      this.svg.classed('ma-dim', !!family);
      this.gNodes.selectAll('g.ma-node').classed('is-hl', (d) => !!family && stages.family(d.data.stage) === family);
    }

    /** Called on theme change: particles and labels read CSS vars, so just rebuild the flow layer. */
    retheme() { if (this.svg) this.buildFlows(this.gLinks.selectAll('path.ma-link')); }
  }

  return PlanTreeView;
});
