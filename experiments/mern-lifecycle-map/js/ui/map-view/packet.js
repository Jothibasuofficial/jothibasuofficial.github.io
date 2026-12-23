/** The travelling packet, effects and tips. */
JB.module('pg.mernLifecycleMap.parts.MapViewPacket', (JB) => {
  const { NODES } = JB.require('pg.mernLifecycleMap.nodes');
  const G = JB.require('pg.mernLifecycleMap.geometry');
  const { ease } = JB.require('math');
  const { text, toggle, setText } = JB.require('pg.mernLifecycleMap.parts.MapViewKit');
  const MapViewLive = JB.require('pg.mernLifecycleMap.parts.MapViewLive');

  class MapViewPacket extends MapViewLive {
    renderPacket(w) {
      const R = this.refs, L = this.layout;
      const pk = w.packet;
      toggle(R.packet, 'on', !!pk);
      toggle(R.flow, 'on', !!pk);
      if (!pk) return;
      const lane = G.laneOf(pk.dir);
      const seg = G.route(L.nodes[pk.from], L.nodes[pk.to], lane);
      const e = this.opts.reduced ? 1 : ease.inOutCubic(pk.p);
      const len = G.length(seg);
      const pt = G.pointAt(seg, e);
      R.flow.setAttribute('x1', seg.x1); R.flow.setAttribute('y1', seg.y1);
      R.flow.setAttribute('x2', seg.x2); R.flow.setAttribute('y2', seg.y2);
      R.flow.setAttribute('stroke-dasharray', len.toFixed(1) + ' ' + len.toFixed(1));
      R.flow.setAttribute('stroke-dashoffset', (len * (1 - e)).toFixed(1));
      R.flow.setAttribute('class', 'mlm-flow on ' + pk.dir);
      R.packet.setAttribute('class', 'mlm-packet on ' + pk.dir);
      const pw = G.pillWidth(pk.label);
      R.pill.setAttribute('width', pw);
      R.pill.setAttribute('x', -pw / 2);
      setText(R.pLabel, pk.label);
      const rad = pt.angle * Math.PI / 180;
      const nx = Math.cos(rad) * (pw / 2 + 6), ny = Math.sin(rad) * 16;
      R.nose.setAttribute('transform', 'translate(' + nx.toFixed(1) + ',' + ny.toFixed(1) + ') rotate(' + pt.angle + ')');
      R.packet.setAttribute('transform', 'translate(' + pt.x.toFixed(1) + ',' + pt.y.toFixed(1) + ')');
    }

    /* ------------------------------------------------------------ transient effects */
    /** One-off flourishes when playback enters a step (never while scrubbing). */
    effect(step) {
      if (this.opts.reduced || !step) return;
      const N = this.refs.nodes;
      const node = N[step.node || step.to];
      if (node) JB.dom.replay(node.inner, 'mlm-bump');
      if (step.kind === 'handle' && step.log) {
        const S = N.server;
        const t = text({ class: 'float', x: S.box.x + S.box.w / 2, y: S.box.y + S.floatY, 'text-anchor': 'middle' }, step.log.text.replace(/^\[\w+\]\s*/, ''));
        this.refs.fx.appendChild(t);
        this.later(() => t.remove(), 1700);
      }
      if (step.kind === 'persist' || step.kind === 'reject') JB.dom.replay(N.database.inner, step.kind === 'reject' ? 'mlm-shake' : 'mlm-pulse');
      if (step.kind === 'render') JB.dom.replay(N.browser.inner, 'mlm-pulse');
    }

    /* ------------------------------------------------------------ tooltip */
    showTip(g) {
      const id = g.dataset.node, meta = NODES[id], tip = this.tipEl;
      if (!tip) return;
      tip.innerHTML = '<b><i class="' + meta.icon + '" aria-hidden="true"></i> ' + JB.dom.esc(meta.label) + '</b><span>' + JB.dom.esc(meta.tip) + '</span><small>Click to jump to its first step</small>';
      const host = this.el.getBoundingClientRect(), r = g.getBoundingClientRect();
      tip.hidden = false;
      const tw = tip.offsetWidth, th = tip.offsetHeight;
      let x = r.left - host.left + r.width / 2 - tw / 2;
      x = Math.max(8, Math.min(host.width - tw - 8, x));
      let y = r.top - host.top - th - 10;
      if (y < 8) y = r.bottom - host.top + 10;
      tip.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)';
      JB.dom.replay(tip, 'show');
    }

    hideTip() { if (this.tipEl) { this.tipEl.hidden = true; this.tipEl.classList.remove('show'); } }
  }

  return MapViewPacket;
});
