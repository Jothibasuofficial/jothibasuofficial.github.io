/**
 * Scene: the running system in three.js. A client (laptop or app servers), a
 * cache (CDN edge globe or Redis nodes) and a source (origin rack or database),
 * joined by cables that carry one light per sampled request. Panels above each
 * machine show live figures. three.js comes from a pinned CDN URL; without it or
 * WebGL the page still works from the text panels.
 */
JB.module('pg.caching.Scene', (JB) => {
  const { URLS, POOL } = JB.require('pg.caching.parts.SceneKit');
  const ScenePackets = JB.require('pg.caching.parts.ScenePackets');

  class Scene extends ScenePackets {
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
