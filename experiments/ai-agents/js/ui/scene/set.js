/** Loading and building the set. */
JB.module('pg.aiAgents.parts.SceneSet', (JB) => {
  const { COLOR, LEFT, RIGHT } = JB.require('pg.aiAgents.parts.SceneKit');
  const TeamSceneRobots = JB.require('pg.aiAgents.parts.SceneRobots');

  const URLS = ['https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js', 'https://unpkg.com/three@0.170.0/build/three.module.js'];

  class TeamSceneSet extends TeamSceneRobots {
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
      this.renderer.toneMapping = T.ACESFilmicToneMapping;
      this.el.appendChild(this.renderer.domElement);
      this.addCleanup(() => { this.renderer.dispose(); this.renderer.forceContextLoss(); this.renderer.domElement.remove(); });
      this.scene = new T.Scene();
      this.scene.background = new T.Color('#0a0f1f');
      this.scene.fog = new T.Fog('#0a0f1f', 20, 50);
      this.camera = new T.PerspectiveCamera(30, 2, 0.1, 100);
      this.scene.add(new T.HemisphereLight('#dfe7ff', '#1a2238', 2.4));
      const sun = new T.DirectionalLight('#ffffff', 2.4);
      sun.position.set(4, 10, 6); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
      Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 7, bottom: -7 });
      this.scene.add(sun);
      const floor = new T.Mesh(new T.PlaneGeometry(80, 50), new T.MeshStandardMaterial({ color: '#111a33', roughness: 0.85 }));
      floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; this.scene.add(floor);
      this.pad(LEFT, COLOR.wait); this.pad(RIGHT, COLOR.good);

      this.geo = { body: new T.CapsuleGeometry(0.27, 0.26, 6, 16), head: new T.BoxGeometry(0.56, 0.4, 0.42), face: new T.BoxGeometry(0.44, 0.22, 0.03), stalk: new T.CylinderGeometry(0.015, 0.015, 0.18), ball: new T.SphereGeometry(0.055, 12, 10), desk: new T.BoxGeometry(1.0, 0.07, 0.5), leg: new T.BoxGeometry(0.06, 0.42, 0.44), cube: new T.BoxGeometry(0.3, 0.3, 0.3) };
      this.robots = new Map(); this.cubes = new Map(); this.signs = {}; this.clock = 0; this.parallax = 0;
      this.signs.wait = this.sign(LEFT); this.signs.done = this.sign(RIGHT);
      ['coder', 'critic', 'tester'].forEach((r) => { this.signs[r] = this.sign(0); });

      this.observe(new ResizeObserver(() => this.resize())).observe(this.el);
      this.listen(this.el, 'pointermove', (e) => { const r = this.el.getBoundingClientRect(); this.parallax = (e.clientX - r.left) / r.width - 0.5; });
      this.resize();
      this.every((dt) => this.frame(dt));
    }

    resize() {
      const w = this.el.clientWidth, h = this.el.clientHeight;
      if (!w || !h) return;
      this.renderer.setSize(w, h, false);
      this.camera.aspect = w / h;
      const half = Math.tan((this.camera.fov * Math.PI) / 360);
      this.distance = Math.max(7 / (half * this.camera.aspect), 2.55 / half); // fit width and height
      this.scene.fog.near = this.distance + 8; this.scene.fog.far = this.distance + 45;
      this.camera.updateProjectionMatrix();
    }
  }

  return TeamSceneSet;
});
