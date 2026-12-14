/**
 * PlanTree: the D3 execution-flow map.
 *
 *  - keyed data join (node ids from the planner), so a plan change morphs:
 *    surviving stages glide to their new place, new ones grow in from the
 *    leaves upward, removed ones shrink away, links redraw
 *  - link thickness and moving particles show how many documents flow up
 *  - d3.zoom pan / zoom (+ buttons), auto-fit until the visitor zooms
 *  - hover / focus tooltip, click / Enter selects, arrow keys walk the tree
 *  - all colours are CSS custom properties derived from tokens (theme-aware)
 *
 * Emits 'select' (node) and 'hover' (node | null).
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.mongoArchitect.PlanTree', function (JB) {
    const Component = JB.require('core.Component');
    const { esc, qs } = JB.require('dom');
    const stages = JB.require('pg.mongoArchitect.stages');
    const { compact } = JB.require('pg.mongoArchitect.cost');

    const trunc = (s, n) => (s && s.length > n ? s.slice(0, n - 1) + '…' : s || '');
    const linkPath = (s, t, h) => {
      const y0 = s.y + h, y1 = t.y, my = (y0 + y1) / 2;
      return 'M' + s.x + ',' + y0 + 'C' + s.x + ',' + my + ' ' + t.x + ',' + my + ' ' + t.x + ',' + y1;
    };

    class PlanTree extends Component {
      static defaults = { nodeW: 200, nodeH: 66, colGap: 34, rowGap: 62, duration: 650, scaleExtent: [0.3, 2.5] };

      init() {
        const d3 = (this.d3 = globalThis.d3);
        this.svgEl = qs('svg', this.el);
        this.tip = qs('.ma-tip', this.el);
        this.host = this.svgEl.parentElement;
        if (!d3) { this.host.insertAdjacentHTML('beforeend', '<div class="jb-empty"><i class="fa-solid fa-plug-circle-xmark"></i>D3 could not be loaded. Check your connection and reload.</div>'); return; }
        this.svg = d3.select(this.svgEl);
        this.view = this.svg.append('g').attr('class', 'ma-viewport');
        this.gLinks = this.view.append('g').attr('class', 'ma-links');
        this.gFlow = this.view.append('g').attr('class', 'ma-flow');
        this.gLabels = this.view.append('g').attr('class', 'ma-labels');
        this.gNodes = this.view.append('g').attr('class', 'ma-nodes');
        this.flows = [];
        this.selectedId = null;
        this.userZoomed = false;
        this.zoom = d3.zoom().scaleExtent(this.opts.scaleExtent)
          .filter((e) => (e.type.startsWith('touch') ? e.touches.length > 1 : (!e.ctrlKey || e.type === 'wheel') && !e.button))
          .on('zoom', (e) => { this.view.attr('transform', e.transform); if (e.sourceEvent) { this.userZoomed = true; this.hideTip(); } this.el.dataset.zoom = e.transform.k.toFixed(3); });
        this.svg.call(this.zoom).on('dblclick.zoom', null);
        this.observe(new ResizeObserver(() => { if (this.bounds && !this.userZoomed) this.fit(false); })).observe(this.host);
        this.visible = true;
        this.observe(new IntersectionObserver((es) => { this.visible = es.some((e) => e.isIntersecting); })).observe(this.host);
        this.flowAcc = 0;
        this.every((dt) => this.tickFlow(dt));
        this.listen(this.svgEl, 'keydown', (e) => this.onKey(e));
        this.listen(this.svgEl, 'click', (e) => { if (!e.target.closest('.ma-node')) this.select(null); });
      }

      get reduce() { return JB.dom.prefersReducedMotion(); }
      dur(ms) { return this.reduce ? 0 : ms == null ? this.opts.duration : ms; }

      /* ------------------------------------------------------------ render */
      render(plan) {
        if (!this.svg) return;
        const d3 = this.d3;
        const { nodeW: W, nodeH: H, colGap, rowGap } = this.opts;
        this.hideTip();
        this.view.selectAll('.is-leaving').interrupt().remove(); // a quick second render must not reuse half-faded elements
        const root = d3.hierarchy(plan.root, (d) => d.children);
        d3.tree().nodeSize([W + colGap, H + rowGap]).separation((a, b) => (a.parent === b.parent ? 1 : 1.15))(root);
        const nodes = root.descendants();
        const links = root.links();
        const maxDepth = d3.max(nodes, (d) => d.depth) || 0;
        this.byId = new Map(nodes.map((d) => [d.data.id, d]));
        this.bounds = { x0: d3.min(nodes, (d) => d.x) - W / 2, x1: d3.max(nodes, (d) => d.x) + W / 2, y0: 0, y1: d3.max(nodes, (d) => d.y) + H };
        const T = this.dur();
        const t = this.svg.transition('layout').duration(T).ease(d3.easeCubicOut);

        /* ---- nodes ---- */
        const self = this;
        const sel = this.gNodes.selectAll('g.ma-node').data(nodes, (d) => d.data.id);
        sel.exit().classed('is-leaving', true).attr('tabindex', null).transition(t).style('opacity', 0).remove();
        const enter = sel.enter().append('g')
          .attr('class', 'ma-node is-entering')
          .attr('tabindex', 0).attr('role', 'button')
          .attr('transform', (d) => 'translate(' + (d.x - W / 2) + ',' + d.y + ')')
          .style('--d', (d) => (this.reduce ? 0 : (maxDepth - d.depth) * 110) + 'ms');
        const inner = enter.append('g').attr('class', 'ma-node-in');
        inner.append('rect').attr('class', 'ma-node-ring').attr('x', -5).attr('y', -5).attr('width', W + 10).attr('height', H + 10).attr('rx', 16);
        inner.append('rect').attr('class', 'ma-node-shadow').attr('x', 2).attr('y', 5).attr('width', W - 4).attr('height', H).attr('rx', 12);
        inner.append('rect').attr('class', 'ma-node-card').attr('width', W).attr('height', H).attr('rx', 12);
        inner.append('rect').attr('class', 'ma-node-tile').attr('x', 10).attr('y', 12).attr('width', 40).attr('height', 42).attr('rx', 9);
        inner.append('text').attr('class', 'ma-node-glyph').attr('x', 30).attr('y', 38).attr('text-anchor', 'middle');
        inner.append('text').attr('class', 'ma-node-title').attr('x', 60).attr('y', 25);
        inner.append('text').attr('class', 'ma-node-sub').attr('x', 60).attr('y', 41);
        inner.append('text').attr('class', 'ma-node-meta').attr('x', 60).attr('y', 55);
        inner.append('circle').attr('class', 'ma-node-alert-ring').attr('cx', W - 13).attr('cy', 13).attr('r', 4);
        inner.append('circle').attr('class', 'ma-node-alert').attr('cx', W - 13).attr('cy', 13).attr('r', 4);
        enter.on('mouseenter', function (e, d) { self.showTip(this, d.data); self.emit('hover', d.data); })
          .on('mouseleave', () => { this.hideTip(); this.emit('hover', null); })
          .on('focus', function (e, d) { self.showTip(this, d.data); })
          .on('blur', () => this.hideTip())
          .on('click', (e, d) => { e.stopPropagation(); this.select(d.data.id); });
        const leaving = Math.max(0, ...nodes.map((d) => (maxDepth - d.depth) * 110)) + 650;
        this.later(() => this.gNodes.selectAll('g.ma-node.is-entering').classed('is-entering', false), this.reduce ? 0 : leaving);

        const all = enter.merge(sel);
        all.each(function (d) {
          const n = d.data;
          const info = stages.info(n.stage);
          const g = d3.select(this);
          g.attr('data-stage', n.stage).attr('data-family', stages.family(n.stage)).attr('data-tone', info.tone).attr('data-risk', self.riskOf(n, info))
            .classed('is-inner', !!n.inner)
            .attr('aria-label', n.stage + (n.inner ? ' on ' + n.collection : '') + ': passes up ' + n.nReturned + ' documents' + self.examinedText(n, ', ') + '. Press Enter for the explanation.');
          g.select('.ma-node-glyph').text(info.glyph);
          g.select('.ma-node-title').text(n.stage === 'PROJECTION_COVERED' ? 'PROJECTION' : n.stage);
          g.select('.ma-node-sub').text(n.inner ? 'Per probe: ' + compact(n.perProbe) + (n.stage === 'IXSCAN' ? ' key' : ' docs') : 'Passes up: ' + compact(n.nReturned));
          g.select('.ma-node-meta').text(trunc(self.metaOf(n), 24));
        });
        sel.transition(t).attr('transform', (d) => 'translate(' + (d.x - W / 2) + ',' + d.y + ')');
        all.classed('is-selected', (d) => d.data.id === this.selectedId);
        if (this.selectedId && !this.byId.has(this.selectedId)) this.select(null);

        /* ---- links ---- */
        const lid = (l) => l.source.data.id + '>' + l.target.data.id;
        const width = (l) => 1.5 + Math.min(5, Math.log10(l.target.data.nReturned + 1) * 0.85);
        const lsel = this.gLinks.selectAll('path.ma-link').data(links, lid);
        lsel.exit().classed('is-leaving', true).transition(t).style('opacity', 0).remove();
        const lenter = lsel.enter().append('path').attr('class', 'ma-link').attr('d', (l) => linkPath(l.source, l.target, H));
        lsel.transition(t).attr('d', (l) => linkPath(l.source, l.target, H)).attr('stroke-width', width);
        lenter.attr('stroke-width', width).classed('is-inner', (l) => !!l.target.data.inner)
          .each(function (l) {
            if (self.reduce) return;
            const len = this.getTotalLength();
            const delay = (maxDepth - l.target.depth) * 110 + 160;
            d3.select(this).attr('stroke-dasharray', len + ' ' + len).attr('stroke-dashoffset', len)
              .transition().delay(delay).duration(520).ease(d3.easeCubicOut).attr('stroke-dashoffset', 0)
              .on('end', function () { d3.select(this).attr('stroke-dasharray', null).attr('stroke-dashoffset', null); });
          });
        const allLinks = lenter.merge(lsel);
        allLinks.attr('data-tone', (l) => stages.info(l.target.data.stage).tone).attr('data-src', (l) => l.source.data.id).attr('data-dst', (l) => l.target.data.id);

        /* ---- flow labels at link midpoints ("data flows up") ---- */
        const mid = (l) => ({ x: (l.source.x + l.target.x) / 2, y: (l.source.y + H + l.target.y) / 2 });
        const fsel = this.gLabels.selectAll('g.ma-flow-label').data(links, lid);
        fsel.exit().classed('is-leaving', true).transition(t).style('opacity', 0).remove();
        const fenter = fsel.enter().append('g').attr('class', 'ma-flow-label').attr('transform', (l) => 'translate(' + mid(l).x + ',' + mid(l).y + ')').style('opacity', 0);
        fenter.append('text').attr('text-anchor', 'middle').attr('dy', '0.35em');
        fenter.transition().delay((l) => (this.reduce ? 0 : (maxDepth - l.target.depth) * 110 + 420)).duration(this.dur(300)).style('opacity', 1);
        fsel.transition(t).attr('transform', (l) => 'translate(' + mid(l).x + ',' + mid(l).y + ')');
        fenter.merge(fsel).select('text').text((l) => '↑ ' + compact(l.target.data.nReturned));

        this.later(() => this.buildFlows(allLinks), this.reduce ? 0 : 80);
        this.fit(!!this._rendered); // every new plan is re-framed; the first one without animation
        this._rendered = true;
        this.el.dataset.stages = nodes.map((d) => d.data.stage).join(' ');
      }

      riskOf(n, info) {
        if (n.stage === 'COLLSCAN') return n.docsExamined > 10000 || n.inner ? 'danger' : 'warning';
        if (n.stage === 'LOOKUP') return n.foreignIndexed ? 'neutral' : 'danger';
        if (n.stage === 'SORT') return 'warning';
        return info.risk === 'danger' || info.risk === 'warning' ? 'neutral' : info.risk;
      }

      metaOf(n) {
        if (n.inner) return n.stage === 'IXSCAN' ? n.collection + '.' + (n.indexName || '') : 'scans ' + n.collection;
        switch (n.stage) {
          case 'IXSCAN': return n.indexName + (n.direction === 'backward' ? ' ↓' : '');
          case 'COLLSCAN': return 'reads ' + compact(n.docsExamined) + ' docs';
          case 'FETCH': return compact(n.docsExamined) + ' docs fetched';
          case 'SORT': return n.limitAmount != null ? 'top-' + n.limitAmount + ' of ' + compact(n.input) : 'sorts ' + compact(n.input) + ' in RAM';
          case 'LIMIT': return 'cap ' + compact(n.limitAmount);
          case 'SKIP': return 'skip ' + compact(n.skipAmount);
          case 'LOOKUP': return 'from ' + n.from + (n.foreignIndexed ? ' (indexed)' : ' (no index!)');
          case 'PROJECTION_COVERED': return 'covered · 0 docs read';
          case 'PROJECTION': return (n.fields || []).length + ' field' + ((n.fields || []).length === 1 ? '' : 's');
          default: return 'in ' + compact(n.input);
        }
      }

      examinedText(n, sep) {
        const parts = [];
        if (n.keysExamined) parts.push(compact(n.keysExamined) + ' keys examined');
        if (n.docsExamined) parts.push(compact(n.docsExamined) + ' docs examined');
        return parts.length ? sep + parts.join(sep) : '';
      }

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
    return PlanTree;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
