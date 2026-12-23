/** What travels along the road. */
JB.module('pg.caching.parts.ScenePackets', (JB) => {
  const SceneTrack = JB.require('pg.caching.parts.SceneTrack');

  const COLOR = { HIT: '#34d399', BROWSER: '#a7f3d0', WAIT: '#c4b5fd', MISS: '#60a5fa', BYPASS: '#60a5fa', REVALIDATED: '#22d3ee', STALE: '#fbbf24', WRITE: '#f472b6',
    request: '#93c5fd', response: '#34d399', refresh: '#fbbf24', invalidate: '#f87171' };

  class ScenePackets extends SceneTrack {
    /** Live figures on the three panels and the laptop screen. */
    update(names, lines, info) {
      if (!this.panels) return;
      this.panels.forEach((p, i) => {
        const c = p.ctx;
        c.clearRect(0, 0, p.w, p.h);
        c.fillStyle = 'rgba(17, 25, 48, 0.92)'; c.strokeStyle = '#33477a'; c.lineWidth = 3;
        c.beginPath(); c.roundRect(2, 2, p.w - 4, p.h - 4, 22); c.fill(); c.stroke();
        c.fillStyle = info.hot === i ? '#f87171' : '#34d399';
        c.beginPath(); c.arc(38, 50, 10, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#f8fafc'; c.font = '700 40px "Plus Jakarta Sans", sans-serif'; c.fillText(names[i], 60, 64);
        c.font = '500 34px "JetBrains Mono", monospace'; c.fillStyle = '#a9b8e0';
        lines[i].forEach((t, k) => c.fillText(t, 30, 128 + k * 50));
        p.tex.needsUpdate = true;
      });
      this.hot = info.hot;
      this.slots.forEach((m, i) => {
        const e = info.entries[i];
        m.material.emissive.set(e ? (e.fresh ? '#10b981' : '#d97706') : '#000000');
      });
      if (this.screen) {
        const s = this.screen, c = s.ctx;
        c.fillStyle = '#f8fafc'; c.fillRect(0, 0, s.w, s.h);
        c.fillStyle = '#e2e8f0'; c.fillRect(0, 0, s.w, 44);
        c.fillStyle = '#64748b'; c.font = '500 22px "JetBrains Mono", monospace'; c.fillText('shop.example.com', 20, 30);
        c.fillStyle = info.stale ? '#f59e0b' : '#1447e6'; c.fillRect(20, 62, s.w - 40, 90);
        c.fillStyle = '#ffffff'; c.font = '800 32px "Plus Jakarta Sans", sans-serif'; c.fillText(info.stale ? 'Old version on screen' : 'Winter sale', 40, 118);
        c.fillStyle = '#cbd5e1';
        [0, 1, 2].forEach((k) => c.fillRect(20 + k * ((s.w - 40) / 3), 170, (s.w - 40) / 3 - 14, s.h - 190));
        s.tex.needsUpdate = true;
      }
    }

    /** Ambient traffic: draw a sample of the live requests. */
    stream(events) {
      if (!this.pool) return;
      events.slice(0, 5).forEach((e, i) => {
        if (e.cache === 'BROWSER') return;
        const path = e.cache === 'BYPASS' || e.cache === 'WRITE' || (!this.cdnUsed && e.node === 2) ? [2] : e.node === 1 ? [0] : [0, 1];
        path.forEach((n, k) => {
          this.light(this.cables[n], COLOR[e.cache], false, i * 0.02 + k * 0.55, false);
          if (k === path.length - 1) path.slice().reverse().forEach((m, j) => this.light(this.cables[m], COLOR[e.cache], true, i * 0.02 + path.length * 0.55 + j * 0.55, false));
        });
      });
    }

    /** Your own traced request: bigger, brighter lights, one hop after another. */
    play(hops) {
      if (!this.pool || JB.dom.prefersReducedMotion()) return;
      const step = hops.length > 8 ? 0.18 : 0.6;
      hops.forEach((h, i) => {
        const curve = this.cables[Math.abs(h.to - h.from) === 2 ? 2 : Math.min(h.from, h.to)];
        for (let k = 0; k < Math.min(h.count, 50); k++) this.light(curve, COLOR[h.kind], h.to < h.from, i * step + k * 0.012, true);
      });
    }

    clearPackets() { this.queue = []; (this.pool || []).forEach((p) => { p.life = 0; p.m.visible = false; }); }
  }

  return ScenePackets;
});
