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
(function (JB) {
  'use strict';
  var api = JB.module('pg.osiModel.Pdu', function (JB) {
    const MTU = 1500;
    const MSS = 1460;
    const ETH_MIN_PAYLOAD = 46;
    const PREAMBLE = '10101010'.repeat(7) + '10101011';

    /** UTF-8 byte length without relying on TextEncoder. */
    function utf8Bytes(str) {
      let n = 0;
      for (const ch of String(str)) {
        const c = ch.codePointAt(0);
        n += c < 0x80 ? 1 : c < 0x800 ? 2 : c < 0x10000 ? 3 : 4;
      }
      return n;
    }

    /** Wire length of a DNS name: each label is length-prefixed, plus the root zero byte. */
    function qnameBytes(name) {
      const labels = String(name).replace(/\.$/, '').split('.').filter(Boolean);
      return labels.reduce((n, l) => n + 1 + l.length, 0) + 1;
    }

    /** DNS message size: 12 B header + question (QNAME + QTYPE + QCLASS) + compressed A answers (16 B each). */
    function dnsBytes(name, answers) { return 12 + qnameBytes(name) + 4 + (answers || 0) * 16; }

    /** Bytes of an application payload description. */
    function payloadBytes(p) {
      if (p == null) return 0;
      if (typeof p.bytes === 'number') return p.bytes;
      if (p.dns) return dnsBytes(p.dns.name, p.dns.answers);
      return utf8Bytes(p.text || '');
    }

    const segmentsFor = (bytes, mss) => Math.max(1, Math.ceil(bytes / (mss || MSS)));

    function resolve(template, vars) {
      return String(template).replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? JB.math.formatNumber(vars[k]) : m));
    }

    /** Deterministic pseudo-random bits for display (seeded so tests and renders agree). */
    function bits(seed, n) {
      const r = JB.math.rng(seed);
      let s = '';
      for (let i = 0; i < n; i++) s += r() < 0.5 ? '0' : '1';
      return s;
    }

    /** Deterministic hex "ciphertext" of the same length class as the plaintext. */
    function cipher(text, seed, maxBytes) {
      const r = JB.math.rng(seed || utf8Bytes(text));
      const n = Math.min(maxBytes || 24, Math.max(4, utf8Bytes(text)));
      let s = '';
      for (let i = 0; i < n; i++) s += Math.floor(r() * 256).toString(16).padStart(2, '0') + (i % 2 ? ' ' : '');
      return s.trim();
    }

    class Pdu {
      constructor(payload, levels) {
        this.payload = Object.freeze(Object.assign({}, payload, { bytes: payloadBytes(payload) }));
        this.levels = Object.freeze((levels || []).slice());
        Object.freeze(this);
      }

      static create(payload) { return new Pdu(payload || { text: '' }, []); }

      get outer() { return this.levels.length ? this.levels[this.levels.length - 1] : null; }
      /** Outermost layer number, or null for a bare payload. */
      get layer() { return this.outer ? this.outer.layer : null; }
      get depth() { return this.levels.length; }

      has(layer) { return this.levels.some((l) => l.layer === layer); }
      level(layer) { return this.levels.find((l) => l.layer === layer) || null; }

      /** Frame bytes: payload plus every non-wire header/trailer (and padding). */
      get size() {
        for (let i = this.levels.length - 1; i >= 0; i--) if (!this.levels[i].wire) return this.levels[i].total;
        return this.payload.bytes;
      }

      /** Bytes on the medium, including the layer-1 preamble when present. */
      get wireBytes() { return this.size + this.levels.filter((l) => l.wire).reduce((n, l) => n + l.header, 0); }

      /** Total bytes added by all levels in this PDU. */
      get overhead() { return this.levels.reduce((n, l) => n + l.header + l.trailer + l.padding, 0); }

      /** Application bytes carried by this PDU (segment 1 when TCP split the data). */
      get appBytes() { const l4 = this.level(4); return l4 && l4.segments > 1 ? Math.min(this.payload.bytes, l4.carried) : this.payload.bytes; }

      /** Share of the bytes on the wire that are application data (0..1). */
      get efficiency() { const w = this.wireBytes; return w ? this.appBytes / w : 1; }

      get encrypted() { return this.levels.some((l) => l.encrypts); }

      /** Segments TCP needed for the payload (1 when not segmented or no L4 yet). */
      get segments() { const l4 = this.level(4); return l4 ? l4.segments : 1; }

      /** Standard PDU name for the outermost layer. */
      get name() { return Pdu.nameFor(this.layer, this.level(4)); }

      static nameFor(layer, l4) {
        if (layer == null || layer >= 5) return 'Data';
        if (layer === 4) return l4 && /udp/i.test(l4.name) ? 'Datagram' : 'Segment';
        return { 3: 'Packet', 2: 'Frame', 1: 'Bits' }[layer];
      }

      /** True when the layer-3 packet fits the path MTU. */
      fitsMtu(mtu) { const l3 = this.level(3); return !l3 || l3.total <= (mtu || MTU); }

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
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
