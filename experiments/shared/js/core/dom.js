/**
 * DOM helpers. Small, explicit and safe: `h()` builds elements without
 * innerHTML, `esc()` is the only sanctioned way to put text into an HTML string.
 */
(function (JB) {
  'use strict';
  var api = JB.module('dom', function () {
    const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

    /** HTML-escape any value for use inside template strings. */
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ESC[c]);

    const qs = (sel, root) => (root || document).querySelector(sel);
    const qsa = (sel, root) => Array.from((root || document).querySelectorAll(sel));

    /**
     * Create an element.  h('button', { class: 'jb-btn', onclick: fn, 'aria-label': 'Go' }, 'Go', childNode)
     * Props starting with "on" become listeners; `dataset`/`style` accept objects; `html` sets trusted markup.
     */
    function h(tag, props, ...children) {
      const el = document.createElement(tag);
      if (props) {
        Object.keys(props).forEach((k) => {
          const v = props[k];
          if (v == null || v === false) return;
          if (k === 'class' || k === 'className') el.className = v;
          else if (k === 'dataset') Object.assign(el.dataset, v);
          else if (k === 'style' && typeof v === 'object') Object.keys(v).forEach((p) => (p.startsWith('--') ? el.style.setProperty(p, v[p]) : (el.style[p] = v[p])));
          else if (k === 'html') el.innerHTML = v;
          else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
          else if (v === true) el.setAttribute(k, '');
          else el.setAttribute(k, v);
        });
      }
      children.flat(Infinity).forEach((c) => { if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(String(c))); });
      return el;
    }

    /**
     * addEventListener with optional delegation; returns an `off()` function.
     *   on(list, 'click', '.item', (e, item) => ...)
     */
    function on(target, type, selector, handler, options) {
      if (typeof selector === 'function') { options = handler; handler = selector; selector = null; }
      const fn = selector
        ? (e) => { const m = e.target.closest && e.target.closest(selector); if (m && target.contains(m)) handler(e, m); }
        : (e) => handler(e, target);
      target.addEventListener(type, fn, options);
      return () => target.removeEventListener(type, fn, options);
    }

    function ready(fn) {
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn, { once: true });
      else fn();
    }

    /** True while the user is typing in a field (shortcuts should stand down). */
    const isTyping = (el) => {
      el = el || (typeof document !== 'undefined' ? document.activeElement : null);
      if (!el) return false;
      if (el.tagName === 'INPUT') return !/^(checkbox|radio|range|button|submit|reset|color|file|image)$/i.test(el.type);
      return /^(TEXTAREA|SELECT)$/.test(el.tagName) || !!el.isContentEditable;
    };

    /** Restart a CSS animation class on an element (e.g. a "pop" on value change). */
    function replay(el, cls) {
      if (!el) return;
      el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
    }

    const prefersReducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const canHover = () => typeof matchMedia === 'function' && matchMedia('(hover: hover)').matches;

    return { esc, qs, qsa, h, on, ready, isTyping, replay, prefersReducedMotion, canHover };
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
