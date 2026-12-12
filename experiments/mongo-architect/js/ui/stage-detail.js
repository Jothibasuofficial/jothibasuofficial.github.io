/**
 * StageDetail: "Friendly code review explanation" for the selected plan stage:
 * what it did (numbers + stage-specific attributes) and what it means.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.mongoArchitect.StageDetail', function (JB) {
    const Component = JB.require('core.Component');
    const { esc, qs, replay } = JB.require('dom');
    const stages = JB.require('pg.mongoArchitect.stages');
    const copy = JB.require('pg.mongoArchitect.copy');
    const fmt = (n) => JB.math.formatNumber(n);

    class StageDetail extends Component {
      init() {
        this.body = qs('[data-detail-body]', this.el);
        this.closeBtn = qs('[data-detail-close]', this.el);
        this.listen(this.closeBtn, 'click', () => this.emit('close'));
        this.reset();
      }

      reset() {
        this.current = null;
        this.el.classList.remove('has-stage');
        this.closeBtn.hidden = true;
        this.el.style.removeProperty('--c');
        this.body.innerHTML = '<p class="ma-detail-empty"><i class="fa-regular fa-hand-pointer" aria-hidden="true"></i>' + esc(copy.detailPlaceholder) + '</p>';
      }

      show(n) {
        if (!n) { this.reset(); return; }
        this.current = n;
        const info = stages.info(n.stage);
        const rows = [['Rows sent up', fmt(n.nReturned), 'accent']];
        if (n.stage === 'IXSCAN') rows.push(['Keys looked at', fmt(n.keysExamined), 'warn']);
        else if (n.stage === 'COLLSCAN' || n.stage === 'FETCH') rows.push(['Rows looked at', fmt(n.docsExamined), 'warn']);
        else rows.push(['Rows received', fmt(n.input), 'warn']);
        if (n.indexName) rows.push(['Via index', esc(n.indexName), 'ok']);
        if (n.keyPattern) rows.push(['Key pattern', esc(n.keyPattern)]);
        if (n.stage === 'IXSCAN' && n.direction) rows.push(['Direction', n.direction + (n.providesSort ? ' (provides sort)' : '')]);
        if (n.sortPattern) rows.push(['Sort pattern', esc(n.sortPattern)]);
        if (n.stage === 'SORT') rows.push(['Memory', JB.math.formatBytes(n.sortBytes) + (n.limitAmount != null ? ' (top-' + n.limitAmount + ')' : '')]);
        if (n.limitAmount != null && n.stage === 'LIMIT') rows.push(['Limit', fmt(n.limitAmount)]);
        if (n.from) rows.push(['Joins', esc(n.from + '.' + n.foreignField + ' = ' + n.localField)], ['Join reads', fmt(n.lookupDocs) + (n.foreignIndexed ? ' (indexed probes)' : ' (collection scans)'), n.foreignIndexed ? 'ok' : 'bad']);
        if (n.filter && n.filter.length) rows.push(['Filters on', esc(n.filter.join(', '))]);
        if (n.inner) rows.push(['Runs', 'once per joined document']);

        this.el.classList.add('has-stage');
        this.closeBtn.hidden = false;
        this.el.style.setProperty('--c', 'var(--ma-' + info.tone + ')');
        this.body.innerHTML =
          '<div class="ma-detail-grid">' +
            '<div class="ma-detail-facts">' +
              '<h3><span class="ma-detail-icon"><i class="fa-solid ' + info.icon + '" aria-hidden="true"></i></span>' + esc(info.title) + '</h3>' +
              '<dl>' + rows.map((r) => '<div><dt>' + r[0] + '</dt><dd' + (r[2] ? ' class="' + r[2] + '"' : '') + '>' + r[1] + '</dd></div>').join('') + '</dl>' +
            '</div>' +
            '<div class="ma-detail-copy">' +
              '<div><b>What this step does</b><p>' + esc(info.meaning) + '</p></div>' +
              '<div class="ma-detail-pair">' +
                '<div><b>Is this step safe?</b><p>' + esc(info.verdict) + '</p></div>' +
                '<div><b>What should you do?</b><p class="ma-detail-action">' + esc(info.action) + '</p></div>' +
              '</div>' +
            '</div>' +
          '</div>';
        replay(this.body.firstChild, 'jb-anim-rise');
      }
    }
    return StageDetail;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
