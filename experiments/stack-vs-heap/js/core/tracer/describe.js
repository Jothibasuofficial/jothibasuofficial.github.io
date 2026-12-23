/** One heap block as plain data. */
JB.module('pg.stackVsHeap.parts.TracerDescribe', (JB) => {
  const Emitter = JB.require('core.Emitter');
  const { hex, primDisplay, kindOf } = JB.require('pg.stackVsHeap.parts.TracerFormat');

  class MemoryTracerDescribe extends Emitter {
    /** Shallow, immutable description of one heap block; child values are encoded by `enc`. */
    describe(v, id, address, enc) {
      const o = this.opts;
      const kind = kindOf(v);
      const fields = [];
      let more = 0, label;
      const add = (key, get) => {
        if (fields.length >= o.maxFields) { more++; return; }
        let value;
        try { value = enc(get()); } catch (e) { value = { kind: 'prim', type: 'error', display: '⚠ getter threw' }; }
        fields.push({ key: String(key), value });
      };
      try {
        if (kind === 'array') {
          label = 'Array(' + v.length + ')';
          for (let i = 0; i < v.length; i++) { if (fields.length >= o.maxFields) { more = v.length - i; break; } if (i in v) add(i, () => v[i]); else fields.push({ key: String(i), value: { kind: 'prim', type: 'empty', display: 'empty' } }); }
        } else if (kind === 'map') {
          label = 'Map(' + v.size + ')';
          v.forEach((val, key) => add(typeof key === 'object' && key ? '{…}' : primDisplay(key, 12).display, () => val));
        } else if (kind === 'set') {
          label = 'Set(' + v.size + ')';
          let i = 0; v.forEach((val) => add(i++, () => val));
        } else if (kind === 'date') {
          label = 'Date';
          fields.push({ key: 'time', value: primDisplay(isNaN(v) ? 'Invalid Date' : v.toISOString(), 30) });
        } else {
          if (kind === 'function') label = 'ƒ ' + (v.name || 'anonymous');
          else if (kind === 'class') label = 'class ' + (v.name || 'anonymous');
          else { const proto = Object.getPrototypeOf(v); const ctor = proto && proto.constructor && proto.constructor.name; label = proto === null ? 'Object (null proto)' : ctor && ctor !== 'Object' ? ctor : 'Object'; }
          Object.keys(v).forEach((k) => add(k, () => v[k]));
        }
      } catch (e) { label = label || 'Object'; }
      return { id, kind, label, address: hex(address), size: this.sizeOf(kind, v), fields, more };
    }

    /** Rough 64-bit size model (see data/config.js). */
    sizeOf(kind, v) {
      const o = this.opts;
      try {
        if (kind === 'function' || kind === 'class') return o.functionSize;
        if (kind === 'array') return o.objectHeader + o.word * v.length;
        if (kind === 'map' || kind === 'set') return o.objectHeader * 2 + o.collectionEntry * v.size;
        if (kind === 'date') return o.objectHeader + o.word;
        return o.objectHeader + o.word * Object.keys(v).length;
      } catch (e) { return o.objectHeader; }
    }
  }

  return MemoryTracerDescribe;
});
