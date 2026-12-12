/**
 * NarrationView: the "what just happened" card. Cross-fades between steps,
 * renders `code` spans, shows the event-loop phase and the active line.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.jsVisualize.NarrationView', function (JB) {
    const Component = JB.require('core.Component');
    const { qs, esc, replay } = JB.require('dom');

    const ICONS = {
      start: 'fa-flag', declare: 'fa-box', assign: 'fa-pen', expr: 'fa-equals', branch: 'fa-code-branch', 'loop-test': 'fa-repeat', 'loop-of': 'fa-repeat',
      call: 'fa-arrow-right-to-bracket', return: 'fa-arrow-right-from-bracket', log: 'fa-terminal', 'timer-register': 'fa-stopwatch', 'timer-clear': 'fa-ban',
      'timer-fire': 'fa-bell', 'micro-register': 'fa-bolt', 'then-register': 'fa-link', settle: 'fa-circle-check', 'promise-new': 'fa-hourglass-start',
      await: 'fa-pause', resume: 'fa-play', 'async-throw': 'fa-triangle-exclamation', 'pick-micro': 'fa-arrows-spin', 'pick-macro': 'fa-arrows-spin',
      'script-end': 'fa-flag-checkered', done: 'fa-circle-check', uncaught: 'fa-bug', unhandled: 'fa-bug', throw: 'fa-bomb', catch: 'fa-shield-halved', limit: 'fa-hand',
    };
    const TONE = { uncaught: 'danger', unhandled: 'danger', throw: 'danger', 'async-throw': 'danger', limit: 'warn', error: 'danger', done: 'ok' };

    /** Escape text, then turn `code` spans into <code>. */
    const rich = (s) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>');

    class NarrationView extends Component {
      init() {
        this.text = qs('[data-narr-text]', this.el);
        this.icon = qs('[data-narr-icon]', this.el);
        this.phase = qs('[data-phase]', this.el);
      }

      /** @param {{ text: string, type?: string, phaseLabel?: string, phase?: string, animate?: boolean }} m */
      show(m) {
        this.text.innerHTML = rich(m.text);
        this.icon.className = 'fa-solid ' + (ICONS[m.type] || 'fa-lightbulb');
        this.el.dataset.tone = TONE[m.type] || '';
        if (this.phase) { this.phase.hidden = !m.phaseLabel; this.phase.dataset.phase = m.phase || ''; this.phase.textContent = m.phaseLabel || ''; }
        if (m.animate !== false) { replay(this.text, 'jsv-swap'); replay(this.icon.parentElement, 'jsv-pop'); }
      }
    }
    NarrationView.rich = rich;
    return NarrationView;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
