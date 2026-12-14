/**
 * Topology: the network stage. Two hosts (a browser and a server rack), their
 * protocol stacks ("ladders"), the fiber link between them, and the PDU token
 * that travels down the client stack, across the wire and up the server stack.
 *
 * Rendering is a pure function of (step, t): render() is called every frame from
 * the transmission's 'progress' event, so pausing, scrubbing and stepping back
 * all just work. Discrete effects (light bursts, flashes) happen in onStep().
 *
 * Events: 'select' (layerNum) when a ladder rung is clicked.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.osiModel.Topology', function (JB) {
    const Component = JB.require('core.Component');
    const FiberLink = JB.require('pg.osiModel.FiberLink');
    const timeline = JB.require('pg.osiModel.timeline');
    const { esc, qs, qsa, replay, prefersReducedMotion } = JB.require('dom');
    const { clamp, ease, formatNumber } = JB.require('math');

    const SITE_W = 460; // px: design width of the mini portfolio page
    const BUSY = { decap: 'busy' };
    const OK = { process: 1, respond: 1, return: 1, deliver: 1, render: 1 };

    class Topology extends Component {
      static defaults = { layers: null, copy: null };

      init() {
        const { layers, copy } = this.opts;
        this.$ = (id) => qs('#' + id, this.el.ownerDocument);
        this.browser = this.$('osi-browser');
        this.rack = this.$('osi-rack');
        this.packet = this.$('osi-packet');
        this.token = qs('.osi-token', this.packet);
        this.tag = this.$('osi-tag');
        this.url = this.$('osi-url');
        this.ladders = { client: this.$('osi-ladder-client'), server: this.$('osi-ladder-server') };
        Object.values(this.ladders).forEach((ol) => {
          ol.innerHTML = layers.list.map((l) => '<li><button type="button" class="osi-rung" data-layer="' + l.num + '" style="--lc:var(--osi-l' + l.num + ')" aria-label="Layer ' + l.num + ', ' + esc(l.name) + '"><span class="osi-rung-num">L' + l.num + '</span><span class="osi-rung-name">' + esc(l.name) + '</span></button></li>').join('');
        });
        this.listen(this.el, 'click', '.osi-rung', (e, b) => this.emit('select', +b.dataset.layer));
        this.$('osi-standby-text').textContent = copy.browser.standby;
        this.$('osi-loading-text').textContent = copy.browser.loading;
        this.$('osi-zone-client').innerHTML = 'Encapsulation<span class="osi-zone-name"> · ' + esc(copy.zones.client) + '</span>';
        this.$('osi-zone-server').innerHTML = 'Decapsulation<span class="osi-zone-name"> · ' + esc(copy.zones.server) + '</span>';
        this.$('osi-lambdas').innerHTML = copy.wavelengths.map((w) => '<li style="--c:var(' + esc(w.token) + ')" data-tip="DWDM channel ' + esc(w.thz) + ' THz"><i></i>' + esc(w.thz) + '</li>').join('');
        this.link = new FiberLink(this.$('osi-link'), { wavelengths: copy.wavelengths }).mount();
        this.addCleanup(() => this.link.destroy());
        this.dirty = true;
        this.observe(new ResizeObserver(() => { this.dirty = true; this.render(this.step, this.t); })).observe(this.el);
        // The rendered page is laid out at a fixed desktop width, then scaled to the browser viewport (like a real zoomed-out preview).
        const view = this.$('osi-page').parentElement, page = this.$('osi-page');
        const fit = () => page.style.setProperty('--osi-s', String(Math.max(0.2, view.clientWidth / SITE_W)));
        this.observe(new ResizeObserver(fit)).observe(view);
        fit();
        this.keys = {};
      }

      setScenario(s) {
        this.scenario = s;
        this.$('osi-client-label').textContent = s.client.label;
        this.$('osi-server-label').textContent = s.server.label;
        this.$('osi-server-ip').textContent = s.server.ip;
        const p = this.opts.copy.browser.portfolio;
        this.$('osi-page').dataset.kind = s.id === 'dns' ? 'answer' : 'site';
        this.$('osi-page').innerHTML = s.id === 'dns'
          ? '<div class="osi-dns-answer"><span class="jb-label">Answer · NOERROR</span><b class="jb-mono">' + esc(s.url) + '</b><span class="osi-dns-a"><span class="jb-tag">A</span><b class="jb-mono">185.199.108.153</b></span><small class="jb-mono">TTL 3600 s · ' + esc(s.server.ip) + '</small></div>'
          : '<div class="osi-site">' +
              '<div class="osi-site-nav"><img src="' + esc(p.logo) + '" alt="" width="62" height="20"><span>' + p.nav.map((n) => '<i>' + esc(n) + '</i>').join('') + '</span></div>' +
              '<div class="osi-site-hero">' +
                '<span class="osi-site-role"><i></i>' + esc(p.role) + '</span>' +
                '<h4>' + esc(p.lead) + '<br><b>' + esc(p.name) + '</b></h4>' +
                '<p>' + esc(p.blurb) + '</p>' +
                '<span class="osi-site-cta"><u>' + esc(p.primary) + '</u><u class="alt">' + esc(p.secondary) + ' <i class="fa-solid fa-file-pdf" aria-hidden="true"></i></u></span>' +
              '</div>' +
              '<div class="osi-site-stats">' + p.stats.map((x) => '<div><b>' + esc(x[0]) + '</b><span>' + esc(x[1]) + '</span></div>').join('') + '</div>' +
            '</div>';
        this.keys = {};
        this.render(null, 0);
      }

      setClientIp(ip) { const el = this.$('osi-client-ip'); el.textContent = ip; replay(el, 'osi-bump'); }

      /* ---------- anchors ---------- */
      measure() {
        const nr = this.el.getBoundingClientRect();
        const pw = this.packet.offsetWidth, tw = this.token.offsetWidth, th = (this.token.offsetTop + this.token.offsetHeight / 2) * 2;
        const gap = 6 + tw / 2;
        const A = {};
        ['client', 'server'].forEach((side) => {
          qsa('.osi-rung', this.ladders[side]).forEach((r) => {
            const b = r.getBoundingClientRect();
            A[side + '-' + r.dataset.layer] = { x: side === 'client' ? b.right - nr.left + gap : b.left - nr.left - gap, y: b.top - nr.top + b.height / 2 };
          });
        });
        const br = this.browser.getBoundingClientRect();
        A['client-app'] = { x: br.left - nr.left + br.width / 2, y: br.bottom - nr.top - th / 2 - 6 };
        this.anchors = A; this.pw = pw; this.th = th; this.dirty = false;
      }

      anchor(name) { if (this.dirty || !this.anchors) this.measure(); return this.anchors[name] || this.anchors['client-app']; }

      /* ---------- discrete effects when a step begins ---------- */
      onStep(step, info) {
        this.dirty = true;
        this.link.clear();
        if (!step || info.instant) return;
        if (step.phase === 'transit' || step.phase === 'return') {
          this.link.burst(step.phase === 'transit' ? 'fwd' : 'back', info.speed, step.pdu.wireBytes);
        }
        if (step.phase === 'encap' && step.layer === 1) replay(this.token, 'osi-shake');
        if (step.phase === 'process') replay(this.rack, 'osi-flash');
        if (step.phase === 'render') replay(this.browser, 'osi-flash');
      }

      pause() { this.link.pause(); }
      resume() { this.link.resume(); }

      /* ---------- per-frame render ---------- */
      render(step, t) {
        this.step = step; this.t = t || 0;
        const phase = step ? step.phase : 'idle';
        const reduce = prefersReducedMotion();

        // Browser (Host A)
        const len = this.scenario ? this.scenario.url.length : 0;
        let bstate = 'standby', url = '';
        if (phase === 'input') { url = this.scenario.url.slice(0, Math.ceil(clamp(t / 0.7, 0, 1) * len)); }
        else if (step) { url = this.scenario.url; bstate = phase === 'render' && (t > 0.3 || reduce) ? 'page' : 'loading'; }
        this.set('browser', bstate, () => { this.browser.dataset.state = bstate; });
        if (this.url.textContent !== url) this.url.textContent = url;
        this.browser.classList.toggle('is-typing', phase === 'input' && t < 0.85);
        this.set('sent', phase === 'input' && t >= 0.85, (v) => { if (v) replay(this.url.parentNode, 'osi-sent'); });

        // Server rack (Host B)
        const rstate = BUSY[phase] || (OK[phase] ? 'ok' : 'idle');
        this.set('rack', rstate, () => { this.rack.dataset.state = rstate; });

        // Link
        const dir = phase === 'transit' ? 'fwd' : phase === 'return' ? 'back' : null;
        this.set('link', dir, () => this.link.setActive(dir));

        // Ladders
        const rs = timeline.rungState(step, t);
        ['client', 'server'].forEach((side) => {
          const st = rs[side];
          this.set('rung-' + side, JSON.stringify(st), () => {
            this.ladders[side].dataset.mode = st.mode || '';
            qsa('.osi-rung', this.ladders[side]).forEach((r) => {
              const n = +r.dataset.layer;
              const active = n === st.active;
              if (active && !r.classList.contains('is-active')) replay(r, 'osi-bump');
              r.classList.toggle('is-active', active);
              r.classList.toggle('is-done', st.done.includes(n));
              if (active) r.setAttribute('aria-current', 'step'); else r.removeAttribute('aria-current');
            });
          });
        });

        // PDU token
        const pdu = timeline.pduAt(step, t);
        const visible = !!(step && pdu && phase !== 'input');
        this.packet.classList.toggle('is-visible', visible);
        if (!visible) return;
        this.set('pdu', pdu, () => this.paintToken(pdu, step));
        const from = this.anchor(step.from), to = this.anchor(step.to);
        let e;
        if (phase === 'transit' || phase === 'return') e = ease.inOutCubic(t);
        else if (step.frames) e = clamp((t * step.frames.length - 0.5) / (step.frames.length - 1), 0, 1);
        else if (phase === 'render') e = ease.inOutCubic(clamp(t / 0.6, 0, 1));
        else e = ease.inOutCubic(clamp(t / 0.45, 0, 1));
        if (reduce && !step.frames) e = 1;
        const x = from.x + (to.x - from.x) * e, y = from.y + (to.y - from.y) * e;
        const scale = phase === 'render' ? 1 - 0.6 * e : 1;
        this.packet.style.transform = 'translate(' + (x - this.pw / 2).toFixed(1) + 'px,' + (y - this.th / 2).toFixed(1) + 'px) scale(' + scale.toFixed(3) + ')';
        this.packet.style.opacity = phase === 'render' ? String(1 - e) : '1';
      }

      /** Run fn only when the value under key changes (keeps per-frame work tiny). */
      set(key, value, fn) { if (this.keys[key] === value) return; this.keys[key] = value; fn(value); }

      paintToken(pdu, step) {
        const rings = pdu.levels.filter((l) => l.layer < 7 && !l.wire && !l.virtual);
        this.token.style.boxShadow = rings.map((l, i) => '0 0 0 ' + (i + 1) * 3 + 'px var(--osi-l' + l.layer + ')').join(', ') || 'none';
        this.packet.classList.toggle('is-bits', pdu.has(1));
        this.packet.classList.toggle('is-locked', pdu.encrypted);
        this.packet.classList.toggle('is-response', !!step.response);
        const name = step.response && !pdu.depth ? (this.scenario.response.tag || 'Data') : pdu.name;
        const text = name + ' · ' + formatNumber(pdu.wireBytes) + ' B';
        if (this.tag.textContent !== text) { this.tag.textContent = text; replay(this.tag, 'osi-bump'); }
        this.dirty = true;
      }
    }
    return Topology;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
