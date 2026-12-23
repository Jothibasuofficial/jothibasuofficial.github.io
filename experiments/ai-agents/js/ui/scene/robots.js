/** The team and what stands around it. */
JB.module('pg.aiAgents.parts.SceneRobots', (JB) => {
  const Component = JB.require('core.Component');
  const { COLOR } = JB.require('pg.aiAgents.parts.SceneKit');

  const COLUMNS = { 1: [0], 2: [-1.5, 2.3], 3: [-2.3, 0.95, 3.1] };

  class TeamSceneRobots extends Component {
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
  }

  return TeamSceneRobots;
});
