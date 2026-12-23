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
JB.module('pg.mongoArchitect.Architect', (JB) => {
  const parser = JB.require('pg.mongoArchitect.queryParser');
  const planner = JB.require('pg.mongoArchitect.planner');
  const cost = JB.require('pg.mongoArchitect.cost');
  const advisor = JB.require('pg.mongoArchitect.advisor');
  const data = JB.require('pg.mongoArchitect.presets');
  const ArchitectIndexes = JB.require('pg.mongoArchitect.parts.ArchitectIndexes');

  class Architect extends ArchitectIndexes {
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
  }
  return Architect;
});
