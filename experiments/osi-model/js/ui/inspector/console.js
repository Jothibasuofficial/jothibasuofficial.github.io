/** Wire view and console. */
JB.module('pg.osiModel.parts.InspectorConsole', (JB) => {
  const Component = JB.require('core.Component');
  const Pdu = JB.require('pg.osiModel.Pdu');
  const { formatNumber, round } = JB.require('math');

  class InspectorConsole extends Component {
    setConsole(c, tone) {
      this.ui.dot.dataset.tone = tone || c.tone || 'idle';
      if (tone && /^l\d$/.test(tone)) this.ui.dot.style.setProperty('--tone', 'var(--osi-' + tone + ')'); else this.ui.dot.style.removeProperty('--tone');
      this.put('status', this.ui.status, c.status);
      this.put('pduId', this.ui.pduId, c.pdu);
      this.put('detail', this.ui.detail, '“' + c.detail + '”', 'osi-fade');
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

  return InspectorConsole;
});
