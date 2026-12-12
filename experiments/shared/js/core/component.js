/**
 * Component: the base class for every piece of UI.
 *
 * Gives subclasses a consistent lifecycle and leak-free teardown:
 *   - options merged from `static defaults` (subclass defaults extend parent defaults)
 *   - this.listen() / this.observe() / this.every() are tracked and released in destroy()
 *   - Emitter methods (on/emit) for outward events, so parents subscribe instead of reaching in
 *
 *   class Counter extends JB.core.Component {
 *     static defaults = { step: 1 };
 *     init() { this.n = 0; this.listen(this.el, 'click', () => this.inc()); }
 *     inc() { this.n += this.opts.step; this.el.textContent = this.n; this.emit('change', this.n); }
 *   }
 *   new Counter(button).mount();
 */
(function (JB) {
  'use strict';
  var api = JB.module('core.Component', function (JB) {
    const Emitter = JB.require('core.Emitter');

    function collectDefaults(ctor) {
      const chain = [];
      for (let c = ctor; c && c !== Emitter; c = Object.getPrototypeOf(c)) if (Object.prototype.hasOwnProperty.call(c, 'defaults')) chain.unshift(c.defaults);
      return Object.assign({}, ...chain);
    }

    class Component extends Emitter {
      constructor(el, opts) {
        super();
        this.el = el || null;
        this.opts = Object.assign(collectDefaults(this.constructor), opts || {});
        this._cleanups = [];
        this.mounted = false;
      }

      /** Override in subclasses. Called once by mount(). */
      init() {}

      mount() {
        if (this.mounted) return this;
        this.mounted = true;
        this.init();
        this.emit('mount', this);
        return this;
      }

      /** Tracked addEventListener (optional delegation selector). */
      listen(target, type, selectorOrFn, fn, options) {
        const dom = JB.require('dom');
        this._cleanups.push(dom.on(target, type, selectorOrFn, fn, options));
        return this;
      }

      /** Tracked subscription to another Emitter. */
      subscribe(emitter, type, fn) { this._cleanups.push(emitter.on(type, fn)); return this; }

      /** Tracked observer (IntersectionObserver, ResizeObserver, MutationObserver). */
      observe(observer) { this._cleanups.push(() => observer.disconnect()); return observer; }

      /** Tracked per-frame callback on the shared ticker. */
      every(fn) { this._cleanups.push(JB.require('core.ticker').add(fn)); return this; }

      /** Tracked timeout / interval. */
      later(fn, ms) { const id = setTimeout(fn, ms); this._cleanups.push(() => clearTimeout(id)); return id; }
      interval(fn, ms) { const id = setInterval(fn, ms); this._cleanups.push(() => clearInterval(id)); return id; }

      /** Register any teardown function. */
      addCleanup(fn) { this._cleanups.push(fn); return this; }

      destroy() {
        this._cleanups.splice(0).reverse().forEach((fn) => { try { fn(); } catch (e) { /* ignore */ } });
        this.emit('destroy', this);
        this.clear();
        this.mounted = false;
      }

      /** Mount one instance per matching element; returns the instances. */
      static attachAll(selector, root, opts) {
        const scope = root || (typeof document !== 'undefined' ? document : null);
        if (!scope) return [];
        return Array.from(scope.querySelectorAll(selector)).map((el) => {
          const key = '__jb_' + this.name;
          if (el[key]) return el[key];
          const inst = new this(el, opts).mount();
          el[key] = inst;
          return inst;
        });
      }
    }
    return Component;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
