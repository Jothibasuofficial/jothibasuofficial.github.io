/**
 * CommandDeck: renders every command from data/commands.js, grouped, and keeps
 * each button's live state in sync every frame: cooldown progress, active-effect
 * countdown, "needs target" and "can't afford". Emits 'run' with the command id;
 * rejected commands shake.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.devopsTycoon.CommandDeck', function (JB) {
    const Component = JB.require('core.Component');
    const { esc, qs, replay } = JB.require('dom');

    class CommandDeck extends Component {
      static defaults = { sim: null };

      init() {
        const sim = this.opts.sim;
        const C = sim.commands;
        this.el.innerHTML = C.groups.map((g) => {
          const items = C.list.filter((c) => c.group === g.id);
          return '<div class="dt-cmd-group" role="group" aria-labelledby="grp-' + g.id + '"><span class="jb-label" id="grp-' + g.id + '"><i class="fa-solid ' + esc(g.icon) + '" aria-hidden="true"></i> ' + esc(g.label) + '</span>' +
            items.map((c) => {
              const price = c.reward ? '+$' + c.reward : c.cost ? '$' + c.cost : 'Free';
              return '<button type="button" class="jb-btn dt-cmd" data-cmd="' + c.id + '" data-tone="' + c.tone + '" aria-describedby="cmd-' + c.id + '-desc" aria-keyshortcuts="' + c.key + '">' +
                '<span class="dt-cmd-ic" aria-hidden="true"><i class="fa-solid ' + esc(c.icon) + '"></i></span>' +
                '<span class="dt-cmd-txt"><b>' + esc(c.label) + '</b><small id="cmd-' + c.id + '-desc">' + esc(c.desc) + '</small></span>' +
                '<span class="dt-cmd-end"><span class="jb-mono dt-cmd-cost' + (c.reward ? ' earn' : '') + '">' + price + '</span><span class="dt-cmd-state jb-mono" data-state></span><kbd class="jb-kbd">' + c.key.toUpperCase() + '</kbd></span>' +
                '<span class="dt-cmd-bar" aria-hidden="true"></span>' +
              '</button>';
            }).join('') + '</div>';
        }).join('');
        this.buttons = C.list.map((c) => {
          const el = qs('[data-cmd="' + c.id + '"]', this.el);
          return { c, el, state: qs('[data-state]', el), cls: '', text: '' };
        });
        this.listen(this.el, 'click', '[data-cmd]', (e, btn) => this.emit('run', btn.dataset.cmd));
        this.subscribe(sim, 'denied', (d) => this.reject(d.id));
        this.subscribe(sim, 'command', (r) => { const b = this.btn(r.id); if (b) replay(b.el, 'dt-fired'); });
        JB.motion.refresh(this.el);
        this.frame();
      }

      btn(id) { return this.buttons.find((b) => b.c.id === id); }

      reject(id) { const b = this.btn(id); if (b) replay(b.el, 'dt-shake'); }

      frame() {
        const sim = this.opts.sim;
        const live = sim.running;
        this.buttons.forEach((b) => {
          const c = b.c;
          const cd = sim.cooldowns[c.id] || 0;
          const act = c.duration && c.id !== 'spike' ? sim.activeFor(c.id) : 0;
          let mode = '', p = 0, text = '';
          if (act > 0) { mode = 'is-active'; p = act / c.duration; text = Math.ceil(act) + 's'; }
          else if (cd > 0) { mode = 'is-cooling'; p = cd / c.cooldown; text = Math.ceil(cd) + 's'; }
          const broke = c.cost > 0 && sim.budget < c.cost;
          const needs = c.needsTarget && !sim.target;
          const key = mode + broke + needs + live;
          if (key !== b.cls) {
            b.cls = key;
            const L = b.el.classList;
            L.toggle('is-active', mode === 'is-active');
            L.toggle('is-cooling', mode === 'is-cooling');
            L.toggle('is-broke', broke);
            L.toggle('needs-target', needs);
            L.toggle('is-idle', !live);
          }
          const pv = p.toFixed(3);
          if (pv !== b.p) { b.p = pv; b.el.style.setProperty('--p', pv); }
          if (text !== b.text) { b.text = text; b.state.textContent = text; }
        });
      }
    }
    return CommandDeck;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
