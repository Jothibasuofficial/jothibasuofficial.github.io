/** Shared by the parts of lab.js. */
JB.module('pg.aiAgents.parts.LabKit', () => {
  const ok = (label) => ({ mark: true, ok: true, label });
  const bad = (label) => ({ mark: true, ok: false, label });

  const FILES = [['photos', 'fa-image'], ['taxes', 'fa-file-invoice'], ['songs', 'fa-music']];

  return { ok, bad, FILES };
});
