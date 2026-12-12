/**
 * Transport: step controls under the editor (first / prev / play / next / last,
 * a scrubber and a speed slider). Owns autoplay timing on the shared ticker,
 * but never the cursor itself: it only emits intents.
 * Emits: 'first' 'prev' 'next' 'last' 'seek' (index) 'tick' (autoplay advance)
 *        'play' / 'pause' 'speed' (steps per second).
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.stackVsHeap.Transport', function (JB) {
    const Component = JB.require('core.Component');
    const { qs, replay } = JB.require('dom');

    class Transport extends Component {
      static defaults = { speed: 1.5 };

      init() {
        const el = this.el;
        this.b = { first: qs('#svh-first', el), prev: qs('#svh-prev', el), play: qs('#svh-play', el), next: qs('#svh-next', el), last: qs('#svh-last', el) };
        this.scrub = qs('#svh-scrub', el);
        this.speedIn = qs('#svh-speed', el);
        this.speedOut = qs('#svh-speed-out', el);
        this.counter = qs('#svh-step');
        this.playing = false;
        this.acc = 0;
        ['first', 'prev', 'next', 'last'].forEach((k) => this.listen(this.b[k], 'click', () => { this.pause(); this.emit(k); }));
        this.listen(this.b.play, 'click', () => this.toggle());
        this.listen(this.scrub, 'input', () => { this.pause(); this.emit('seek', +this.scrub.value); });
        this.listen(this.speedIn, 'input', () => this.setSpeed(+this.speedIn.value, true));
        this.setSpeed(this.opts.speed);
        this.every((dt) => {
          if (!this.playing) return;
          this.acc += dt * this.speed;
          if (this.acc >= 1) { this.acc = 0; this.emit('tick'); }
        });
      }

      setSpeed(v, user) {
        this.speed = Math.max(+this.speedIn.min || 0.5, Math.min(+this.speedIn.max || 4, v));
        this.speedIn.value = String(this.speed);
        this.fill(this.speedIn);
        this.speedOut.textContent = this.speed + '×';
        if (user) this.emit('speed', this.speed);
      }

      fill(range) {
        const min = +range.min, max = +range.max, v = +range.value;
        range.style.setProperty('--fill', (max > min ? ((v - min) / (max - min)) * 100 : 0) + '%');
      }

      toggle() { if (this.playing) this.pause(); else this.play(); }

      play() {
        if (this.playing || this.b.play.disabled) return;
        this.playing = true; this.acc = 1;  // first advance happens immediately
        this.paint();
        this.emit('play');
      }

      pause() {
        if (!this.playing) return;
        this.playing = false;
        this.paint();
        this.emit('pause');
      }

      paint() {
        const b = this.b.play;
        b.innerHTML = '<i class="fa-solid ' + (this.playing ? 'fa-pause' : 'fa-play') + '" aria-hidden="true"></i>';
        b.setAttribute('aria-label', this.playing ? 'Pause autoplay' : 'Autoplay steps');
        b.setAttribute('aria-pressed', String(this.playing));
        b.dataset.tip = this.playing ? 'Pause (Space)' : 'Autoplay (Space)';
        b.classList.toggle('is-playing', this.playing);
      }

      update(index, size) {
        const has = size > 0;
        this.b.first.disabled = this.b.prev.disabled = !has || index <= 0;
        this.b.next.disabled = this.b.last.disabled = !has || index >= size - 1;
        this.b.play.disabled = !has || size < 2;
        if (has && index >= size - 1) this.pause();
        this.scrub.max = String(Math.max(0, size - 1));
        this.scrub.value = String(index);
        this.scrub.disabled = size < 2;
        this.scrub.setAttribute('aria-valuetext', 'Step ' + (has ? index + 1 : 0) + ' of ' + size);
        this.fill(this.scrub);
        const text = 'Step ' + (has ? index + 1 : 0) + ' / ' + size;
        if (this.counter.textContent !== text) { this.counter.textContent = text; replay(this.counter, 'svh-tick'); }
      }
    }
    return Transport;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
