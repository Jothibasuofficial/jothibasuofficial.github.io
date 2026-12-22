/**
 * TeamScene: the live agent team in three.js. Bugs pile up on the left, small
 * robots take them to their desks, and finished fixes leave on the right. It
 * draws whatever the Swarm holds, so there is no second copy of the state.
 * three.js comes from a pinned CDN URL; without it the numbers still work.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.aiAgents.TeamScene', function (JB) {
    const Component = JB.require('core.Component');
    const URLS = ['https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js', 'https://unpkg.com/three@0.170.0/build/three.module.js'];
    const COLOR = { coder: '#4f7bff', critic: '#f5b83d', tester: '#22c7a9', wait: '#8fa3d8', good: '#34d399', bad: '#f43f5e' };
    const LABEL = { coder: 'Coders', critic: 'Critic', tester: 'Tester' };
    const COLUMNS = { 1: [0], 2: [-1.5, 2.3], 3: [-2.3, 0.95, 3.1] };
    const LEFT = -5.5, RIGHT = 5.6;

    class TeamScene extends Component {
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

      pad(x, color) {
        const T = this.T;
        const m = new T.Mesh(new T.CylinderGeometry(1.15, 1.15, 0.06, 48), new T.MeshStandardMaterial({ color: '#1b2748', emissive: color, emissiveIntensity: 0.12 }));
        m.position.set(x, 0.03, 0); m.receiveShadow = true; this.scene.add(m);
        const ring = new T.Mesh(new T.TorusGeometry(1.16, 0.025, 8, 72), new T.MeshBasicMaterial({ color }));
        ring.rotation.x = Math.PI / 2; ring.position.set(x, 0.07, 0); this.scene.add(ring);
      }

      /** A floating label drawn on a canvas. */
      sign(x) {
        const T = this.T, canvas = document.createElement('canvas');
        canvas.width = 384; canvas.height = 208;
        const tex = new T.CanvasTexture(canvas); tex.colorSpace = T.SRGBColorSpace;
        const mesh = new T.Mesh(new T.PlaneGeometry(2.4, 1.3), new T.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, depthTest: false }));
        mesh.position.set(x, 2.95, -1.4); mesh.renderOrder = 5; this.scene.add(mesh);
        return { mesh, tex, ctx: canvas.getContext('2d'), last: '' };
      }

      write(sign, title, value, color) {
        const key = title + value + color;
        if (sign.last === key) return;
        sign.last = key;
        const c = sign.ctx;
        c.clearRect(0, 0, 384, 208); c.textAlign = 'center';
        c.fillStyle = '#c9d4f5'; c.font = '700 62px "Plus Jakarta Sans", sans-serif'; c.fillText(title, 192, 64);
        c.fillStyle = color; c.font = '800 100px "Plus Jakarta Sans", sans-serif'; c.fillText(value, 192, 174);
        sign.tex.needsUpdate = true;
      }

      robot(role) {
        const T = this.T, g = new T.Group(), color = COLOR[role];
        const part = (geo, opt, x, y, z) => { const m = new T.Mesh(geo, new T.MeshStandardMaterial(Object.assign({ roughness: 0.45, metalness: 0.15 }, opt))); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
        part(this.geo.body, { color }, 0, 0.5, -0.32);
        const head = part(this.geo.head, { color: '#eef2ff' }, 0, 1.12, -0.32);
        const face = new T.Mesh(this.geo.face, new T.MeshBasicMaterial({ color, toneMapped: false })); face.position.set(0, 0, 0.21); head.add(face);
        const stalk = new T.Mesh(this.geo.stalk, new T.MeshStandardMaterial({ color: '#94a3c8' })); stalk.position.y = 0.28; head.add(stalk);
        const ball = new T.Mesh(this.geo.ball, new T.MeshBasicMaterial({ color: '#f5b83d', toneMapped: false })); ball.position.y = 0.4; head.add(ball);
        part(this.geo.desk, { color: '#33436f' }, 0, 0.48, 0.3);
        part(this.geo.leg, { color: '#26335a' }, -0.42, 0.22, 0.3); part(this.geo.leg, { color: '#26335a' }, 0.42, 0.22, 0.3);
        g.userData = { head, face, ball, seed: Math.random() * 6, scale: 0 };
        this.scene.add(g);
        return g;
      }

      remove(obj) { this.scene.remove(obj); obj.traverse((o) => { if (o.material) o.material.dispose(); }); }

      /** Where each agent stands: one block of desks for each role. */
      place(swarm) {
        const cols = COLUMNS[swarm.stages.length], spots = new Map();
        this.columnX = {};
        swarm.stages.forEach((role, c) => {
          const team = swarm.agents.filter((a) => a.role === role);
          const wide = role === 'coder' && team.length > 3 ? (team.length > 8 ? 3 : 2) : 1, rows = Math.ceil(team.length / wide);
          this.columnX[role] = cols[c];
          team.forEach((a, i) => spots.set(a.id, [cols[c] + ((i % wide) - (wide - 1) / 2) * 1.35, (Math.floor(i / wide) - (rows - 1) / 2) * 1.25]));
        });
        return spots;
      }

      frame(dt) {
        const swarm = this.swarm;
        if (!swarm) return;
        const box = this.el.getBoundingClientRect();
        if (box.bottom < 0 || box.top > window.innerHeight) return;
        this.clock += dt;
        const calm = JB.dom.prefersReducedMotion(), ease = calm ? 1 : 1 - Math.exp(-dt * 9), spots = this.place(swarm), want = new Map();

        /* robots */
        this.robots.forEach((g, id) => { if (!spots.has(id)) { this.remove(g); this.robots.delete(id); } });
        swarm.agents.forEach((a) => {
          const [x, z] = spots.get(a.id);
          let g = this.robots.get(a.id);
          if (!g) { g = this.robot(a.role); g.position.set(x, 0, z); this.robots.set(a.id, g); }
          const u = g.userData;
          g.position.x += (x - g.position.x) * ease; g.position.z += (z - g.position.z) * ease;
          u.scale += (1 - u.scale) * ease; g.scale.setScalar(Math.max(0.01, u.scale));
          const busy = !!a.task, t = this.clock * 7 + u.seed;
          if (!calm) { u.head.position.y = 1.12 + (busy ? Math.abs(Math.sin(t)) * 0.05 : 0); u.head.rotation.x = busy ? 0.22 : 0; u.head.rotation.y = busy ? 0 : Math.sin(this.clock + u.seed) * 0.5; }
          u.ball.visible = !busy || calm || Math.sin(t * 1.4) > -0.2;
          if (busy) want.set(a.task.id, { at: [x, 0.68, z + 0.3], color: COLOR[a.role] });
        });

        /* bugs: waiting, between two desks, and on their way out */
        swarm.queues.coder.forEach((task, i) => want.set(task.id, { at: [LEFT + ((i % 3) - 1) * 0.4, 0.22 + Math.floor(i / 9) * 0.34, (Math.floor(i / 3) % 3 - 1) * 0.4], color: task.back ? COLOR.bad : COLOR.wait }));
        ['critic', 'tester'].forEach((role) => swarm.queues[role].forEach((task, i) => want.set(task.id, { at: [this.columnX[role] - 1.15, 0.2 + (i % 5) * 0.34, -0.6 + Math.floor(i / 5) * 0.4], color: COLOR.wait })));
        const fresh = swarm.shipped.slice(-9);
        fresh.forEach((s, i) => want.set(s.id, { at: [RIGHT + ((i % 3) - 1) * 0.4, 0.22, (Math.floor(i / 3) - 1) * 0.4], color: s.broken ? COLOR.bad : COLOR.good }));

        this.cubes.forEach((m, id) => { if (!want.has(id)) { this.remove(m); this.cubes.delete(id); } });
        want.forEach((w, id) => {
          let m = this.cubes.get(id);
          if (!m) { m = new this.T.Mesh(this.geo.cube, new this.T.MeshStandardMaterial({ roughness: 0.35, emissiveIntensity: 0.45 })); m.castShadow = true; m.position.set(LEFT, 3, 0); this.scene.add(m); this.cubes.set(id, m); }
          const [x, y, z] = w.at, far = Math.hypot(x - m.position.x, z - m.position.z);
          m.position.x += (x - m.position.x) * ease * 0.8; m.position.z += (z - m.position.z) * ease * 0.8;
          m.position.y += (y + Math.min(1.3, far * 0.45) - m.position.y) * ease;
          m.rotation.y = calm ? 0 : far * 0.8;
          m.material.color.set(w.color); m.material.emissive.set(w.color);
        });

        /* signs */
        const m = swarm.metrics();
        this.write(this.signs.wait, 'Waiting', String(swarm.queues.coder.length), swarm.queues.coder.length >= 5 ? '#fb7185' : '#ffffff');
        this.write(this.signs.done, 'Broken', m.broken + '%', m.broken >= 5 ? '#fb7185' : '#34d399');
        ['coder', 'critic', 'tester'].forEach((role) => {
          const on = swarm.stages.includes(role), n = swarm.count(role), s = this.signs[role];
          s.mesh.visible = on;
          if (on) { s.mesh.position.x = this.columnX[role]; this.write(s, n > 1 && role !== 'coder' ? LABEL[role] + 's' : LABEL[role], String(n), COLOR[role]); }
        });

        const d = this.distance;
        this.camera.position.set((calm ? 0 : this.parallax) * 1.8, d * 0.42, d);
        this.camera.lookAt(0, 1.25, 0);
        this.renderer.render(this.scene, this.camera);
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
    return TeamScene;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
