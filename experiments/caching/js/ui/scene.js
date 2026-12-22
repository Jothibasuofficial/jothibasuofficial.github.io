/**
 * Scene: the running system in three.js. A client (laptop or app servers), a
 * cache (CDN edge globe or Redis nodes) and a source (origin rack or database),
 * joined by cables that carry one light per sampled request. Panels above each
 * machine show live figures. three.js comes from a pinned CDN URL; without it or
 * WebGL the page still works from the text panels.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.caching.Scene', function (JB) {
    const Component = JB.require('core.Component');
    const URLS = ['https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js', 'https://unpkg.com/three@0.170.0/build/three.module.js'];
    const X = [-5.4, 0, 5.4];
    const COLOR = { HIT: '#34d399', BROWSER: '#a7f3d0', WAIT: '#c4b5fd', MISS: '#60a5fa', BYPASS: '#60a5fa', REVALIDATED: '#22d3ee', STALE: '#fbbf24', WRITE: '#f472b6',
      request: '#93c5fd', response: '#34d399', refresh: '#fbbf24', invalidate: '#f87171' };
    const POOL = 260;

    class Scene extends Component {
      async load(urls) {
        for (const url of urls || URLS) {
          try { this.T = await import(url); break; } catch (e) { this.T = null; }
        }
        if (!this.T || !this.mounted) return false;
        try { this.build(); } catch (e) { this.T = null; return false; }
        return true;
      }

      build() {
        const T = this.T;
        this.renderer = new T.WebGLRenderer({ antialias: true });
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = T.PCFSoftShadowMap;
        this.renderer.toneMapping = T.ACESFilmicToneMapping;
        this.el.appendChild(this.renderer.domElement);
        this.addCleanup(() => { this.renderer.dispose(); this.renderer.forceContextLoss(); this.renderer.domElement.remove(); });
        this.scene = new T.Scene();
        this.scene.background = new T.Color('#080b14');
        this.scene.fog = new T.Fog('#080b14', 22, 48);
        this.camera = new T.PerspectiveCamera(32, 2, 0.1, 100);
        this.scene.add(new T.HemisphereLight('#dbe4ff', '#1a2238', 2.6));
        const sun = new T.DirectionalLight('#ffffff', 2.2);
        sun.position.set(3, 9, 7); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
        Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 6, bottom: -6 });
        this.scene.add(sun);
        const fill = new T.DirectionalLight('#7aa2ff', 1.4); fill.position.set(-7, 3, 5); this.scene.add(fill);

        const floor = new T.Mesh(new T.PlaneGeometry(60, 40), new T.MeshStandardMaterial({ color: '#0b1020', roughness: 0.6, metalness: 0.4 }));
        floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; this.scene.add(floor);
        const grid = new T.GridHelper(60, 60, '#1c2744', '#141c33'); grid.position.y = 0.005; this.scene.add(grid);

        this.machines = [new T.Group(), new T.Group(), new T.Group()];
        this.machines.forEach((g, i) => { g.position.x = X[i]; g.scale.setScalar(1.18); this.scene.add(g); this.plinth(g); });
        this.panels = [0, 1, 2].map((i) => this.panel(X[i]));
        this.cables = [this.cable(0, 1, 1.0), this.cable(1, 2, 1.0), this.cable(0, 2, -1.9)];

        const dotGeo = new T.SphereGeometry(0.075, 8, 8);
        this.pool = Array.from({ length: POOL }, () => {
          const m = new T.Mesh(dotGeo, new T.MeshBasicMaterial({ transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }));
          const halo = new T.Mesh(dotGeo, new T.MeshBasicMaterial({ transparent: true, opacity: 0.22, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }));
          halo.scale.setScalar(2.6); m.add(halo); m.visible = false; this.scene.add(m);
          return { m, halo, life: 0 };
        });
        this.cursor = 0; this.queue = []; this.leds = []; this.slots = []; this.clock = 0; this.parallax = 0;

        const ro = this.observe(new ResizeObserver(() => this.resize())); ro.observe(this.el);
        this.listen(this.el.parentElement, 'pointermove', (e) => { const r = this.el.getBoundingClientRect(); this.parallax = (e.clientX - r.left) / r.width - 0.5; });
        this.setTrack(this.ui !== false);
        this.resize();
        this.every((dt) => this.frame(dt));
      }

      mesh(parent, geo, color, x, y, z, extra) {
        const T = this.T;
        const m = new T.Mesh(geo, new T.MeshStandardMaterial(Object.assign({ color, roughness: 0.42, metalness: 0.3 }, extra)));
        m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m);
        return m;
      }

      plinth(g) {
        const T = this.T;
        this.mesh(g, new T.CylinderGeometry(1.75, 1.85, 0.16, 64), '#111a30', 0, 0.08, 0);
        const ring = this.mesh(g, new T.TorusGeometry(1.76, 0.022, 8, 96), '#000000', 0, 0.17, 0, { emissive: '#3b82f6', emissiveIntensity: 1.6 });
        ring.rotation.x = Math.PI / 2; g.userData.ring = ring;
      }

      /** A server unit with a row of activity lights. */
      server(g, y, accent) {
        const T = this.T;
        this.mesh(g, new T.BoxGeometry(1.7, 0.34, 1.1), '#46557a', 0, y, 0);
        this.mesh(g, new T.BoxGeometry(0.5, 0.05, 0.02), accent, -0.5, y, 0.56, { emissive: accent, emissiveIntensity: 0.8 });
        for (let i = 0; i < 6; i++) this.leds.push(this.mesh(g, new T.BoxGeometry(0.05, 0.05, 0.02), '#000000', 0.2 + i * 0.1, y, 0.56, { emissive: '#34d399' }));
      }

      /** A canvas texture plane; draw(ctx, w, h) repaints it. */
      board(w, h, px) {
        const T = this.T;
        const canvas = document.createElement('canvas');
        canvas.width = px; canvas.height = Math.round((px * h) / w);
        const tex = new T.CanvasTexture(canvas); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
        const mesh = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }));
        return { mesh, ctx: canvas.getContext('2d'), tex, w: canvas.width, h: canvas.height };
      }

      panel(x) { const b = this.board(3.3, 1.5, 512); b.mesh.position.set(x, 3.85, -0.4); this.scene.add(b.mesh); return b; }

      cable(a, b, z) {
        const T = this.T;
        const from = new T.Vector3(X[a] + 1.1, 0.4, z < 0 ? -0.9 : 0.4), to = new T.Vector3(X[b] - 1.1, 0.4, z < 0 ? -0.9 : 0.4);
        const mid = from.clone().lerp(to, 0.5); mid.y = z < 0 ? 4.0 : 1.4; mid.z = z;
        const curve = new T.QuadraticBezierCurve3(from, mid, to);
        this.scene.add(new T.Mesh(new T.TubeGeometry(curve, 48, 0.018, 6), new T.MeshBasicMaterial({ color: '#26365f' })));
        return curve;
      }

      /** Build the machines for the UI track (laptop, CDN, origin) or backend (app, Redis, database). */
      setTrack(ui) {
        this.ui = ui;
        if (!this.machines) return;
        const T = this.T;
        this.leds = []; this.slots = []; this.globe = null; this.screen = null; this.discs = [];
        this.machines.forEach((g) => g.children.slice(2).forEach((c) => {
          g.remove(c);
          c.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } });
        }));
        const [client, cache, source] = this.machines;
        if (ui) {
          this.mesh(client, new T.BoxGeometry(2.3, 0.09, 1.4), '#8b95ab', 0, 0.3, 0.3);
          this.mesh(client, new T.BoxGeometry(2.0, 0.02, 0.8), '#1f2940', 0, 0.355, 0.15);
          const lid = new T.Group(); lid.position.set(0, 0.32, -0.4); lid.rotation.x = -0.16; client.add(lid);
          this.mesh(lid, new T.BoxGeometry(2.3, 1.45, 0.07), '#56648c', 0, 0.75, 0);
          this.screen = this.board(2.16, 1.3, 512); this.screen.mesh.position.set(0, 0.75, 0.042); lid.add(this.screen.mesh);
          const globe = new T.Group(); globe.position.y = 1.35; cache.add(globe);
          this.mesh(globe, new T.SphereGeometry(0.82, 40, 28), '#0f2a5c', 0, 0, 0, { emissive: '#0b1f4a', roughness: 0.6 });
          globe.add(new T.LineSegments(new T.WireframeGeometry(new T.SphereGeometry(0.835, 18, 12)), new T.LineBasicMaterial({ color: '#2f6fd6', transparent: true, opacity: 0.45 })));
          for (let i = 0; i < 14; i++) { // edge locations
            const v = new T.Vector3().setFromSphericalCoords(0.85, Math.acos(1 - (2 * (i + 0.5)) / 14), i * 2.4);
            this.leds.push(this.mesh(globe, new T.SphereGeometry(0.04, 8, 8), '#000000', v.x, v.y, v.z, { emissive: '#22d3ee' }));
          }
          this.globe = globe;
          for (let i = 0; i < 5; i++) this.server(source, 0.4 + i * 0.4, '#a78bfa');
        } else {
          for (let i = 0; i < 3; i++) this.server(client, 0.4 + i * 0.42, '#60a5fa');
          for (let i = 0; i < 3; i++) this.server(cache, 0.4 + i * 0.42, '#f43f5e');
          for (let i = 0; i < 3; i++) {
            this.mesh(source, new T.CylinderGeometry(0.9, 0.9, 0.46, 48), '#3d6690', 0, 0.45 + i * 0.56, 0);
            const r = this.mesh(source, new T.TorusGeometry(0.91, 0.028, 8, 64), '#000000', 0, 0.45 + i * 0.56, 0, { emissive: '#34d399', emissiveIntensity: 1.4 });
            r.rotation.x = Math.PI / 2; this.discs.push(r);
          }
        }
        // Memory slots on the front of the cache: one tile per possible entry.
        for (let i = 0; i < 8; i++) this.slots.push(this.mesh(cache, new T.BoxGeometry(0.3, 0.13, 0.06), '#151d31', -0.55 + (i % 4) * 0.37, 0.42 - Math.floor(i / 4) * 0.17, 1.66, { emissive: '#000000' }));
      }

      resize() {
        const w = this.el.clientWidth, h = this.el.clientHeight;
        if (!w || !h) return;
        this.renderer.setSize(w, h, false);
        this.camera.aspect = w / h;
        const half = Math.tan((this.camera.fov * Math.PI) / 360);
        this.distance = Math.max(7.4 / (half * this.camera.aspect), 2.9 / half); // fit width and height
        this.scene.fog.near = this.distance + 4; this.scene.fog.far = this.distance + 34;
        this.camera.updateProjectionMatrix();
      }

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

      light(curve, color, reverse, delay, big) {
        if (this.queue.length < 400) this.queue.push({ curve, color, reverse, delay, big });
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

      frame(dt) {
        const r = this.el.getBoundingClientRect();
        if (r.bottom < 0 || r.top > window.innerHeight) return;
        this.clock += dt;
        this.queue = this.queue.filter((q) => {
          q.delay -= dt;
          if (q.delay > 0) return true;
          const p = this.pool[this.cursor++ % POOL];
          Object.assign(p, q, { life: 0.55 });
          p.m.material.color.set(q.color); p.halo.material.color.set(q.color);
          p.m.scale.setScalar(q.big ? 1.8 : 0.9);
          return false;
        });
        this.pool.forEach((p) => {
          if (p.life <= 0) { p.m.visible = false; return; }
          p.life -= dt;
          const u = Math.max(0, Math.min(1, 1 - p.life / 0.55));
          p.curve.getPoint(p.reverse ? 1 - u : u, p.m.position);
          p.m.visible = true;
        });
        const calm = JB.dom.prefersReducedMotion();
        if (!calm) {
          if (this.globe) this.globe.rotation.y += dt * 0.25;
          if (Math.floor(this.clock * 8) !== this.blink) {
            this.blink = Math.floor(this.clock * 8);
            this.leds.forEach((l) => { l.material.emissiveIntensity = Math.random() < 0.55 ? 2 : 0.15; });
          }
        }
        this.discs.forEach((d) => d.material.emissive.set(this.hot === 2 ? '#f43f5e' : '#34d399'));
        this.machines.forEach((g, i) => g.userData.ring.material.emissive.set(this.hot === i ? '#f43f5e' : '#3b82f6'));
        const d = this.distance;
        this.camera.position.set((calm ? 0 : this.parallax) * 1.6, 1.9 + d * 0.27, d);
        this.camera.lookAt(0, 2.05, 0);
        this.renderer.render(this.scene, this.camera);
      }
    }
    Scene.URLS = URLS;
    return Scene;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
