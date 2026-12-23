/** Switching and creating indexes. */
JB.module('pg.mongoArchitect.parts.ArchitectIndexes', (JB) => {
  const Emitter = JB.require('core.Emitter');
  const planner = JB.require('pg.mongoArchitect.planner');
  const data = JB.require('pg.mongoArchitect.presets');

  const clone = (ix, origin) => ({ name: ix.name, key: ix.key.map((k) => k.slice()), enabled: ix.enabled !== false, origin: origin || ix.origin || 'preset' });

  class ArchitectIndexes extends Emitter {
    /* ---------- environment ---------- */
    collection(name) {
      const c = this.collections[name] || data.DEFAULT_COLLECTION;
      return { name, docs: c.docs, avgObjSize: c.avgObjSize, sel: c.sel || {} };
    }

    /** All indexes on a collection (enabled or dropped), created lazily from the preset / defaults. */
    indexList(name) {
      if (!this.indexes[name]) {
        const base = (this.collections[name] || data.DEFAULT_COLLECTION).indexes || [];
        const extra = (this.preset && this.preset.indexes && this.preset.indexes[name]) || [];
        this.indexes[name] = base.concat(extra).map((ix) => clone(ix, 'preset'));
      }
      return this.indexes[name];
    }

    /** Enable/disable an index (the _id index cannot be dropped). Returns the new state or null. */
    toggleIndex(collection, name, on) {
      const ix = this.indexList(collection).find((i) => i.name === name);
      if (!ix || ix.name === '_id_') return null;
      ix.enabled = on == null ? !ix.enabled : !!on;
      this.emit('indexes', { collection, indexes: this.indexList(collection), changed: ix });
      this.analyze(ix.enabled ? 'enable' : 'drop');
      return ix.enabled;
    }

    /** createIndex: re-enables an identical dropped index instead of duplicating it. */
    createIndex(collection, key) {
      const list = this.indexList(collection);
      let ix = list.find((i) => planner.sameKey(i.key, key));
      let created = false;
      if (ix) { if (ix.enabled) return { created: false, index: ix }; ix.enabled = true; }
      else { ix = clone({ name: planner.keyName(key), key }, 'created'); list.push(ix); created = true; }
      this.emit('indexes', { collection, indexes: list, changed: ix });
      this.analyze('create');
      return { created: true, fresh: created, index: ix };
    }

    /** Apply the first unsatisfied recommendation. Returns { advice, index } or null. */
    applyAdvice() {
      const a = this.result && this.result.advice.find((x) => !x.satisfied);
      if (!a) return null;
      const before = this.result;
      const r = this.createIndex(a.collection, a.key);
      return { advice: a, index: r.index, before, after: this.result };
    }

    resetIndexes() {
      this.indexes = {};
      this.emit('indexes', { collection: null, indexes: [] });
      return this.analyze('reset');
    }
  }

  return ArchitectIndexes;
});
