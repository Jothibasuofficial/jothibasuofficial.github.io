/**
 * JB namespace + tiny module registry.
 *
 * Why not ES modules? Playgrounds must also open from file:// (double-click),
 * where browsers block module scripts. Classic scripts + one global namespace
 * keep that working while still giving every file an explicit, testable API.
 *
 *   JB.module('motion.Reveal', function (JB) { ...; return Reveal; });
 *   JB.require('motion.Reveal')     // -> Reveal (throws if not loaded)
 *
 * Every module file ends with `JB.export(module, api)` so Node tests can
 * `require()` the very same file (see tests/unit).
 */
(function (root) {
  'use strict';
  var JB = root.JB || (root.JB = {});
  if (JB.module) return;

  JB.version = '2.0.0';

  function walk(path, create) {
    var parts = path.split('.'), node = JB;
    for (var i = 0; i < parts.length - 1; i++) {
      if (!node[parts[i]]) { if (!create) return { parent: null, key: null }; node[parts[i]] = {}; }
      node = node[parts[i]];
    }
    return { parent: node, key: parts[parts.length - 1] };
  }

  /** Register a module once; later registrations of the same name are ignored (idempotent loading). */
  JB.module = function (name, factory) {
    var at = walk(name, true);
    if (at.parent[at.key] === undefined) at.parent[at.key] = factory(JB);
    return at.parent[at.key];
  };

  /** Fetch a registered module or fail loudly with the missing dependency name. */
  JB.require = function (name) {
    var at = walk(name, false);
    var v = at.parent ? at.parent[at.key] : undefined;
    if (v === undefined) throw new Error('[JB] Missing module "' + name + '". Check the <script> order.');
    return v;
  };

  /** CommonJS bridge so Node's test runner can import browser files unchanged. */
  JB.export = function (mod, api) {
    if (mod && typeof mod === 'object' && mod.exports) mod.exports = api;
    return api;
  };

  JB.export(typeof module !== 'undefined' ? module : null, JB);
})(typeof globalThis !== 'undefined' ? globalThis : this);
