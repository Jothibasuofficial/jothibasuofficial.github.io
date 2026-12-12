/**
 * Theme service: the only code that reads or writes the light/dark preference.
 * Shares its storage key with the main portfolio, so the choice follows the
 * visitor across the whole site, and syncs live between open tabs.
 *
 *   JB.theme.toggle();  JB.theme.onChange(mode => ...);  JB.theme.bind(button)
 *
 * Pages should also inline JB_THEME_BOOT (see README) in <head> to avoid a flash.
 */
(function (JB) {
  'use strict';
  var api = JB.module('theme', function (JB) {
    const Emitter = JB.require('core.Emitter');
    const Store = JB.require('core.Store');

    const KEY = 'jb-portfolio-theme';
    const MODES = ['light', 'dark'];
    const META = { light: '#ffffff', dark: '#09090e' };

    class ThemeService extends Emitter {
      constructor(store, root) {
        super();
        this.store = store || new Store('');
        this.root = root || (typeof document !== 'undefined' ? document.documentElement : null);
      }

      get() { const m = this.store.get(KEY, 'light'); return MODES.includes(m) ? m : 'light'; }

      /** Apply to the DOM without persisting (used for cross-tab sync and boot). */
      apply(mode) {
        if (!MODES.includes(mode)) throw new RangeError('Unknown theme "' + mode + '"');
        if (this.root) {
          this.root.classList.toggle('dark', mode === 'dark');
          this.root.classList.toggle('light', mode !== 'dark');
          const meta = this.root.ownerDocument && this.root.ownerDocument.querySelector('meta[name="theme-color"]');
          if (meta) meta.setAttribute('content', META[mode]);
        }
        this.emit('change', mode);
        return mode;
      }

      set(mode) { this.store.set(KEY, mode); return this.apply(mode); }
      toggle() { return this.set(this.get() === 'dark' ? 'light' : 'dark'); }
      onChange(fn) { return this.on('change', fn); }

      /** Wire a toggle button: keeps its icon + aria state in sync and animates on flip. */
      bind(btn) {
        if (!btn) return () => {};
        const paint = (mode) => {
          btn.innerHTML = '<i class="fa-solid ' + (mode === 'dark' ? 'fa-moon' : 'fa-sun') + '" aria-hidden="true"></i>';
          btn.setAttribute('aria-pressed', String(mode === 'dark'));
          btn.setAttribute('aria-label', mode === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
          btn.dataset.tip = mode === 'dark' ? 'Light mode' : 'Dark mode';
        };
        const onClick = () => { this.toggle(); JB.dom && JB.dom.replay(btn, 'flip'); };
        btn.classList.add('jb-theme-btn');
        btn.addEventListener('click', onClick);
        paint(this.get());
        const off = this.onChange(paint);
        return () => { off(); btn.removeEventListener('click', onClick); };
      }

      /** Boot: apply saved mode and follow changes made in other tabs. */
      init() {
        this.apply(this.get());
        if (typeof window !== 'undefined' && !this._synced) {
          this._synced = true;
          window.addEventListener('storage', (e) => { if (e.key === KEY && MODES.includes(e.newValue)) this.apply(e.newValue); });
        }
        return this;
      }
    }

    const theme = new ThemeService();
    theme.ThemeService = ThemeService;
    theme.KEY = KEY;
    return theme;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
