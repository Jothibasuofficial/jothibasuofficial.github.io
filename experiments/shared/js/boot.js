/**
 * Boot: the composition root for shared behaviour. Runs once per page:
 *   1. theme      apply saved mode, wire every [data-theme-toggle]
 *   2. chrome     mount the playground header when <body data-playground="id">, wire every [data-share]
 *   3. motion     attach every declarative behaviour ([data-reveal], [data-magnetic] …)
 * Projects then start their own app from js/main.js, after this file.
 * Call JB.motion.refresh(container) after rendering new markup that uses data-* behaviours.
 */
(function (JB) {
  'use strict';
  var api = JB.module('boot', function (JB) {
    const BEHAVIORS = ['Reveal', 'Magnetic', 'Spotlight', 'Tilt', 'CountUp', 'Ripple', 'Letters', 'Ambient', 'ScrollProgress'];

    JB.motion.refresh = function (root) {
      BEHAVIORS.forEach((name) => { const B = JB.motion[name]; if (B && B.auto) B.auto(root); });
    };

    function start() {
      const root = document.documentElement;
      root.classList.remove('no-js');
      root.classList.add('js');
      JB.theme.init();
      const pg = document.body.dataset.playground;
      if (pg) JB.chrome.mount({ id: pg, depth: parseInt(document.body.dataset.depth || '1', 10) });
      document.querySelectorAll('[data-theme-toggle]').forEach((b) => { if (!b.__jbTheme) { b.__jbTheme = true; JB.theme.bind(b); } });
      document.querySelectorAll('[data-share]').forEach((b) => JB.share.bind(b));
      JB.motion.refresh(document);
      api.booted = true;
      document.dispatchEvent(new CustomEvent('jb:ready'));
    }

    const api = { booted: false, start, BEHAVIORS };
    if (typeof document !== 'undefined') JB.dom.ready(start);
    return api;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
