/**
 * Transport: playback controls (restart, step back, play/pause, step forward,
 * timeline scrubber with step ticks, speed segmented control, pause-each-step switch).
 * Emits intent only; the composition root decides what the engine does.
 *   'restart' | 'back' | 'play' | 'forward' | 'seek' (ms) | 'scrubstart' | 'speed' (x) | 'autopause' (bool)
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.mernLifecycleMap.Transport', function (JB) {
    const Component = JB.require('core.Component');
    const { qs, replay } = JB.require('dom');
    const F = JB.require('pg.mernLifecycleMap.format');

    class Transport extends Component {
      static defaults = { speeds: [1] };

      init() {
        this.play = qs('#play', this.el);
        this.scrub = qs('#scrub', this.el);
        this.ticks = qs('#ticks', this.el);
        this.time = qs('#time', this.el);
        this.seg = qs('#speed', this.el);
        this.auto = qs('#autopause', this.el);
        this.seg.innerHTML = '<span class="jb-seg-thumb" aria-hidden="true"></span>' + this.opts.speeds.map((x) => '<button type="button" data-speed="' + x + '" aria-pressed="false">' + x + '×</button>').join('');
        this.thumb = this.seg.firstChild;
        this.listen(this.el, 'click', '[data-act]', (e, b) => { this.emit(b.dataset.act); });
        this.listen(this.seg, 'click', '[data-speed]', (e, b) => this.emit('speed', Number(b.dataset.speed)));
        this.listen(this.auto, 'change', () => this.emit('autopause', this.auto.checked));
        this.listen(this.scrub, 'pointerdown', () => this.emit('scrubstart'));
        this.listen(this.scrub, 'input', () => { this.emit('scrubstart'); this.emit('seek', Number(this.scrub.value)); });
        this.listen(window, 'resize', () => this.moveThumb(), { passive: true });
      }

      setScenario(sc, tl) {
        const total = tl.length ? tl[tl.length - 1].end : 0;
        this.scrub.max = String(total);
        this.ticks.innerHTML = tl.slice(0, -1).map((s) => '<i style="left:' + (s.end / total * 100).toFixed(2) + '%"></i>').join('');
        this.total = total;
      }

      render(state) {
        const label = { idle: 'Run simulation', running: 'Pause', paused: 'Resume', complete: 'Replay' }[state.status];
        const icon = { idle: 'fa-play', running: 'fa-pause', paused: 'fa-play', complete: 'fa-rotate-right' }[state.status];
        if (this.play.dataset.state !== state.status) {
          this.play.dataset.state = state.status;
          this.play.innerHTML = '<i class="fa-solid ' + icon + '" aria-hidden="true"></i><span>' + label + '</span>';
          this.play.setAttribute('aria-label', label);
          this.play.setAttribute('aria-pressed', String(state.status === 'running'));
          replay(this.play, 'swap');
        }
        if (Number(this.scrub.value) !== Math.round(state.t)) this.scrub.value = String(Math.round(state.t));
        this.scrub.style.setProperty('--fill', (state.total ? state.t / state.total * 100 : 0).toFixed(2) + '%');
        this.scrub.setAttribute('aria-valuetext', 'Step ' + (state.index + 1) + ' of ' + state.count + ', ' + F.secs(state.t));
        this.time.textContent = F.secs(state.t) + ' / ' + F.secs(state.total);
        const atStart = state.t <= 0, atEnd = state.t >= state.total;
        qs('[data-act="back"]', this.el).disabled = atStart;
        qs('[data-act="forward"]', this.el).disabled = atEnd;
        qs('[data-act="restart"]', this.el).disabled = atStart && !state.playing;
        if (this.speed !== state.speed) {
          this.speed = state.speed;
          this.seg.querySelectorAll('[data-speed]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.speed) === state.speed)));
          this.moveThumb();
        }
        if (this.auto.checked !== state.autoPause) this.auto.checked = state.autoPause;
      }

      moveThumb() {
        const on = this.seg.querySelector('[aria-pressed="true"]');
        if (!on || !this.thumb) return;
        this.thumb.style.width = on.offsetWidth + 'px';
        this.thumb.style.transform = 'translateX(' + (on.offsetLeft - 3) + 'px)';
      }
    }
    return Transport;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
