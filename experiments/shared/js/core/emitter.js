/**
 * Emitter: minimal publish/subscribe. Base class for Component and for any
 * simulation engine that needs to notify a UI without knowing about it
 * (engines emit, views subscribe: the engine stays DOM-free and testable).
 */
(function (JB) {
  'use strict';
  var api = JB.module('core.Emitter', function () {
    class Emitter {
      constructor() { this._handlers = new Map(); }

      /** Subscribe; returns an unsubscribe function. */
      on(type, fn) {
        if (typeof fn !== 'function') throw new TypeError('Emitter.on: handler must be a function');
        if (!this._handlers.has(type)) this._handlers.set(type, new Set());
        this._handlers.get(type).add(fn);
        return () => this.off(type, fn);
      }

      once(type, fn) {
        const off = this.on(type, (payload) => { off(); fn(payload); });
        return off;
      }

      off(type, fn) {
        const set = this._handlers.get(type);
        if (set) { set.delete(fn); if (!set.size) this._handlers.delete(type); }
      }

      /** Synchronous emit. A throwing listener is reported but never breaks the others. */
      emit(type, payload) {
        const set = this._handlers.get(type);
        let n = 0;
        if (set) [...set].forEach((fn) => {
          try { fn(payload); n++; } catch (err) { (typeof console !== 'undefined') && console.error('[JB] listener for "' + type + '" failed', err); }
        });
        // Wildcard listeners hear every event, even ones nobody else subscribed to.
        if (type !== '*' && this._handlers.has('*')) this.emit('*', { type, payload });
        return n;
      }

      listenerCount(type) { const s = this._handlers.get(type); return s ? s.size : 0; }

      clear() { this._handlers.clear(); }
    }
    return Emitter;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
