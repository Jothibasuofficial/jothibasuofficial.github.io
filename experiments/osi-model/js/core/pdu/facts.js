/** Sizes and names read off a unit. */
JB.module('pg.osiModel.parts.PduFacts', (JB) => {
  const { payloadBytes, MTU } = JB.require('pg.osiModel.parts.PduBytes');

  class PduFacts {
    constructor(payload, levels) {
      this.payload = Object.freeze(Object.assign({}, payload, { bytes: payloadBytes(payload) }));
      this.levels = Object.freeze((levels || []).slice());
      Object.freeze(this);
    }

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
    get name() { return this.constructor.nameFor(this.layer, this.level(4)); }

    /** True when the layer-3 packet fits the path MTU. */
    fitsMtu(mtu) { const l3 = this.level(3); return !l3 || l3.total <= (mtu || MTU); }
  }

  return PduFacts;
});
