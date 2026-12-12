/**
 * Toast notifications.  JB.toast('Saved', { type: 'success' })
 * Types: info | success | error. One live region, stacked, auto-dismissed.
 */
(function (JB) {
  'use strict';
  var api = JB.module('toast', function (JB) {
    const ICONS = { info: 'fa-wand-magic-sparkles', success: 'fa-circle-check', error: 'fa-triangle-exclamation' };
    let host = null;

    function ensureHost() {
      if (host && host.isConnected) return host;
      host = document.createElement('div');
      host.className = 'jb-toasts';
      host.setAttribute('role', 'status');
      host.setAttribute('aria-live', 'polite');
      document.body.appendChild(host);
      return host;
    }

    function toast(message, opts) {
      const o = Object.assign({ type: 'info', duration: 2200, icon: null }, opts);
      const el = document.createElement('div');
      el.className = 'jb-toast ' + o.type;
      el.innerHTML = '<i class="fa-solid ' + (o.icon || ICONS[o.type] || ICONS.info) + '" aria-hidden="true"></i><span></span>';
      el.lastChild.textContent = message;
      const box = ensureHost();
      while (box.children.length >= 3) box.firstChild.remove();
      box.appendChild(el);
      requestAnimationFrame(() => el.classList.add('show'));
      setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.remove(), 400); }, o.duration);
      return el;
    }
    return toast;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
