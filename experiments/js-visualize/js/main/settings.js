/** Example, language and speed. */
JB.module('pg.jsVisualize.main.settings', (JB) => (app) => {
  const P = JB.pg.jsVisualize;
  Object.assign(app, { loadPreset, setLang, setSpeed });

  function fillPresets() {
    app.presetSel.innerHTML = '';
    P.presets.presets.forEach((p, i) => {
      const o = document.createElement('option');
      o.value = p.id;
      o.textContent = (i + 1) + '. ' + (p.label[app.lang] || p.label.en);
      app.presetSel.appendChild(o);
    });
    app.presetSel.value = app.presetId;
  }

  function loadPreset(id, opts) {
    const p = P.presets.byId(id);
    if (!p) return;
    app.player.pause();
    app.presetId = id;
    app.presetSel.value = id;
    app.store.set('preset', id);
    app.store.remove('code');
    app.editor.setValue(p.code);
    app.session.clear();
    app.setStale(false);
    if (!(opts && opts.silent)) JB.toast(app.t('toastPreset', { name: p.label[app.lang] || p.label.en }), { icon: 'fa-book-open' });
  }

  function setLang(l, opts) {
    if (!P.i18n.langs.includes(l)) return;
    app.lang = l;
    app.store.set('lang', l);
    app.langSeg.select(l);
    app.translator.apply(l);
    fillPresets();
    [app.stack, app.memory, app.loop, app.consoleView, app.transport].forEach((v) => v.relabel());
    if (app.session.error) app.showError(app.session.error);
    else app.renderStep(app.session.current, app.session.current);
    if (!(opts && opts.silent)) JB.toast(app.t('toastLang'), { icon: 'fa-language' });
  }

  const SPEEDS = app.SPEEDS = [0.5, 1, 2, 4];
  function setSpeed(s, opts) {
    if (!SPEEDS.includes(s)) s = 1;
    app.player.setSpeed(s);
    app.transport.speed.select(String(s));
    app.store.set('speed', s);
    if (!(opts && opts.silent)) JB.toast(app.t('toastSpeed', { speed: s }), { icon: 'fa-gauge-high' });
  }
});
