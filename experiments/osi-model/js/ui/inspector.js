/**
 * Inspector: the right-hand column.
 *   console   status dot + status / PDU id / narration (the original dashboard copy)
 *   header    every field of the selected layer's header in the current PDU
 *   wire      bytes on the wire, overhead, efficiency, IP packet vs MTU, TCP segments
 *   log       timestamped trace of every step (simulated time)
 * Changing values "pop" via JB.dom.replay so the eye catches what moved.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.osiModel.Inspector', function (JB) {
    const Component = JB.require('core.Component');
    const Pdu = JB.require('pg.osiModel.Pdu');
    const { esc, qs, replay } = JB.require('dom');
    const { formatNumber, round } = JB.require('math');
    const STATUS_LABEL = { present: 'In this PDU', pending: 'Not added yet', stripped: 'Removed', virtual: 'No bytes' };

    class Inspector extends Component {
      static defaults = { layers: null };

      init() {
        const $ = (id) => qs('#' + id, this.el);
        this.ui = {
          dot: $('osi-dot'), status: $('osi-status-text'), pduId: $('osi-pdu-id'), detail: $('osi-detail'),
          hdrBadge: $('osi-hdr-badge'), hdrTitle: $('osi-hdr-title'), fields: $('osi-fields'), note: $('osi-note'),
          bytes: $('osi-k-bytes'), over: $('osi-k-over'), eff: $('osi-k-eff'), mtuText: $('osi-mtu-text'), meter: $('osi-mtu-meter'), seg: $('osi-seg-text'),
          log: $('osi-log'),
        };
        this.vals = {};
        this.listen($('osi-log-clear'), 'click', () => { this.clearLog(); this.emit('log-cleared'); });
      }

      /** Set text, popping the element when the value actually changed. */
      put(key, el, text, cls) {
        if (this.vals[key] === text) return;
        const first = !(key in this.vals);
        this.vals[key] = text;
        el.textContent = text;
        if (!first) replay(el, cls || 'osi-bump');
      }

      setConsole(c, tone) {
        this.ui.dot.dataset.tone = tone || c.tone || 'idle';
        if (tone && /^l\d$/.test(tone)) this.ui.dot.style.setProperty('--tone', 'var(--osi-' + tone + ')'); else this.ui.dot.style.removeProperty('--tone');
        this.put('status', this.ui.status, c.status);
        this.put('pduId', this.ui.pduId, c.pdu);
        this.put('detail', this.ui.detail, '“' + c.detail + '”', 'osi-fade');
      }

      /**
       * @param n       layer number
       * @param level   resolved level (from the live PDU or the scenario reference)
       * @param status  'present' | 'pending' | 'stripped'
       */
      showLevel(n, level, status) {
        const L = this.opts.layers.byNum(n);
        const st = level && level.virtual ? 'virtual' : status;
        this.ui.hdrBadge.innerHTML = '<span class="jb-badge ' + (st === 'present' ? 'accent' : st === 'stripped' ? 'danger' : '') + '">' + esc(STATUS_LABEL[st]) + '</span>';
        const size = level ? (level.layer === 7 ? formatNumber(level.total) + ' B message' : level.virtual ? '0 B' : formatNumber(level.header) + ' B' + (level.trailer ? ' + ' + level.trailer + ' B' : '')) : '';
        this.ui.hdrTitle.innerHTML = '<span class="osi-num" style="--lc:var(--osi-l' + n + ')">L' + n + '</span><span><b>' + esc(level ? level.name : L.name) + '</b><small>' + esc(L.name) + ' layer · ' + esc(size) + '</small></span>';
        const key = n + '|' + (level ? level.fields.map((f) => f.join('=')).join(';') : '');
        if (this.vals.fieldsKey !== key) {
          const prev = this.vals.fieldsMap || {};
          const map = {};
          this.ui.fields.innerHTML = (level ? level.fields : []).map(([k, v]) => { map[k] = v; return '<div' + (prev[k] != null && prev[k] !== v && this.vals.fieldsLayer === n ? ' class="osi-changed"' : '') + '><dt>' + esc(k) + '</dt><dd class="jb-mono">' + esc(v) + '</dd></div>'; }).join('');
          this.vals.fieldsKey = key; this.vals.fieldsMap = map; this.vals.fieldsLayer = n;
          replay(this.ui.fields, 'osi-fade');
        }
        this.ui.note.textContent = level ? level.note : '';
      }

      /** Wire statistics for the PDU on screen (null clears). */
      setWire(pdu) {
        const u = this.ui;
        if (!pdu) {
          this.put('bytes', u.bytes, '0'); this.put('over', u.over, '0'); this.put('eff', u.eff, '–');
          this.put('mtu', u.mtuText, '0 / 1,500 B'); u.meter.style.setProperty('--v', '0%'); u.seg.textContent = 'No transport header yet';
          return;
        }
        this.put('bytes', u.bytes, formatNumber(pdu.wireBytes));
        this.put('over', u.over, formatNumber(pdu.overhead) + ' B');
        this.put('eff', u.eff, pdu.depth ? round(pdu.efficiency * 100) + '%' : '100%');
        const l3 = pdu.level(3);
        const ip = l3 ? l3.total : 0;
        this.put('mtu', u.mtuText, formatNumber(ip) + ' / ' + formatNumber(Pdu.MTU) + ' B');
        u.meter.style.setProperty('--v', Math.min(100, (ip / Pdu.MTU) * 100).toFixed(1) + '%');
        u.meter.style.setProperty('--meter', ip > Pdu.MTU ? 'var(--jb-danger)' : ip >= Pdu.MTU ? 'var(--jb-warning)' : 'var(--jb-accent)');
        const l4 = pdu.level(4);
        u.seg.textContent = !l4 ? 'No transport header yet' : l4.segments > 1 ? 'Segment 1 of ' + l4.segments + ' · data split at the 1,460 B MSS' : 'Fits in one ' + Pdu.nameFor(4, l4).toLowerCase() + (ip ? ' · no fragmentation' : '');
      }

      log(text, tone, ms) {
        const row = document.createElement('div');
        row.className = tone || 'info';
        row.innerHTML = '<time>' + (ms / 1000).toFixed(1).padStart(4, ' ') + 's</time><span></span>';
        row.lastChild.textContent = text;
        this.ui.log.append(row);
        while (this.ui.log.children.length > 80) this.ui.log.firstChild.remove();
        this.ui.log.scrollTop = this.ui.log.scrollHeight;
      }

      clearLog() { this.ui.log.replaceChildren(); }
      get logCount() { return this.ui.log.children.length; }
    }
    return Inspector;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
