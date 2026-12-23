/** The road between the places, and its lights. */
JB.module('pg.caching.parts.SceneTrack', (JB) => {
  const SceneSet = JB.require('pg.caching.parts.SceneSet');

  class SceneTrack extends SceneSet {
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

    light(curve, color, reverse, delay, big) {
      if (this.queue.length < 400) this.queue.push({ curve, color, reverse, delay, big });
    }
  }

  return SceneTrack;
});
