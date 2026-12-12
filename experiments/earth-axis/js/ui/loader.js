/**
 * Earth Axis Explorer: resilient loading of third-party assets.
 * Every asset has an ordered list of pinned mirrors; each is tried with a timeout
 * before the next. Callers get a Promise that rejects only when all mirrors fail,
 * so the page can fall back to its 2D view instead of breaking.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.earthAxis.loader', function () {
    const pending = new Map();

    /** True when the browser can create a WebGL context. */
    function hasWebGL() {
      try {
        const c = document.createElement('canvas');
        const gl = c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl');
        const ok = !!gl;
        if (gl && gl.getExtension('WEBGL_lose_context')) gl.getExtension('WEBGL_lose_context').loseContext();
        return ok;
      } catch (e) { return false; }
    }

    function withTimeout(promise, ms, what) {
      let t = 0;
      return Promise.race([
        promise.finally(() => clearTimeout(t)),
        new Promise((_, reject) => { t = setTimeout(() => reject(new Error('Timed out loading ' + what)), ms); }),
      ]);
    }

    /** Try each mirror in turn; resolves with { value, url }. */
    async function firstOf(urls, attempt, ms) {
      let last = null;
      for (const url of urls) {
        try { return { value: await withTimeout(attempt(url), ms || 20000, url), url }; } catch (e) { last = e; }
      }
      throw last || new Error('No mirrors');
    }

    /** Load a classic script once. `ready()` decides success (e.g. () => window.Globe). */
    function script(urls, ready, ms) {
      if (ready && ready()) return Promise.resolve({ value: ready(), url: null });
      const key = urls.join('|');
      if (pending.has(key)) return pending.get(key);
      const p = firstOf(urls, (url) => new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = url; s.async = true; s.crossOrigin = 'anonymous';
        s.onload = () => (ready && !ready() ? reject(new Error('Script loaded without its global: ' + url)) : resolve(ready ? ready() : true));
        s.onerror = () => { s.remove(); reject(new Error('Failed to load ' + url)); };
        document.head.appendChild(s);
      }), ms);
      pending.set(key, p);
      p.catch(() => pending.delete(key));
      return p;
    }

    /** First image URL that loads (CORS-enabled so WebGL can sample it and the cache is reused). */
    function image(urls, ms) {
      return firstOf(urls, (url) => new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(url);
        img.onerror = () => reject(new Error('Failed to load ' + url));
        img.src = url;
      }), ms).then((r) => r.url);
    }

    /** First JSON document that loads. */
    function json(urls, ms) {
      return firstOf(urls, (url) => fetch(url, { mode: 'cors' }).then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status + ' ' + url); return r.json(); }), ms);
    }

    return { hasWebGL, script, image, json, firstOf };
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
