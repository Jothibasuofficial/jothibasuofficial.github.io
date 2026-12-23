/**
 * Inspector: the right-hand column.
 *   console   status dot + status / PDU id / narration (the original dashboard copy)
 *   header    every field of the selected layer's header in the current PDU
 *   wire      bytes on the wire, overhead, efficiency, IP packet vs MTU, TCP segments
 *   log       timestamped trace of every step (simulated time)
 * Changing values "pop" via JB.dom.replay so the eye catches what moved.
 */
JB.module('pg.osiModel.Inspector', (JB) => {
  const { esc, qs, replay } = JB.require('dom');
  const { formatNumber } = JB.require('math');
  const InspectorConsole = JB.require('pg.osiModel.parts.InspectorConsole');

  const STATUS_LABEL = { present: 'In this PDU', pending: 'Not added yet', stripped: 'Removed', virtual: 'No bytes' };

  class Inspector extends InspectorConsole {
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
  }
  return Inspector;
});
