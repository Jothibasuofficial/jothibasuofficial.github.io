/**
 * TimelineBar: play/pause, year scrubber, milestones and playback speed for a
 * drift.Timeline engine. The engine owns time; this view only reflects and steers it.
 *
 * Events: scrub(year) while the user drags, milestone(m) when a marker is chosen
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.earthAxis.TimelineBar', function (JB) {
    const Component = JB.require('core.Component');
    const { qs, esc } = JB.require('dom');

    class TimelineBar extends Component {
      static defaults = { timeline: null, milestones: [] };

      init() {
        const tl = this.tl = this.opts.timeline;
        this.play = qs('[data-tl="play"]', this.el);
        this.range = qs('[data-tl="range"]', this.el);
        this.out = qs('[data-tl="year"]', this.el);
        this.marks = qs('[data-tl="marks"]', this.el);
        this.ends = qs('[data-tl="ends"]', this.el);
        this.listen(this.play, 'click', () => tl.toggle());
        this.listen(this.range, 'input', () => { tl.pause(); tl.setYear(Number(this.range.value)); this.emit('scrub', tl.year); });
        this.listen(this.marks, 'click', '[data-year]', (e, b) => { tl.pause(); tl.setYear(Number(b.dataset.year)); this.emit('milestone', this.opts.milestones.find((m) => String(m.year) === b.dataset.year)); });
        this.subscribe(tl, 'change', () => this.paintYear());
        this.subscribe(tl, 'play', () => this.paintPlay());
        this.subscribe(tl, 'pause', () => this.paintPlay());
        this.subscribe(tl, 'span', () => this.paintSpan());
        this.paintSpan();
        this.paintPlay();
      }

      paintSpan() {
        const tl = this.tl;
        this.range.min = tl.from; this.range.max = tl.to;
        this.ends.innerHTML = '<span>' + tl.from + '</span><span>' + Math.round((tl.from + tl.to) / 2) + '</span><span>' + tl.to + '</span>';
        this.marks.innerHTML = this.opts.milestones.filter((m) => m.year >= tl.from && m.year <= tl.to).map((m) => {
          const pct = ((m.year - tl.from) / (tl.to - tl.from)) * 100;
          return '<button type="button" class="ea-mark' + (pct > 50 ? ' end' : '') + '" data-year="' + m.year + '" style="--x:' + pct.toFixed(2) + '%" data-tip="' + esc(m.label) + '" data-tip-pos="up" aria-label="Jump to ' + esc(m.label) + '"></button>';
        }).join('');
        this.paintYear();
      }

      paintYear() {
        const tl = this.tl, y = Math.round(tl.year);
        if (Number(this.range.value) !== y) this.range.value = y;
        this.range.style.setProperty('--fill', (tl.progress * 100).toFixed(2) + '%');
        this.range.setAttribute('aria-valuetext', String(y));
        if (this.out.textContent !== String(y)) this.out.textContent = String(y);
        this.marks.querySelectorAll('[data-year]').forEach((b) => b.classList.toggle('past', Number(b.dataset.year) <= tl.year));
      }

      paintPlay() {
        const on = this.tl.playing;
        this.play.setAttribute('aria-pressed', String(on));
        this.play.setAttribute('aria-label', on ? 'Pause magnetic drift playback' : 'Play magnetic drift playback');
        this.play.dataset.tip = on ? 'Pause (Space)' : 'Play drift (Space)';
        this.play.innerHTML = '<i class="fa-solid ' + (on ? 'fa-pause' : 'fa-play') + '" aria-hidden="true"></i>';
        this.el.classList.toggle('is-playing', on);
      }
    }
    return TimelineBar;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
