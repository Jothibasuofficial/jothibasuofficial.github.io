/** Shared by the parts of scene.js. */
JB.module('pg.handleCard.parts.SceneKit', () => {
  const TRACK = -0.045; // letter spacing of the headline, in em

  const fade = (hex, a) => hex + Math.round(a * 255).toString(16).padStart(2, '0');

  return { TRACK, fade };
});
