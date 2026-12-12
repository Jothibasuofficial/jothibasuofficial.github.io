/**
 * The four tiers of the MERN request lifecycle, the links between them, the
 * Express middleware rows drawn inside the server node, the step kinds and the
 * two map layouts (wide for desktop, tall for phones).
 * Pure data: no DOM, safe to require() from node:test.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.mernLifecycleMap.nodes', function () {
    /** Tier metadata. `tone` names the token that colours the node (see css). */
    const NODES = {
      browser: { id: 'browser', label: 'React Client', tech: 'React 18 + Axios', icon: 'fa-brands fa-react', tone: 'accent',
        tip: 'Renders UI from state and sends HTTP requests.' },
      network: { id: 'network', label: 'HTTPS / TLS', tech: 'TLS 1.3 tunnel', icon: 'fa-solid fa-lock', tone: 'info',
        tip: 'Encrypts the request and response in transit.' },
      server: { id: 'server', label: 'Node + Express', tech: 'Middleware → handler', icon: 'fa-brands fa-node-js', tone: 'success',
        tip: 'Parses, authenticates and handles the request.' },
      database: { id: 'database', label: 'MongoDB Store', tech: 'WiredTiger + indexes', icon: 'fa-solid fa-database', tone: 'warning',
        tip: 'Stores documents and answers queries via indexes.' },
    };
    const ORDER = ['browser', 'network', 'server', 'database'];

    /** Physical links (undirected). A request and its response use opposite lanes of the same link. */
    const LINKS = [['browser', 'network'], ['network', 'server'], ['server', 'database']];

    /** Rows of the Express pipeline drawn inside the server node; `handle` steps light one up. */
    const SERVER_ROWS = [
      { id: 'parse', label: 'express.json()' },
      { id: 'auth', label: 'requireAuth' },
      { id: 'controller', label: 'route handler' },
      { id: 'respond', label: 'res.status().json()' },
    ];

    /** Step kinds: badge text for the insight panel. */
    const KINDS = {
      type: { badge: 'onChange event' },
      click: { badge: 'User event' },
      transit: { badge: 'Network hop' },
      handle: { badge: 'Middleware' },
      query: { badge: 'Query' },
      persist: { badge: 'Write' },
      reject: { badge: 'Write error' },
      render: { badge: 'Re-render' },
    };

    /**
     * Map layouts in SVG user units. `wide`: browser → network → server in a row,
     * database under the server. `tall` (phones): a 2×2 loop.
     */
    const LAYOUTS = {
      wide: {
        id: 'wide', w: 820, h: 500,
        nodes: {
          browser: { x: 20, y: 66, w: 220, h: 180 },
          network: { x: 322, y: 126, w: 150, h: 60 },
          server: { x: 572, y: 56, w: 190, h: 200 },
          database: { x: 592, y: 334, w: 150, h: 118 },
        },
        labels: { browser: 'below', network: 'below', server: 'above', database: 'below' },
      },
      tall: {
        id: 'tall', w: 428, h: 494,
        nodes: {
          browser: { x: 8, y: 36, w: 204, h: 180 },
          network: { x: 268, y: 96, w: 116, h: 60 },
          server: { x: 236, y: 250, w: 180, h: 200 },
          database: { x: 30, y: 291, w: 150, h: 118 },
        },
        labels: { browser: 'below', network: 'above', server: 'below', database: 'below' },
      },
    };

    return { NODES, ORDER, LINKS, SERVER_ROWS, KINDS, LAYOUTS };
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
