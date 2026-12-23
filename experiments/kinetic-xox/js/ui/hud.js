/**
 * Hud: every DOM readout around the arena: the status pill (turn / thinking /
 * result), the interaction gate, the scoreboard, the telemetry list and the
 * screen-reader announcer. Emits 'enter' (gate dismissed) and 'again' (new round).
 */
JB.module('pg.kineticXox.Hud', (JB) => {
  const HudReadouts = JB.require('pg.kineticXox.parts.HudReadouts');

  class Hud extends HudReadouts {
    static defaults = { config: null, board: null };

    init() {
      const { qs, qsa } = JB.dom;
      const r = this.el;
      this.cfg = this.opts.config;
      this.$ = {
        status: qs('#kx-status', r), statusMark: qs('#kx-status [data-mark]', r), statusText: qs('#kx-status [data-text]', r), again: qs('#kx-again', r),
        gate: qs('#kx-gate', r), enter: qs('#kx-enter', r), live: qs('#kx-live', r),
        score: { X: qs('[data-score="X"]', r), O: qs('[data-score="O"]', r), draw: qs('[data-score="draw"]', r) },
        label: { X: qs('[data-label="X"]', r), O: qs('[data-label="O"]', r) },
        sides: qsa('.kx-score [data-side]', r), round: qs('#kx-round', r), moves: qs('#kx-moves', r),
        audio: qs('#kx-audio', r), audioDot: qs('#kx-audio-dot', r), hz: qs('#kx-hz', r), energy: qs('#kx-energy', r), fps: qs('#kx-fps', r),
      };
      this.names = this.cfg.players.pvp;
      this.listen(this.$.gate, 'click', () => this.emit('enter'));
      this.listen(this.$.again, 'click', (e) => { e.stopPropagation(); this.emit('again'); });
      if (this.$.hz) this.$.hz.textContent = this.cfg.physics.hz + ' Hz';
      this._acc = 0;
      this.every((dt) => this._telemetry(dt));
    }

    /* ------------------------------------------------------------ gate */
    get gateOpen() { return !this.$.gate.classList.contains('is-hidden'); }
    hideGate() {
      if (!this.gateOpen) return false;
      this.$.gate.classList.add('is-hidden');
      this.$.gate.setAttribute('aria-hidden', 'true');
      this.$.gate.inert = true;
      return true;
    }

    /* ------------------------------------------------------------ status pill */
    setMode(mode) {
      this.names = this.cfg.players[mode] || this.cfg.players.pvp;
      this.$.label.X.textContent = this.names.X;
      this.$.label.O.textContent = this.names.O;
    }

    /** s: { turn, over, winner, thinking } */
    status(s) {
      const c = this.cfg.copy, el = this.$.status;
      let state = 'turn', mark = s.turn, text;
      if (s.over) {
        state = s.winner === 'draw' ? 'draw' : 'win';
        mark = s.winner === 'draw' ? '' : s.winner;
        text = s.winner === 'draw' ? c.draw : c.wins(this.names[s.winner]);
      } else if (s.thinking) {
        state = 'thinking';
        text = c.thinking;
      } else {
        text = c.toMove(this.names[s.turn], s.turn);
      }
      const changed = el.dataset.state !== state || this.$.statusText.textContent !== text;
      el.dataset.state = state;
      this.$.statusMark.dataset.mark = mark || '';
      this.$.statusMark.hidden = !mark;
      this.$.statusText.textContent = text;
      this.$.again.hidden = !s.over;
      this.$.sides.forEach((d) => d.classList.toggle('active', !s.over && d.dataset.side === s.turn));
      if (changed) JB.dom.replay(el, s.over ? 'kx-pop' : 'kx-tick');
    }

    moves(n) { this.$.moves.textContent = String(n); }
  }
  return Hud;
});
