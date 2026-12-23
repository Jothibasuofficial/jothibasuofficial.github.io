/**
 * TeamScene: the live agent team in three.js. Bugs pile up on the left, small
 * robots take them to their desks, and finished fixes leave on the right. It
 * draws whatever the Swarm holds, so there is no second copy of the state.
 * three.js comes from a pinned CDN URL; without it the numbers still work.
 */
JB.module('pg.aiAgents.TeamScene', (JB) => {
  const { COLOR, LEFT, RIGHT } = JB.require('pg.aiAgents.parts.SceneKit');
  const TeamSceneSet = JB.require('pg.aiAgents.parts.SceneSet');

  const LABEL = { coder: 'Coders', critic: 'Critic', tester: 'Tester' };

  class TeamScene extends TeamSceneSet {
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
  }
  return TeamScene;
});
