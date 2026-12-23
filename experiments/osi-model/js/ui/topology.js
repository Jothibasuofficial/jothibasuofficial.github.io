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
JB.module('pg.osiModel.Topology', (JB) => {
  const FiberLink = JB.require('pg.osiModel.FiberLink');
  const { esc, qs, replay } = JB.require('dom');
  const TopologyHosts = JB.require('pg.osiModel.parts.TopologyHosts');

  const SITE_W = 460; // px: design width of the mini portfolio page

  class Topology extends TopologyHosts {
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
  }
  return Topology;
});
