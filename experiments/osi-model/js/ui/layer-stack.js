/**
 * LayerStack: the seven reference cards in the sidebar (L7 at the top).
 * Each card is an accordion button that expands with the layer's description,
 * facts, industry examples and what it contributes in the current scenario.
 * While a trace runs, the active layer is ringed (accent when encapsulating,
 * success when decapsulating) and the arrows between cards flip with the direction.
 *
 * Events: 'select' (layerNum | null)
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.osiModel.LayerStack', function (JB) {
    const Component = JB.require('core.Component');
    const { esc, qs, qsa, replay } = JB.require('dom');

    class LayerStack extends Component {
      static defaults = { layers: null };

      init() {
        const L = this.opts.layers;
        this.el.innerHTML = L.list.map((l, i) => this.card(l) + (i < L.list.length - 1 ? '<li class="osi-arrow" aria-hidden="true"><i class="fa-solid fa-arrow-down"></i></li>' : '')).join('');
        this.open = null;
        this.listen(this.el, 'click', '.osi-layer-head', (e, b) => {
          const n = +b.closest('.osi-layer').dataset.layer;
          this.select(this.open === n ? null : n);
          this.emit('select', this.open);
        });
      }

      card(l) {
        const id = 'osi-layer-' + l.num;
        return '<li class="osi-layer" data-layer="' + l.num + '" style="--lc:var(--osi-l' + l.num + ')">' +
          '<button type="button" class="osi-layer-head" id="' + id + '-btn" aria-expanded="false" aria-controls="' + id + '-body">' +
            '<span class="osi-num">L' + l.num + '</span>' +
            '<span class="osi-layer-txt"><b>' + esc(l.name) + '</b><small>' + esc(l.label) + '</small></span>' +
            '<span class="osi-layer-pdu">' + esc(l.pdu.split(' / ')[0]) + '</span>' +
            '<i class="fa-solid fa-chevron-down osi-chev" aria-hidden="true"></i>' +
          '</button>' +
          '<div class="osi-layer-body" id="' + id + '-body" role="region" aria-labelledby="' + id + '-btn">' +
            '<div class="osi-layer-inner">' +
              '<p>' + esc(l.desc) + '</p>' +
              '<dl class="osi-facts">' +
                '<div><dt>PDU</dt><dd>' + esc(l.pdu) + '</dd></div>' +
                '<div><dt>Addressing</dt><dd>' + esc(l.addressing) + '</dd></div>' +
                '<div><dt>Devices</dt><dd>' + esc(l.devices) + '</dd></div>' +
              '</dl>' +
              '<div class="jb-label">Industry examples</div>' +
              '<div class="osi-examples">' + l.examples.map((x) => '<span class="jb-tag">' + esc(x) + '</span>').join('') + '</div>' +
              '<div class="osi-trace" data-trace></div>' +
            '</div>' +
          '</div>' +
        '</li>';
      }

      item(n) { return qs('.osi-layer[data-layer="' + n + '"]', this.el); }

      /** Expand one card (accordion) or collapse all with null. */
      select(n, opts) {
        if (n === this.open && !(opts && opts.force)) return;
        qsa('.osi-layer', this.el).forEach((li) => {
          const on = +li.dataset.layer === n;
          li.classList.toggle('is-open', on);
          li.querySelector('.osi-layer-head').setAttribute('aria-expanded', String(on));
        });
        this.open = n;
        const li = n && this.item(n);
        if (li && !(opts && opts.noScroll)) {
          const box = this.el, top = li.offsetTop; // .osi-stack is position: relative
          if (top < box.scrollTop || top + 60 > box.scrollTop + box.clientHeight) box.scrollTo({ top: Math.max(0, top - 8), behavior: JB.dom.prefersReducedMotion() ? 'auto' : 'smooth' });
        }
      }

      focus(n) { const li = this.item(n); if (li) li.querySelector('.osi-layer-head').focus({ preventScroll: true }); }

      /** "In this trace" line for every card. */
      setScenario(scenario) {
        for (let n = 1; n <= 7; n++) {
          const def = scenario.levels[n];
          const bytes = def.virtual ? 'adds no bytes' : (def.wire ? def.header + ' B preamble + SFD' : def.header + ' B header' + (def.trailer ? ' + ' + def.trailer + ' B trailer' : ''));
          const el = qs('[data-trace]', this.item(n));
          el.innerHTML = '<span class="jb-label">In this ' + esc(scenario.short) + ' trace</span><b>' + esc(def.name) + '</b> · ' + esc(n === 7 ? 'the message itself' : bytes) + '<small>' + esc(def.note) + '</small>';
        }
      }

      /** Highlight the active layer; mode 'encap' | 'decap'; direction 'down' | 'up' | null. */
      highlight(n, mode, direction) {
        qsa('.osi-layer', this.el).forEach((li) => {
          const on = +li.dataset.layer === n;
          const was = li.dataset.active;
          if (on) { li.dataset.active = mode || 'encap'; if (was !== li.dataset.active) replay(li.querySelector('.osi-num'), 'osi-bump'); }
          else delete li.dataset.active;
        });
        this.el.classList.toggle('dir-up', direction === 'up');
        this.el.classList.toggle('dir-down', direction === 'down');
      }
    }
    return LayerStack;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
