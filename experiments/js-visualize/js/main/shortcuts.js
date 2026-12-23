/** Keyboard shortcuts. */
JB.module('pg.jsVisualize.main.shortcuts', (JB) => (app) => {
  const P = JB.pg.jsVisualize;
  const sc = JB.shortcuts;

  sc.register({ key: 'mod+enter', label: 'Visualize (choose a mode)', allowInInputs: true, run: () => (app.dialog.isOpen ? app.trace(true) : app.openVisualize()) });
  sc.register({ key: 'a', label: 'Run the automated walkthrough', run: () => app.trace(true) });
  sc.register({ key: 'm', label: 'Trace for manual stepping', run: () => app.trace(false) });
  const notOnControl = () => { const a = document.activeElement; return !a || !/^(BUTTON|A|SUMMARY)$/.test(a.tagName); };
  sc.register({ key: 'space', label: 'Play / pause', when: () => app.idle() && notOnControl(), run: app.togglePlay });
  sc.register({ key: ['arrowright', 'n'], label: 'Next step', when: app.idle, run: app.next });
  sc.register({ key: ['arrowleft', 'b'], label: 'Previous step', when: app.idle, run: app.prev });
  sc.register({ key: 'home', label: 'First step', when: app.idle, run: app.first });
  sc.register({ key: 'end', label: 'Last step', when: app.idle, run: app.last });
  sc.register({ key: 's', label: 'Cycle playback speed', run: () => app.setSpeed(app.SPEEDS[(app.SPEEDS.indexOf(app.player.speed) + 1) % app.SPEEDS.length]) });
  sc.register({ key: 'l', label: 'Switch language (English / தமிழ்)', run: () => app.setLang(app.lang === 'en' ? 'ta' : 'en') });
  sc.register({ key: 'e', label: 'Edit code (Esc leaves the editor)', run: () => app.editor.focus() });
  sc.register({ key: 'escape', label: 'Pause the walkthrough', when: () => app.player.playing, run: () => app.player.pause() });
  P.presets.presets.forEach((p, i) => sc.register({ key: String(i + 1), label: 'Load example 1 to ' + P.presets.presets.length + ' (press its number)', hidden: i > 0, run: () => app.loadPreset(p.id) }));
});
