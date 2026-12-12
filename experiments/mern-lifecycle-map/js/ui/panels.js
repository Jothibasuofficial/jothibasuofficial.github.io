/**
 * Text panels around the map. Each is a small Component that repaints from the
 * world snapshot and only touches the DOM when its own slice actually changed.
 *   CodePanel     source with the current step's lines highlighted
 *   LogPanel      console lines (derived from the world, so scrubbing back removes them)
 *   InsightPanel  teaching copy for the current step
 *   PayloadPanel  the JSON on the wire / in state right now
 *   Hud           status badge, request line + status code, step counter
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.mernLifecycleMap.panels', function (JB) {
    const Component = JB.require('core.Component');
    const { esc, replay } = JB.require('dom');
    const F = JB.require('pg.mernLifecycleMap.format');
    const { NODES, KINDS } = JB.require('pg.mernLifecycleMap.nodes');
    const copy = JB.require('pg.mernLifecycleMap.copy');

    /** Scroll `child` into view inside `box` only (never the page). */
    function scrollWithin(box, child, smooth) {
      if (!box || !child) return;
      const top = child.offsetTop - box.offsetTop, bottom = top + child.offsetHeight;
      const pad = 24;
      let to = null;
      if (top < box.scrollTop + pad) to = top - pad;
      else if (bottom > box.scrollTop + box.clientHeight - pad) to = bottom - box.clientHeight + pad;
      if (to != null) box.scrollTo({ top: Math.max(0, to), behavior: smooth ? 'smooth' : 'auto' });
    }

    class CodePanel extends Component {
      static defaults = { reduced: false, fileEl: null };
      setCode(sc) {
        this.el.innerHTML = sc.code.map((l, i) => '<span class="ln" data-line="' + (i + 1) + '"><i>' + (i + 1) + '</i><code>' + (F.jsHtml(l) || ' ') + '</code></span>').join('');
        this.lines = Array.from(this.el.children);
        this.key = null;
        this.el.scrollTop = 0;
        if (this.opts.fileEl) this.opts.fileEl.textContent = sc.method + ' ' + sc.url;
      }
      highlight(range) {
        const key = range ? range.join('-') : '';
        if (key === this.key) return;
        this.key = key;
        this.lines.forEach((ln, i) => {
          const hot = !!range && i + 1 >= range[0] && i + 1 <= range[1];
          ln.classList.toggle('hot', hot);
          if (hot) replay(ln, 'flash');
        });
        if (range) scrollWithin(this.el, this.lines[range[0] - 1], !this.opts.reduced);
      }
    }

    const LEVEL = { info: '', ok: 'ok', warn: 'warn', err: 'err' };

    class LogPanel extends Component {
      static defaults = { boot: [], metaEl: null };
      render(logs, key) {
        const n = logs.length;
        if (key === this.key && n === this.n) return;
        const line = (l, still) => '<div class="' + (LEVEL[l.level] || '') + (still ? ' still' : '') + '"><time>' + F.clock(l.t) + '</time><span>' + esc(l.text) + '</span></div>';
        if (key !== this.key || n < this.n || this.n == null) {
          this.el.innerHTML = this.opts.boot.map((b) => '<div class="boot still"><span>' + esc(b) + '</span></div>').join('') + logs.map((l) => line(l, true)).join('');
        } else {
          this.el.insertAdjacentHTML('beforeend', logs.slice(this.n).map((l) => line(l, false)).join(''));
        }
        this.key = key; this.n = n;
        this.el.scrollTop = this.el.scrollHeight;
        if (this.opts.metaEl) this.opts.metaEl.textContent = n ? n + ' event' + (n === 1 ? '' : 's') : 'idle';
      }
    }

    class InsightPanel extends Component {
      init() {
        const q = (id) => this.el.querySelector('#' + id);
        this.icon = q('insight-icon'); this.label = q('insight-label'); this.kind = q('insight-kind');
        this.title = q('insight-title'); this.body = q('insight-body'); this.done = q('insight-done');
      }
      render(w, sc, status) {
        const key = sc.id + ':' + w.index + ':' + w.complete + ':' + (status === 'running');
        if (key === this.key) return;
        const stepChanged = !this.key || this.key.split(':').slice(0, 2).join(':') !== key.split(':').slice(0, 2).join(':');
        this.key = key;
        const s = w.step;
        const meta = s ? NODES[s.node || s.to] : null;
        this.el.dataset.tone = meta ? meta.tone : 'accent';
        this.el.classList.toggle('running', status === 'running');
        this.icon.firstElementChild.className = meta ? meta.icon : 'fa-solid fa-shield-halved';
        this.label.textContent = meta ? meta.label : copy.standby.label;
        this.kind.hidden = !s;
        this.kind.textContent = s ? (s.kind === 'transit' ? (s.dir === 'request' ? 'Request hop' : s.dir === 'error' ? 'Error hop' : 'Response hop') : KINDS[s.kind].badge) : '';
        this.title.textContent = s ? s.title : copy.standby.title;
        this.body.textContent = s ? s.insight : copy.standby.body;
        if (w.complete) {
          const status = w.http.status + ' ' + w.http.statusText;
          const c = copy.complete[w.outcome === 'error' ? 'error' : 'success'](sc, status);
          this.done.innerHTML = '<i class="fa-solid ' + (w.outcome === 'error' ? 'fa-circle-exclamation' : 'fa-circle-check') + '" aria-hidden="true"></i> <b>' + esc(c.title) + '.</b> ' + esc(c.body);
          this.done.dataset.outcome = w.outcome || 'success';
        }
        this.done.hidden = !w.complete;
        if (stepChanged) replay(this.el, 'swap');
      }
    }

    class PayloadPanel extends Component {
      static defaults = { labelEl: null };
      render(w, key) {
        if (key === this.key && !(w.step && w.step.kind === 'type')) return;
        const changed = key !== this.key;
        this.key = key;
        const p = w.payload;
        const html = p ? F.jsonHtml(p.json) : '<span class="empty"><i class="fa-regular fa-hand-pointer" aria-hidden="true"></i> Payloads appear here as the request travels: React state, the HTTP request, the BSON command, the stored document and the response.</span>';
        if (html !== this.html) { this.el.innerHTML = html; this.html = html; }
        if (this.opts.labelEl) this.opts.labelEl.textContent = p ? p.label : 'waiting';
        if (changed && p) replay(this.el, 'pop');
      }
    }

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

    return { CodePanel, LogPanel, InsightPanel, PayloadPanel, Hud, ScenarioPicker, scrollWithin };
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
