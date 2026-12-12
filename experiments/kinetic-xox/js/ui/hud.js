/**
 * Hud: every DOM readout around the arena: the status pill (turn / thinking /
 * result), the interaction gate, the scoreboard, the telemetry list and the
 * screen-reader announcer. Emits 'enter' (gate dismissed) and 'again' (new round).
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.kineticXox.Hud', function (JB) {
    const Component = JB.require('core.Component');

    class Hud extends Component {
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

      /* ------------------------------------------------------------ scoreboard */
      scores(sb, pop) {
        ['X', 'O', 'draw'].forEach((k) => {
          const el = this.$.score[k];
          const v = String(sb[k]);
          if (el.textContent !== v) { el.textContent = v; if (pop) JB.dom.replay(el, 'kx-pop'); }
        });
        if (pop && this.$.score[pop]) {
          const side = this.$.score[pop].closest('[data-side]');
          if (side) JB.dom.replay(side, 'kx-flash');
        }
        this.$.round.textContent = String(sb.X + sb.O + sb.draw + 1);
      }

      moves(n) { this.$.moves.textContent = String(n); }

      audio(status) {
        this.$.audio.textContent = this.cfg.copy.audio[status] || status;
        this.$.audioDot.dataset.state = status;
      }

      announce(text) {
        const live = this.$.live;
        live.textContent = '';
        this.later(() => { live.textContent = text; }, 40);
      }

      _telemetry(dt) {
        this._acc += dt;
        if (this._acc < 0.25) return;
        this._acc = 0;
        const b = this.opts.board;
        if (!b) return;
        const st = b.stats();
        const pct = Math.min(100, Math.sqrt(st.energy) * 22);
        this.$.energy.style.setProperty('--v', pct.toFixed(1) + '%');
        this.$.fps.textContent = Math.round(st.fps) + ' fps';
      }
    }
    return Hud;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
