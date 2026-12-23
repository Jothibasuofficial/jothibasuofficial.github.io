/** The travelling message. */
JB.module('pg.osiModel.parts.TopologyToken', (JB) => {
  const Component = JB.require('core.Component');
  const timeline = JB.require('pg.osiModel.timeline');
  const { qsa, replay, prefersReducedMotion } = JB.require('dom');
  const { clamp, ease, formatNumber } = JB.require('math');

  const BUSY = { decap: 'busy' };
  const OK = { process: 1, respond: 1, return: 1, deliver: 1, render: 1 };

  class TopologyToken extends Component {
    anchor(name) { if (this.dirty || !this.anchors) this.measure(); return this.anchors[name] || this.anchors['client-app']; }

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

  return TopologyToken;
});
