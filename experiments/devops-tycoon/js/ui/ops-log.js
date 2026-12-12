/**
 * OpsLog: the operations system log. Entries animate in (shared .jb-log rise),
 * carry a [HH:MM:SS] simulation timestamp, stay capped, and auto-scroll only
 * while the reader is already at the bottom.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.devopsTycoon.OpsLog', function (JB) {
    const Component = JB.require('core.Component');
    const { h } = JB.require('dom');

    const BOOT = [
      ['sys', '[SYSTEM] Initializing kernel...'],
      ['sys', '[SYSTEM] Booting regional matrices...'],
      ['sys', '[SYSTEM] Establishing subsea fiber links...'],
      ['ok', 'Welcome, SRE. System is online.'],
    ];
    const ICON = { ok: 'fa-circle-check', info: 'fa-circle-info', warn: 'fa-triangle-exclamation', err: 'fa-circle-xmark', hq: 'fa-headset', sys: 'fa-angle-right' };

    class OpsLog extends Component {
      static defaults = { sim: null, max: 120 };
      static BOOT = BOOT;

      init() {
        const sim = this.opts.sim;
        this.subscribe(sim, 'log', (e) => this.add(e));
        this.subscribe(sim, 'reset', () => this.boot());
        this.boot();
      }

      boot() {
        this.el.textContent = '';
        BOOT.forEach(([level, text]) => this.add({ level, text, t: 0 }));
      }

      clear() { this.el.textContent = ''; this.add({ level: 'sys', text: '[SYSTEM] Log cleared.', t: this.opts.sim.elapsed }); }

      add(e) {
        const F = JB.require('pg.devopsTycoon.format');
        const el = this.el;
        const stick = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
        const row = h('div', { class: 'dt-line ' + e.level },
          h('time', null, '[' + F.clock(e.t) + ']'),
          h('i', { class: 'fa-solid ' + (ICON[e.level] || ICON.info), 'aria-hidden': 'true' }),
          h('span', null, e.text));
        el.appendChild(row);
        while (el.children.length > this.opts.max) el.firstChild.remove();
        if (stick) el.scrollTop = el.scrollHeight;
        return row;
      }
    }
    return OpsLog;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
