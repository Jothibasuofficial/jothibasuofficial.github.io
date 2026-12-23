/**
 * Keyboard shortcut registry with a built-in "?" help sheet.
 * Every playground registers its keys here instead of adding raw keydown
 * listeners, so keys never collide and are always discoverable.
 *
 *   JB.shortcuts.register({ key: 'space', label: 'Play / pause', run: () => sim.toggle() });
 *   JB.shortcuts.register({ key: 'mod+k', label: 'Command palette', run, allowInInputs: true });
 */
JB.module('shortcuts', (JB) => {
  const { pretty } = JB.require('.parts.ShortcutsSheet');
  const ShortcutsSheet = JB.require('.parts.ShortcutsSheet').ShortcutsSheet;

  /** Normalise a KeyboardEvent (or a combo string) to "mod+shift+k" form. */
  function comboOf(e) {
    const parts = [];
    if (e.metaKey || e.ctrlKey) parts.push('mod');
    if (e.altKey) parts.push('alt');
    if (e.shiftKey && (e.key.length > 1 || /^[a-z]$/i.test(e.key))) parts.push('shift');
    let k = e.key === ' ' ? 'space' : e.key.toLowerCase();
    if (k === 'esc') k = 'escape';
    parts.push(k);
    return parts.join('+');
  }
  const normalise = (s) => s.toLowerCase().split('+').map((p) => (p === 'cmd' || p === 'ctrl' ? 'mod' : p === 'esc' ? 'escape' : p)).join('+');

  class Shortcuts extends ShortcutsSheet {
    constructor() { super(); this.items = []; this._bound = false; this.dialog = null; }

    register(def) {
      const list = [].concat(def.key).map(normalise);
      const item = Object.assign({ group: 'This playground', allowInInputs: false, hidden: false }, def, { keys: list });
      this.items.push(item);
      this._bind();
      return () => { this.items = this.items.filter((i) => i !== item); };
    }

    handle(e) {
      const combo = comboOf(e);
      const typing = JB.dom.isTyping(e.target);
      for (let i = this.items.length - 1; i >= 0; i--) {
        const it = this.items[i];
        if (!it.keys.includes(combo)) continue;
        if (typing && !it.allowInInputs) continue;
        if (it.when && !it.when()) continue;
        e.preventDefault();
        it.run(e);
        return true;
      }
      return false;
    }

    _bind() {
      if (this._bound || typeof document === 'undefined') return;
      this._bound = true;
      document.addEventListener('keydown', (e) => this.handle(e));
      this.items.push({ keys: ['?', 'shift+?'], label: 'Show keyboard shortcuts', group: 'General', run: () => this.toggleHelp() });
    }
  }

  const shortcuts = new Shortcuts();
  shortcuts.Shortcuts = Shortcuts;
  shortcuts.comboOf = comboOf;
  shortcuts.normalise = normalise;
  shortcuts.pretty = pretty;
  return shortcuts;
});
