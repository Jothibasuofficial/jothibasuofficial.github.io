/** Live numbers and announcements. */
JB.module('pg.kineticXox.parts.HudReadouts', (JB) => {
  const Component = JB.require('core.Component');

  class HudReadouts extends Component {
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

  return HudReadouts;
});
