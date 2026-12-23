/** Logs, explanations and payloads. */
JB.module('pg.mernLifecycleMap.parts.PanelsLogs', (JB) => {
  const Component = JB.require('core.Component');
  const { esc, replay } = JB.require('dom');
  const F = JB.require('pg.mernLifecycleMap.format');
  const { NODES, KINDS } = JB.require('pg.mernLifecycleMap.nodes');
  const copy = JB.require('pg.mernLifecycleMap.copy');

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

  return { LogPanel, InsightPanel, PayloadPanel };
});
