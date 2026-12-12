/**
 * PduView: the encapsulation view. Each level is drawn as a box that literally
 * wraps the levels inside it (L1 outermost, the application payload innermost),
 * with the header as a tab on top and trailers (TLS tag, Ethernet FCS) at the end.
 *
 * render(pdu, { animate, duration }) diffs against what is on screen:
 *   one level added   → the new box inflates around the old content (wrap)
 *   one level removed → the outer box deflates away, then is dropped (unwrap)
 *   anything else     → plain re-render (seek, scenario switch, reduced motion)
 *
 * Events: 'select' (layerNum) when a header tab is clicked.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.osiModel.PduView', function (JB) {
    const Component = JB.require('core.Component');
    const Pdu = JB.require('pg.osiModel.Pdu');
    const { esc, qs, replay, prefersReducedMotion } = JB.require('dom');
    const { formatNumber } = JB.require('math');
    const B = (n) => formatNumber(n) + ' B';
    const samePayload = (a, b) => !!(a && b && a.payload.text === b.payload.text && a.payload.bytes === b.payload.bytes);

    class PduView extends Component {
      static defaults = { meta: null, emptyText: 'Press Send request to build a packet.' };

      init() {
        this.shown = undefined;
        this.selected = null;
        this.listen(this.el, 'click', '.osi-lv-tab', (e, b) => this.emit('select', +b.dataset.layer));
        this.render(null);
      }

      payloadHTML(pdu) {
        const p = pdu.payload;
        const enc = pdu.encrypted;
        const text = enc ? Pdu.cipher(p.text, p.bytes, 18) : String(p.text).replace(/\r\n/g, ' ⏎ ').replace(/( ⏎ )+$/, '');
        return '<div class="osi-payload' + (enc ? ' is-enc' : '') + '"><i class="fa-solid ' + (enc ? 'fa-lock' : 'fa-file-lines') + '" aria-hidden="true"></i>' +
          '<code title="' + esc(enc ? 'Ciphertext: unreadable without the session keys' : p.text) + '">' + esc(text) + '</code><em>' + B(p.bytes) + '</em></div>';
      }

      levelHTML(l, inner, pdu) {
        const cls = 'osi-lv' + (l.virtual ? ' is-virtual' : '') + (l.wire ? ' is-wire' : '') + (this.selected === l.layer ? ' is-selected' : '');
        const size = l.layer === 7 ? B(l.total) + ' msg' : l.virtual ? '0 B' : B(l.header);
        const seg = l.segments > 1 ? ' · seg 1/' + l.segments : '';
        const bits = l.wire ? '<code class="osi-bitline" aria-hidden="true">' + Pdu.PREAMBLE.slice(-16) + ' ' + Pdu.bits(pdu.size, 40) + '</code>' : '';
        const trail = l.trailer ? '<span class="osi-lv-trail">' + (l.layer === 2 ? 'FCS' : 'Tag') + ' · ' + B(l.trailer) + '</span>' : '';
        const pad = l.padding ? '<span class="osi-lv-trail is-pad">Pad · ' + B(l.padding) + '</span>' : '';
        return '<div class="' + cls + '" data-layer="' + l.layer + '" style="--lc:var(--osi-l' + l.layer + ')">' +
          '<button type="button" class="osi-lv-tab" data-layer="' + l.layer + '" aria-label="Layer ' + l.layer + ' ' + esc(l.name) + ', ' + size + '"><b>L' + l.layer + '</b><span>' + esc(l.name) + seg + '</span><em>' + size + '</em></button>' +
          bits + '<div class="osi-lv-body">' + inner + '</div>' + (trail || pad ? '<div class="osi-lv-trails">' + pad + trail + '</div>' : '') +
        '</div>';
      }

      html(pdu) {
        if (!pdu) return '<div class="jb-empty osi-nest-empty"><i class="fa-solid fa-box-open" aria-hidden="true"></i><span>' + esc(this.opts.emptyText) + '</span></div>';
        let h = this.payloadHTML(pdu);
        pdu.levels.forEach((l) => { h = this.levelHTML(l, h, pdu); });
        return h;
      }

      paint(pdu) {
        this.el.innerHTML = this.html(pdu);
        this.shown = pdu;
        const meta = this.opts.meta;
        if (meta) meta.textContent = pdu ? (pdu.depth ? pdu.name + ' · ' + B(pdu.wireBytes) + (pdu.depth ? ' · ' + pdu.depth + ' level' + (pdu.depth > 1 ? 's' : '') : '') : 'payload · ' + B(pdu.size)) : 'empty';
      }

      select(n) {
        this.selected = n;
        this.el.querySelectorAll('.osi-lv').forEach((el) => el.classList.toggle('is-selected', +el.dataset.layer === n));
      }

      render(pdu, opts) {
        if (pdu === this.shown) return;
        const o = opts || {};
        if (this._exit) { clearTimeout(this._exitTimer); this._exit.cancel(); this._exit = null; this.paint(this.shown); }
        const prev = this.shown;
        const dur = Math.max(140, Math.min(560, o.duration || 450));
        const animate = o.animate && !prefersReducedMotion() && samePayload(prev, pdu);

        if (animate && pdu.depth === prev.depth + 1) {               // wrap
          this.paint(pdu);
          const outer = this.el.firstElementChild;
          const cs = getComputedStyle(outer);
          outer.animate([{ padding: '0px', borderColor: 'transparent', backgroundColor: 'transparent', boxShadow: '0 0 0 0 transparent' },
            { padding: cs.padding, borderColor: cs.borderColor, backgroundColor: cs.backgroundColor, boxShadow: '0 0 0 6px color-mix(in srgb, ' + cs.borderColor + ' 30%, transparent)', offset: 0.7 },
            { padding: cs.padding, borderColor: cs.borderColor, backgroundColor: cs.backgroundColor, boxShadow: '0 0 0 0 transparent' }],
            { duration: dur, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
          qs('.osi-lv-tab', outer).animate([{ opacity: 0, transform: 'translateY(-8px) scale(0.85)' }, { opacity: 1, transform: 'none' }], { duration: dur, easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)' });
          if (pdu.outer.encrypts) replay(qs('.osi-payload', this.el), 'osi-flip');
          return;
        }
        if (animate && pdu.depth === prev.depth - 1) {               // unwrap
          const outer = this.el.firstElementChild;
          const cs = getComputedStyle(outer);
          qs('.osi-lv-tab', outer).animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(-8px) scale(0.85)' }], { duration: dur * 0.6, fill: 'forwards' });
          this._exit = outer.animate([{ padding: cs.padding, borderColor: cs.borderColor, backgroundColor: cs.backgroundColor }, { padding: '0px', borderColor: 'transparent', backgroundColor: 'transparent' }],
            { duration: dur, easing: 'cubic-bezier(0.7, 0, 0.84, 0)', fill: 'forwards' });
          this.shown = pdu;
          const exit = this._exit;
          const finish = () => {
            clearTimeout(this._exitTimer);
            if (this._exit !== exit) return;                 // superseded by a newer render
            this._exit = null;
            const keep = this.shown; this.shown = undefined; this.render(keep);
            if (prev.outer.encrypts) replay(qs('.osi-payload', this.el), 'osi-flip');
          };
          exit.onfinish = finish;
          this._exitTimer = setTimeout(finish, dur + 120);  // frames can be throttled (background tabs)
          return;
        }
        this.paint(pdu);
        if (o.animate && pdu && !samePayload(prev, pdu)) replay(this.el.querySelector('.osi-payload'), 'osi-pop');
      }
    }
    return PduView;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
