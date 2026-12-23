/** Status and choice of story. */
JB.module('pg.mernLifecycleMap.parts.PanelsHud', (JB) => {
  const Component = JB.require('core.Component');
  const { esc, replay } = JB.require('dom');

  class Hud extends Component {
    init() {
      const q = (id) => this.el.querySelector('#' + id);
      this.badge = q('status'); this.count = q('step-count');
      this.method = q('http-method'); this.url = q('http-url'); this.code = q('http-status');
    }
    render(w, sc, state) {
      const STATUS = { idle: ['Standby', ''], running: ['Running', 'accent'], paused: ['Paused', 'new'], complete: w.outcome === 'error' ? ['Complete · error', 'danger'] : ['Complete', 'live'] };
      const [label, cls] = STATUS[state.status];
      if (this.badge.textContent !== label) {
        this.badge.className = 'jb-badge ' + cls;
        this.badge.innerHTML = (cls === 'live' || cls === 'accent' ? '<i aria-hidden="true"></i>' : '') + esc(label);
        replay(this.badge, 'pop');
      }
      const c = 'Step ' + (state.index + 1) + ' / ' + state.count;
      if (this.count.textContent !== c) { this.count.textContent = c; replay(this.count, 'pop'); }
      this.method.textContent = sc.method;
      this.method.dataset.method = sc.method;
      this.url.textContent = sc.url;
      const st = w.http.status ? String(w.http.status) : '';
      if (this.code.textContent !== st) {
        this.code.textContent = st;
        this.code.hidden = !st;
        this.code.dataset.ok = String(w.http.status < 400);
        if (st) replay(this.code, 'pop');
      }
    }
  }

  /** Scenario chips (one per scenario, with its keyboard number). Emits 'select' (id). */
  class ScenarioPicker extends Component {
    static defaults = { scenarios: [] };
    init() {
      this.el.innerHTML = this.opts.scenarios.map((sc, i) => '<button type="button" class="jb-chip" data-scenario="' + esc(sc.id) + '" aria-pressed="false" data-tip="' + esc(sc.method + ' ' + sc.url + ' · key ' + (i + 1)) + '"><i class="fa-solid ' + esc(sc.icon) + '" aria-hidden="true"></i>' + esc(sc.short) + '</button>').join('');
      this.listen(this.el, 'click', '[data-scenario]', (e, b) => this.emit('select', b.dataset.scenario));
    }
    render(id) {
      this.el.querySelectorAll('[data-scenario]').forEach((b) => {
        const on = b.dataset.scenario === id;
        b.classList.toggle('active', on);
        b.setAttribute('aria-pressed', String(on));
      });
    }
  }

  return { Hud, ScenarioPicker };
});
