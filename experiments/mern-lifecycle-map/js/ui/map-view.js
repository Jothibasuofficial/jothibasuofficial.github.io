/**
 * MapView: draws the four tiers, their request/response lanes and the travelling
 * packet as SVG, and repaints from a `world` snapshot (see core/world.js).
 * It owns no simulation state: render(world) is idempotent, so play, step and
 * scrub all look identical. Colours come from CSS classes bound to --jb-* tokens;
 * the packet gradient is re-read from tokens on every theme change.
 *
 * Events: 'node' (id) when a tier is clicked or activated with Enter/Space.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.mernLifecycleMap.MapView', function (JB) {
    const Component = JB.require('core.Component');
    const { NODES, ORDER, LINKS, SERVER_ROWS, LAYOUTS } = JB.require('pg.mernLifecycleMap.nodes');
    const G = JB.require('pg.mernLifecycleMap.geometry');
    const { ease } = JB.require('math');
    const SVGNS = 'http://www.w3.org/2000/svg';

    /** createElementNS helper: s('rect', { x: 1 }, child, …) */
    function s(tag, attrs) {
      const el = document.createElementNS(SVGNS, tag);
      if (attrs) Object.keys(attrs).forEach((k) => { if (attrs[k] != null) el.setAttribute(k, attrs[k]); });
      for (let i = 2; i < arguments.length; i++) if (arguments[i]) el.appendChild(arguments[i]);
      return el;
    }
    const text = (attrs, str) => { const t = s('text', attrs); t.textContent = str; return t; };
    const toggle = (el, cls, on) => { if (el && el.classList.contains(cls) !== !!on) el.classList.toggle(cls, !!on); };
    const setText = (el, v) => { if (el && el.textContent !== v) el.textContent = v; };
    const initials = (name) => String(name).split(/\s+/).map((p) => p[0] || '').join('').slice(0, 2).toUpperCase();

    class MapView extends Component {
      static defaults = { reduced: false };

      init() {
        this.svg = this.el.querySelector('svg');
        this.tipEl = this.el.querySelector('.mlm-tip');
        this.layout = null;
        this.scenario = null;
        this.world = null;
        this.refs = {};
        this.observe(new ResizeObserver(() => this.fit())).observe(this.el);
        this.listen(this.svg, 'click', '[data-node]', (e, g) => this.emit('node', g.dataset.node));
        this.listen(this.svg, 'keydown', '[data-node]', (e, g) => {
          if (e.key !== 'Enter' && e.key !== ' ') return;
          e.preventDefault(); e.stopPropagation();
          this.emit('node', g.dataset.node);
        });
        this.listen(this.svg, 'pointerover', '[data-node]', (e, g) => this.showTip(g));
        this.listen(this.svg, 'pointerout', '[data-node]', (e, g) => { if (!g.contains(e.relatedTarget)) this.hideTip(); });
        this.listen(this.svg, 'focusin', '[data-node]', (e, g) => this.showTip(g));
        this.listen(this.svg, 'focusout', '[data-node]', () => this.hideTip());
        this.addCleanup(JB.require('theme').onChange(() => this.paint()));
      }

      /** Pick the layout that suits the stage: tall (2×2) on narrow or portrait stages. */
      pickLayout() {
        const r = this.el.getBoundingClientRect();
        if (r.width < 640) return LAYOUTS.tall;
        // Prefer the classic left-to-right flow unless the 2×2 layout would render far larger.
        const h = Math.max(1, r.height - 60), w = r.width - 24;
        const fit = (L) => Math.min(w / L.w, h / L.h);
        return fit(LAYOUTS.tall) > fit(LAYOUTS.wide) * 1.45 ? LAYOUTS.tall : LAYOUTS.wide;
      }

      fit() {
        const L = this.pickLayout();
        if (L !== this.layout && this.scenario) { this.layout = L; this.build(); }
      }

      setScenario(sc) {
        this.scenario = sc;
        this.layout = this.layout || this.pickLayout();
        this.build();
      }

      /* ------------------------------------------------------------ build */
      build() {
        const L = this.layout, sc = this.scenario;
        const svg = this.svg;
        svg.textContent = '';
        svg.setAttribute('viewBox', '0 0 ' + L.w + ' ' + L.h);
        svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
        svg.dataset.layout = L.id;
        this.refs = { nodes: {}, lanes: {} };
        const R = this.refs;

        const defs = s('defs', null,
          s('linearGradient', { id: 'mlm-grad-req', x1: '0', y1: '0', x2: '1', y2: '0' }, s('stop', { offset: '0' }), s('stop', { offset: '1' })),
          s('pattern', { id: 'mlm-dots', width: '6', height: '6', patternUnits: 'userSpaceOnUse' }, s('circle', { cx: '1', cy: '1', r: '0.8', class: 'pat' })));
        R.gradStops = defs.querySelectorAll('stop');
        svg.appendChild(defs);

        const laneLayer = s('g', { class: 'mlm-lanes' });
        LINKS.forEach(([a, b]) => {
          [-1, 1].forEach((lane) => {
            const seg = G.route(L.nodes[a], L.nodes[b], lane);
            const line = s('line', { x1: seg.x1, y1: seg.y1, x2: seg.x2, y2: seg.y2, class: 'lane ' + (lane < 0 ? 'req' : 'res') });
            laneLayer.appendChild(line);
            R.lanes[a + '|' + b + '|' + lane] = line;
          });
        });
        svg.appendChild(laneLayer);

        R.flow = s('line', { class: 'mlm-flow' });
        svg.appendChild(s('g', { class: 'mlm-flows' }, R.flow));

        const nodeLayer = s('g', { class: 'mlm-nodes' });
        ORDER.forEach((id) => nodeLayer.appendChild(this.buildNode(id, L.nodes[id], L.labels[id], sc)));
        svg.appendChild(nodeLayer);

        R.packet = s('g', { class: 'mlm-packet', 'aria-hidden': 'true' });
        R.halo = s('circle', { r: '18', class: 'halo' });
        R.pill = s('rect', { height: '20', y: '-10', rx: '10', class: 'pill' });
        R.nose = s('path', { d: 'M -4 -5 L 4 0 L -4 5 Z', class: 'nose' });
        R.pLabel = text({ class: 'plabel', 'text-anchor': 'middle', y: '3.6' }, '');
        R.packet.append(R.halo, R.pill, R.nose, R.pLabel);
        svg.appendChild(R.packet);

        R.fx = s('g', { class: 'mlm-fx', 'aria-hidden': 'true' });
        svg.appendChild(R.fx);

        this.paint();
      }

      buildNode(id, box, labelPos, sc) {
        const meta = NODES[id];
        const g = s('g', { class: 'mlm-node t-' + meta.tone, 'data-node': id, transform: 'translate(' + box.x + ',' + box.y + ')', tabindex: '0', role: 'button', 'aria-label': meta.label + ': ' + meta.tip + ' Activate to jump to its first step.' });
        const inner = s('g', { class: 'inner' });
        g.appendChild(s('rect', { class: 'ring', x: -6, y: -6, width: box.w + 12, height: box.h + 12, rx: id === 'network' ? (box.h + 12) / 2 : 16 }));
        g.appendChild(inner);
        const ref = this.refs.nodes[id] = { g, inner, box };
        if (id === 'browser') this.drawBrowser(inner, box, sc, ref);
        else if (id === 'network') this.drawNetwork(inner, box, ref);
        else if (id === 'server') this.drawServer(inner, box, ref);
        else this.drawDatabase(inner, box, sc, ref);
        const ly = labelPos === 'above' ? -30 : box.h + 22;
        g.appendChild(text({ class: 'nlabel', x: box.w / 2, y: ly, 'text-anchor': 'middle' }, meta.label));
        ref.sub = text({ class: 'nsub', x: box.w / 2, y: ly + 14, 'text-anchor': 'middle' }, meta.tech);
        g.appendChild(ref.sub);
        return g;
      }

      drawBrowser(g, b, sc, ref) {
        const w = b.w, h = b.h, scr = sc.screen;
        g.append(
          s('rect', { class: 'frame', width: w, height: h, rx: 12 }),
          s('path', { class: 'bar', d: 'M0 12 a12 12 0 0 1 12 -12 h' + (w - 24) + ' a12 12 0 0 1 12 12 v10 h-' + w + ' z' }),
          s('circle', { class: 'dot r', cx: 13, cy: 11, r: 3.5 }), s('circle', { class: 'dot y', cx: 25, cy: 11, r: 3.5 }), s('circle', { class: 'dot g', cx: 37, cy: 11, r: 3.5 }),
          s('rect', { class: 'url', x: 50, y: 4.5, width: w - 58, height: 13, rx: 6.5 }),
          text({ class: 'url-t', x: 58, y: 14 }, scr.url));
        const sw = w - 24;
        const screen = s('g', { class: 'screen', transform: 'translate(12,34)' });
        g.appendChild(screen);
        screen.appendChild(text({ class: 'h', x: 0, y: 8 }, scr.heading));
        ref.fields = {};
        const fields = scr.fields || [];
        fields.forEach((f, i) => {
          const y = 16 + i * 34;
          const val = text({ class: 'val', x: 7, y: y + 23.5 }, '');
          const caret = s('rect', { class: 'caret', y: y + 15, width: 1.4, height: 11, x: 7 });
          const box = s('rect', { class: 'input', x: 0, y: y + 12, width: sw, height: 17, rx: 5 });
          screen.append(text({ class: 'flabel', x: 0, y: y + 8 }, f.label), box, val, caret);
          ref.fields[f.id] = { val, caret, box, mask: !!f.mask, last: null };
        });
        if (!fields.length) {
          // profile card area: idle hint, loading skeleton, loaded card
          const card = s('g', { class: 'card' });
          card.append(
            s('circle', { class: 'avatar', cx: 18, cy: 36, r: 15 }),
            ref.avatarT = text({ class: 'avatar-t', x: 18, y: 40, 'text-anchor': 'middle' }, ''),
            s('rect', { class: 'skel a', x: 42, y: 26, width: sw - 60, height: 8, rx: 4 }),
            s('rect', { class: 'skel b', x: 42, y: 40, width: sw - 90, height: 7, rx: 3.5 }),
            ref.nameT = text({ class: 'name', x: 42, y: 34 }, ''),
            ref.mailT = text({ class: 'mail', x: 42, y: 47 }, ''),
            ref.hintT = text({ class: 'hint', x: 0, y: 70 }, 'Profile not loaded yet'));
          screen.appendChild(card);
          ref.card = card;
        }
        const by = 16 + Math.max(2, fields.length) * 34 + 4;
        ref.btn = s('g', { class: 'btn', transform: 'translate(0,' + by + ')' });
        ref.btn.append(s('rect', { class: 'btn-bg', width: sw, height: 22, rx: 7 }));
        ref.btnT = text({ class: 'btn-t', x: sw / 2, y: 14.5, 'text-anchor': 'middle' }, scr.button);
        ref.spin = s('g', { class: 'spin', transform: 'translate(' + (sw / 2 + 40) + ',11)' }, s('circle', { cx: -6, r: 1.8 }), s('circle', { cx: 0, r: 1.8 }), s('circle', { cx: 6, r: 1.8 }));
        ref.btn.append(ref.btnT, ref.spin);
        screen.appendChild(ref.btn);
        ref.err = text({ class: 'err-t', x: 0, y: by + 36 }, '');
        screen.appendChild(ref.err);
        // success overlay (forms only; the profile card is its own success state)
        if (fields.length) {
          ref.ok = s('g', { class: 'ok' });
          ref.ok.append(
            s('rect', { class: 'ok-bg', x: -4, y: -4, width: sw + 8, height: by + 30, rx: 8 }),
            s('circle', { class: 'ok-ring', cx: sw / 2, cy: 34, r: 16 }),
            s('path', { class: 'ok-tick', d: 'M ' + (sw / 2 - 7) + ' 34 l 5 5 l 9 -10' }),
            ref.okT = text({ class: 'ok-t', x: sw / 2, y: 70, 'text-anchor': 'middle' }, ''),
            ref.okD = text({ class: 'ok-d', x: sw / 2, y: 86, 'text-anchor': 'middle' }, ''));
          screen.appendChild(ref.ok);
        }
      }

      drawNetwork(g, b, ref) {
        const cx = b.w / 2 + 9;
        g.append(
          s('rect', { class: 'pipe', width: b.w, height: b.h, rx: b.h / 2 }),
          s('path', { class: 'shackle', d: 'M 17 27 v -4 a 5 5 0 0 1 10 0 v 4' }),
          s('rect', { class: 'lock', x: 14, y: 27, width: 16, height: 12, rx: 3 }),
          text({ class: 'n-t', x: cx, y: 28, 'text-anchor': 'middle' }, 'HTTPS'),
          text({ class: 'n-s', x: cx, y: 42, 'text-anchor': 'middle' }, 'TLS 1.3'));
        ref.pipe = g.firstChild;
      }

      drawServer(g, b, ref) {
        g.append(
          s('rect', { class: 'frame', width: b.w, height: b.h, rx: 12 }),
          text({ class: 's-h', x: 14, y: 23 }, 'express()'));
        [0, 1, 2].forEach((i) => g.appendChild(s('circle', { class: 'led', cx: b.w - 34 + i * 9, cy: 19, r: 2.6, style: 'animation-delay:' + i * 0.4 + 's' })));
        ref.rows = {};
        SERVER_ROWS.forEach((row, i) => {
          const y = 36 + i * 40;
          const rg = s('g', { class: 'row', transform: 'translate(10,' + y + ')' });
          rg.append(
            s('rect', { class: 'row-bg', width: b.w - 20, height: 32, rx: 7 }),
            text({ class: 'row-t', x: 12, y: 20 }, row.label),
            s('circle', { class: 'row-led', cx: b.w - 34, cy: 16, r: 3.5 }));
          g.appendChild(rg);
          ref.rows[row.id] = rg;
        });
        ref.floatY = b.h - 6;
      }

      drawDatabase(g, b, sc, ref) {
        const w = b.w, h = b.h, ry = 13;
        g.append(
          s('path', { class: 'can', d: 'M0 ' + ry + ' V' + (h - ry) + ' A' + w / 2 + ' ' + ry + ' 0 0 0 ' + w + ' ' + (h - ry) + ' V' + ry }),
          s('ellipse', { class: 'lid', cx: w / 2, cy: ry, rx: w / 2, ry }),
          text({ class: 'coll', x: w / 2, y: 44, 'text-anchor': 'middle' }, 'db.' + sc.db.collection));
        ref.docs = [];
        for (let i = 0; i < 4; i++) {
          const d = s('rect', { class: 'doc', x: 22, y: 52 + i * 12, width: w - 44, height: 8, rx: 3 });
          g.appendChild(d);
          ref.docs.push(d);
        }
      }

      /* ------------------------------------------------------------ theme */
      /** Re-read token colours for the parts SVG cannot inherit from CSS (gradient stops), then repaint. */
      paint() {
        const cs = getComputedStyle(document.documentElement);
        const tok = (n) => cs.getPropertyValue(n).trim();
        const stops = this.refs.gradStops;
        if (stops && stops.length === 2) {
          stops[0].setAttribute('stop-color', tok('--jb-accent'));
          stops[1].setAttribute('stop-color', tok('--jb-accent-2'));
        }
        this.palette = { accent: tok('--jb-accent'), accent2: tok('--jb-accent-2'), success: tok('--jb-success'), danger: tok('--jb-danger') };
        if (this.world) this.render(this.world, true);
      }

      /* ------------------------------------------------------------ render */
      render(w, force) {
        this.world = w;
        const R = this.refs;
        if (!R.nodes || !R.nodes.browser) return;
        ORDER.forEach((id) => {
          const n = R.nodes[id];
          toggle(n.g, 'is-active', w.active === id);
          toggle(n.g, 'is-sending', w.sending === id);
          toggle(n.g, 'is-visited', w.visited.includes(id));
        });
        this.renderBrowser(w);
        this.renderServer(w);
        this.renderDatabase(w);
        this.renderPacket(w);
        toggle(this.svg, 'is-complete', w.complete);
        toggle(this.svg, 'is-error', w.outcome === 'error' && w.complete);
        if (force) this.svg.dataset.theme = JB.require('theme').get();
      }

      renderBrowser(w) {
        const B = this.refs.nodes.browser, sc = this.scenario;
        Object.keys(B.fields).forEach((id) => {
          const f = B.fields[id];
          const v = w.fields[id] || '';
          const shown = f.mask ? '•'.repeat(v.length) : v;
          if (f.last !== shown) {
            f.val.textContent = shown;
            f.last = shown;
            let x = 7;
            try { x = 7 + (shown ? f.val.getComputedTextLength() : 0) + 1; } catch (e) { /* not rendered yet */ }
            f.caret.setAttribute('x', x);
          }
          toggle(f.caret, 'on', w.caret === id);
          toggle(f.box, 'focus', w.caret === id);
          toggle(f.box, 'bad', w.ui === 'error' && id === 'email');
        });
        const busy = w.ui === 'loading';
        toggle(B.btn, 'pressed', w.pressed);
        toggle(B.btn, 'busy', busy);
        setText(B.btnT, busy ? sc.screen.busy : sc.screen.button);
        B.btnT.setAttribute('x', busy ? (this.layout.nodes.browser.w - 24) / 2 - 8 : (this.layout.nodes.browser.w - 24) / 2);
        setText(B.err, w.ui === 'error' ? '⚠ ' + w.message : '');
        if (B.ok) {
          toggle(B.ok, 'on', w.ui === 'success');
          setText(B.okT, w.ui === 'success' ? w.message : '');
          setText(B.okD, w.ui === 'success' ? w.detail : '');
        }
        if (B.card) {
          const loaded = w.ui === 'success';
          toggle(B.card, 'loading', busy);
          toggle(B.card, 'loaded', loaded);
          setText(B.nameT, loaded ? w.message : '');
          setText(B.mailT, loaded ? w.detail : '');
          setText(B.avatarT, loaded ? initials(w.message) : '');
          setText(B.hintT, loaded ? '' : busy ? 'Fetching /api/users/me…' : 'Profile not loaded yet');
        }
      }

      renderServer(w) {
        const S = this.refs.nodes.server;
        SERVER_ROWS.forEach((r) => {
          toggle(S.rows[r.id], 'hot', w.serverStage === r.id);
          toggle(S.rows[r.id], 'done', w.serverDone.includes(r.id) && w.serverStage !== r.id);
        });
        const status = w.http.status;
        setText(S.sub, status ? 'Responded ' + status + ' ' + w.http.statusText : NODES.server.tech);
      }

      renderDatabase(w) {
        const D = this.refs.nodes.database;
        const docs = w.db.docs + w.db.added;
        D.docs.forEach((d, i) => {
          toggle(d, 'filled', i < w.db.docs);
          toggle(d, 'new', i >= w.db.docs && i < docs);
          toggle(d, 'target', i === w.db.target && w.db.seek);
          toggle(d, 'conflict', i === w.db.target && w.db.conflict);
        });
        toggle(D.g, 'writing', w.db.writing);
        setText(D.sub, docs + ' document' + (docs === 1 ? '' : 's') + (w.db.conflict ? ' · write refused' : w.db.added ? ' · +1 inserted' : ''));
      }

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
    return MapView;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
