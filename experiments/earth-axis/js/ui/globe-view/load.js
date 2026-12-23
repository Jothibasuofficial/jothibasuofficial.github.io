/** Loading the library and naming what is under the pointer. */
JB.module('pg.earthAxis.parts.GlobeViewLoad', (JB) => {
  const { esc } = JB.require('dom');
  const loader = JB.require('pg.earthAxis.loader');
  const GlobeViewStart = JB.require('pg.earthAxis.parts.GlobeViewStart');

  class GlobeViewLoad extends GlobeViewStart {
    /** Check WebGL, load the pinned library + textures, then build the scene. */
    async start(theme) {
      const { config } = this.opts;
      this.status = 'loading';
      if (!loader.hasWebGL()) throw new Error('WebGL is not available in this browser');
      await loader.script(config.libs.globe, () => (typeof window.Globe === 'function' ? window.Globe : null), config.loadTimeoutMs);
      const T = config.textures;
      const [surface, bump, sky] = await Promise.all([
        loader.image(theme === 'dark' ? T.night : T.day, config.loadTimeoutMs),
        loader.image(T.bump, config.loadTimeoutMs).catch(() => null),
        loader.image(T.sky, config.loadTimeoutMs).catch(() => null),
      ]);
      if (!this.mounted) return null;
      this.build(surface, bump, sky);
      return this.g;
    }

    tipHTML(title, sub) {
      return '<div class="ea-gtip"><b>' + esc(title) + '</b>' + (sub ? '<span>' + esc(sub) + '</span>' : '') + '</div>';
    }
  }

  return GlobeViewLoad;
});
