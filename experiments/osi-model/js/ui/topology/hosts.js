/** The two hosts of a scenario. */
JB.module('pg.osiModel.parts.TopologyHosts', (JB) => {
  const { esc, qsa, replay } = JB.require('dom');
  const TopologyToken = JB.require('pg.osiModel.parts.TopologyToken');

  class TopologyHosts extends TopologyToken {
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
  }

  return TopologyHosts;
});
