/**
 * JS-Visualizer Pro: composition root.
 * Wires the pure core (Interpreter -> Session -> AutoPlayer, Narrator) to the
 * views (editor, transport, narration, stack, memory, event loop, console),
 * persists preferences and registers keyboard shortcuts. No logic of its own
 * beyond routing events; every piece is independently testable.
 */
(function (JB) {
  'use strict';
  JB.dom.ready(function () {
    const P = JB.pg.jsVisualize;
    const { qs } = JB.dom;
    const { Session, AutoPlayer } = P.session;
    const { narrate, ui } = P.narrator;
    const store = new JB.core.Store('jb.js-visualize');

    /* ---------- state ---------- */
    let lang = P.i18n.langs.includes(store.get('lang')) ? store.get('lang') : 'en';
    let presetId = P.presets.byId(store.get('preset')) ? store.get('preset') : 'primitives';
    let stale = false;
    const t = (key, params) => ui(lang, key, params);

    /* ---------- core ---------- */
    const session = new Session({ maxSteps: 2500 });
    const player = new AutoPlayer(session, { base: 1500 });

    /* ---------- views ---------- */
    const root = qs('#main');
    const translator = new P.Translator(root, { t: (l, k) => ui(l, k) }).mount();
    const editor = new P.CodeEditor(qs('#editor')).mount();
    const transport = new P.Transport(qs('#transport'), { t }).mount();
    const narration = new P.NarrationView(qs('#narration')).mount();
    const stack = new P.StackView(qs('#call-stack'), { t }).mount();
    const memory = new P.MemoryView(qs('#memory'), { t }).mount();
    const loop = new P.EventLoopView(qs('#event-loop'), { t }).mount();
    const consoleView = new P.ConsoleView(qs('#console'), { t, count: qs('#log-count') }).mount();
    const dialog = new P.ModeDialog(null, { t }).mount();
    const langSeg = new P.Segmented(qs('#lang')).mount();
    const presetSel = qs('#preset');
    const lineNo = qs('#line-no');
    const lineBadge = qs('#line-indicator');
    const staleBadge = qs('#stale');

    /* ---------- rendering ---------- */
    function renderStep(step, prevStep) {
      editor.setErrorLine(null);
      editor.setActiveLine(step ? step.line : null, step ? step.phase : '');
      lineNo.textContent = step && step.line ? String(step.line) : '--';
      if (step && step.line && (!prevStep || prevStep.line !== step.line)) JB.dom.replay(lineBadge, 'jsv-pop');
      narration.show(step
        ? { text: narrate(step, lang), type: step.type, phase: step.phase, phaseLabel: t('phase.' + step.phase) }
        : { text: t('descInit'), type: 'idle', animate: false });
      stack.render(step);
      memory.render(step);
      loop.render(step);
      consoleView.render(step ? step.logs : []);
      transport.render({ index: session.index, total: session.total, playing: player.playing });
    }

    function showError(err) {
      const msg = t('syntaxError', { name: err.name, line: err.line, message: err.message });
      renderStep(null);
      editor.setErrorLine(err.line || null);
      lineNo.textContent = err.line ? String(err.line) : '--';
      narration.show({ text: msg, type: 'error', phaseLabel: err.name, phase: 'error' });
      consoleView.render([{ id: 'parse-error', level: 'error', text: err.name + ': ' + err.message + (err.line ? ' (line ' + err.line + ':' + err.col + ')' : ''), line: err.line }]);
      JB.dom.replay(qs('#editor'), 'jb-anim-shake');
      JB.toast(err.line ? t('toastSyntax', { line: err.line }) : err.message, { type: 'error' });
    }

    session.on('step', (e) => renderStep(e.step, e.prevStep));
    session.on('clear', () => renderStep(null));
    player.on('play', () => transport.render({ playing: true }));
    player.on('pause', () => transport.render({ playing: false }));
    player.on('end', () => JB.toast(t('toastDone'), { type: 'success', icon: 'fa-flag-checkered' }));

    function setStale(v) {
      stale = v;
      staleBadge.hidden = !v;
      if (v) JB.dom.replay(staleBadge, 'jsv-pop');
    }

    /* ---------- actions ---------- */
    function trace(auto) {
      player.pause();
      dialog.close();
      const res = session.load(editor.getValue());
      setStale(false);
      if (!res.ok) { showError(res.error); return res; }
      JB.toast(res.limited ? t('toastLimit') : t('toastTraced', { n: res.total }), { type: res.limited ? 'error' : 'success', icon: res.limited ? 'fa-hand' : 'fa-route' });
      if (auto) player.play();
      return res;
    }
    const ensureTrace = () => { if (!session.loaded || stale) return trace(false).ok; return true; };

    function openVisualize() {
      player.pause();
      dialog.open();
    }
    dialog.on('auto', () => trace(true));
    dialog.on('manual', () => trace(false));

    function fillPresets() {
      presetSel.innerHTML = '';
      P.presets.presets.forEach((p, i) => {
        const o = document.createElement('option');
        o.value = p.id;
        o.textContent = (i + 1) + '. ' + (p.label[lang] || p.label.en);
        presetSel.appendChild(o);
      });
      presetSel.value = presetId;
    }

    function loadPreset(id, opts) {
      const p = P.presets.byId(id);
      if (!p) return;
      player.pause();
      presetId = id;
      presetSel.value = id;
      store.set('preset', id);
      store.remove('code');
      editor.setValue(p.code);
      session.clear();
      setStale(false);
      if (!(opts && opts.silent)) JB.toast(t('toastPreset', { name: p.label[lang] || p.label.en }), { icon: 'fa-book-open' });
    }

    function setLang(l, opts) {
      if (!P.i18n.langs.includes(l)) return;
      lang = l;
      store.set('lang', l);
      langSeg.select(l);
      translator.apply(l);
      fillPresets();
      [stack, memory, loop, consoleView, transport].forEach((v) => v.relabel());
      if (session.error) showError(session.error);
      else renderStep(session.current, session.current);
      if (!(opts && opts.silent)) JB.toast(t('toastLang'), { icon: 'fa-language' });
    }

    const SPEEDS = [0.5, 1, 2, 4];
    function setSpeed(s, opts) {
      if (!SPEEDS.includes(s)) s = 1;
      player.setSpeed(s);
      transport.speed.select(String(s));
      store.set('speed', s);
      if (!(opts && opts.silent)) JB.toast(t('toastSpeed', { speed: s }), { icon: 'fa-gauge-high' });
    }

    const step = (fn) => () => { player.pause(); if (ensureTrace()) fn(); };
    const next = step(() => session.next());
    const prev = step(() => session.prev());
    const first = step(() => session.first());
    const last = step(() => session.last());
    function togglePlay() {
      if (player.playing) { player.pause(); return; }
      if (!session.loaded || stale) { trace(true); return; }
      player.play();
    }

    /* ---------- inputs ---------- */
    transport.on('next', next);
    transport.on('prev', prev);
    transport.on('first', first);
    transport.on('last', last);
    transport.on('toggle', togglePlay);
    transport.on('seek', (i) => { player.pause(); session.go(i); });
    transport.on('speed', (s) => setSpeed(s));
    langSeg.on('change', (l) => setLang(l));
    presetSel.addEventListener('change', () => loadPreset(presetSel.value));
    qs('#visualize').addEventListener('click', openVisualize);
    qs('#reset-code').addEventListener('click', () => { loadPreset(presetId, { silent: true }); JB.toast(t('toastRestored'), { type: 'success', icon: 'fa-rotate-left' }); });
    editor.on('change', (v) => {
      store.set('code', v);
      if (session.loaded || session.error) setStale(true);
      if (player.playing) player.pause();
    });

    /* ---------- shortcuts (reserved by the shell: ? [ ] shift+d) ---------- */
    const sc = JB.shortcuts;
    const idle = () => !dialog.isOpen;
    sc.register({ key: 'mod+enter', label: 'Visualize (choose a mode)', allowInInputs: true, run: () => (dialog.isOpen ? trace(true) : openVisualize()) });
    sc.register({ key: 'a', label: 'Run the automated walkthrough', run: () => trace(true) });
    sc.register({ key: 'm', label: 'Trace for manual stepping', run: () => trace(false) });
    const notOnControl = () => { const a = document.activeElement; return !a || !/^(BUTTON|A|SUMMARY)$/.test(a.tagName); };
    sc.register({ key: 'space', label: 'Play / pause', when: () => idle() && notOnControl(), run: togglePlay });
    sc.register({ key: ['arrowright', 'n'], label: 'Next step', when: idle, run: next });
    sc.register({ key: ['arrowleft', 'b'], label: 'Previous step', when: idle, run: prev });
    sc.register({ key: 'home', label: 'First step', when: idle, run: first });
    sc.register({ key: 'end', label: 'Last step', when: idle, run: last });
    sc.register({ key: 's', label: 'Cycle playback speed', run: () => setSpeed(SPEEDS[(SPEEDS.indexOf(player.speed) + 1) % SPEEDS.length]) });
    sc.register({ key: 'l', label: 'Switch language (English / தமிழ்)', run: () => setLang(lang === 'en' ? 'ta' : 'en') });
    sc.register({ key: 'e', label: 'Edit code (Esc leaves the editor)', run: () => editor.focus() });
    sc.register({ key: 'escape', label: 'Pause the walkthrough', when: () => player.playing, run: () => player.pause() });
    P.presets.presets.forEach((p, i) => sc.register({ key: String(i + 1), label: 'Load example 1 to ' + P.presets.presets.length + ' (press its number)', hidden: i > 0, run: () => loadPreset(p.id) }));

    /* ---------- go ---------- */
    const saved = store.get('code');
    setLang(lang, { silent: true });
    loadPreset(presetId, { silent: true });
    if (typeof saved === 'string' && saved !== P.presets.byId(presetId).code) { editor.setValue(saved); store.set('code', saved); }
    setSpeed(store.get('speed', 1), { silent: true });
    renderStep(null);
    JB.motion.refresh(root);

    P.app = { session, player, editor, dialog, trace, loadPreset, setLang, setSpeed, get lang() { return lang; }, get stale() { return stale; } };
  });
})(globalThis.JB);
