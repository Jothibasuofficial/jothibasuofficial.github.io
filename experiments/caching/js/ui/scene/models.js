/** Things on the table: servers, boards, cables. */
JB.module('pg.caching.parts.SceneModels', (JB) => {
  const Component = JB.require('core.Component');
  const { X } = JB.require('pg.caching.parts.SceneKit');

  class SceneModels extends Component {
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
  }

  return SceneModels;
});
