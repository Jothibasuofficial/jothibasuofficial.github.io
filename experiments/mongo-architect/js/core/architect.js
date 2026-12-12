/**
 * Architect: the playground engine. Owns the query text, the per-collection
 * index sets and the latest analysis, and emits events the views render:
 *
 *   'preset'  { preset }                          an example was loaded
 *   'result'  { result, previous, reason }        a successful analysis
 *   'error'   { error, reason }                   the query did not parse
 *   'indexes' { collection, indexes }             an index was created / dropped / reset
 *
 * result = { query, plan, metrics, advice, findings, explain }
 * Pure and DOM-free (extends JB.core.Emitter), so it is fully unit-tested.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.mongoArchitect.Architect', function (JB) {
    const Emitter = JB.require('core.Emitter');
    const parser = JB.require('pg.mongoArchitect.queryParser');
    const planner = JB.require('pg.mongoArchitect.planner');
    const cost = JB.require('pg.mongoArchitect.cost');
    const advisor = JB.require('pg.mongoArchitect.advisor');
    const data = JB.require('pg.mongoArchitect.presets');

    const clone = (ix, origin) => ({ name: ix.name, key: ix.key.map((k) => k.slice()), enabled: ix.enabled !== false, origin: origin || ix.origin || 'preset' });

    class Architect extends Emitter {
      constructor(opts) {
        super();
        const o = opts || {};
        this.presets = o.presets || data.PRESETS;
        this.collections = o.collections || data.COLLECTIONS;
        this.preset = null;
        this.text = '';
        this.indexes = {};
        this.result = null;
        this.error = null;
      }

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

      env() {
        return { collection: (n) => this.collection(n), indexes: (n) => this.indexList(n).filter((ix) => ix.enabled) };
      }

      /** Collections the current query touches (main first, then $lookup targets). */
      touched() {
        const q = this.result ? this.result.query : null;
        if (!q) return [];
        return [q.collection].concat(q.pipeline.filter((s) => s.type === 'LOOKUP').map((s) => s.from)).filter((c, i, a) => a.indexOf(c) === i);
      }

      /* ---------- actions ---------- */
      loadPreset(id) {
        const p = this.presets.find((x) => x.id === id);
        if (!p) throw new RangeError('Unknown preset "' + id + '"');
        this.preset = p;
        this.text = p.query;
        this.indexes = {};
        this.result = null;
        this.emit('preset', { preset: p });
        return this.analyze('preset');
      }

      setText(text) { this.text = String(text); return this; }
      get isCustom() { return !this.preset || this.text !== this.preset.query; }

      analyze(reason) {
        let query;
        try { query = parser.parse(this.text); }
        catch (e) {
          if (!(e instanceof parser.ParseError)) throw e;
          this.error = e;
          this.emit('error', { error: e, reason: reason || 'analyze' });
          return null;
        }
        this.error = null;
        const env = this.env();
        const plan = planner.plan(query, env);
        const metrics = cost.metrics(plan, env.collection(query.collection));
        const result = {
          query, plan, metrics,
          advice: advisor.advise(query, plan, env),
          findings: advisor.review(plan, metrics),
          summary: parser.describe(query),
        };
        const previous = this.result;
        this.result = result;
        this.emit('result', { result, previous, reason: reason || 'analyze' });
        return result;
      }

      explain() { return this.result ? planner.toExplain(this.result.plan) : null; }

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
    return Architect;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
