/**
 * Kinetic XOX composition root: wires the pure Game + AI to the views
 * (BoardView, Synth, ScopeView, Hud, Segmented), persists preferences and
 * registers keyboard shortcuts. No game logic and no drawing lives here.
 */
(function (JB) {
  'use strict';
  JB.dom.ready(function () {
    const { qs } = JB.dom;
    const NS = JB.pg.kineticXox;
    const cfg = NS.config;
    const R = NS.rules;
    const { tracks, sfx } = NS.tracks;
    const store = new JB.core.Store(cfg.storeNs);
    const mq = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
    const reduced = () => !!(mq && mq.matches);

    /* ---------- preferences (validated) ---------- */
    const pick = (v, list, fb) => (list.includes(v) ? v : fb);
    const prefs = {
      mode: pick(store.get('mode', 'pvp'), cfg.modes.map((m) => m.id), 'pvp'),
      level: pick(store.get('level', 'unbeatable'), cfg.levels.map((l) => l.id), 'unbeatable'),
      muted: store.get('muted', false) === true,
      music: store.get('music', true) !== false,
      track: Math.max(0, Math.min(tracks.length - 1, parseInt(store.get('track', 0), 10) || 0)),
      tempo: JB.math.clamp(parseFloat(store.get('tempo', 1)) || 1, cfg.audio.tempo.min, cfg.audio.tempo.max),
    };
    const scores = { pvp: new NS.Game.Scoreboard(store.get('scores.pvp')), ai: new NS.Game.Scoreboard(store.get('scores.ai')) };
    const HUMAN = 'X', AI = 'O';

    /* ---------- modules ---------- */
    const game = new NS.Game({ starter: 'X' });
    const board = new NS.BoardView(qs('#kx-stage'), { config: cfg, reducedMotion: reduced() }).mount();
    const synth = new NS.Synth(null, { config: cfg, tracks, sfx }).mount();
    const scope = new NS.ScopeView(qs('#kx-synth'), { synth, config: cfg, reducedMotion: reduced() }).mount();
    const hud = new NS.Hud(qs('#main'), { config: cfg, board }).mount();
    const modeSeg = new NS.Segmented(qs('#kx-mode')).mount();
    const levelSeg = new NS.Segmented(qs('#kx-level')).mount();
    const rand = JB.math.rng((Date.now() >>> 0) || 1);

    const el = {
      undo: qs('#kx-undo'), next: qs('#kx-new'), resetScores: qs('#kx-reset-scores'),
      sound: qs('#kx-sound'), music: qs('#kx-music'), track: qs('#kx-track'), tempo: qs('#kx-tempo'), tempoVal: qs('#kx-tempo-val'),
      levelWrap: qs('#kx-level'),
    };

    /* ---------- state helpers ---------- */
    let aiTimer = 0;
    let thinking = false;
    const level = () => cfg.levels.find((l) => l.id === prefs.level);
    const isAiTurn = () => prefs.mode === 'ai' && !game.over && game.turn === AI;
    const name = (mark) => cfg.players[prefs.mode][mark];

    function refresh() {
      hud.status({ turn: game.turn, over: game.over, winner: game.winner, thinking });
      hud.moves(game.moves);
      board.setTurn(game.turn, thinking || isAiTurn());
      el.undo.disabled = !game.moves || game.over || thinking;
    }

    function cancelAi() { clearTimeout(aiTimer); aiTimer = 0; thinking = false; }

    function maybeAi() {
      if (!isAiTurn()) return;
      thinking = true;
      refresh();
      aiTimer = setTimeout(() => {
        thinking = false;
        const i = NS.ai.chooseMove(game.board, AI, { blunder: level().blunder, rng: rand });
        if (!game.play(i)) refresh();
      }, reduced() ? cfg.motion.aiDelay / 2 : cfg.motion.aiDelay);
    }

    /** First gesture: dismiss the gate and unlock audio. Returns true if this call opened the arena. */
    function enter() {
      const opened = hud.hideGate();
      synth.unlock();
      hud.audio(synth.status);
      if (opened) board.canvas.focus({ preventScroll: true });
      return opened;
    }

    /* ---------- actions ---------- */
    function play(i) {
      enter();
      if (game.over) { newRound(); return; }
      if (i < 0) return;
      if (thinking || isAiTurn()) { board.deny(i); return; }
      if (!game.play(i)) {
        board.deny(i);
        synth.deny();
        hud.announce('That cell is taken: ' + R.describe(i));
      }
    }

    function newRound() {
      cancelAi();
      game.reset();
      board.clear();
      synth.impact();
      hud.announce('New round. ' + name(game.turn) + ' to move.');
      refresh();
      maybeAi();
    }

    function undo() {
      if (!game.moves || game.over) return;
      cancelAi();
      const steps = prefs.mode === 'ai' && game.last && game.last.mark === AI ? 2 : 1;
      game.undo(steps);
      if (isAiTurn()) game.undo(1);
      board.sync(game.board);
      hud.announce('Move undone. ' + name(game.turn) + ' to move.');
      refresh();
    }

    function setMode(mode, quiet) {
      if (!cfg.modes.some((m) => m.id === mode)) return;
      const changed = mode !== prefs.mode;
      prefs.mode = mode;
      store.set('mode', mode);
      modeSeg.set(mode);
      el.levelWrap.hidden = mode !== 'ai';
      if (mode === 'ai') levelSeg.place();
      hud.setMode(mode);
      hud.scores(scores[mode].toJSON());
      if (changed && !quiet) {
        cancelAi();
        game.reset();
        board.clear();
        JB.toast(mode === 'ai' ? 'vs AI · ' + level().label : '2 players · pass and play', { icon: mode === 'ai' ? 'fa-robot' : 'fa-user-group' });
      }
      refresh();
    }

    function setLevel(id, quiet) {
      if (!cfg.levels.some((l) => l.id === id)) return;
      prefs.level = id;
      store.set('level', id);
      levelSeg.set(id);
      if (!quiet) JB.toast('AI level: ' + level().label, { icon: 'fa-gauge-high' });
    }

    function setMuted(on) {
      prefs.muted = !!on;
      store.set('muted', prefs.muted);
      el.sound.checked = !prefs.muted;
      synth.setMuted(prefs.muted);
      hud.audio(synth.status);
    }

    function setMusic(on) {
      prefs.music = !!on;
      store.set('music', prefs.music);
      el.music.checked = prefs.music;
      synth.setMusic(prefs.music);
    }

    function setTrack(i) {
      prefs.track = ((i % tracks.length) + tracks.length) % tracks.length;
      store.set('track', prefs.track);
      el.track.value = String(prefs.track);
      synth.setTrack(prefs.track);
    }

    function setTempo(v) {
      prefs.tempo = synth.setTempo(v);
      store.set('tempo', prefs.tempo);
      el.tempo.value = String(prefs.tempo);
      el.tempoVal.textContent = prefs.tempo.toFixed(1) + '×';
      const { min, max } = cfg.audio.tempo;
      el.tempo.style.setProperty('--fill', (((prefs.tempo - min) / (max - min)) * 100).toFixed(1) + '%');
    }

    /* ---------- game events -> views ---------- */
    game.on('move', (m) => {
      board.placed(m.index, m.mark);
      synth.impact();
      if (!game.over) hud.announce(name(m.mark) + ' placed ' + m.mark + ' at ' + R.describe(m.index) + '. ' + name(game.turn) + ' to move.');
      refresh();
      maybeAi();
    });

    game.on('end', (r) => {
      cancelAi();
      const sb = scores[prefs.mode];
      sb.record(r.winner);
      store.set('scores.' + prefs.mode, sb.toJSON());
      board.celebrate(r);
      hud.scores(sb.toJSON(), r.winner);
      const t = cfg.copy.toast;
      if (r.winner === 'draw') { synth.draw(); JB.toast(t.draw, { type: 'info', icon: 'fa-handshake' }); }
      else {
        synth.win();
        if (prefs.mode === 'pvp') JB.toast(t.pvpWin(r.winner), { type: 'success', icon: 'fa-trophy' });
        else if (r.winner === HUMAN) JB.toast(t.humanWin, { type: 'success', icon: 'fa-trophy' });
        else JB.toast(t.aiWin, { type: 'info', icon: 'fa-robot' });
      }
      hud.announce((r.winner === 'draw' ? 'Draw.' : name(r.winner) + ' wins.') + ' Press Enter or N for a new round.');
      refresh();
    });

    /* ---------- view events -> actions ---------- */
    board.on('press', (p) => play(p.index));
    board.on('gesture', () => { if (!hud.gateOpen) { synth.unlock(); hud.audio(synth.status); } });
    let lastWhoosh = 0;
    board.on('sweep', (s) => {
      const now = performance.now();
      if (s.speed > cfg.audio.hoverSpeed && now - lastWhoosh > cfg.audio.hoverThrottle) {
        lastWhoosh = now;
        synth.hover(s.speed, game.turn);
      }
    });
    hud.on('enter', enter);
    hud.on('again', newRound);
    synth.on('status', (s) => hud.audio(s));
    modeSeg.on('change', (v) => setMode(v));
    levelSeg.on('change', (v) => setLevel(v));

    el.next.addEventListener('click', () => { enter(); newRound(); });
    el.undo.addEventListener('click', undo);
    el.resetScores.addEventListener('click', () => {
      scores[prefs.mode].reset();
      store.set('scores.' + prefs.mode, scores[prefs.mode].toJSON());
      hud.scores(scores[prefs.mode].toJSON());
      JB.toast('Scores reset', { icon: 'fa-eraser' });
    });
    el.sound.addEventListener('change', () => { enter(); setMuted(!el.sound.checked); });
    el.music.addEventListener('change', () => { enter(); setMusic(el.music.checked); });
    el.track.addEventListener('change', () => setTrack(parseInt(el.track.value, 10) || 0));
    el.tempo.addEventListener('input', () => setTempo(parseFloat(el.tempo.value)));

    JB.theme.onChange(() => { board.recolor(); });
    if (mq) {
      const onMotion = () => { board.setReducedMotion(reduced()); scope.opts.reducedMotion = reduced(); };
      if (mq.addEventListener) mq.addEventListener('change', onMotion); else if (mq.addListener) mq.addListener(onMotion);
    }

    /* ---------- keyboard ---------- */
    const sc = JB.shortcuts;
    const boardKeysOk = () => { const a = document.activeElement; return !a || a === document.body || a === board.canvas || a.id === 'kx-stage'; };
    const keyPlay = (i) => { board.setFocus(i); play(i); };
    // JB.dom.isTyping() treats any focused <input> as typing, which would swallow M / N / 1-9 right after
    // clicking a switch. Letter and digit keys therefore opt in to inputs and stand down only for real text entry.
    const TEXTY = /^(text|search|email|url|tel|password|number|date|time|datetime-local|month|week)$/;
    const notTextEntry = () => { const a = document.activeElement; if (!a) return true; if (a.isContentEditable || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT') return false; return a.tagName !== 'INPUT' || !TEXTY.test(a.type); };
    const key = (def) => sc.register(Object.assign({ allowInInputs: true, when: notTextEntry }, def));
    key({ key: ['1', '2', '3', '4', '5', '6', '7', '8', '9'], label: 'Place a mark in cell 1–9 (reading order)', run: (e) => keyPlay(parseInt(e.key, 10) - 1) });
    [['arrowup', 'up'], ['arrowdown', 'down'], ['arrowleft', 'left'], ['arrowright', 'right']].forEach(([k, dir], n) => {
      sc.register({ key: k, label: 'Move the focus cell', hidden: n > 0, run: () => { if (document.activeElement !== board.canvas) board.canvas.focus({ preventScroll: true }); board.moveFocus(dir); } });
    });
    sc.register({ key: ['enter', 'space'], label: 'Place a mark at the focus cell', when: boardKeysOk, run: () => { if (hud.gateOpen) { enter(); return; } keyPlay(board.focusCell); } });
    key({ key: 'n', label: 'New round', run: () => { enter(); newRound(); } });
    key({ key: 'u', label: 'Undo last move', run: undo });
    key({ key: 'g', label: 'Switch game mode (2 players / vs AI)', run: () => setMode(prefs.mode === 'ai' ? 'pvp' : 'ai') });
    key({ key: 'l', label: 'Cycle AI level', run: () => { const ids = cfg.levels.map((l) => l.id); setLevel(ids[(ids.indexOf(prefs.level) + 1) % ids.length]); } });
    key({ key: 'm', label: 'Mute / unmute sound', run: () => { enter(); setMuted(!prefs.muted); JB.toast(prefs.muted ? 'Sound off' : 'Sound on', { icon: prefs.muted ? 'fa-volume-xmark' : 'fa-volume-high' }); } });
    key({ key: 'b', label: 'Background music on / off', run: () => { enter(); setMusic(!prefs.music); } });
    key({ key: 't', label: 'Next music theme', run: () => { setTrack(prefs.track + 1); JB.toast('Theme: ' + tracks[prefs.track].name, { icon: 'fa-music' }); } });

    /* ---------- boot ---------- */
    el.track.innerHTML = tracks.map((t, i) => '<option value="' + i + '">' + JB.dom.esc(t.name) + '</option>').join('');
    el.sound.checked = !prefs.muted;
    el.music.checked = prefs.music;
    synth.setMuted(prefs.muted);
    synth.setMusic(prefs.music);
    setTrack(prefs.track);
    setTempo(prefs.tempo);
    setLevel(prefs.level, true);
    setMode(prefs.mode, true);
    hud.audio(synth.status);
    refresh();

    NS.app = { game, board, synth, scope, hud, store, prefs, scores, play, newRound, undo, setMode, setLevel, setMuted, setMusic, setTrack, setTempo, enter };
  });
})(globalThis.JB);
