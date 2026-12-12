/**
 * Transport: first / back / play-pause / next / last, the step counter, the
 * timeline scrubber and the speed control. Stateless about the run itself:
 * it emits intents ('first' | 'prev' | 'toggle' | 'next' | 'last' | 'seek' | 'speed')
 * and main.js feeds it the session state through render().
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.jsVisualize.Transport', function (JB) {
    const Component = JB.require('core.Component');
    const Segmented = JB.require('pg.jsVisualize.Segmented');
    const { qs } = JB.require('dom');

    class Transport extends Component {
      static defaults = { t: (k) => k };

      init() {
        this.btn = {};
        this.el.querySelectorAll('[data-act]').forEach((b) => { this.btn[b.dataset.act] = b; });
        this.listen(this.el, 'click', '[data-act]', (e, b) => this.emit(b.dataset.act));
        this.scrub = qs('[data-scrub]', this.el);
        this.now = qs('[data-step-now]', this.el);
        this.total = qs('[data-step-total]', this.el);
        this.badge = qs('[data-auto]', this.el);
        this.listen(this.scrub, 'input', () => { this.fill(); this.emit('seek', +this.scrub.value); });
        this.speed = new Segmented(qs('[data-speed]', this.el)).mount();
        this.speed.on('change', (v) => this.emit('speed', parseFloat(v)));
        this.addCleanup(() => this.speed.destroy());
        this.state = { index: -1, total: 0, playing: false };
        this.render(this.state);
      }

      fill() {
        const max = +this.scrub.max || 0;
        this.scrub.style.setProperty('--fill', (max ? (+this.scrub.value / max) * 100 : 0) + '%');
      }

      render(s) {
        this.state = Object.assign(this.state, s);
        const { index, total, playing } = this.state;
        const loaded = total > 0;
        this.btn.first.disabled = this.btn.prev.disabled = !loaded || index <= 0;
        this.btn.next.disabled = this.btn.last.disabled = !loaded || index >= total - 1;
        this.btn.toggle.disabled = !loaded;
        this.btn.toggle.setAttribute('aria-pressed', String(!!playing));
        this.btn.toggle.querySelector('i').className = 'fa-solid ' + (playing ? 'fa-pause' : 'fa-play');
        this.btn.toggle.querySelector('[data-label]').textContent = this.opts.t(playing ? 'pause' : 'play');
        this.scrub.disabled = !loaded;
        this.scrub.max = String(Math.max(0, total - 1));
        this.scrub.value = String(Math.max(0, index));
        this.scrub.setAttribute('aria-valuetext', loaded ? this.opts.t('step') + ' ' + (index + 1) + ' / ' + total : '');
        this.fill();
        JB.pg.jsVisualize.tween(this.now, loaded ? index + 1 : 0, { duration: 250 });
        this.total.textContent = String(total);
        this.badge.hidden = !playing;
      }

      relabel() { this.render({}); }
    }
    return Transport;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
