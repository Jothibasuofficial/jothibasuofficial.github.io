/** Shared by the parts of scene.js. */
JB.module('pg.caching.parts.SceneKit', () => {
  const URLS = ['https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js', 'https://unpkg.com/three@0.170.0/build/three.module.js'];
  const X = [-5.4, 0, 5.4];
  const POOL = 260;

  return { URLS, X, POOL };
});
