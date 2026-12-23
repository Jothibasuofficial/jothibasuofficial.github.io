/** Loading and building the set. */
JB.module('pg.caching.parts.SceneSet', (JB) => {
  const { X, URLS, POOL } = JB.require('pg.caching.parts.SceneKit');
  const SceneModels = JB.require('pg.caching.parts.SceneModels');

  class SceneSet extends SceneModels {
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
  }

  return SceneSet;
});
