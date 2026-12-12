/**
 * ModeDialog: "Automated walkthrough or manual inspection?" shown by Visualize.
 * Uses the shared .jb-dialog styles; traps focus, closes on Esc / backdrop,
 * restores focus to the opener. Emits 'auto' | 'manual' | 'cancel'.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.jsVisualize.ModeDialog', function (JB) {
    const Component = JB.require('core.Component');
    const { h, qs } = JB.require('dom');

    class ModeDialog extends Component {
      static defaults = { t: (k) => k };

      init() { this.dlg = null; }
      get isOpen() { return !!this.dlg; }

      open() {
        if (this.dlg) return;
        const t = this.opts.t;
        const choice = (mode, icon, title, sub, primary) => h('button', { type: 'button', class: 'jsv-mode' + (primary ? ' is-primary' : ''), 'data-mode': mode },
          h('span', { class: 'jsv-mode-ic' }, h('i', { class: 'fa-solid ' + icon, 'aria-hidden': 'true' })),
          h('span', { class: 'jsv-mode-text' }, h('b', null, title), h('small', null, sub)),
          h('kbd', { class: 'jb-kbd' }, mode === 'auto' ? 'A' : 'M'));
        const box = h('div', { class: 'jb-dialog-box jsv-mode-box' },
          h('div', { class: 'jb-dialog-head' }, h('i', { class: 'fa-solid fa-route', 'aria-hidden': 'true' }), h('span', { id: 'jsv-mode-title' }, t('modalTitle')),
            h('button', { type: 'button', class: 'jb-icon-btn sm', 'data-mode': 'cancel', 'aria-label': t('cancel') }, h('i', { class: 'fa-solid fa-xmark', 'aria-hidden': 'true' }))),
          h('div', { class: 'jsv-mode-body' },
            h('p', { class: 'jsv-mode-desc' }, t('modalDesc')),
            choice('auto', 'fa-wand-magic-sparkles', t('modeAuto'), t('modeAutoSub'), true),
            choice('manual', 'fa-hand-pointer', t('modeManual'), t('modeManualSub'), false),
            h('button', { type: 'button', class: 'jb-btn ghost sm jsv-mode-cancel', 'data-mode': 'cancel' }, t('cancel'))));
        const d = h('div', { class: 'jb-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'jsv-mode-title', id: 'mode-dialog' }, box);
        d.addEventListener('click', (e) => {
          if (e.target === d) { this.close('cancel'); return; }
          const b = e.target.closest('[data-mode]');
          if (b) this.close(b.dataset.mode);
        });
        this._key = (e) => {
          if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); this.close('cancel'); return; }
          if (e.key === 'Tab') {
            const f = Array.from(d.querySelectorAll('button'));
            const i = f.indexOf(document.activeElement);
            if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
            else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
          }
        };
        document.addEventListener('keydown', this._key, true);
        document.body.appendChild(d);
        this.lastFocus = document.activeElement;
        this.dlg = d;
        requestAnimationFrame(() => { d.classList.add('open'); const p = qs('[data-mode="auto"]', d); if (p) p.focus(); });
        this.emit('open');
      }

      close(result) {
        const d = this.dlg;
        if (!d) return;
        this.dlg = null;
        document.removeEventListener('keydown', this._key, true);
        d.classList.remove('open');
        setTimeout(() => d.remove(), 250);
        if (this.lastFocus && this.lastFocus.focus && document.contains(this.lastFocus)) this.lastFocus.focus({ preventScroll: true });
        this.emit(result || 'cancel');
      }

      destroy() { this.close('cancel'); super.destroy(); }
    }
    return ModeDialog;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
