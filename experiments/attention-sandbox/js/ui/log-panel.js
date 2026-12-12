/**
 * LogPanel: the inference log. Tagged lines (INFO / COMPUTE / MATRIX / SUCCESS /
 * WARN), capped at config.LOG_LIMIT, auto-scrolled to the newest entry.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.attentionSandbox.LogPanel', function (JB) {
    const Component = JB.require('core.Component');
    const { h } = JB.require('dom');
    const config = JB.require('pg.attentionSandbox.config');
    const CLS = { INFO: 'muted', COMPUTE: 'info', MATRIX: 'pink', SUCCESS: 'ok', WARN: 'warn' };

    class LogPanel extends Component {
      static defaults = { limit: config.LOG_LIMIT };

      init() { this.scroller = this.el.closest('.jb-scroll') || this.el; }

      add(type, msg) {
        const t = new Date();
        const stamp = [t.getHours(), t.getMinutes(), t.getSeconds()].map((v) => JB.math.pad(v)).join(':');
        this.el.appendChild(h('div', { class: 'as-log-' + (CLS[type] || 'muted') }, h('time', null, stamp), h('span', { class: 'tag' }, type), h('span', { class: 'msg' }, msg)));
        while (this.el.children.length > this.opts.limit) this.el.firstChild.remove();
        this.scroller.scrollTop = this.scroller.scrollHeight;
      }

      clear() { this.el.replaceChildren(); }

      get size() { return this.el.children.length; }
    }
    return LogPanel;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
