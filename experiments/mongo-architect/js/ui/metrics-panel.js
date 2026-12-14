/**
 * MetricsPanel: "The golden rule check". Grade, the three original stat cells
 * (total steps, speed rating, index used), tweened counters with before/after
 * deltas, the two charts, the in-memory sort meter, the senior-dev review and a
 * run history log.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.mongoArchitect.MetricsPanel', function (JB) {
    const Component = JB.require('core.Component');
    const { esc, qs, replay } = JB.require('dom');
    const { compact, ms } = JB.require('pg.mongoArchitect.cost');
    const { EfficiencyDonut, VolumeBars } = JB.require('pg.mongoArchitect.charts');
    const tween = JB.require('pg.mongoArchitect.tween');

    const ICON = { danger: 'fa-triangle-exclamation', warning: 'fa-circle-exclamation', success: 'fa-circle-check', info: 'fa-circle-info' };
    const pad = (n) => String(n).padStart(2, '0');

    class MetricsPanel extends Component {
      init() {
        this.$ = (k) => qs('[data-m="' + k + '"]', this.el);
        this.donut = new EfficiencyDonut(this.$('donut')).mount();
        this.bars = new VolumeBars(this.$('bars')).mount();
        this.log = this.$('log');
      }

      render(result, previous, reason) {
        const m = result.metrics;
        const grade = this.$('grade');
        grade.textContent = m.grade;
        grade.dataset.grade = m.grade;
        if (grade.dataset.last !== m.grade) replay(grade, 'jb-anim-pop');
        grade.dataset.last = m.grade;
        this.$('speed').textContent = m.speed;
        this.$('speed').dataset.grade = m.grade;
        tween(this.$('time'), m.estMs, (v) => 'est. ' + ms(v));

        tween(this.$('stages'), m.stages, (v) => String(Math.round(v)));
        const scan = this.$('scan');
        scan.innerHTML = '<i class="fa-solid ' + (m.collscan ? 'fa-triangle-exclamation' : m.grade === 'A' ? 'fa-bolt' : 'fa-gauge') + '" aria-hidden="true"></i> ' + esc(m.speed);
        scan.dataset.grade = m.grade;
        const ix = this.$('index');
        if (ix.textContent !== m.indexUsed) { ix.textContent = m.indexUsed; ix.title = m.indexUsed; replay(ix, 'ma-pop'); }
        ix.classList.toggle('is-none', m.indexUsed === 'none');

        const compare = previous && reason !== 'preset' ? previous.metrics : null;
        [['returned', 'nReturned'], ['keys', 'keysExamined'], ['docs', 'docsExamined']].forEach(([k, f]) => {
          tween(this.$(k), m[f], (v) => compact(Math.round(v)));
          this.delta(this.$(k + '-delta'), compare ? compare[f] : null, m[f], f !== 'nReturned');
        });

        this.donut.render(m);
        this.bars.render(m);
        this.$('ratio-note').textContent = compact(m.nReturned) + ' returned for ' + compact(m.examined) + ' examined';

        const sortBox = this.$('sort');
        sortBox.hidden = !m.sort;
        if (m.sort) {
          const pct = Math.min(1, m.sort.pct);
          const meter = qs('.jb-meter', sortBox);
          meter.style.setProperty('--v', Math.max(1.5, pct * 100).toFixed(1) + '%');
          meter.dataset.level = m.sort.pct > 1 ? 'danger' : m.sort.pct > 0.5 ? 'warning' : 'ok';
          meter.setAttribute('aria-valuenow', String(Math.round(m.sort.pct * 100)));
          this.$('sort-text').textContent = JB.math.formatBytes(m.sort.bytes) + ' of 100 MB' + (m.sort.topK ? ' · top-' + m.sort.topK : '');
        }

        const list = this.$('review');
        list.innerHTML = result.findings.map((f, i) =>
          '<li class="ma-finding" data-level="' + f.level + '" style="--d:' + i * 70 + 'ms"><i class="fa-solid ' + ICON[f.level] + '" aria-hidden="true"></i>' +
          '<div><b>' + esc(f.title) + '</b><p>' + esc(f.text) + '</p></div></li>').join('');
      }

      delta(el, before, after, lowerIsBetter) {
        if (!el) return;
        if (before == null || before === after) { el.hidden = true; return; }
        const better = lowerIsBetter ? after < before : after > before;
        const pct = before === 0 ? null : Math.round(((after - before) / before) * 100);
        el.hidden = false;
        el.className = 'ma-delta ' + (better ? 'good' : 'bad');
        el.innerHTML = '<i class="fa-solid fa-arrow-' + (after < before ? 'down' : 'up') + '" aria-hidden="true"></i>' + (pct == null ? 'new' : Math.abs(pct) > 999 ? compact(Math.abs(Math.round(after / Math.max(1, before)))) + '×' : Math.abs(pct) + '%');
        el.title = 'Was ' + JB.math.formatNumber(before);
        replay(el, 'jb-anim-pop');
      }

      addLog(text, level) {
        const d = new Date();
        const row = document.createElement('div');
        row.innerHTML = '<time>' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()) + '</time><span class="' + (level || 'info') + '"></span>';
        row.lastChild.textContent = text;
        this.log.prepend(row);
        this.log.dataset.count = String((+this.log.dataset.count || 0) + 1);
        while (this.log.children.length > 12) this.log.lastChild.remove();
      }

      retheme() { this.donut.retheme(); this.bars.retheme(); }
    }
    return MetricsPanel;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
