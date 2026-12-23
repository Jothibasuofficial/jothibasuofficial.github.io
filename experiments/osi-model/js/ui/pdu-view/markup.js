/** Markup of the nested boxes. */
JB.module('pg.osiModel.parts.PduViewMarkup', (JB) => {
  const Component = JB.require('core.Component');
  const Pdu = JB.require('pg.osiModel.Pdu');
  const { esc } = JB.require('dom');
  const { B } = JB.require('pg.osiModel.parts.PduViewKit');

  class PduViewMarkup extends Component {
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
  }

  return PduViewMarkup;
});
