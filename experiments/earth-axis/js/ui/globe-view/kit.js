/** Shared by the parts of globe-view.js. */
JB.module('pg.earthAxis.parts.GlobeViewKit', () => {
  /** "#ff52bd" -> "rgba(255,82,189,a)" (tokens are hex). */
  function rgba(hex, a) {
    const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(String(hex).trim());
    if (!m) return hex;
    return 'rgba(' + parseInt(m[1], 16) + ',' + parseInt(m[2], 16) + ',' + parseInt(m[3], 16) + ',' + a + ')';
  }

  return { rgba };
});
