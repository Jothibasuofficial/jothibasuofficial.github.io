/**
 * Theme service: the only code that reads or writes the light/dark preference.
 * Shares its storage key with the main portfolio, so the choice follows the
 * visitor across the whole site, and syncs live between open tabs.
 *
 *   JB.theme.toggle();  JB.theme.onChange(mode => ...);  JB.theme.bind(button)
 *
 * Pages should also inline JB_THEME_BOOT (see README) in <head> to avoid a flash.
 */
JB.module('theme', (JB) => {
  const Emitter = JB.require('core.Emitter');
  const Store = JB.require('core.Store');
  const sky = JB.require('themeSky');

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

    /** Flip the theme with a sunset or a sunrise. The choice is saved at once; the page follows a moment later. */
    toggle(from) {
      const mode = this.get() === 'dark' ? 'light' : 'dark';
      this.store.set(KEY, mode);
      sky.run(() => this.apply(mode), { dark: mode === 'dark', from: from || this.button });
      return mode;
    }
    onChange(fn) { return this.on('change', fn); }

    /** Wire a toggle button: keeps its aria state in sync; the sun and moon follow the page's theme in CSS. */
    bind(btn) {
      if (!btn) return () => {};
      const paint = (mode) => {
        btn.setAttribute('aria-pressed', String(mode === 'dark'));
        btn.setAttribute('aria-label', mode === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
        btn.dataset.tip = mode === 'dark' ? 'Light mode' : 'Dark mode';
      };
      const onClick = () => this.toggle(btn);
      this.button = btn;
      btn.innerHTML = sky.icon();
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
