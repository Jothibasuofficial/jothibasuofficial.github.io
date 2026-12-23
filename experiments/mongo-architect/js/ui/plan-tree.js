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
JB.module('pg.mongoArchitect.PlanTree', (JB) => {
  const { qs } = JB.require('dom');
  const PlanTreeView = JB.require('pg.mongoArchitect.parts.PlanTreeView');

  class PlanTree extends PlanTreeView {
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
      const c = {}; // shared by the drawing steps
      if (!this.svg) return;
      c.d3 = this.d3;
      const { nodeW: W, nodeH: H, colGap, rowGap } = this.opts;
      Object.assign(c, { W, H });
      this.hideTip();
      this.view.selectAll('.is-leaving').interrupt().remove(); // a quick second render must not reuse half-faded elements
      const root = c.d3.hierarchy(plan.root, (d) => d.children);
      c.d3.tree().nodeSize([c.W + colGap, c.H + rowGap]).separation((a, b) => (a.parent === b.parent ? 1 : 1.15))(root);
      c.nodes = root.descendants();
      c.links = root.links();
      c.maxDepth = c.d3.max(c.nodes, (d) => d.depth) || 0;
      this.byId = new Map(c.nodes.map((d) => [d.data.id, d]));
      this.bounds = { x0: c.d3.min(c.nodes, (d) => d.x) - c.W / 2, x1: c.d3.max(c.nodes, (d) => d.x) + c.W / 2, y0: 0, y1: c.d3.max(c.nodes, (d) => d.y) + c.H };
      const T = this.dur();
      c.t = this.svg.transition('layout').duration(T).ease(c.d3.easeCubicOut);
      this.enterNodes(c);
      this.updateNodes(c);
      this.drawLinks(c);
      this.drawFlowLabels(c);

      this.later(() => this.buildFlows(c.allLinks), this.reduce ? 0 : 80);
      this.fit(!!this._rendered); // every new plan is re-framed; the first one without animation
      this._rendered = true;
      this.el.dataset.stages = c.nodes.map((d) => d.data.stage).join(' ');
    }
  }
  return PlanTree;
});
