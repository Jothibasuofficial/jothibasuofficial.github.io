/**
 * PipelineRunner: plays the staged "Run" animation from AttentionModel#pipelinePlan:
 * advances the progress meter, writes log lines and emits 'stage' so views can
 * reveal themselves in order (tokens -> embeddings -> attention). Delays are
 * divided by the speed control. Ignores re-entry while running (like the original).
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.attentionSandbox.PipelineRunner', function (JB) {
    const Component = JB.require('core.Component');

    class PipelineRunner extends Component {
      init() {
        this.bar = this.el.querySelector('i');
        this.busy = false;
        this.set(0);
      }

      set(p) {
        this.el.style.setProperty('--v', p + '%');
        this.el.setAttribute('aria-valuenow', String(p));
      }

      /** @returns {Promise<boolean>} false if a run was already in flight or there is nothing to run */
      run(plan, speed) {
        if (this.busy || !plan) return Promise.resolve(false);
        this.busy = true;
        this.el.classList.add('is-running');
        this.emit('start');
        const k = Math.max(0.1, speed || 1);
        return new Promise((resolve) => {
          const step = (idx) => {
            const st = plan[idx];
            this.set(st.progress);
            this.emit('stage', st);
            if (idx + 1 < plan.length) { this.later(() => step(idx + 1), plan[idx + 1].delay / k); return; }
            this.busy = false;
            this.el.classList.remove('is-running');
            this.emit('done');
            resolve(true);
          };
          this.later(() => step(0), plan[0].delay / k);
        });
      }
    }
    return PipelineRunner;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
