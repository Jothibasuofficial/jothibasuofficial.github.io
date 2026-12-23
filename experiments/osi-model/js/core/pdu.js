/**
 * Pdu: an immutable protocol data unit and the encapsulation / decapsulation engine.
 * DOM-free and deterministic (unit-tested in tests/osi-model.test.js).
 *
 *   let p = Pdu.create({ text: 'GET / ...' });          // bare application payload
 *   p = p.wrap(7, def7).wrap(6, def6) ... .wrap(1, def1); // must go strictly downward: 7 → 1
 *   p.size        frame bytes (everything up to and including layer 2)
 *   p.wireBytes   size + layer-1 preamble/SFD
 *   p.name        Data · Segment / Datagram · Packet · Frame · Bits
 *   p.unwrap()    peel the outermost level off (strictly upward: 1 → 7)
 *
 * Real-world rules modelled:
 *   - TCP splits data larger than the MSS (1460 B); the PDU then represents segment 1 of N.
 *   - Ethernet pads payloads shorter than 46 B.
 *   - Layers marked `virtual` add 0 bytes (e.g. the session layer in TCP/IP).
 *   - Layers marked `wire` (L1) do not count toward the frame size.
 */
JB.module('pg.osiModel.Pdu', (JB) => {
  const { payloadBytes, MTU, MSS, ETH_MIN_PAYLOAD, segmentsFor, resolve, PREAMBLE, utf8Bytes, qnameBytes, dnsBytes, bits, cipher } = JB.require('pg.osiModel.parts.PduBytes');
  const PduFacts = JB.require('pg.osiModel.parts.PduFacts');

  class Pdu extends PduFacts {
    static create(payload) { return new Pdu(payload || { text: '' }, []); }

    static nameFor(layer, l4) {
      if (layer == null || layer >= 5) return 'Data';
      if (layer === 4) return l4 && /udp/i.test(l4.name) ? 'Datagram' : 'Segment';
      return { 3: 'Packet', 2: 'Frame', 1: 'Bits' }[layer];
    }

    /**
     * Add the header for `layer` around the current PDU.
     * @param {number} layer  must be exactly one below the current outermost (7 for a bare payload)
     * @param {object} def    { name, header, trailer, virtual, wire, encrypts, fields: [[k, v]], note }
     */
    wrap(layer, def) {
      const expected = this.layer == null ? 7 : this.layer - 1;
      if (expected < 1) throw new RangeError('Pdu.wrap: layer 1 is already the outermost level');
      if (layer !== expected) throw new RangeError('Pdu.wrap: expected layer ' + expected + ', got ' + layer);
      if (!def) throw new TypeError('Pdu.wrap: missing header definition for layer ' + layer);
      let inner = this.size;
      let segments = 1, carried = inner;
      if (layer === 4 && !def.virtual && inner > MSS) { segments = segmentsFor(inner, MSS); carried = MSS; inner = MSS; }
      const header = def.wire ? (def.header || 0) : (def.virtual ? 0 : def.header || 0);
      const trailer = def.virtual || def.wire ? 0 : def.trailer || 0;
      const padding = layer === 2 && !def.virtual && inner < ETH_MIN_PAYLOAD ? ETH_MIN_PAYLOAD - inner : 0;
      const total = def.wire ? inner : inner + padding + header + trailer;
      const vars = { inner, total, body: total - header, segments };
      const level = Object.freeze({
        layer, name: def.name, header, trailer, padding, total, inner, segments, carried,
        virtual: !!def.virtual, wire: !!def.wire, encrypts: !!def.encrypts,
        note: def.note || '',
        fields: Object.freeze((def.fields || []).map(([k, v]) => Object.freeze([k, resolve(v, vars)]))),
      });
      return new Pdu(this.payload, this.levels.concat(level));
    }

    /** Remove the outermost level. */
    unwrap() {
      if (!this.levels.length) throw new RangeError('Pdu.unwrap: nothing to remove');
      return new Pdu(this.payload, this.levels.slice(0, -1));
    }

    /** Header definition for `layer` in a scenario, with response overrides applied. */
    static defFor(scenario, layer, response) {
      const base = scenario.levels[layer];
      if (!base) throw new RangeError('Scenario "' + scenario.id + '" has no layer ' + layer);
      const over = response && scenario.response.fields && scenario.response.fields[layer];
      return over ? Object.assign({}, base, { fields: over }) : base;
    }

    /**
     * Every snapshot while encapsulating a scenario's request (or response) from L7 to L1.
     * Returns [afterL7, afterL6, ..., afterL1].
     */
    static encapsulate(scenario, response) {
      const src = response ? scenario.response : scenario.request;
      const out = [];
      let p = Pdu.create(src);
      for (let n = 7; n >= 1; n--) { p = p.wrap(n, Pdu.defFor(scenario, n, response)); out.push(p); }
      return out;
    }

    /** Every snapshot while decapsulating: [afterRemovingL1, ..., bare payload]. */
    static decapsulate(pdu) {
      const out = [];
      let p = pdu;
      while (p.depth) { p = p.unwrap(); out.push(p); }
      return out;
    }

    /** Plain summary (handy for tests and logs). */
    summary() { return { layer: this.layer, name: this.name, size: this.size, wire: this.wireBytes, levels: this.levels.map((l) => l.layer) }; }
  }

  Object.assign(Pdu, { MTU, MSS, ETH_MIN_PAYLOAD, PREAMBLE, utf8Bytes, qnameBytes, dnsBytes, payloadBytes, segmentsFor, bits, cipher });
  return Pdu;
});
