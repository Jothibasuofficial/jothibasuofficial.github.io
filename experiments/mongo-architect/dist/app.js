/*! Built from the parts listed in bundle.json. Edit those, then run "npm run build". */
'use strict';

/* ---- js/data/stages/catalog.js ---- */
/** What each stage does. */
JB.module('pg.mongoArchitect.parts.StagesCatalog', () => {
  /** icon: Font Awesome class (HTML); glyph: its code point (SVG text with the FA font). */
  const STAGES = {
    COLLSCAN: {
      tone: 'collscan', icon: 'fa-rotate', glyph: '', legend: 'COLLSCAN (Bad)', risk: 'danger',
      title: 'Collection Scan (The Outage Catalyst)',
      meaning: 'MongoDB read every document in the collection from start to finish, because no index matched the filter or the sort.',
      verdict: 'Dangerous at scale. Work grows linearly with the collection, so a query that is fast on 10k documents saturates CPU and evicts the cache at 10M.',
      action: 'Create an index that matches the filter (and sort) with db.collection.createIndex(). The index advisor suggests one.',
    },
    IXSCAN: {
      tone: 'ixscan', icon: 'fa-bolt', glyph: '', legend: 'IXSCAN (Great)', risk: 'good',
      title: 'Index Scan (The Golden Standard)',
      meaning: 'Instead of reading every document, MongoDB walked a B-tree index and visited only the keys inside the query bounds. Like using a textbook index instead of turning every page.',
      verdict: 'Great. Its cost grows with the number of keys inside the bounds, not with the size of the collection.',
      action: 'Keep it. Check that keysExamined stays close to nReturned; if it is much larger, reorder the index fields (Equality, Sort, Range).',
    },
    FETCH: {
      tone: 'fetch', icon: 'fa-file-arrow-down', glyph: '', legend: 'FETCH', risk: 'neutral',
      title: 'Document Fetch',
      meaning: 'The index scan below produced record IDs. FETCH loads each full document from storage and applies any filter the index could not answer.',
      verdict: 'Standard procedure, as long as it is fed by an index scan and docsExamined stays close to nReturned.',
      action: 'For maximum performance, make the query covered (project only indexed fields and exclude _id) to remove this stage completely.',
    },
    SORT: {
      tone: 'sort', icon: 'fa-arrow-down-wide-short', glyph: '', legend: 'SORT (Risky)', risk: 'warning',
      title: 'In-Memory Sort (Blocking)',
      meaning: 'No index delivers documents in the requested order, so MongoDB buffers the input in RAM and sorts it before it can return the first result.',
      verdict: 'Risky. A blocking sort is capped at 100 MB of RAM (32 MB before MongoDB 4.4). Above the cap it spills to disk (the default since 6.0) or, on older versions without allowDiskUse, the query fails.',
      action: 'Put the sort field in the index right after the equality fields (the ESR rule) so documents come out of the index already ordered.',
    },
    LIMIT: {
      tone: 'limit', icon: 'fa-ban', glyph: '', legend: 'LIMIT', risk: 'good',
      title: 'Output Pipeline Cap',
      meaning: 'Stops the stream after N documents. Plan stages pull documents one at a time, so a LIMIT above a non-blocking plan lets every stage below stop early.',
      verdict: 'Great. It bounds memory, network and client work.',
      action: 'Excellent for pagination. Pair it with an index-provided sort so the scan stops after about N keys.',
    },
    SKIP: {
      tone: 'skip', icon: 'fa-forward', glyph: '', legend: 'SKIP', risk: 'neutral',
      title: 'Skip Offset',
      meaning: 'Discards the first N documents. They are still produced by the stages below and then thrown away.',
      verdict: 'Fine for small offsets; deep pages get slower and slower because every skipped document is still read.',
      action: 'For deep pagination use a range on an indexed field instead, e.g. { _id: { $gt: lastSeenId } }.',
    },
    PROJECTION: {
      tone: 'projection', icon: 'fa-table-columns', glyph: '', legend: 'PROJECTION', risk: 'good',
      title: 'Field Mask Filtering',
      meaning: 'Strips out fields the client did not ask for, returning only the requested part of each document.',
      verdict: 'Efficient. Smaller payloads mean less network traffic and faster serialisation.',
      action: 'Always project. If every projected and filtered field lives in one index (and _id is excluded) the query becomes covered.',
    },
    PROJECTION_COVERED: {
      tone: 'projection', icon: 'fa-check-double', glyph: '', legend: 'PROJECTION', risk: 'good',
      title: 'Covered Projection',
      meaning: 'Every field the query needs is inside the index, so results are built straight from index keys. No documents are fetched (docsExamined is 0).',
      verdict: 'Best case: no FETCH stage and minimal I/O.',
      action: 'Keep projection and index in sync: asking for one non-indexed field brings the FETCH stage back.',
    },
    LOOKUP: {
      tone: 'lookup', icon: 'fa-right-left', glyph: '', legend: '$lookup', risk: 'warning',
      title: 'Multi-Collection Join ($lookup)',
      meaning: 'For each input document, MongoDB queries another collection for documents whose foreignField equals this document’s localField and embeds them as an array.',
      verdict: 'Heavy processing stage. Without an index on foreignField, every input document triggers a scan of the joined collection.',
      action: 'Index the foreignField on the joined collection (_id is always indexed) and $match / $limit before the $lookup so fewer documents are joined.',
    },
    GROUP: {
      tone: 'group', icon: 'fa-layer-group', glyph: '', legend: '$group', risk: 'warning',
      title: 'Group / Aggregate',
      meaning: 'Buckets documents by a key and computes accumulators such as $sum or $avg.',
      verdict: 'Blocking: it must consume all of its input before emitting anything, and each stage is limited to 100 MB of RAM unless it can spill to disk.',
      action: '$match as early as possible so fewer documents reach the group.',
    },
    MATCH: {
      tone: 'match', icon: 'fa-filter', glyph: '', legend: '$match', risk: 'neutral',
      title: 'Mid-Pipeline Filter',
      meaning: 'Filters documents after earlier pipeline stages. Unlike a leading $match, it cannot use an index on the source collection.',
      verdict: 'Fine when it depends on computed fields; wasteful when it could have run first.',
      action: 'Move filters to the start of the pipeline when they only use stored fields.',
    },
    UNWIND: {
      tone: 'group', icon: 'fa-list', glyph: '', legend: '$unwind', risk: 'neutral',
      title: 'Array Unwind',
      meaning: 'Emits one output document per element of an array field.',
      verdict: 'Can multiply document counts quickly.',
      action: 'Filter before unwinding so fewer arrays are expanded.',
    },
  };

  return { STAGES };
});

/* ---- js/data/stages.js ---- */
/**
 * Plan-stage vocabulary: how each explain() stage is drawn (tone, icon) and
 * explained (plain-English code review). Tones map to CSS custom properties in
 * css/mongo-architect.css (`--ma-<tone>`), which are derived from shared tokens,
 * so the tree, legend and detail panel recolour with the theme automatically.
 */
JB.module('pg.mongoArchitect.stages', (JB) => {
  const { STAGES } = JB.require('pg.mongoArchitect.parts.StagesCatalog');

  const FALLBACK = {
    tone: 'other', icon: 'fa-circle', glyph: '', legend: 'Other', risk: 'neutral',
    meaning: 'An internal processing stage of the execution pipeline.',
    verdict: 'Usually fine; check how many documents flow through it.',
    action: 'Review the stages below it: the expensive work normally happens at the leaves.',
  };

  /** Legend order shown above the map (stage families, original five first). */
  const LEGEND = ['COLLSCAN', 'IXSCAN', 'FETCH', 'SORT', 'PROJECTION', 'LIMIT', 'LOOKUP'];

  function info(stage) {
    const s = STAGES[stage];
    return s ? Object.assign({ stage }, s) : Object.assign({ stage, title: stage + ' Step Layer' }, FALLBACK);
  }

  /** Stage family used by the legend highlight (PROJECTION_COVERED belongs to PROJECTION). */
  const family = (stage) => (stage === 'PROJECTION_COVERED' ? 'PROJECTION' : stage);

  return { STAGES, LEGEND, FALLBACK, info, family };
});

/* ---- js/data/presets.js ---- */
/**
 * Sample collections (sizes and per-field selectivity) and the example queries.
 *
 * The planner is deterministic: a plan is a pure function of the query text,
 * these statistics and the enabled indexes. `sel[field]` is the fraction of the
 * collection that matches the predicate the examples put on that field; fields
 * not listed fall back to the defaults in core/planner.js.
 */
JB.module('pg.mongoArchitect.presets', () => {
  const ID = [['_id', 1]];

  const COLLECTIONS = {
    users: {
      docs: 1200000, avgObjSize: 1100,
      sel: { _id: 1 / 1200000, email: 1 / 1200000, status: 0.7, age: 48200 / 1200000, createdAt: 0.25, name: 1 / 400000, legacyId: 1 / 1200000 },
      indexes: [{ name: '_id_', key: ID }],
    },
    orders: {
      docs: 420000, avgObjSize: 640,
      sel: { _id: 1 / 420000, status: 0.02, amount: 0.3, createdAt: 31000 / 420000, userId: 1 / 60000, customer: 1 / 60000 },
      indexes: [{ name: '_id_', key: ID }],
    },
    products: {
      docs: 52000, avgObjSize: 900,
      sel: { _id: 1 / 52000, category: 0.11, price: 0.6, rating: 0.25, sku: 1 / 52000 },
      indexes: [{ name: '_id_', key: ID }],
    },
  };

  /** Used for collections the visitor types that are not in COLLECTIONS. */
  const DEFAULT_COLLECTION = { docs: 100000, avgObjSize: 512, sel: {}, indexes: [{ name: '_id_', key: ID }] };

  const PRESETS = [
    {
      id: 'ixscan_basic', label: 'Index scan', blurb: 'Super fast query', tone: 'ixscan', icon: 'fa-bolt',
      query: 'db.users.find(\n  { email: "jb@example.com", status: "active" },\n  { _id: 0, name: 1, email: 1, createdAt: 1 }\n).limit(1)',
      indexes: { users: [{ name: 'email_1_status_1', key: [['email', 1], ['status', 1]] }] },
      lesson: 'An equality match on an indexed field: one key, one document, one result.',
    },
    {
      id: 'collscan_warn', label: 'Collection scan', blurb: 'Slow performance outage warning', tone: 'collscan', icon: 'fa-rotate',
      query: 'db.users.find(\n  { age: { $gte: 25, $lte: 35 } }\n).sort({ createdAt: -1 })',
      indexes: { users: [{ name: 'email_1_status_1', key: [['email', 1], ['status', 1]] }] },
      lesson: 'No index covers age or createdAt, so every document is read and then sorted in RAM.',
    },
    {
      id: 'sort_agg', label: 'Aggregation sort', blurb: 'High RAM usage stage', tone: 'sort', icon: 'fa-arrow-down-wide-short',
      query: 'db.orders.aggregate([\n  { $match: { status: "shipped" } },\n  { $sort:  { amount: -1 } },\n  { $limit: 50 },\n  { $project: { orderId: 1, amount: 1, customer: 1 } }\n])',
      indexes: { orders: [{ name: 'status_1', key: [['status', 1]] }] },
      lesson: 'The index finds the shipped orders, but not in amount order: 8,400 documents are sorted in memory to keep 50.',
    },
    {
      id: 'complex_lookup', label: '$lookup join', blurb: 'Connecting two collections together', tone: 'lookup', icon: 'fa-right-left',
      query: 'db.orders.aggregate([\n  { $match: { createdAt: { $gte: ISODate("2026-01-01") } } },\n  { $lookup: {\n      from: "users",\n      localField: "userId",\n      foreignField: "_id",\n      as: "userProfile"\n  }},\n  { $limit: 100 }\n])',
      indexes: { orders: [{ name: 'createdAt_1', key: [['createdAt', 1]] }] },
      lesson: 'Each order probes users._id (always indexed). Try changing foreignField to "legacyId" to see an unindexed join.',
    },
    {
      id: 'compound_index', label: 'Compound index', blurb: 'Advanced multi-field strategy (ESR)', tone: 'fetch', icon: 'fa-layer-group',
      query: 'db.products.find(\n  {\n    category: "electronics",\n    price: { $lte: 999 },\n    rating: { $gte: 4.0 }\n  }\n).sort({ rating: -1 }).limit(20)',
      indexes: { products: [{ name: 'category_1_price_1_rating_-1', key: [['category', 1], ['price', 1], ['rating', -1]] }] },
      lesson: 'Field order matters: the range on price sits before the sort field, so the index cannot deliver rating order.',
    },
    {
      id: 'covered_query', label: 'Covered query', blurb: 'Answered from the index alone', tone: 'projection', icon: 'fa-check-double',
      query: 'db.users.find(\n  { email: "jb@example.com" },\n  { _id: 0, email: 1, status: 1 }\n)',
      indexes: { users: [{ name: 'email_1_status_1', key: [['email', 1], ['status', 1]] }] },
      lesson: 'Every filtered and projected field is in the index and _id is excluded: zero documents fetched.',
    },
  ];

  const byId = (id) => PRESETS.find((p) => p.id === id) || null;

  return { COLLECTIONS, DEFAULT_COLLECTION, PRESETS, byId, DEFAULT_ID: 'ixscan_basic' };
});

/* ---- js/data/copy.js ---- */
/**
 * Static UI copy for the playground (kept out of the views so it can be
 * reviewed and tested in one place).
 */
JB.module('pg.mongoArchitect.copy', () => {
  return {
    detailPlaceholder: 'Pick any stage box in the map above. A senior developer’s plain-English code review of that step will appear right here.',
    goldenRule: 'Golden rule: nReturned should be close to totalKeysExamined and totalDocsExamined. Every key or document read but not returned is wasted work.',
    flowNote: 'Data flows from the bottom up: leaves read from storage, each parent pulls documents from its child.',
    simulated: 'Simulated explain("executionStats"): a deterministic cost model over sample collection statistics, not a live server.',
    readOnly: 'Read-only example. Switch on Edit (E) to change the query.',
    esr: 'ESR rule: Equality fields first, then Sort fields, then Range fields.',
    cleanReview: 'Code architecture looks clean! Index filters are active and resolving documents accurately.',
  };
});

/* ---- js/core/literal/tokens.js ---- */
/** Tokens of a query. */
JB.module('pg.mongoArchitect.parts.LiteralTokens', () => {
  class ParseError extends Error {
    constructor(message, pos) { super(message); this.name = 'ParseError'; this.pos = pos == null ? -1 : pos; }
  }

  const PUNCT = '{}[](),.:;';
  const REGEX_BEFORE = new Set(['(', ',', ':', '[', '{', null]);
  const ESCAPES = { n: '\n', t: '\t', r: '\r', b: '\b', f: '\f', v: '\v', 0: '\0' };

  /** Split source into tokens { type, value, start, end }. Never throws; bad input becomes 'unknown'. */
  function tokenize(src) {
    const out = [];
    const n = src.length;
    let i = 0;
    let lastSig = null;
    const push = (type, start, value, extra) => {
      const t = Object.assign({ type, value: value === undefined ? src.slice(start, i) : value, start, end: i }, extra);
      out.push(t);
      if (type !== 'ws' && type !== 'comment') lastSig = t;
    };
    while (i < n) {
      const c = src[i];
      const s = i;
      if (/\s/.test(c)) { while (i < n && /\s/.test(src[i])) i++; push('ws', s); continue; }
      if (c === '/' && src[i + 1] === '/') { while (i < n && src[i] !== '\n') i++; push('comment', s); continue; }
      if (c === '/' && src[i + 1] === '*') { const e = src.indexOf('*/', i + 2); i = e < 0 ? n : e + 2; push('comment', s); continue; }
      if (c === '"' || c === "'" || c === '`') {
        i++;
        let v = '';
        while (i < n && src[i] !== c) {
          if (src[i] === '\\' && i + 1 < n) { const e = src[i + 1]; v += ESCAPES[e] != null ? ESCAPES[e] : e; i += 2; } else v += src[i++];
        }
        const closed = i < n;
        if (closed) i++;
        push('string', s, v, { raw: src.slice(s, i), closed });
        continue;
      }
      if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1] || ''))) {
        const m = /^(?:0[xX][0-9a-fA-F]+|(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)/.exec(src.slice(i));
        i += m[0].length;
        push('number', s, Number(m[0]), { raw: m[0] });
        continue;
      }
      if (/[A-Za-z_$]/.test(c)) { while (i < n && /[\w$]/.test(src[i])) i++; push('ident', s); continue; }
      if (c === '/' && REGEX_BEFORE.has(lastSig && lastSig.type === 'punct' ? lastSig.value : lastSig ? '?' : null)) {
        i++;
        let inClass = false, body = '';
        while (i < n && src[i] !== '\n') {
          const ch = src[i];
          if (ch === '\\' && i + 1 < n) { body += ch + src[i + 1]; i += 2; continue; }
          if (ch === '[') inClass = true; else if (ch === ']') inClass = false;
          else if (ch === '/' && !inClass) break;
          body += ch; i++;
        }
        const closed = src[i] === '/';
        if (closed) i++;
        const fs = i;
        while (i < n && /[gimsuy]/.test(src[i])) i++;
        push('regex', s, body, { flags: src.slice(fs, i), closed });
        continue;
      }
      if (PUNCT.includes(c) || c === '-' || c === '+') { i++; push('punct', s, c); continue; }
      i++;
      push('unknown', s);
    }
    return out;
  }

  return { ParseError, tokenize };
});

/* ---- js/core/literal/reader.js ---- */
/** Reading tokens one by one. */
JB.module('pg.mongoArchitect.parts.LiteralReader', (JB) => {
  const { ParseError, tokenize } = JB.require('pg.mongoArchitect.parts.LiteralTokens');

  /** Cursor over the significant tokens (whitespace and comments dropped). */
  class Reader {
    constructor(src) { this.src = src; this.t = tokenize(src).filter((t) => t.type !== 'ws' && t.type !== 'comment'); this.i = 0; }
    peek(o) { return this.t[this.i + (o || 0)] || null; }
    next() { return this.t[this.i++] || null; }
    eof() { return this.i >= this.t.length; }
    is(type, value, o) { const t = this.peek(o); return !!t && t.type === type && (value === undefined || t.value === value); }
    end() { return this.src.length; }
    fail(msg, tok) { throw new ParseError(msg, tok ? tok.start : this.end()); }
    expect(type, value, what) {
      const t = this.next();
      if (!t || t.type !== type || (value !== undefined && t.value !== value)) this.fail('Expected ' + (what || '"' + value + '"') + (t ? ' but found "' + describe(t) + '"' : ' but the query ended'), t);
      return t;
    }
  }
  const describe = (t) => (t.type === 'string' ? t.raw : String(t.raw != null ? t.raw : t.value)).slice(0, 24);

  return { Reader, describe };
});

/* ---- js/core/literal/values.js ---- */
/** Values, calls, objects and arrays. */
JB.module('pg.mongoArchitect.parts.LiteralValues', (JB) => {
  const { describe } = JB.require('pg.mongoArchitect.parts.LiteralReader');

  /** A typed shell value that is a scalar for query purposes (dates, ids, regexes). */
  class Special {
    constructor(kind, value, extra) { this.kind = kind; this.value = value; if (extra) Object.assign(this, extra); }
    toJSON() {
      if (this.kind === 'regex') return { $regex: this.value, $options: this.flags || '' };
      return { ['$' + this.kind]: this.value };
    }
    toString() { return this.kind === 'regex' ? '/' + this.value + '/' + (this.flags || '') : this.kind + '(' + JSON.stringify(this.value) + ')'; }
  }

  const NUMERIC_FNS = new Set(['NumberInt', 'NumberLong', 'NumberDecimal', 'Int32', 'Long', 'Double', 'Decimal128']);
  const SPECIAL_FNS = { ISODate: 'date', Date: 'date', ObjectId: 'oid', UUID: 'uuid', Timestamp: 'timestamp', BinData: 'binary' };

  function parseValue(r) {
    const t = r.next();
    if (!t) r.fail('Unexpected end of query: a value is missing');
    if (t.type === 'punct') {
      if (t.value === '{') return parseObject(r, t);
      if (t.value === '[') return parseArray(r, t);
      if (t.value === '-' || t.value === '+') {
        const nt = r.expect('number', undefined, 'a number');
        return t.value === '-' ? -nt.value : nt.value;
      }
      r.fail('Unexpected "' + t.value + '"', t);
    }
    if (t.type === 'string') { if (!t.closed) r.fail('Unterminated string', t); return t.value; }
    if (t.type === 'number') return t.value;
    if (t.type === 'regex') { if (!t.closed) r.fail('Unterminated regular expression', t); return new Special('regex', t.value, { flags: t.flags }); }
    if (t.type === 'ident') {
      const word = t.value;
      if (word === 'true') return true;
      if (word === 'false') return false;
      if (word === 'null' || word === 'undefined') return null;
      if (word === 'Infinity') return Infinity;
      if (word === 'new') { const ctor = r.expect('ident', undefined, 'a constructor name after "new"'); return callValue(r, ctor); }
      if (r.is('punct', '(')) return callValue(r, t);
      r.fail('Unexpected identifier "' + word + '" (wrap text values in quotes)', t);
    }
    r.fail('Unexpected "' + describe(t) + '"', t);
  }

  function callValue(r, nameTok) {
    const name = nameTok.value;
    r.expect('punct', '(');
    const args = [];
    while (!r.is('punct', ')')) {
      args.push(parseValue(r));
      if (!r.is('punct', ',')) break;
      r.next();
    }
    r.expect('punct', ')', '")" to close ' + name + '(');
    if (NUMERIC_FNS.has(name)) return Number(args[0] || 0);
    if (SPECIAL_FNS[name]) return new Special(SPECIAL_FNS[name], args.length ? args[0] : 'now');
    if (name === 'RegExp') return new Special('regex', String(args[0] || ''), { flags: String(args[1] || '') });
    r.fail('Unknown helper ' + name + '()', nameTok);
  }

  function parseObject(r, open) {
    const obj = {};
    for (;;) {
      if (r.is('punct', '}')) { r.next(); return obj; }
      const k = r.next();
      if (!k) r.fail('Unclosed "{": add a "}"', open);
      if (k.type !== 'ident' && k.type !== 'string' && k.type !== 'number') r.fail('Expected a field name but found "' + describe(k) + '"', k);
      if (k.type === 'string' && !k.closed) r.fail('Unterminated string', k);
      r.expect('punct', ':', '":" after "' + k.value + '"');
      obj[String(k.value)] = parseValue(r);
      if (r.is('punct', ',')) { r.next(); continue; }
      if (r.is('punct', '}')) { r.next(); return obj; }
      const bad = r.peek();
      r.fail(bad ? 'Expected "," or "}" but found "' + describe(bad) + '"' : 'Unclosed "{": add a "}"', bad || open);
    }
  }

  function parseArray(r, open) {
    const arr = [];
    for (;;) {
      if (r.is('punct', ']')) { r.next(); return arr; }
      if (r.eof()) r.fail('Unclosed "[": add a "]"', open);
      arr.push(parseValue(r));
      if (r.is('punct', ',')) { r.next(); continue; }
      if (r.is('punct', ']')) { r.next(); return arr; }
      const bad = r.peek();
      r.fail(bad ? 'Expected "," or "]" but found "' + describe(bad) + '"' : 'Unclosed "[": add a "]"', bad || open);
    }
  }

  return { Special, parseValue };
});

/* ---- js/core/literal.js ---- */
/**
 * Tokenizer + parser for mongo-shell literals: relaxed JSON with unquoted keys,
 * single or double quotes, trailing commas, comments, /regex/flags and helper
 * calls such as ISODate("..."), ObjectId("...") and NumberLong(5).
 *
 * Pure and DOM-free. The same token stream drives the editor's syntax
 * highlighting (ui/query-editor.js), so what is coloured is what is parsed.
 */
JB.module('pg.mongoArchitect.literal', (JB) => {
  const { describe, Reader } = JB.require('pg.mongoArchitect.parts.LiteralReader');
  const { parseValue, Special } = JB.require('pg.mongoArchitect.parts.LiteralValues');
  const { ParseError, tokenize } = JB.require('pg.mongoArchitect.parts.LiteralTokens');

  /** Parse one complete literal, e.g. parse('{ a: 1, b: [2, "x"] }'). */
  function parse(src) {
    const r = new Reader(src);
    const v = parseValue(r);
    if (!r.eof()) r.fail('Unexpected "' + describe(r.peek()) + '" after the value', r.peek());
    return v;
  }

  /** 1-based line/column of a character offset (for friendly error messages). */
  function lineCol(src, pos) {
    const p = Math.max(0, Math.min(pos < 0 ? src.length : pos, src.length));
    const before = src.slice(0, p).split('\n');
    return { line: before.length, col: before[before.length - 1].length + 1 };
  }

  return { tokenize, parse, parseValue, Reader, ParseError, Special, lineCol };
});

/* ---- js/core/query-parser/predicates.js ---- */
/** Conditions, sort and projection. */
JB.module('pg.mongoArchitect.parts.QueryParserPredicates', (JB) => {
  const { Special } = JB.require('pg.mongoArchitect.literal');

  const RANGE_OPS = ['$gt', '$gte', '$lt', '$lte'];
  const OTHER_OPS = ['$elemMatch', '$all', '$size', '$type', '$mod', '$bitsAllSet', '$bitsAnySet', '$geoWithin', '$near', '$text'];

  const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v) && !(v instanceof Special);
  const isRegex = (v) => v instanceof Special && v.kind === 'regex';
  const fmtVal = (v) => (v instanceof Special ? v.toString() : JSON.stringify(v));

  /** Classify the condition on one field into a predicate. */
  function predicateFor(field, cond) {
    if (isRegex(cond)) return { field, op: 'regex', anchored: /^\^/.test(cond.value), display: cond.toString() };
    if (!isPlainObject(cond)) return { field, op: 'eq', display: fmtVal(cond) };
    const keys = Object.keys(cond);
    if (!keys.length || !keys.every((k) => k.startsWith('$'))) return { field, op: 'eq', display: fmtVal(cond) };
    if ('$eq' in cond) return { field, op: 'eq', display: fmtVal(cond.$eq) };
    if ('$in' in cond) {
      const values = Array.isArray(cond.$in) ? cond.$in : [cond.$in];
      return values.length === 1 ? { field, op: 'eq', display: fmtVal(values[0]) } : { field, op: 'in', values: values.length, display: '$in[' + values.length + ']' };
    }
    if (keys.some((k) => RANGE_OPS.includes(k))) {
      const parts = keys.filter((k) => RANGE_OPS.includes(k)).map((k) => k + ' ' + fmtVal(cond[k]));
      return { field, op: 'range', display: parts.join(', ') };
    }
    if ('$regex' in cond) { const src = cond.$regex instanceof Special ? cond.$regex.value : String(cond.$regex); return { field, op: 'regex', anchored: /^\^/.test(src), display: '/' + src + '/' }; }
    if ('$ne' in cond || '$nin' in cond || '$not' in cond) return { field, op: 'ne', display: keys.join(', ') };
    if ('$exists' in cond) return { field, op: 'exists', display: '$exists ' + fmtVal(cond.$exists) };
    return { field, op: 'other', display: keys.join(', ') };
  }

  /** Flatten a filter document into predicates ($and is flattened; $or/$expr/... are kept opaque). */
  function predicatesOf(filter, notes) {
    const out = [];
    if (!isPlainObject(filter)) return out;
    Object.keys(filter).forEach((k) => {
      const v = filter[k];
      if (k === '$and' && Array.isArray(v)) { v.forEach((sub) => predicatesOf(sub, notes).forEach((p) => out.push(p))); return; }
      if (k.startsWith('$')) {
        out.push({ field: null, op: 'other', operator: k, display: k });
        if (notes) notes.push(k + ' is simulated as a filter applied after the scan (real MongoDB can plan each $or branch with its own index).');
        return;
      }
      out.push(predicateFor(k, v));
    });
    // one predicate per field: the most index-friendly wins (eq > in > range > rest)
    const RANK = { eq: 0, in: 1, range: 2, regex: 3, exists: 4, ne: 5, other: 6 };
    const byField = new Map();
    const merged = [];
    out.forEach((p) => {
      if (p.field == null) { merged.push(p); return; }
      const cur = byField.get(p.field);
      if (!cur) { byField.set(p.field, p); merged.push(p); return; }
      if (RANK[p.op] < RANK[cur.op]) { merged[merged.indexOf(cur)] = p; byField.set(p.field, p); }
    });
    return merged;
  }

  function sortOf(spec, r, tok) {
    if (!isPlainObject(spec)) r.fail('sort() expects an object such as { createdAt: -1 }', tok);
    return Object.keys(spec).filter((f) => typeof spec[f] === 'number').map((field) => ({ field, dir: spec[field] < 0 ? -1 : 1 }));
  }

  function projectionOf(spec) {
    if (!isPlainObject(spec) || !Object.keys(spec).length) return null;
    const include = [], exclude = [];
    let excludeId = false;
    Object.keys(spec).forEach((k) => {
      const v = spec[k];
      const off = v === 0 || v === false;
      if (k === '_id') { excludeId = off; return; }
      (off ? exclude : include).push(k);
    });
    return { mode: include.length ? 'include' : 'exclude', include, exclude, excludeId };
  }

  function countArg(v, name, r, tok) {
    if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || Math.floor(v) !== v) r.fail(name + ' expects a non-negative whole number', tok);
    return v;
  }

  return { isPlainObject, predicateFor, predicatesOf, sortOf, projectionOf, countArg };
});

/* ---- js/core/query-parser/pipeline.js ---- */
/** Aggregation stages. */
JB.module('pg.mongoArchitect.parts.QueryParserPipeline', (JB) => {
  const { isPlainObject, predicatesOf, sortOf, countArg, projectionOf } = JB.require('pg.mongoArchitect.parts.QueryParserPredicates');

  function postStage(name, spec, r, tok, notes) {
    switch (name) {
      case '$lookup':
        if (!isPlainObject(spec) || !spec.from) r.fail('$lookup needs at least { from, localField, foreignField, as }', tok);
        if (spec.pipeline && !spec.foreignField) notes.push('$lookup with a sub-pipeline is simulated as an unindexed join.');
        return { type: 'LOOKUP', from: String(spec.from), localField: spec.localField != null ? String(spec.localField) : null, foreignField: spec.foreignField != null ? String(spec.foreignField) : null, as: spec.as != null ? String(spec.as) : 'joined' };
      case '$limit': return { type: 'LIMIT', n: countArg(spec, '$limit', r, tok) };
      case '$skip': return { type: 'SKIP', n: countArg(spec, '$skip', r, tok) };
      case '$sort': return { type: 'SORT', sort: sortOf(spec, r, tok) };
      case '$match': return { type: 'MATCH', predicates: predicatesOf(spec, notes) };
      case '$group': return { type: 'GROUP', by: isPlainObject(spec) ? spec._id : null };
      case '$count': return { type: 'GROUP', by: null, count: true };
      case '$unwind': return { type: 'UNWIND', path: typeof spec === 'string' ? spec : isPlainObject(spec) ? spec.path : null };
      case '$project': case '$addFields': case '$set': case '$unset': return { type: 'PROJECTION', fields: isPlainObject(spec) ? Object.keys(spec) : [] };
      default:
        notes.push(name + ' is shown as a generic pipeline stage.');
        return { type: name.replace(/^\$/, '').toUpperCase() };
    }
  }

  /** Fold an aggregation pipeline into the find-layer query + remaining stages. */
  function applyPipeline(q, stages, r, tok) {
    if (!Array.isArray(stages)) r.fail('aggregate() expects an array of stages: aggregate([ { $match: … } ])', tok);
    let prefix = true;
    stages.forEach((st) => {
      if (!isPlainObject(st) || Object.keys(st).length !== 1) r.fail('Each pipeline stage must be an object with exactly one $stage key', tok);
      const name = Object.keys(st)[0];
      const spec = st[name];
      if (!name.startsWith('$')) r.fail('Unknown pipeline stage "' + name + '" (stages start with $)', tok);
      if (prefix) {
        const clean = q.limit == null && !q.skip && !q.projection;
        if (name === '$match' && clean) { predicatesOf(spec, q.notes).forEach((p) => q.predicates.push(p)); return; }
        if (name === '$sort' && clean && !q.sort.length) { q.sort = sortOf(spec, r, tok); return; }
        if (name === '$skip' && q.limit == null) { q.skip += countArg(spec, '$skip', r, tok); return; }
        if (name === '$limit') { const n = countArg(spec, '$limit', r, tok); q.limit = q.limit == null ? n : Math.min(q.limit, n); return; }
        if (name === '$project' && !q.projection) { q.projection = projectionOf(spec); return; }
        prefix = false;
      }
      q.pipeline.push(postStage(name, spec, r, tok, q.notes));
    });
  }

  return { applyPipeline };
});

/* ---- js/core/query-parser/describe.js ---- */
/** A query in one line. */
JB.module('pg.mongoArchitect.parts.QueryParserDescribe', () => {
  /** One-line human summary of a parsed query. */
  function describe(q) {
    const parts = [q.method + ' on ' + q.collection];
    const f = q.predicates.filter((p) => p.field).map((p) => p.field);
    parts.push(f.length ? 'filter ' + f.join(', ') : 'no filter');
    if (q.sort.length) parts.push('sort ' + q.sort.map((s) => s.field + (s.dir < 0 ? ' ↓' : ' ↑')).join(', '));
    if (q.limit != null) parts.push('limit ' + q.limit);
    if (q.skip) parts.push('skip ' + q.skip);
    if (q.pipeline.length) parts.push(q.pipeline.length + ' pipeline stage' + (q.pipeline.length > 1 ? 's' : ''));
    return parts.join(' · ');
  }

  return { describe };
});

/* ---- js/core/query-parser.js ---- */
/**
 * Query parser: turns a mongo-shell snippet into a normalised query shape.
 *
 *   db.users.find({ age: { $gte: 25 } }, { name: 1 }).sort({ createdAt: -1 }).limit(10)
 *   db.orders.aggregate([{ $match: … }, { $sort: … }, { $limit: 50 }, { $lookup: … }])
 *
 * Output (pure data, no DOM):
 *   { collection, method, predicates: [{ field, op, … }], sort: [{ field, dir }],
 *     limit, skip, projection: { mode, include, exclude, excludeId } | null,
 *     hint, pipeline: [post-cursor stages], notes: [] }
 *
 * Leading $match / $sort / $skip / $limit / $project stages are pushed down into
 * the find layer, as MongoDB's aggregation optimiser does; later stages stay
 * in `pipeline` and run on the documents the find layer produces.
 */
JB.module('pg.mongoArchitect.queryParser', (JB) => {
  const { Reader, ParseError, parseValue } = JB.require('pg.mongoArchitect.literal');
  const { isPlainObject, predicatesOf, sortOf, countArg, projectionOf, predicateFor } = JB.require('pg.mongoArchitect.parts.QueryParserPredicates');
  const { applyPipeline } = JB.require('pg.mongoArchitect.parts.QueryParserPipeline');
  const { describe } = JB.require('pg.mongoArchitect.parts.QueryParserDescribe');

  const METHODS = ['find', 'findOne', 'aggregate', 'sort', 'limit', 'skip', 'hint', 'projection', 'project', 'explain', 'toArray', 'pretty'];

  /** Parse a full shell statement. Throws ParseError with a character position. */
  function parse(text) {
    const src = String(text == null ? '' : text);
    const r = new Reader(src);
    if (r.eof()) r.fail('The query is empty. Start with db.<collection>.find(…) or .aggregate([…])');
    const dbTok = r.peek();
    if (!dbTok || dbTok.type !== 'ident' || dbTok.value !== 'db') r.fail('Queries start with "db." (for example db.users.find({}))', dbTok);
    r.next();
    let collection;
    if (r.is('punct', '[')) { r.next(); collection = r.expect('string', undefined, 'a collection name in quotes').value; r.expect('punct', ']'); }
    else {
      r.expect('punct', '.', '"." after db');
      const c = r.expect('ident', undefined, 'a collection name');
      if (c.value === 'getCollection') { r.expect('punct', '('); collection = r.expect('string', undefined, 'a collection name in quotes').value; r.expect('punct', ')'); }
      else collection = c.value;
    }
    const q = { collection, method: null, predicates: [], sort: [], limit: null, skip: 0, projection: null, hint: null, pipeline: [], notes: [] };
    let calls = 0;
    while (r.is('punct', '.')) {
      r.next();
      const m = r.expect('ident', undefined, 'a method name');
      if (!METHODS.includes(m.value)) r.fail('Unsupported method .' + m.value + '(): use find, findOne, aggregate, sort, limit, skip, hint or projection', m);
      r.expect('punct', '(', '"(" after .' + m.value);
      const args = [];
      while (!r.is('punct', ')')) {
        if (r.eof()) r.fail('Missing ")" to close .' + m.value + '(', m);
        args.push(parseValue(r));
        if (!r.is('punct', ',')) break;
        r.next();
      }
      r.expect('punct', ')', '")" to close .' + m.value + '(');
      const name = m.value;
      if (calls === 0 && !['find', 'findOne', 'aggregate'].includes(name)) r.fail('Start with .find(…), .findOne(…) or .aggregate([…])', m);
      if (calls > 0 && ['find', 'findOne', 'aggregate'].includes(name)) r.fail('.' + name + '() can only be called once, first', m);
      calls++;
      if (name === 'find' || name === 'findOne') {
        q.method = name;
        if (args[0] != null && !isPlainObject(args[0])) r.fail(name + '() expects a filter object as its first argument', m);
        q.predicates = predicatesOf(args[0] || {}, q.notes);
        if (args[1] != null) q.projection = projectionOf(args[1]);
        if (name === 'findOne') q.limit = 1;
      } else if (name === 'aggregate') {
        q.method = 'aggregate';
        applyPipeline(q, args[0], r, m);
      } else if (name === 'sort') {
        if (q.method === 'aggregate') r.fail('.sort() is a cursor method for find(); use a $sort stage in aggregate', m);
        q.sort = sortOf(args[0], r, m);
      } else if (name === 'limit') {
        if (q.method === 'aggregate') r.fail('Use a $limit stage inside aggregate([…])', m);
        const n = countArg(args[0], '.limit()', r, m);
        q.limit = n === 0 ? null : n; // limit(0) means "no limit" in MongoDB
      } else if (name === 'skip') {
        q.skip = countArg(args[0], '.skip()', r, m);
      } else if (name === 'hint') {
        const h = args[0];
        q.hint = typeof h === 'string' ? { name: h } : isPlainObject(h) ? (h.$natural ? { natural: true } : { key: Object.keys(h).map((f) => [f, h[f] < 0 ? -1 : 1]) }) : null;
      } else if (name === 'projection' || name === 'project') {
        q.projection = projectionOf(args[0]);
      }
    }
    if (r.is('punct', ';')) r.next();
    if (!calls) r.fail('Call a method on the collection, e.g. db.' + collection + '.find({})');
    if (!r.eof()) r.fail('Unexpected "' + String(r.peek().raw || r.peek().value) + '" after the query', r.peek());
    return q;
  }

  return { parse, describe, predicatesOf, predicateFor, projectionOf, ParseError };
});

/* ---- js/core/cost/rates.js ---- */
/** Cost of each stage. */
JB.module('pg.mongoArchitect.parts.CostRates', () => {
  const RATES = {
    base: 0.15,          // ms: parse, plan cache lookup, cursor setup
    key: 0.00025,        // per index key examined (B-tree walk, mostly sequential)
    fetch: 0.0012,       // per document fetched through a record id (random access)
    scanDoc: 0.0009,     // per document read by a collection scan (sequential)
    sortCmp: 0.00004,    // per comparison in an in-memory sort (n log2 n)
    row: 0.0003,         // per document returned to the client (serialisation)
    probe: 0.006,        // per indexed $lookup probe (a small query of its own)
    group: 0.0004,       // per document folded into a $group accumulator
    pass: 0.00005,       // per document through a cheap streaming stage
  };
  const SORT_LIMIT_BYTES = 100 * 1024 * 1024; // blocking sort / $group memory cap (MongoDB 4.4+)
  const LARGE_COLLECTION = 10000;

  function nodeMs(n) {
    switch (n.stage) {
      case 'IXSCAN': return n.inner ? 0 : n.keysExamined * RATES.key;
      case 'COLLSCAN': return n.inner ? 0 : n.docsExamined * RATES.scanDoc;
      case 'FETCH': return n.docsExamined * RATES.fetch;
      case 'SORT': { const k = n.input; return k > 1 ? k * Math.log2(k) * RATES.sortCmp : 0; }
      case 'LOOKUP': return n.foreignIndexed ? n.input * RATES.probe : n.lookupDocs * RATES.scanDoc;
      case 'GROUP': return n.input * RATES.group;
      default: return n.input * RATES.pass;
    }
  }

  /** Estimated execution time (ms) of a flat node list (top-down), excluding nothing. */
  function estimateMs(nodes) {
    if (!nodes.length) return 0;
    return RATES.base + nodes.reduce((s, n) => s + nodeMs(n), 0) + nodes[0].nReturned * RATES.row;
  }

  return { RATES, SORT_LIMIT_BYTES, LARGE_COLLECTION, nodeMs, estimateMs };
});

/* ---- js/core/cost/format.js ---- */
/** Numbers as people read them. */
JB.module('pg.mongoArchitect.parts.CostFormat', () => {
  /** 1234 -> "1,234", 48200 -> "48.2k", 1200000 -> "1.2M". */
  function compact(n) {
    const v = Math.abs(n);
    const fmt = (x, s) => (Math.round(x * 10) / 10).toFixed(x < 10 && x % 1 ? 1 : x >= 100 ? 0 : 1).replace(/\.0$/, '') + s;
    if (v >= 1e9) return (n < 0 ? '-' : '') + fmt(v / 1e9, 'B');
    if (v >= 1e6) return (n < 0 ? '-' : '') + fmt(v / 1e6, 'M');
    if (v >= 1e4) return (n < 0 ? '-' : '') + fmt(v / 1e3, 'k');
    return Math.round(n).toLocaleString('en-US');
  }

  /** Milliseconds for display: "<0.1 ms", "0.4 ms", "37 ms", "1.12 s". */
  function ms(v) {
    if (v < 0.1) return '<0.1 ms';
    if (v < 10) return (Math.round(v * 10) / 10) + ' ms';
    if (v < 1000) return Math.round(v) + ' ms';
    return (Math.round(v / 10) / 100) + ' s';
  }

  return { compact, ms };
});

/* ---- js/core/cost.js ---- */
/**
 * Cost maths: turns a simulated plan into the numbers a reviewer cares about.
 *
 *   estimateMs(nodes)   deterministic latency estimate from per-unit rates
 *   metrics(plan, coll) golden-rule ratio, grade, sort memory, index used, …
 *   compact / ms        display formatting shared by the UI and the tests
 *
 * The rates are illustrative (in-cache, single node) and only meant to rank
 * plans and show orders of magnitude, never to predict a real server.
 */
JB.module('pg.mongoArchitect.cost', (JB) => {
  const { SORT_LIMIT_BYTES, LARGE_COLLECTION, RATES, nodeMs, estimateMs } = JB.require('pg.mongoArchitect.parts.CostRates');
  const { compact, ms } = JB.require('pg.mongoArchitect.parts.CostFormat');

  /** nReturned : max(keys, docs) as a 0..1 ratio (1 = no wasted work). */
  function goldenRatio(nReturned, keys, docs) {
    const examined = Math.max(keys, docs);
    if (examined === 0) return 1;
    return Math.min(1, nReturned / examined);
  }
  const tierOf = (ratio) => (ratio >= 0.5 ? 'good' : ratio >= 0.05 ? 'ok' : 'bad');

  const SPEED = { A: 'Ultra fast', B: 'Fast', C: 'Needs work', D: 'Slow scan', F: 'Slow scan' };

  /** Everything the "golden rule check" panel shows, derived from a plan. */
  function metrics(plan, coll) {
    const nodes = plan.nodes;
    const t = plan.totals;
    const ratio = goldenRatio(t.nReturned, t.keysExamined, t.docsExamined);
    const collscan = nodes.some((n) => n.stage === 'COLLSCAN' && !n.inner);
    const sortNode = nodes.find((n) => n.stage === 'SORT');
    const unindexedJoin = nodes.some((n) => n.stage === 'LOOKUP' && !n.foreignIndexed);
    const sortBytes = sortNode ? sortNode.sortBytes : 0;
    let grade;
    if ((collscan && coll.docs > LARGE_COLLECTION) || unindexedJoin || sortBytes > SORT_LIMIT_BYTES) grade = 'F';
    else if (collscan) grade = 'D';
    else if (sortNode || ratio < 0.05) grade = 'C';
    else if (ratio < 0.5) grade = 'B';
    else grade = 'A';
    const ix = nodes.find((n) => n.stage === 'IXSCAN' && !n.inner);
    return {
      stages: nodes.filter((n) => !n.inner).length,
      nReturned: t.nReturned,
      keysExamined: t.keysExamined,
      docsExamined: t.docsExamined,
      examined: Math.max(t.keysExamined, t.docsExamined),
      wasted: Math.max(0, Math.max(t.keysExamined, t.docsExamined) - t.nReturned),
      ratio,
      tier: tierOf(ratio),
      estMs: plan.estMs,
      collscan,
      unindexedJoin,
      indexUsed: ix ? ix.indexName : 'none',
      covered: nodes.some((n) => n.stage === 'PROJECTION_COVERED'),
      sort: sortNode ? { bytes: sortBytes, limit: SORT_LIMIT_BYTES, pct: sortBytes / SORT_LIMIT_BYTES, docs: sortNode.input, topK: sortNode.limitAmount || null } : null,
      grade,
      speed: SPEED[grade],
    };
  }

  return { RATES, SORT_LIMIT_BYTES, LARGE_COLLECTION, nodeMs, estimateMs, goldenRatio, tierOf, metrics, compact, ms, SPEED };
});

/* ---- js/core/planner/kit.js ---- */
/** Shared by the parts of planner.js. */
JB.module('pg.mongoArchitect.parts.PlannerKit', () => {
  /** Fallback selectivity when the sample statistics do not know a field. */
  const DEFAULT_SEL = { eq: 0.002, range: 0.25, regex: 0.1, anchoredRegex: 0.05, exists: 0.6, ne: 0.95, other: 0.5 };
  const keyDoc = (key) => '{ ' + key.map(([f, d]) => f + ': ' + d).join(', ') + ' }';

  return { DEFAULT_SEL, keyDoc };
});

/* ---- js/core/planner/estimates.js ---- */
/** How many documents a condition keeps. */
JB.module('pg.mongoArchitect.parts.PlannerEstimates', (JB) => {
  const { DEFAULT_SEL } = JB.require('pg.mongoArchitect.parts.PlannerKit');

  function selectivity(p, stats) {
    const known = p.field != null && stats.sel && typeof stats.sel[p.field] === 'number' ? stats.sel[p.field] : null;
    switch (p.op) {
      case 'eq': return known != null ? known : DEFAULT_SEL.eq;
      case 'in': return Math.min(1, (known != null ? known : DEFAULT_SEL.eq) * (p.values || 1));
      case 'range': return known != null ? known : DEFAULT_SEL.range;
      case 'regex': return known != null ? known : p.anchored ? DEFAULT_SEL.anchoredRegex : DEFAULT_SEL.regex;
      case 'ne': return known != null ? 1 - known : DEFAULT_SEL.ne;
      case 'exists': return DEFAULT_SEL.exists;
      default: return DEFAULT_SEL.other;
    }
  }
  const product = (preds, stats) => preds.reduce((s, p) => s * selectivity(p, stats), 1);

  /** Can this index return documents already in `sort` order? Equality-bound prefix fields are skipped. */
  function providesSort(key, sort, predBy) {
    if (!sort.length) return { ok: false };
    let i = 0, sign = 0;
    for (const s of sort) {
      while (i < key.length && key[i][0] !== s.field && predBy.get(key[i][0]) && predBy.get(key[i][0]).op === 'eq') i++;
      if (i >= key.length || key[i][0] !== s.field) return { ok: false };
      const sg = key[i][1] === s.dir ? 1 : -1;
      if (sign && sg !== sign) return { ok: false };
      sign = sg;
      i++;
    }
    return { ok: true, direction: sign > 0 ? 'forward' : 'backward' };
  }

  /** Fields the find layer needs, for the covered-query check. */
  function isCovered(key, q) {
    const proj = q.projection;
    if (!proj || proj.mode !== 'include') return false;
    const fields = new Set(key.map((k) => k[0]));
    if (!proj.excludeId && !fields.has('_id')) return false;
    if (q.predicates.some((p) => p.field == null)) return false;
    const need = proj.include.concat(q.predicates.map((p) => p.field), q.sort.map((s) => s.field));
    return need.every((f) => fields.has(f));
  }

  return { selectivity, product, providesSort, isCovered };
});

/* ---- js/core/planner/candidates.js ---- */
/** What an index can do for a query. */
JB.module('pg.mongoArchitect.parts.PlannerCandidates', (JB) => {
  const { product, providesSort, isCovered } = JB.require('pg.mongoArchitect.parts.PlannerEstimates');

  /** How an index would serve the query, or null when the planner would not consider it. */
  function analyzeIndex(ix, q, predBy, stats, force) {
    const fields = ix.key.map((k) => k[0]);
    const sortInfo = providesSort(ix.key, q.sort, predBy);
    if (!predBy.has(fields[0]) && !sortInfo.ok && !force) return null;
    const bounded = [];
    for (let i = 0; i < fields.length; i++) {
      const p = predBy.get(fields[i]);
      if (!p) break;
      if (p.op === 'eq' || p.op === 'in') { bounded.push(p); continue; }
      if (p.op === 'range' || (p.op === 'regex' && p.anchored)) bounded.push(p);
      break;
    }
    const inIndex = q.predicates.filter((p) => p.field != null && fields.includes(p.field));
    const residual = q.predicates.filter((p) => p.field == null || !fields.includes(p.field));
    return {
      type: 'IXSCAN', index: ix, sortInfo,
      keysSel: product(bounded, stats),
      keyFilteredSel: product(inIndex, stats),
      bounded: bounded.map((p) => p.field),
      keyFilter: inIndex.filter((p) => !bounded.includes(p)).map((p) => p.field),
      residual: residual.map((p) => p.field || p.operator),
      covered: isCovered(ix.key, q),
    };
  }

  return { analyzeIndex };
});

/* ---- js/core/planner/layers.js ---- */
/** The stages of a plan. */
JB.module('pg.mongoArchitect.parts.PlannerLayers', (JB) => {
  const { product } = JB.require('pg.mongoArchitect.parts.PlannerEstimates');
  const { keyDoc } = JB.require('pg.mongoArchitect.parts.PlannerKit');

  const UNWIND_FANOUT = 3;
  const POST_MATCH_SEL = 0.5;
  const sortDoc = (sort) => '{ ' + sort.map((s) => s.field + ': ' + s.dir).join(', ') + ' }';

  /* ------------------------------------------------------------ chain building */

  function findLayer(cand, q, stats) {
    const docs = stats.docs;
    const allSel = product(q.predicates, stats);
    const chain = [];
    const filterFields = q.predicates.map((p) => p.field || p.operator);
    let sortProvided = false;
    if (cand.type === 'COLLSCAN') {
      chain.push({ stage: 'COLLSCAN', kind: 'scan', fullIn: docs, fullOut: Math.round(docs * allSel), attrs: { direction: 'forward', filter: filterFields } });
    } else {
      const keys = Math.round(docs * cand.keysSel);
      const afterKeys = Math.round(docs * cand.keyFilteredSel);
      sortProvided = cand.sortInfo.ok;
      chain.push({ stage: 'IXSCAN', kind: 'scan', fullIn: keys, fullOut: afterKeys, attrs: {
        indexName: cand.index.name, keyPattern: keyDoc(cand.index.key), direction: sortProvided ? cand.sortInfo.direction : 'forward',
        bounds: cand.bounded, keyFilter: cand.keyFilter, providesSort: sortProvided,
      } });
      if (!cand.covered) chain.push({ stage: 'FETCH', kind: 'stream', fullIn: afterKeys, fullOut: Math.round(docs * allSel), attrs: { filter: cand.residual } });
    }
    const top = () => chain[chain.length - 1].fullOut;
    const limitAmount = q.limit != null ? q.limit + q.skip : null;
    if (q.sort.length && !sortProvided) {
      chain.push({ stage: 'SORT', kind: 'blocking', fullIn: top(), fullOut: limitAmount != null ? Math.min(top(), limitAmount) : top(), limitAmount, attrs: { sortPattern: sortDoc(q.sort), type: limitAmount != null ? 'top-k' : 'full' } });
    }
    if (q.skip) chain.push({ stage: 'SKIP', kind: 'skip', n: q.skip, fullIn: top(), fullOut: Math.max(0, top() - q.skip), attrs: { skipAmount: q.skip } });
    if (q.limit != null && !(q.sort.length && !sortProvided)) chain.push({ stage: 'LIMIT', kind: 'limit', n: q.limit, fullIn: top(), fullOut: Math.min(top(), q.limit), attrs: { limitAmount: q.limit } });
    if (q.projection) {
      const covered = cand.type === 'IXSCAN' && cand.covered;
      chain.push({ stage: covered ? 'PROJECTION_COVERED' : 'PROJECTION', kind: 'stream', fullIn: top(), fullOut: top(), attrs: { fields: q.projection.mode === 'include' ? q.projection.include : q.projection.exclude.map((f) => '-' + f), excludeId: q.projection.excludeId } });
    }
    return chain;
  }

  function pipelineLayer(chain, q, env) {
    q.pipeline.forEach((st) => {
      const inn = chain[chain.length - 1].fullOut;
      switch (st.type) {
        case 'LIMIT': chain.push({ stage: 'LIMIT', kind: 'limit', n: st.n, fullIn: inn, fullOut: Math.min(inn, st.n), attrs: { limitAmount: st.n, pipeline: true } }); break;
        case 'SKIP': chain.push({ stage: 'SKIP', kind: 'skip', n: st.n, fullIn: inn, fullOut: Math.max(0, inn - st.n), attrs: { skipAmount: st.n, pipeline: true } }); break;
        case 'SORT': chain.push({ stage: 'SORT', kind: 'blocking', fullIn: inn, fullOut: inn, limitAmount: null, attrs: { sortPattern: sortDoc(st.sort), type: 'full', pipeline: true } }); break;
        case 'GROUP': chain.push({ stage: 'GROUP', kind: 'group', count: !!st.count, fullIn: inn, fullOut: groupsFor(inn, st.count), attrs: { pipeline: true } }); break;
        case 'MATCH': chain.push({ stage: 'MATCH', kind: 'stream', fullIn: inn, fullOut: Math.round(inn * POST_MATCH_SEL), attrs: { filter: st.predicates.map((p) => p.field || p.operator), pipeline: true } }); break;
        case 'UNWIND': chain.push({ stage: 'UNWIND', kind: 'stream', fullIn: inn, fullOut: inn * UNWIND_FANOUT, attrs: { path: st.path, pipeline: true } }); break;
        case 'LOOKUP': {
          const foreign = env.collection(st.from);
          const fIdx = env.indexes(st.from);
          const ff = st.foreignField;
          const ix = ff == null ? null : ff === '_id' ? (fIdx.find((i) => i.key[0][0] === '_id') || { name: '_id_', key: [['_id', 1]] }) : fIdx.find((i) => i.key[0][0] === ff);
          chain.push({ stage: 'LOOKUP', kind: 'stream', fullIn: inn, fullOut: inn, attrs: {
            from: st.from, localField: st.localField, foreignField: ff, as: st.as, foreignIndexed: !!ix, foreignIndex: ix ? ix.name : null,
            foreignDocs: foreign.docs, pipeline: true,
          } });
          break;
        }
        default: chain.push({ stage: st.type, kind: 'stream', fullIn: inn, fullOut: inn, attrs: { pipeline: true } });
      }
    });
    return chain;
  }
  const groupsFor = (n, count) => (n <= 0 ? 0 : count ? 1 : Math.max(1, Math.min(n, Math.round(Math.sqrt(n)))));

  return { findLayer, pipelineLayer, groupsFor };
});

/* ---- js/core/planner/tree.js ---- */
/** Running the layers and adding them up. */
JB.module('pg.mongoArchitect.parts.PlannerTree', (JB) => {
  const cost = JB.require('pg.mongoArchitect.cost');
  const { groupsFor, findLayer, pipelineLayer } = JB.require('pg.mongoArchitect.parts.PlannerLayers');

  /** Top-down demand, then bottom-up actual counts. Mutates and returns the chain. */
  function execute(chain) {
    let demand = Infinity;
    for (let i = chain.length - 1; i >= 0; i--) {
      const s = chain[i];
      s.demandOut = demand;
      if (s.kind === 'limit') demand = Math.min(demand, s.n);
      else if (s.kind === 'skip') demand = demand + s.n;
      else if (s.kind === 'blocking' || s.kind === 'group') demand = Infinity;
      else demand = s.fullOut > 0 ? demand * (s.fullIn / s.fullOut) : Infinity;
      s.demandIn = demand;
    }
    chain.forEach((s, i) => {
      if (i === 0) s.input = Math.min(s.fullIn, Math.ceil(s.demandIn - 1e-9));
      else s.input = chain[i - 1].out;
      switch (s.kind) {
        case 'limit': s.out = Math.min(s.input, s.n); break;
        case 'skip': s.out = Math.max(0, s.input - s.n); break;
        case 'blocking': s.out = s.limitAmount != null ? Math.min(s.input, s.limitAmount) : s.input; break;
        case 'group': s.out = groupsFor(s.input, s.count); break;
        default: s.out = s.fullIn > 0 ? Math.min(s.fullOut, Math.round(s.input * (s.fullOut / s.fullIn))) : 0;
      }
    });
    return chain;
  }

  /** Chain (bottom-up) -> nested tree (top-down) + flat node list with stable ids. */
  function toTree(chain, collection, stats) {
    const seen = {};
    const idFor = (stage, coll) => { const k = stage + '@' + coll; seen[k] = (seen[k] || 0) + 1; return k + '#' + seen[k]; };
    const nodes = [];
    let child = null;
    chain.forEach((s) => {
      const n = Object.assign({ stage: s.stage, collection, input: s.input, nReturned: s.out, keysExamined: 0, docsExamined: 0, children: [] }, s.attrs);
      if (s.stage === 'IXSCAN') n.keysExamined = s.input;
      if (s.stage === 'COLLSCAN' || s.stage === 'FETCH') n.docsExamined = s.input;
      if (s.stage === 'SORT') { n.limitAmount = s.limitAmount; n.sortBytes = (s.limitAmount != null ? Math.min(s.input, s.limitAmount) : s.input) * stats.avgObjSize; }
      if (s.stage === 'LOOKUP') {
        n.lookupKeys = n.foreignIndexed ? s.input : 0;
        n.lookupDocs = n.foreignIndexed ? s.input : s.input * n.foreignDocs;
        const inner = n.foreignIndexed
          ? { stage: 'IXSCAN', collection: n.from, inner: true, indexName: n.foreignIndex, keyPattern: '{ ' + n.foreignField + ': 1 }', direction: 'forward', input: n.lookupKeys, keysExamined: n.lookupKeys, docsExamined: 0, nReturned: s.input, perProbe: 1, children: [] }
          : { stage: 'COLLSCAN', collection: n.from, inner: true, input: n.lookupDocs, keysExamined: 0, docsExamined: n.lookupDocs, nReturned: s.input, perProbe: n.foreignDocs, children: [] };
        n.children.push(inner);
      }
      if (child) n.children.unshift(child);
      child = n;
    });
    const root = child;
    const walk = (n, depth) => { n.id = idFor(n.stage, n.collection); n.depth = depth; nodes.push(n); n.children.forEach((c) => walk(c, depth + 1)); };
    if (root) walk(root, 0);
    return { root, nodes };
  }

  function totalsOf(nodes) {
    let keys = 0, docs = 0;
    nodes.forEach((n) => {
      if (n.inner) return;
      keys += n.keysExamined + (n.lookupKeys || 0);
      docs += n.docsExamined + (n.lookupDocs || 0);
    });
    return { nReturned: nodes.length ? nodes[0].nReturned : 0, keysExamined: keys, docsExamined: docs, stages: nodes.filter((n) => !n.inner).length };
  }

  function build(cand, q, env, stats) {
    const chain = execute(pipelineLayer(findLayer(cand, q, stats), q, env));
    const { root, nodes } = toTree(chain, q.collection, stats);
    const totals = totalsOf(nodes);
    return { cand, chain, root, nodes, totals, estMs: cost.estimateMs(nodes) };
  }

  return { build };
});

/* ---- js/core/planner/explain.js ---- */
/** The explain() document. */
JB.module('pg.mongoArchitect.parts.PlannerExplain', () => {
  /* ------------------------------------------------------------ explain() JSON */

  const STAGE_KEYS = ['indexName', 'keyPattern', 'direction', 'sortPattern', 'limitAmount', 'skipAmount', 'from', 'localField', 'foreignField', 'as'];

  function stageJSON(n, withStats) {
    const o = { stage: n.stage === 'LOOKUP' ? 'EQ_LOOKUP' : n.stage === 'MATCH' ? '$match' : n.stage };
    STAGE_KEYS.forEach((k) => { if (n[k] != null) o[k] = n[k]; });
    if (n.stage === 'SORT') o.type = n.limitAmount != null ? 'simple (top-k)' : 'simple';
    if (n.filter && n.filter.length) o.filter = n.filter.reduce((f, k) => ((f[k] = '…'), f), {});
    if (withStats) {
      o.nReturned = n.nReturned;
      if (n.stage === 'IXSCAN') o.keysExamined = n.keysExamined;
      if (n.stage === 'FETCH' || n.stage === 'COLLSCAN') o.docsExamined = n.docsExamined;
      if (n.stage === 'LOOKUP') { o.totalKeysExamined = n.lookupKeys; o.totalDocsExamined = n.lookupDocs; o.collectionScans = n.foreignIndexed ? 0 : n.input; o.indexesUsed = n.foreignIndexed ? [n.foreignIndex] : []; }
      if (n.stage === 'SORT') o.memUsage = n.sortBytes;
    }
    const kids = n.children.filter((c) => !c.inner);
    if (kids.length) o.inputStage = stageJSON(kids[0], withStats);
    return o;
  }

  /** A MongoDB-shaped explain("executionStats") document for the plan (flagged as simulated). */
  function toExplain(p) {
    return {
      simulated: true,
      queryPlanner: {
        namespace: 'db.' + p.collection,
        parsedQuery: p.query.predicates.map((x) => ({ [x.field || x.operator]: x.display })),
        winningPlan: stageJSON(p.root, false),
        rejectedPlans: p.candidates.filter((c) => !c.chosen).map((c) => ({ plan: c.stages.join(' <- '), estimatedMs: Math.round(c.estMs * 100) / 100 })),
      },
      executionStats: {
        nReturned: p.totals.nReturned,
        executionTimeMillisEstimate: Math.round(p.estMs),
        totalKeysExamined: p.totals.keysExamined,
        totalDocsExamined: p.totals.docsExamined,
        executionStages: stageJSON(p.root, true),
      },
    };
  }

  return { toExplain };
});

/* ---- js/core/planner.js ---- */
/**
 * Planner: a small, deterministic model of MongoDB's query planner.
 *
 *   plan(query, env) -> { root, nodes, totals, estMs, winner, candidates, notes }
 *
 * 1. Enumerate candidate access paths: COLLSCAN plus every enabled index whose
 *    leading field has a predicate or that can provide the requested sort.
 * 2. For each, build the stage chain bottom-up (IXSCAN/COLLSCAN, FETCH, SORT,
 *    SKIP, LIMIT, PROJECTION, then post-cursor pipeline stages) with "full"
 *    cardinalities from collection statistics.
 * 3. Propagate demand top-down: stages pull documents one at a time, so a LIMIT
 *    above non-blocking stages lets the scan stop early, while a blocking SORT
 *    or $group must read all of its input.
 * 4. Pick the cheapest candidate by estimated cost (cost.js). Real MongoDB races
 *    candidates in a short trial run instead; the cost model is the simplified,
 *    explainable stand-in.
 *
 * env = { collection(name) -> { docs, avgObjSize, sel }, indexes(name) -> [{ name, key: [[field, dir]] }] }
 */
JB.module('pg.mongoArchitect.planner', (JB) => {
  const { analyzeIndex } = JB.require('pg.mongoArchitect.parts.PlannerCandidates');
  const { build } = JB.require('pg.mongoArchitect.parts.PlannerTree');
  const { DEFAULT_SEL, keyDoc } = JB.require('pg.mongoArchitect.parts.PlannerKit');
  const { providesSort, isCovered, selectivity } = JB.require('pg.mongoArchitect.parts.PlannerEstimates');
  const { toExplain } = JB.require('pg.mongoArchitect.parts.PlannerExplain');

  const keyName = (key) => key.map(([f, d]) => f + '_' + d).join('_');
  const sameKey = (a, b) => a.length === b.length && a.every((k, i) => k[0] === b[i][0] && k[1] === b[i][1]);

  /** Plan a parsed query against the environment. Deterministic. */
  function plan(q, env) {
    const stats = env.collection(q.collection);
    const indexes = env.indexes(q.collection);
    const predBy = new Map(q.predicates.filter((p) => p.field != null).map((p) => [p.field, p]));
    const notes = [];
    let pool = indexes;
    let allowCollscan = true;
    if (q.hint) {
      if (q.hint.natural) pool = [];
      else {
        const hinted = indexes.find((ix) => (q.hint.name ? ix.name === q.hint.name : sameKey(ix.key, q.hint.key)));
        if (hinted) { pool = [hinted]; allowCollscan = false; } else notes.push('hint() names an index that does not exist (or is dropped), so it was ignored. A real server returns an error.');
      }
    }
    const cands = [];
    if (allowCollscan) cands.push({ type: 'COLLSCAN' });
    pool.forEach((ix) => {
      const a = analyzeIndex(ix, q, predBy, stats, !allowCollscan); // a hinted index is used even for a full index scan
      if (a) cands.push(a);
    });
    const built = cands.map((c) => build(c, q, env, stats));
    const rank = (b) => b.estMs + (b.cand.type === 'COLLSCAN' ? 1e-6 : 0);
    const best = built.reduce((a, b) => (rank(b) < rank(a) ? b : a), built[0]);
    return {
      query: q,
      collection: q.collection,
      stats,
      root: best.root,
      nodes: best.nodes,
      totals: best.totals,
      estMs: best.estMs,
      winner: best.cand.type === 'COLLSCAN' ? { type: 'COLLSCAN', indexName: null, key: null } : { type: 'IXSCAN', indexName: best.cand.index.name, key: best.cand.index.key },
      candidates: built.map((b) => ({ label: b.cand.type === 'COLLSCAN' ? 'COLLSCAN' : 'IXSCAN ' + b.cand.index.name, indexName: b.cand.type === 'COLLSCAN' ? null : b.cand.index.name, estMs: b.estMs, keysExamined: b.totals.keysExamined, docsExamined: b.totals.docsExamined, chosen: b === best, stages: b.nodes.filter((n) => !n.inner).map((n) => n.stage) })),
      notes: q.notes.concat(notes),
    };
  }

  return { plan, toExplain, selectivity, providesSort, isCovered, analyzeIndex, keyName, keyDoc, sameKey, DEFAULT_SEL };
});

/* ---- js/core/advisor/index-shapes.js ---- */
/** Which index a query wants. */
JB.module('pg.mongoArchitect.parts.AdvisorIndexShapes', (JB) => {
  const planner = JB.require('pg.mongoArchitect.planner');

  /** Split a query into ESR buckets. */
  function esrParts(q) {
    const equality = [], range = [];
    q.predicates.forEach((p) => {
      if (p.field == null || p.op === 'other') return;
      if (p.op === 'eq' || p.op === 'in') equality.push(p.field);
      else range.push(p.field);
    });
    const sort = q.sort.filter((s) => !equality.includes(s.field)).map((s) => [s.field, s.dir]);
    return { equality, sort, range: range.filter((f) => !sort.some((s) => s[0] === f)) };
  }

  function shapes(parts) {
    const E = parts.equality.map((f) => [f, 1]);
    const S = parts.sort;
    const R = parts.range.map((f) => [f, 1]);
    const out = [{ order: 'ESR', key: E.concat(S, R) }];
    if (S.length && R.length) out.push({ order: 'ERS', key: E.concat(R, S) });
    return out.filter((s) => s.key.length);
  }

  /** Environment with one extra index on `coll`. */
  function withIndex(env, coll, key) {
    return {
      collection: env.collection,
      indexes: (name) => (name === coll ? env.indexes(name).concat([{ name: planner.keyName(key), key }]) : env.indexes(name)),
    };
  }

  const command = (coll, key) => 'db.' + coll + '.createIndex(' + planner.keyDoc(key) + ')';

  function rationale(order, parts, alt) {
    if (order === 'ERS') {
      return 'ESR would remove the in-memory sort, but nothing stops that scan early (no small limit), so it walks almost the whole ' + alt.sortField +
        ' range. The range on ' + parts.range.join(', ') + ' is selective, so Range-before-Sort examines far fewer keys and the remaining sort is small.';
    }
    const bits = [];
    if (parts.equality.length) bits.push('equality fields (' + parts.equality.join(', ') + ') first narrow the scan to one key range');
    if (parts.sort.length) bits.push('the sort field (' + parts.sort.map((s) => s[0]).join(', ') + ') next returns documents already ordered, so there is no in-memory SORT');
    if (parts.range.length) bits.push('range fields (' + parts.range.join(', ') + ') last still filter on index keys');
    const s = bits.join('; ');
    return s.charAt(0).toUpperCase() + s.slice(1) + '.';
  }

  return { esrParts, shapes, withIndex, command, rationale };
});

/* ---- js/core/advisor/review.js ---- */
/** A plain review of a plan. */
JB.module('pg.mongoArchitect.parts.AdvisorReview', (JB) => {
  const cost = JB.require('pg.mongoArchitect.cost');
  const { compact } = cost;
  const { formatBytes } = JB.require('math');

  /** Ordered review findings (most severe first). */
  function review(plan, m) {
    const f = [];
    const coll = plan.collection;
    const stats = plan.stats;
    if (m.collscan) {
      f.push({ level: stats.docs > cost.LARGE_COLLECTION ? 'danger' : 'warning', title: 'Collection scan on ' + coll,
        text: 'Reads all ' + compact(stats.docs) + ' documents to return ' + compact(m.nReturned) + '. Work grows linearly with the collection, so this slows down every day the data grows. Add an index that matches the filter.' });
    }
    plan.nodes.filter((n) => n.stage === 'LOOKUP' && !n.foreignIndexed).forEach((n) => {
      f.push({ level: 'danger', title: 'Unindexed $lookup into ' + n.from,
        text: 'Each of the ' + compact(n.input) + ' joined documents scans ' + compact(n.foreignDocs) + ' ' + n.from + ' documents (' + compact(n.lookupDocs) + ' reads in total). Index ' + n.from + '.' + (n.foreignField || 'the join field') + '.' });
    });
    if (m.sort) {
      const over = m.sort.bytes > m.sort.limit;
      f.push({ level: over ? 'danger' : 'warning', title: 'Blocking in-memory sort' + (m.sort.topK ? ' (top-' + m.sort.topK + ')' : ''),
        text: 'Sorts ' + compact(m.sort.docs) + ' documents in RAM, about ' + formatBytes(m.sort.bytes) + ' of the 100 MB limit' + (over ? '. It must spill to disk (or fail without allowDiskUse on older versions).' : '. Results cannot stream until the sort finishes.') + ' An index that matches the sort removes this stage.' });
    }
    if (!m.collscan && m.ratio < 0.05 && m.examined > 100) {
      f.push({ level: 'warning', title: 'Examines ' + compact(Math.round(m.examined / Math.max(1, m.nReturned))) + '× more than it returns',
        text: compact(m.examined) + ' keys/documents read for ' + compact(m.nReturned) + ' results. The index is used, but its field order does not match the query shape.' });
    }
    if (plan.query.skip > 1000) f.push({ level: 'warning', title: 'Deep skip()', text: 'skip(' + compact(plan.query.skip) + ') still reads every skipped document. Prefer range-based pagination.' });
    if (plan.query.predicates.some((p) => p.op === 'regex' && !p.anchored)) f.push({ level: 'info', title: 'Unanchored regex', text: 'A regex without ^ cannot use tight index bounds; it checks every key in range.' });
    if (plan.query.limit == null && m.nReturned > cost.LARGE_COLLECTION && plan.query.method !== 'aggregate') f.push({ level: 'info', title: 'Large unbounded result', text: 'Returns ' + compact(m.nReturned) + ' documents in one go. Paginate with limit() so clients get the first page fast.' });
    if (m.covered) f.push({ level: 'success', title: 'Covered query', text: 'Answered entirely from index keys: zero documents fetched.' });
    plan.notes.forEach((n) => f.push({ level: 'info', title: 'Simulation note', text: n }));
    if (!f.some((x) => x.level === 'danger' || x.level === 'warning')) {
      f.unshift({ level: 'success', title: 'Looks clean', text: 'Code architecture looks clean! Index filters are active and resolving documents accurately.' });
    }
    const order = { danger: 0, warning: 1, success: 2, info: 3 };
    return f.sort((a, b) => order[a.level] - order[b.level]);
  }

  return { review };
});

/* ---- js/core/advisor.js ---- */
/**
 * Advisor: index recommendations and the "senior dev review" findings.
 *
 *   advise(query, plan, env)  -> [{ collection, key, name, command, parts, order, rationale, before, after, satisfied }]
 *   review(plan, metrics)     -> [{ level: 'danger'|'warning'|'info'|'success', title, text }]
 *
 * Recommendations follow MongoDB's ESR guideline (Equality, Sort, Range) and
 * are then *checked* with the planner: the ESR shape and the alternative
 * Equality-Range-Sort shape are both planned, and the cheaper one is offered,
 * with a rationale explaining why. Pure: no DOM, deterministic.
 */
JB.module('pg.mongoArchitect.advisor', (JB) => {
  const planner = JB.require('pg.mongoArchitect.planner');
  const cost = JB.require('pg.mongoArchitect.cost');
  const { compact } = cost;
  const { esrParts, shapes, withIndex, command, rationale } = JB.require('pg.mongoArchitect.parts.AdvisorIndexShapes');
  const { review } = JB.require('pg.mongoArchitect.parts.AdvisorReview');

  function advise(q, plan, env) {
    const out = [];
    const parts = esrParts(q);
    const current = plan;
    const options = shapes(parts).map((s) => {
      const p = planner.plan(q, withIndex(env, q.collection, s.key));
      return Object.assign(s, { plan: p });
    });
    if (options.length) {
      const best = options.reduce((a, b) => (b.plan.estMs < a.plan.estMs * 0.9 ? b : a), options[0]);
      const existing = env.indexes(q.collection).find((ix) => planner.sameKey(ix.key, best.key)) ||
        env.indexes(q.collection).find((ix) => ix.key.length >= best.key.length && planner.sameKey(ix.key.slice(0, best.key.length), best.key));
      const satisfied = !!existing || best.plan.estMs >= current.estMs * 0.9;
      const esr = options.find((o) => o.order === 'ESR');
      out.push({
        collection: q.collection, key: best.key, name: planner.keyName(best.key), command: command(q.collection, best.key),
        parts, order: best.order,
        rationale: rationale(best.order, parts, { sortField: parts.sort.map((s) => s[0]).join(', '), esr }),
        before: { estMs: current.estMs, keys: current.totals.keysExamined, docs: current.totals.docsExamined, stages: current.nodes.filter((n) => !n.inner).map((n) => n.stage) },
        after: { estMs: best.plan.estMs, keys: best.plan.totals.keysExamined, docs: best.plan.totals.docsExamined, stages: best.plan.nodes.filter((n) => !n.inner).map((n) => n.stage) },
        satisfied, existing: existing ? existing.name : null, kind: 'query',
      });
    }
    plan.nodes.filter((n) => n.stage === 'LOOKUP' && !n.foreignIndexed && n.foreignField).forEach((n) => {
      const key = [[n.foreignField, 1]];
      out.push({
        collection: n.from, key, name: planner.keyName(key), command: command(n.from, key), parts: { equality: [n.foreignField], sort: [], range: [] }, order: 'ESR',
        rationale: '$lookup runs one equality query on ' + n.from + '.' + n.foreignField + ' per input document. Without an index each one is a full collection scan (' + compact(n.foreignDocs) + ' documents).',
        before: { estMs: plan.estMs, docs: plan.totals.docsExamined }, after: null, satisfied: false, existing: null, kind: 'lookup',
      });
    });
    return out;
  }

  return { advise, review, esrParts, command };
});

/* ---- js/core/architect/indexes.js ---- */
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

/* ---- js/core/architect.js ---- */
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

/* ---- js/ui/tween.js ---- */
/**
 * tween(el, to, format): smoothly counts an element's number from its last
 * value to `to` on the shared ticker, then "pops" it (JB.dom.replay).
 * Instant under prefers-reduced-motion. Log-space interpolation keeps jumps
 * such as 1 -> 1,200,000 readable instead of racing through the big digits.
 */
JB.module('pg.mongoArchitect.tween', (JB) => {
  const { ease } = JB.require('math');
  const KEY = '__maTween';

  function tween(el, to, format, opts) {
    if (!el) return;
    const o = Object.assign({ duration: 700, pop: true }, opts);
    const st = el[KEY] || (el[KEY] = { value: null, stop: null });
    const from = st.value;
    st.value = to;
    if (st.stop) { st.stop(); st.stop = null; }
    const done = () => { el.textContent = format(to); if (o.pop && from !== to && from != null) JB.dom.replay(el, 'ma-pop'); };
    if (from == null || from === to || JB.dom.prefersReducedMotion()) { done(); return; }
    const a = Math.log10(Math.max(0, from) + 1), b = Math.log10(Math.max(0, to) + 1);
    const t0 = performance.now();
    st.stop = JB.core.ticker.add(() => {
      const t = Math.min(1, (performance.now() - t0) / o.duration);
      const v = Math.pow(10, a + (b - a) * ease.outCubic(t)) - 1;
      el.textContent = format(t >= 1 ? to : v);
      if (t >= 1) { st.stop(); st.stop = null; done(); }
    });
  }
  return tween;
});

/* ---- js/ui/charts/donut.js ---- */
/** Documents returned against documents read. */
JB.module('pg.mongoArchitect.parts.ChartsDonut', (JB) => {
  const Component = JB.require('core.Component');
  const { compact } = JB.require('pg.mongoArchitect.cost');
  const tween = JB.require('pg.mongoArchitect.tween');

  class EfficiencyDonut extends Component {
    static defaults = { size: 112, thickness: 13 };
    init() {
      const d3 = globalThis.d3;
      if (!d3) return;
      const s = this.opts.size;
      this.svg = d3.select(this.el).append('svg').attr('viewBox', '0 0 ' + s + ' ' + s).attr('class', 'ma-donut').attr('role', 'img');
      this.g = this.svg.append('g').attr('transform', 'translate(' + s / 2 + ',' + s / 2 + ')');
      this.arc = d3.arc().innerRadius(s / 2 - this.opts.thickness).outerRadius(s / 2).cornerRadius(4).padAngle(0.03);
      this.g.append('path').attr('class', 'ma-donut-track').attr('d', this.arc({ startAngle: 0, endAngle: Math.PI * 2 }));
      this.fg = this.g.append('path').attr('class', 'ma-donut-arc');
      this.pct = this.el.querySelector('.ma-donut-pct');
      this.cur = 0;
    }
    render(m) {
      if (!this.svg) return;
      const d3 = globalThis.d3;
      const target = Math.max(0.012, m.ratio) * Math.PI * 2;
      const from = this.cur;
      this.cur = target;
      this.fg.attr('data-tier', m.tier);
      this.svg.attr('aria-label', 'Search efficiency ' + Math.round(m.ratio * 100) + '%: ' + compact(m.nReturned) + ' returned of ' + compact(m.examined) + ' examined');
      const reduce = JB.dom.prefersReducedMotion();
      this.fg.interrupt().transition().duration(reduce ? 0 : 750).ease(d3.easeCubicOut)
        .attrTween('d', () => { const i = d3.interpolate(from, target); return (t) => this.arc({ startAngle: 0, endAngle: i(t) }); });
      const pct = m.ratio * 100;
      tween(this.pct, pct, (v) => (v >= 10 || v === 0 ? Math.round(v) : v < 0.1 ? '<0.1' : v.toFixed(1)) + '%');
      this.el.dataset.tier = m.tier;
    }
    retheme() { if (this.fg) this.fg.attr('data-tier', this.el.dataset.tier); }
  }

  return { EfficiencyDonut };
});

/* ---- js/ui/charts/bars.js ---- */
/** Volume at each stage. */
JB.module('pg.mongoArchitect.parts.ChartsBars', (JB) => {
  const Component = JB.require('core.Component');
  const { compact } = JB.require('pg.mongoArchitect.cost');

  class VolumeBars extends Component {
    static defaults = { width: 150, height: 112, pad: { t: 16, r: 6, b: 18, l: 30 } };
    init() {
      const d3 = globalThis.d3;
      if (!d3) return;
      const { width: W, height: H } = this.opts;
      this.svg = d3.select(this.el).append('svg').attr('viewBox', '0 0 ' + W + ' ' + H).attr('class', 'ma-bars').attr('role', 'img');
      this.gGrid = this.svg.append('g').attr('class', 'ma-bars-grid');
      this.gBars = this.svg.append('g');
      this.last = null;
    }
    render(m) {
      if (!this.svg) return;
      this.last = m;
      const d3 = globalThis.d3;
      const { width: W, height: H, pad } = this.opts;
      const data = [{ k: 'scanned', label: 'Examined', v: m.examined }, { k: 'returned', label: 'Returned', v: m.nReturned }];
      const top = Math.pow(10, Math.max(1, Math.ceil(Math.log10(Math.max(10, m.examined, m.nReturned) + 1))));
      const y = d3.scaleLog().domain([1, top]).range([H - pad.b, pad.t]).clamp(true);
      const x = d3.scaleBand().domain(data.map((d) => d.k)).range([pad.l, W - pad.r]).padding(0.3);
      const yv = (v) => y(Math.max(1, v));
      const ticks = d3.range(0, Math.log10(top) + 1, Math.log10(top) > 4 ? 2 : 1).map((p) => Math.pow(10, p));
      const reduce = JB.dom.prefersReducedMotion();
      const T = reduce ? 0 : 700;
      const gt = this.gGrid.selectAll('g').data(ticks, (d) => d);
      gt.exit().remove();
      const ge = gt.enter().append('g');
      ge.append('line').attr('x1', pad.l).attr('x2', W - pad.r);
      ge.append('text').attr('x', pad.l - 4).attr('text-anchor', 'end').attr('dy', '0.32em');
      ge.merge(gt).attr('transform', (d) => 'translate(0,' + y(d) + ')').select('text').text((d) => compact(d));
      const bars = this.gBars.selectAll('g.ma-bar').data(data, (d) => d.k);
      const be = bars.enter().append('g').attr('class', (d) => 'ma-bar ' + d.k);
      be.append('path');
      be.append('text').attr('class', 'ma-bar-val').attr('text-anchor', 'middle');
      be.append('text').attr('class', 'ma-bar-lab').attr('text-anchor', 'middle').attr('y', H - 4);
      be.append('title');
      const all = be.merge(bars);
      const bw = x.bandwidth();
      const shape = (d, yy) => { const x0 = x(d.k), h = H - pad.b - yy, r = Math.min(4, h); return 'M' + x0 + ',' + (H - pad.b) + 'V' + (yy + r) + 'Q' + x0 + ',' + yy + ' ' + (x0 + r) + ',' + yy + 'H' + (x0 + bw - r) + 'Q' + (x0 + bw) + ',' + yy + ' ' + (x0 + bw) + ',' + (yy + r) + 'V' + (H - pad.b) + 'Z'; };
      all.select('path').interrupt().transition().duration(T).ease(d3.easeCubicOut).attrTween('d', function (d) {
        const prev = this.__y != null ? this.__y : H - pad.b;
        const to = yv(d.v);
        this.__y = to;
        const i = d3.interpolate(prev, to);
        return (t) => shape(d, i(t));
      });
      all.select('.ma-bar-val').text((d) => compact(d.v)).transition().duration(T).ease(d3.easeCubicOut).attr('x', (d) => x(d.k) + bw / 2).attr('y', (d) => yv(d.v) - 4);
      all.select('.ma-bar-lab').attr('x', (d) => x(d.k) + bw / 2).text((d) => d.label);
      all.select('title').text((d) => d.label + ': ' + JB.math.formatNumber(d.v));
      this.svg.attr('aria-label', 'Examined ' + compact(m.examined) + ' versus returned ' + compact(m.nReturned) + ' (log scale)');
    }
    retheme() { if (this.last) this.render(this.last); }
  }

  return { VolumeBars };
});

/* ---- js/ui/charts.js ---- */
/**
 * Small D3/SVG charts for the golden-rule panel (they replace Chart.js):
 *   EfficiencyDonut  useful reads vs wasted work, centre % tween
 *   VolumeBars       examined vs returned on a log scale, direct labels
 * Fills are CSS classes bound to token-derived custom properties, so a theme
 * switch recolours them; retheme() re-renders to refresh computed geometry/text.
 */
JB.module('pg.mongoArchitect.charts', (JB) => {
  const { EfficiencyDonut } = JB.require('pg.mongoArchitect.parts.ChartsDonut');
  const { VolumeBars } = JB.require('pg.mongoArchitect.parts.ChartsBars');

  return { EfficiencyDonut, VolumeBars };
});

/* ---- js/ui/preset-bar.js ---- */
/**
 * PresetBar: one chip per example query. Emits 'pick' (preset id).
 * Shows which example is active, and a "Custom" marker once the text is edited.
 */
JB.module('pg.mongoArchitect.PresetBar', (JB) => {
  const Component = JB.require('core.Component');
  const { esc } = JB.require('dom');

  class PresetBar extends Component {
    static defaults = { presets: [] };

    init() {
      this.el.innerHTML = this.opts.presets.map((p, i) =>
        '<button type="button" class="jb-chip ma-preset" data-preset="' + esc(p.id) + '" data-tone="' + esc(p.tone) + '" aria-pressed="false" data-tip="' + esc(p.blurb) + ' (' + (i + 1) + ')">' +
        '<span class="ma-dot" aria-hidden="true"></span>' + esc(p.label) + '</button>').join('') +
        '<span class="jb-badge ma-custom" hidden><i class="fa-solid fa-pen" aria-hidden="true"></i> Custom query</span>';
      this.custom = this.el.querySelector('.ma-custom');
      this.listen(this.el, 'click', '[data-preset]', (e, b) => this.emit('pick', b.dataset.preset));
    }

    setActive(id, custom) {
      this.el.querySelectorAll('[data-preset]').forEach((b) => {
        const on = b.dataset.preset === id && !custom;
        b.classList.toggle('active', on);
        b.setAttribute('aria-pressed', String(on));
      });
      this.custom.hidden = !custom;
    }
  }
  return PresetBar;
});

/* ---- js/ui/query-editor/highlight.js ---- */
/** Colouring a query. */
JB.module('pg.mongoArchitect.parts.QueryEditorHighlight', (JB) => {
  const { esc } = JB.require('dom');
  const { tokenize } = JB.require('pg.mongoArchitect.literal');

  const KEYWORDS = new Set(['db', 'true', 'false', 'null', 'undefined', 'new']);

  /** Tokens -> highlighted HTML; `errPos` wraps the offending token in <mark>. */
  function highlight(src, errPos) {
    const toks = tokenize(src);
    const sig = toks.map((t, i) => i).filter((i) => toks[i].type !== 'ws' && toks[i].type !== 'comment');
    const nextSig = (i) => { const k = sig.indexOf(i); return k >= 0 && k + 1 < sig.length ? toks[sig[k + 1]] : null; };
    const prevSig = (i) => { const k = sig.indexOf(i); return k > 0 ? toks[sig[k - 1]] : null; };
    let marked = errPos == null || errPos < 0;
    let html = toks.map((t, i) => {
      const text = src.slice(t.start, t.end);
      let cls = '';
      const nx = nextSig(i), pv = prevSig(i);
      if (t.type === 'comment') cls = 'cmt';
      else if (t.type === 'string') cls = nx && nx.value === ':' ? 'key' : /^\$/.test(t.value) ? 'op' : 'str';
      else if (t.type === 'number') cls = 'num';
      else if (t.type === 'regex') cls = 're';
      else if (t.type === 'ident') {
        if (/^\$/.test(t.value)) cls = 'op';
        else if (nx && nx.value === ':') cls = 'key';
        else if (KEYWORDS.has(t.value)) cls = 'kw';
        else if (pv && pv.value === '.' && nx && nx.value === '(') cls = 'fn';
        else if (nx && nx.value === '(') cls = 'call';
        else if (pv && pv.value === '.') cls = 'coll';
      } else if (t.type === 'punct') cls = 'pun';
      else if (t.type === 'unknown') cls = 'bad';
      let out = cls ? '<span class="tk-' + cls + '">' + esc(text) + '</span>' : esc(text);
      if (!marked && t.type !== 'ws' && errPos >= t.start && errPos < t.end) { out = '<mark class="ma-err">' + out + '</mark>'; marked = true; }
      return out;
    }).join('');
    if (!marked) html += '<mark class="ma-err ma-err-eof"> </mark>';
    return html + '\n';
  }

  return { highlight };
});

/* ---- js/ui/query-editor.js ---- */
/**
 * QueryEditor: a textarea layered over a syntax-highlighted <pre>, with a line
 * gutter, read-only / edit modes and inline parse-error marking.
 * Highlighting reuses the core tokenizer, so colours always match the parser.
 *
 * Emits 'input' (text) while editing and 'submit' on mod+Enter.
 */
JB.module('pg.mongoArchitect.QueryEditor', (JB) => {
  const Component = JB.require('core.Component');
  const { qs } = JB.require('dom');
  const { lineCol } = JB.require('pg.mongoArchitect.literal');
  const { highlight } = JB.require('pg.mongoArchitect.parts.QueryEditorHighlight');

  class QueryEditor extends Component {
    init() {
      this.ta = qs('textarea', this.el);
      this.code = qs('.ma-hl code', this.el);
      this.pre = qs('.ma-hl', this.el);
      this.gutter = qs('.ma-gutter', this.el);
      this.errPos = null;
      this.listen(this.ta, 'input', () => { this.errPos = null; this.paint(); this.emit('input', this.ta.value); });
      this.listen(this.ta, 'scroll', () => this.sync());
      this.listen(this.ta, 'keydown', (e) => {
        if (this.ta.readOnly) return;
        if (e.key === 'Tab' && !e.shiftKey && !e.metaKey && !e.ctrlKey) {
          e.preventDefault();
          const { selectionStart: s, selectionEnd: en, value: v } = this.ta;
          this.ta.value = v.slice(0, s) + '  ' + v.slice(en);
          this.ta.selectionStart = this.ta.selectionEnd = s + 2;
          this.ta.dispatchEvent(new Event('input'));
        }
      });
    }

    get value() { return this.ta.value; }
    get editable() { return !this.ta.readOnly; }

    setText(text) { this.ta.value = text; this.errPos = null; this.paint(); this.ta.scrollTop = 0; this.sync(); }

    setEditable(on) {
      this.ta.readOnly = !on;
      this.el.classList.toggle('is-editing', on);
      this.ta.setAttribute('aria-readonly', String(!on));
      if (on) { this.ta.focus(); const end = this.ta.value.length; this.ta.setSelectionRange(end, end); }
    }

    paint() {
      this.code.innerHTML = highlight(this.ta.value, this.errPos);
      const lines = this.ta.value.split('\n').length;
      const errLine = this.errPos != null ? lineCol(this.ta.value, this.errPos).line : -1;
      let g = '';
      for (let i = 1; i <= lines; i++) g += '<span' + (i === errLine ? ' class="is-err"' : '') + '>' + i + '</span>';
      this.gutter.innerHTML = g;
      this.sync();
    }

    sync() {
      this.pre.scrollTop = this.ta.scrollTop;
      this.pre.scrollLeft = this.ta.scrollLeft;
      this.gutter.scrollTop = this.ta.scrollTop;
    }

    showError(err) {
      this.errPos = err && err.pos >= 0 ? err.pos : this.ta.value.length;
      this.paint();
      JB.dom.replay(this.el, 'jb-anim-shake');
    }

    clearError() { if (this.errPos != null) { this.errPos = null; this.paint(); } }

    /** Flash the whole editor (used when Analyze runs). */
    flash() { JB.dom.replay(this.el, 'ma-scan'); }
  }
  QueryEditor.highlight = highlight;
  return QueryEditor;
});

/* ---- js/ui/plan-tree/text.js ---- */
/** Words on a stage. */
JB.module('pg.mongoArchitect.parts.PlanTreeText', (JB) => {
  const Component = JB.require('core.Component');
  const { compact } = JB.require('pg.mongoArchitect.cost');

  class PlanTreeText extends Component {
    riskOf(n, info) {
      if (n.stage === 'COLLSCAN') return n.docsExamined > 10000 || n.inner ? 'danger' : 'warning';
      if (n.stage === 'LOOKUP') return n.foreignIndexed ? 'neutral' : 'danger';
      if (n.stage === 'SORT') return 'warning';
      return info.risk === 'danger' || info.risk === 'warning' ? 'neutral' : info.risk;
    }

    metaOf(n) {
      if (n.inner) return n.stage === 'IXSCAN' ? n.collection + '.' + (n.indexName || '') : 'scans ' + n.collection;
      switch (n.stage) {
        case 'IXSCAN': return n.indexName + (n.direction === 'backward' ? ' ↓' : '');
        case 'COLLSCAN': return 'reads ' + compact(n.docsExamined) + ' docs';
        case 'FETCH': return compact(n.docsExamined) + ' docs fetched';
        case 'SORT': return n.limitAmount != null ? 'top-' + n.limitAmount + ' of ' + compact(n.input) : 'sorts ' + compact(n.input) + ' in RAM';
        case 'LIMIT': return 'cap ' + compact(n.limitAmount);
        case 'SKIP': return 'skip ' + compact(n.skipAmount);
        case 'LOOKUP': return 'from ' + n.from + (n.foreignIndexed ? ' (indexed)' : ' (no index!)');
        case 'PROJECTION_COVERED': return 'covered · 0 docs read';
        case 'PROJECTION': return (n.fields || []).length + ' field' + ((n.fields || []).length === 1 ? '' : 's');
        default: return 'in ' + compact(n.input);
      }
    }

    examinedText(n, sep) {
      const parts = [];
      if (n.keysExamined) parts.push(compact(n.keysExamined) + ' keys examined');
      if (n.docsExamined) parts.push(compact(n.docsExamined) + ' docs examined');
      return parts.length ? sep + parts.join(sep) : '';
    }
  }

  return PlanTreeText;
});

/* ---- js/ui/plan-tree/nodes.js ---- */
/** Drawing the stages. */
JB.module('pg.mongoArchitect.parts.PlanTreeNodes', (JB) => {
  const stages = JB.require('pg.mongoArchitect.stages');
  const { compact } = JB.require('pg.mongoArchitect.cost');
  const PlanTreeText = JB.require('pg.mongoArchitect.parts.PlanTreeText');

  const trunc = (s, n) => (s && s.length > n ? s.slice(0, n - 1) + '…' : s || '');

  class PlanTreeNodes extends PlanTreeText {
    enterNodes(c) {
      /* ---- nodes ---- */
      c.self = this;
      c.sel = this.gNodes.selectAll('g.ma-node').data(c.nodes, (d) => d.data.id);
      c.sel.exit().classed('is-leaving', true).attr('tabindex', null).transition(c.t).style('opacity', 0).remove();
      c.enter = c.sel.enter().append('g')
        .attr('class', 'ma-node is-entering')
        .attr('tabindex', 0).attr('role', 'button')
        .attr('transform', (d) => 'translate(' + (d.x - c.W / 2) + ',' + d.y + ')')
        .style('--d', (d) => (this.reduce ? 0 : (c.maxDepth - d.depth) * 110) + 'ms');
      const inner = c.enter.append('g').attr('class', 'ma-node-in');
      inner.append('rect').attr('class', 'ma-node-ring').attr('x', -5).attr('y', -5).attr('width', c.W + 10).attr('height', c.H + 10).attr('rx', 16);
      inner.append('rect').attr('class', 'ma-node-shadow').attr('x', 2).attr('y', 5).attr('width', c.W - 4).attr('height', c.H).attr('rx', 12);
      inner.append('rect').attr('class', 'ma-node-card').attr('width', c.W).attr('height', c.H).attr('rx', 12);
      inner.append('rect').attr('class', 'ma-node-tile').attr('x', 10).attr('y', 12).attr('width', 40).attr('height', 42).attr('rx', 9);
      inner.append('text').attr('class', 'ma-node-glyph').attr('x', 30).attr('y', 38).attr('text-anchor', 'middle');
      inner.append('text').attr('class', 'ma-node-title').attr('x', 60).attr('y', 25);
      inner.append('text').attr('class', 'ma-node-sub').attr('x', 60).attr('y', 41);
      inner.append('text').attr('class', 'ma-node-meta').attr('x', 60).attr('y', 55);
      inner.append('circle').attr('class', 'ma-node-alert-ring').attr('cx', c.W - 13).attr('cy', 13).attr('r', 4);
      inner.append('circle').attr('class', 'ma-node-alert').attr('cx', c.W - 13).attr('cy', 13).attr('r', 4);
      c.enter.on('mouseenter', function (e, d) { c.self.showTip(this, d.data); c.self.emit('hover', d.data); })
        .on('mouseleave', () => { this.hideTip(); this.emit('hover', null); })
        .on('focus', function (e, d) { c.self.showTip(this, d.data); })
        .on('blur', () => this.hideTip())
        .on('click', (e, d) => { e.stopPropagation(); this.select(d.data.id); });
      const leaving = Math.max(0, ...c.nodes.map((d) => (c.maxDepth - d.depth) * 110)) + 650;
      this.later(() => this.gNodes.selectAll('g.ma-node.is-entering').classed('is-entering', false), this.reduce ? 0 : leaving);
    }

    updateNodes(c) {
      const all = c.enter.merge(c.sel);
      all.each(function (d) {
        const n = d.data;
        const info = stages.info(n.stage);
        const g = c.d3.select(this);
        g.attr('data-stage', n.stage).attr('data-family', stages.family(n.stage)).attr('data-tone', info.tone).attr('data-risk', c.self.riskOf(n, info))
          .classed('is-inner', !!n.inner)
          .attr('aria-label', n.stage + (n.inner ? ' on ' + n.collection : '') + ': passes up ' + n.nReturned + ' documents' + c.self.examinedText(n, ', ') + '. Press Enter for the explanation.');
        g.select('.ma-node-glyph').text(info.glyph);
        g.select('.ma-node-title').text(n.stage === 'PROJECTION_COVERED' ? 'PROJECTION' : n.stage);
        g.select('.ma-node-sub').text(n.inner ? 'Per probe: ' + compact(n.perProbe) + (n.stage === 'IXSCAN' ? ' key' : ' docs') : 'Passes up: ' + compact(n.nReturned));
        g.select('.ma-node-meta').text(trunc(c.self.metaOf(n), 24));
      });
      c.sel.transition(c.t).attr('transform', (d) => 'translate(' + (d.x - c.W / 2) + ',' + d.y + ')');
      all.classed('is-selected', (d) => d.data.id === this.selectedId);
      if (this.selectedId && !this.byId.has(this.selectedId)) this.select(null);
    }
  }

  return PlanTreeNodes;
});

/* ---- js/ui/plan-tree/links.js ---- */
/** Drawing the links and their counts. */
JB.module('pg.mongoArchitect.parts.PlanTreeLinks', (JB) => {
  const stages = JB.require('pg.mongoArchitect.stages');
  const { compact } = JB.require('pg.mongoArchitect.cost');
  const PlanTreeNodes = JB.require('pg.mongoArchitect.parts.PlanTreeNodes');

  const linkPath = (s, t, h) => {
    const y0 = s.y + h, y1 = t.y, my = (y0 + y1) / 2;
    return 'M' + s.x + ',' + y0 + 'C' + s.x + ',' + my + ' ' + t.x + ',' + my + ' ' + t.x + ',' + y1;
  };

  class PlanTreeLinks extends PlanTreeNodes {
    drawLinks(c) {
      /* ---- links ---- */
      c.lid = (l) => l.source.data.id + '>' + l.target.data.id;
      const width = (l) => 1.5 + Math.min(5, Math.log10(l.target.data.nReturned + 1) * 0.85);
      const lsel = this.gLinks.selectAll('path.ma-link').data(c.links, c.lid);
      lsel.exit().classed('is-leaving', true).transition(c.t).style('opacity', 0).remove();
      const lenter = lsel.enter().append('path').attr('class', 'ma-link').attr('d', (l) => linkPath(l.source, l.target, c.H));
      lsel.transition(c.t).attr('d', (l) => linkPath(l.source, l.target, c.H)).attr('stroke-width', width);
      lenter.attr('stroke-width', width).classed('is-inner', (l) => !!l.target.data.inner)
        .each(function (l) {
          if (c.self.reduce) return;
          const len = this.getTotalLength();
          const delay = (c.maxDepth - l.target.depth) * 110 + 160;
          c.d3.select(this).attr('stroke-dasharray', len + ' ' + len).attr('stroke-dashoffset', len)
            .transition().delay(delay).duration(520).ease(c.d3.easeCubicOut).attr('stroke-dashoffset', 0)
            .on('end', function () { c.d3.select(this).attr('stroke-dasharray', null).attr('stroke-dashoffset', null); });
        });
      c.allLinks = lenter.merge(lsel);
      c.allLinks.attr('data-tone', (l) => stages.info(l.target.data.stage).tone).attr('data-src', (l) => l.source.data.id).attr('data-dst', (l) => l.target.data.id);
    }

    drawFlowLabels(c) {
      /* ---- flow labels at link midpoints ("data flows up") ---- */
      const mid = (l) => ({ x: (l.source.x + l.target.x) / 2, y: (l.source.y + c.H + l.target.y) / 2 });
      const fsel = this.gLabels.selectAll('g.ma-flow-label').data(c.links, c.lid);
      fsel.exit().classed('is-leaving', true).transition(c.t).style('opacity', 0).remove();
      const fenter = fsel.enter().append('g').attr('class', 'ma-flow-label').attr('transform', (l) => 'translate(' + mid(l).x + ',' + mid(l).y + ')').style('opacity', 0);
      fenter.append('text').attr('text-anchor', 'middle').attr('dy', '0.35em');
      fenter.transition().delay((l) => (this.reduce ? 0 : (c.maxDepth - l.target.depth) * 110 + 420)).duration(this.dur(300)).style('opacity', 1);
      fsel.transition(c.t).attr('transform', (l) => 'translate(' + mid(l).x + ',' + mid(l).y + ')');
      fenter.merge(fsel).select('text').text((l) => '↑ ' + compact(l.target.data.nReturned));
    }
  }

  return PlanTreeLinks;
});

/* ---- js/ui/plan-tree/flows.js ---- */
/** Documents moving up the tree. */
JB.module('pg.mongoArchitect.parts.PlanTreeFlows', (JB) => {
  const stages = JB.require('pg.mongoArchitect.stages');
  const PlanTreeLinks = JB.require('pg.mongoArchitect.parts.PlanTreeLinks');

  class PlanTreeFlows extends PlanTreeLinks {
    /* ------------------------------------------------------------ flow particles */
    buildFlows(linkSel) {
      this.gFlow.selectAll('*').remove();
      this.flows = [];
      if (this.reduce || !linkSel) return;
      const self = this;
      linkSel.each(function (l) {
        const n = l.target.data.nReturned;
        if (!n || !this.isConnected) return;
        const count = Math.max(1, Math.min(5, Math.round(Math.log10(n + 1))));
        const len = this.getTotalLength();
        const dots = [];
        for (let i = 0; i < count; i++) dots.push({ p: i / count, el: self.gFlow.append('circle').attr('class', 'ma-dot-flow').attr('r', 2.6).attr('data-tone', stages.info(l.target.data.stage).tone).node() });
        self.flows.push({ path: this, len, dots, speed: 0.22 + Math.min(0.35, Math.log10(n + 1) * 0.05) });
      });
    }

    tickFlow(dt) {
      if (!this.flows || !this.flows.length || this.reduce || !this.visible) return;
      this.flowAcc += dt;
      if (this.flowAcc < 1 / 30) return; // ~30 fps is plenty for ambient particles and halves repaint cost
      dt = this.flowAcc;
      this.flowAcc = 0;
      this.flows.forEach((f) => {
        if (!f.path.isConnected) return;
        f.dots.forEach((d) => {
          d.p = (d.p + dt * f.speed) % 1;
          const pt = f.path.getPointAtLength(f.len * (1 - d.p));
          d.el.setAttribute('cx', pt.x);
          d.el.setAttribute('cy', pt.y);
          d.el.style.opacity = String(Math.sin(Math.PI * d.p));
        });
      });
    }
  }

  return PlanTreeFlows;
});

/* ---- js/ui/plan-tree/view.js ---- */
/** Zoom, selection and tips. */
JB.module('pg.mongoArchitect.parts.PlanTreeView', (JB) => {
  const { esc } = JB.require('dom');
  const stages = JB.require('pg.mongoArchitect.stages');
  const PlanTreeFlows = JB.require('pg.mongoArchitect.parts.PlanTreeFlows');

  class PlanTreeView extends PlanTreeFlows {
    /* ------------------------------------------------------------ zoom */
    fit(animate) {
      if (!this.bounds || !this.svg) return;
      const r = this.svgEl.getBoundingClientRect();
      const w = r.width || 600, h = r.height || 400;
      const b = this.bounds;
      const bw = b.x1 - b.x0, bh = b.y1 - b.y0;
      const k = Math.max(0.4, Math.min(1, (w - 40) / bw, (h - 40) / bh));
      const tx = w / 2 - ((b.x0 + b.x1) / 2) * k;
      const ty = Math.max(20, (h - bh * k) / 2);
      const tr = this.d3.zoomIdentity.translate(tx, ty).scale(k);
      this.userZoomed = false;
      (animate && !this.reduce ? this.svg.transition('zoom').duration(450).ease(this.d3.easeCubicOut) : this.svg).call(this.zoom.transform, tr);
    }
    zoomBy(f) { if (!this.svg) return; this.userZoomed = true; (this.reduce ? this.svg : this.svg.transition('zoom').duration(220)).call(this.zoom.scaleBy, f); }
    reset() { this.fit(true); }

    /* ------------------------------------------------------------ selection, tooltip, keys */
    select(id) {
      this.selectedId = id;
      if (!this.svg) return;
      this.gNodes.selectAll('g.ma-node').classed('is-selected', (d) => d.data.id === id);
      this.gLinks.selectAll('path.ma-link').classed('is-active', function () { return !!id && (this.dataset.src === id || this.dataset.dst === id); });
      const d = id && this.byId.get(id);
      this.emit('select', d ? d.data : null);
    }

    nodeEl(id) { return this.svg ? this.gNodes.selectAll('g.ma-node').filter((d) => d.data.id === id).node() : null; }

    focusNode(id) { const el = this.nodeEl(id); if (el) el.focus(); }

    onKey(e) {
      const g = e.target.closest && e.target.closest('.ma-node');
      if (!g) return;
      const d = this.d3.select(g).datum();
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.select(d.data.id); return; }
      let to = null;
      if (e.key === 'ArrowUp') to = d.parent;
      else if (e.key === 'ArrowDown') to = d.children && d.children[0];
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        const row = [...this.byId.values()].filter((x) => x.depth === d.depth).sort((a, b) => a.x - b.x);
        to = row[row.indexOf(d) + (e.key === 'ArrowLeft' ? -1 : 1)];
      } else if (e.key === 'Home') to = this.byId.values().next().value;
      if (to) { e.preventDefault(); this.focusNode(to.data.id); }
    }

    showTip(g, n) {
      if (!this.tip || g.classList.contains('is-leaving')) return;
      const info = stages.info(n.stage);
      const rows = [['Passes up', n.nReturned]];
      if (n.stage !== 'IXSCAN' && n.stage !== 'COLLSCAN') rows.push(['Receives', n.input]);
      if (n.keysExamined) rows.push(['Keys examined', n.keysExamined]);
      if (n.docsExamined) rows.push(['Docs examined', n.docsExamined]);
      if (n.stage === 'LOOKUP') rows.push(['Join reads', n.lookupDocs]);
      this.tip.innerHTML = '<div class="ma-tip-head" data-tone="' + info.tone + '"><i class="fa-solid ' + info.icon + '" aria-hidden="true"></i><b>' + esc(n.stage) + '</b>' + (n.inner ? '<span class="jb-badge">inner side · ' + esc(n.collection) + '</span>' : '') + '</div>' +
        '<dl>' + rows.map((r) => '<dt>' + r[0] + '</dt><dd>' + JB.math.formatNumber(r[1]) + '</dd>').join('') + '</dl>' +
        (n.indexName ? '<div class="ma-tip-ix"><i class="fa-solid fa-key" aria-hidden="true"></i>' + esc(n.indexName) + '</div>' : '') +
        '<div class="ma-tip-hint">' + (n.inner ? 'Runs once per joined document' : 'Click for the code review') + '</div>';
      this.tip.hidden = false;
      const host = this.el.getBoundingClientRect();
      const card = g.querySelector('.ma-node-card').getBoundingClientRect();
      const tw = this.tip.offsetWidth, th = this.tip.offsetHeight;
      let x = card.left + card.width / 2 - host.left - tw / 2;
      x = Math.max(8, Math.min(host.width - tw - 8, x));
      let y = card.top - host.top - th - 10;
      let below = false;
      if (y < 8) { y = card.bottom - host.top + 10; below = true; }
      this.tip.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)';
      this.tip.classList.toggle('below', below);
      requestAnimationFrame(() => this.tip.classList.add('show'));
    }

    hideTip() { if (this.tip) { this.tip.classList.remove('show'); this.tip.hidden = true; } }

    /** Legend hover: dim everything except one stage family. */
    highlight(family) {
      if (!this.svg) return;
      this.svg.classed('ma-dim', !!family);
      this.gNodes.selectAll('g.ma-node').classed('is-hl', (d) => !!family && stages.family(d.data.stage) === family);
    }

    /** Called on theme change: particles and labels read CSS vars, so just rebuild the flow layer. */
    retheme() { if (this.svg) this.buildFlows(this.gLinks.selectAll('path.ma-link')); }
  }

  return PlanTreeView;
});

/* ---- js/ui/plan-tree.js ---- */
/**
 * PlanTree: the D3 execution-flow map.
 *
 *  - keyed data join (node ids from the planner), so a plan change morphs:
 *    surviving stages glide to their new place, new ones grow in from the
 *    leaves upward, removed ones shrink away, links redraw
 *  - link thickness and moving particles show how many documents flow up
 *  - d3.zoom pan / zoom (+ buttons), auto-fit until the visitor zooms
 *  - hover / focus tooltip, click / Enter selects, arrow keys walk the tree
 *  - all colours are CSS custom properties derived from tokens (theme-aware)
 *
 * Emits 'select' (node) and 'hover' (node | null).
 */
JB.module('pg.mongoArchitect.PlanTree', (JB) => {
  const { qs } = JB.require('dom');
  const PlanTreeView = JB.require('pg.mongoArchitect.parts.PlanTreeView');

  class PlanTree extends PlanTreeView {
    static defaults = { nodeW: 200, nodeH: 66, colGap: 34, rowGap: 62, duration: 650, scaleExtent: [0.3, 2.5] };

    init() {
      const d3 = (this.d3 = globalThis.d3);
      this.svgEl = qs('svg', this.el);
      this.tip = qs('.ma-tip', this.el);
      this.host = this.svgEl.parentElement;
      if (!d3) { this.host.insertAdjacentHTML('beforeend', '<div class="jb-empty"><i class="fa-solid fa-plug-circle-xmark"></i>D3 could not be loaded. Check your connection and reload.</div>'); return; }
      this.svg = d3.select(this.svgEl);
      this.view = this.svg.append('g').attr('class', 'ma-viewport');
      this.gLinks = this.view.append('g').attr('class', 'ma-links');
      this.gFlow = this.view.append('g').attr('class', 'ma-flow');
      this.gLabels = this.view.append('g').attr('class', 'ma-labels');
      this.gNodes = this.view.append('g').attr('class', 'ma-nodes');
      this.flows = [];
      this.selectedId = null;
      this.userZoomed = false;
      this.zoom = d3.zoom().scaleExtent(this.opts.scaleExtent)
        .filter((e) => (e.type.startsWith('touch') ? e.touches.length > 1 : (!e.ctrlKey || e.type === 'wheel') && !e.button))
        .on('zoom', (e) => { this.view.attr('transform', e.transform); if (e.sourceEvent) { this.userZoomed = true; this.hideTip(); } this.el.dataset.zoom = e.transform.k.toFixed(3); });
      this.svg.call(this.zoom).on('dblclick.zoom', null);
      this.observe(new ResizeObserver(() => { if (this.bounds && !this.userZoomed) this.fit(false); })).observe(this.host);
      this.visible = true;
      this.observe(new IntersectionObserver((es) => { this.visible = es.some((e) => e.isIntersecting); })).observe(this.host);
      this.flowAcc = 0;
      this.every((dt) => this.tickFlow(dt));
      this.listen(this.svgEl, 'keydown', (e) => this.onKey(e));
      this.listen(this.svgEl, 'click', (e) => { if (!e.target.closest('.ma-node')) this.select(null); });
    }

    get reduce() { return JB.dom.prefersReducedMotion(); }
    dur(ms) { return this.reduce ? 0 : ms == null ? this.opts.duration : ms; }

    /* ------------------------------------------------------------ render */
    render(plan) {
      const c = {}; // shared by the drawing steps
      if (!this.svg) return;
      c.d3 = this.d3;
      const { nodeW: W, nodeH: H, colGap, rowGap } = this.opts;
      Object.assign(c, { W, H });
      this.hideTip();
      this.view.selectAll('.is-leaving').interrupt().remove(); // a quick second render must not reuse half-faded elements
      const root = c.d3.hierarchy(plan.root, (d) => d.children);
      c.d3.tree().nodeSize([c.W + colGap, c.H + rowGap]).separation((a, b) => (a.parent === b.parent ? 1 : 1.15))(root);
      c.nodes = root.descendants();
      c.links = root.links();
      c.maxDepth = c.d3.max(c.nodes, (d) => d.depth) || 0;
      this.byId = new Map(c.nodes.map((d) => [d.data.id, d]));
      this.bounds = { x0: c.d3.min(c.nodes, (d) => d.x) - c.W / 2, x1: c.d3.max(c.nodes, (d) => d.x) + c.W / 2, y0: 0, y1: c.d3.max(c.nodes, (d) => d.y) + c.H };
      const T = this.dur();
      c.t = this.svg.transition('layout').duration(T).ease(c.d3.easeCubicOut);
      this.enterNodes(c);
      this.updateNodes(c);
      this.drawLinks(c);
      this.drawFlowLabels(c);

      this.later(() => this.buildFlows(c.allLinks), this.reduce ? 0 : 80);
      this.fit(!!this._rendered); // every new plan is re-framed; the first one without animation
      this._rendered = true;
      this.el.dataset.stages = c.nodes.map((d) => d.data.stage).join(' ');
    }
  }
  return PlanTree;
});

/* ---- js/ui/stage-detail.js ---- */
/**
 * StageDetail: "Friendly code review explanation" for the selected plan stage:
 * what it did (numbers + stage-specific attributes) and what it means.
 */
JB.module('pg.mongoArchitect.StageDetail', (JB) => {
  const Component = JB.require('core.Component');
  const { esc, qs, replay } = JB.require('dom');
  const stages = JB.require('pg.mongoArchitect.stages');
  const copy = JB.require('pg.mongoArchitect.copy');
  const fmt = (n) => JB.math.formatNumber(n);

  class StageDetail extends Component {
    init() {
      this.body = qs('[data-detail-body]', this.el);
      this.closeBtn = qs('[data-detail-close]', this.el);
      this.listen(this.closeBtn, 'click', () => this.emit('close'));
      this.reset();
    }

    reset() {
      this.current = null;
      this.el.classList.remove('has-stage');
      this.closeBtn.hidden = true;
      this.el.style.removeProperty('--c');
      this.body.innerHTML = '<p class="ma-detail-empty"><i class="fa-regular fa-hand-pointer" aria-hidden="true"></i>' + esc(copy.detailPlaceholder) + '</p>';
    }

    show(n) {
      if (!n) { this.reset(); return; }
      this.current = n;
      const info = stages.info(n.stage);
      const rows = [['Rows sent up', fmt(n.nReturned), 'accent']];
      if (n.stage === 'IXSCAN') rows.push(['Keys looked at', fmt(n.keysExamined), 'warn']);
      else if (n.stage === 'COLLSCAN' || n.stage === 'FETCH') rows.push(['Rows looked at', fmt(n.docsExamined), 'warn']);
      else rows.push(['Rows received', fmt(n.input), 'warn']);
      if (n.indexName) rows.push(['Via index', esc(n.indexName), 'ok']);
      if (n.keyPattern) rows.push(['Key pattern', esc(n.keyPattern)]);
      if (n.stage === 'IXSCAN' && n.direction) rows.push(['Direction', n.direction + (n.providesSort ? ' (provides sort)' : '')]);
      if (n.sortPattern) rows.push(['Sort pattern', esc(n.sortPattern)]);
      if (n.stage === 'SORT') rows.push(['Memory', JB.math.formatBytes(n.sortBytes) + (n.limitAmount != null ? ' (top-' + n.limitAmount + ')' : '')]);
      if (n.limitAmount != null && n.stage === 'LIMIT') rows.push(['Limit', fmt(n.limitAmount)]);
      if (n.from) rows.push(['Joins', esc(n.from + '.' + n.foreignField + ' = ' + n.localField)], ['Join reads', fmt(n.lookupDocs) + (n.foreignIndexed ? ' (indexed probes)' : ' (collection scans)'), n.foreignIndexed ? 'ok' : 'bad']);
      if (n.filter && n.filter.length) rows.push(['Filters on', esc(n.filter.join(', '))]);
      if (n.inner) rows.push(['Runs', 'once per joined document']);

      this.el.classList.add('has-stage');
      this.closeBtn.hidden = false;
      this.el.style.setProperty('--c', 'var(--ma-' + info.tone + ')');
      this.body.innerHTML =
        '<div class="ma-detail-grid">' +
          '<div class="ma-detail-facts">' +
            '<h3><span class="ma-detail-icon"><i class="fa-solid ' + info.icon + '" aria-hidden="true"></i></span>' + esc(info.title) + '</h3>' +
            '<dl>' + rows.map((r) => '<div><dt>' + r[0] + '</dt><dd' + (r[2] ? ' class="' + r[2] + '"' : '') + '>' + r[1] + '</dd></div>').join('') + '</dl>' +
          '</div>' +
          '<div class="ma-detail-copy">' +
            '<div><b>What this step does</b><p>' + esc(info.meaning) + '</p></div>' +
            '<div class="ma-detail-pair">' +
              '<div><b>Is this step safe?</b><p>' + esc(info.verdict) + '</p></div>' +
              '<div><b>What should you do?</b><p class="ma-detail-action">' + esc(info.action) + '</p></div>' +
            '</div>' +
          '</div>' +
        '</div>';
      replay(this.body.firstChild, 'jb-anim-rise');
    }
  }
  return StageDetail;
});

/* ---- js/ui/index-panel.js ---- */
/**
 * IndexPanel: the indexes on every collection the query touches (switches to
 * drop / re-create them) and the advisor's recommendations with a one-click
 * "Create index". Emits 'toggle' { collection, name, on }, 'create' (advice),
 * 'copy' (text).
 */
JB.module('pg.mongoArchitect.IndexPanel', (JB) => {
  const Component = JB.require('core.Component');
  const { esc, qs } = JB.require('dom');
  const { keyDoc } = JB.require('pg.mongoArchitect.planner');
  const { compact, ms } = JB.require('pg.mongoArchitect.cost');

  class IndexPanel extends Component {
    init() {
      this.list = qs('[data-ix-list]', this.el);
      this.adv = qs('[data-ix-advice]', this.el);
      this.listen(this.list, 'change', 'input[data-ix]', (e, input) => this.emit('toggle', { collection: input.dataset.coll, name: input.dataset.ix, on: input.checked }));
      this.listen(this.adv, 'click', '[data-create]', (e, b) => this.emit('create', this.advice[+b.dataset.create]));
      this.listen(this.adv, 'click', '[data-copy]', (e, b) => this.emit('copy', this.advice[+b.dataset.copy].command));
    }

    render(engine, result, fresh) {
      const used = new Set();
      result.plan.nodes.forEach((n) => { if (n.stage === 'IXSCAN') used.add(n.collection + '/' + n.indexName); });
      this.list.innerHTML = engine.touched().map((coll) => {
        const stats = engine.collection(coll);
        return '<div class="ma-ix-group"><div class="ma-ix-coll"><i class="fa-solid fa-database" aria-hidden="true"></i>' + esc(coll) + '<span>' + compact(stats.docs) + ' docs</span></div>' +
          engine.indexList(coll).map((ix) => {
            const on = ix.enabled, isId = ix.name === '_id_', inUse = used.has(coll + '/' + ix.name);
            const isFresh = fresh && fresh.name === ix.name;
            return '<div class="ma-ix' + (on ? '' : ' is-off') + (inUse ? ' is-used' : '') + (isFresh ? ' is-fresh' : '') + '">' +
              '<label class="jb-switch"' + (isId ? ' data-tip="The _id index cannot be dropped"' : ' data-tip="' + (on ? 'Drop' : 'Re-create') + ' this index"') + '>' +
                '<input type="checkbox" data-coll="' + esc(coll) + '" data-ix="' + esc(ix.name) + '"' + (on ? ' checked' : '') + (isId ? ' disabled' : '') + ' aria-label="Index ' + esc(ix.name) + ' on ' + esc(coll) + '"><span></span></label>' +
              '<div class="ma-ix-text"><code>' + esc(ix.name) + '</code><small>' + esc(keyDoc(ix.key)) + '</small></div>' +
              (inUse ? '<span class="jb-badge live"><i></i>in use</span>' : ix.origin === 'created' ? '<span class="jb-badge accent">new</span>' : '') +
            '</div>';
          }).join('') + '</div>';
      }).join('');

      this.advice = result.advice;
      const open = result.advice.filter((a) => !a.satisfied);
      if (!result.advice.length) {
        this.adv.innerHTML = '<div class="ma-advice ok"><i class="fa-solid fa-circle-check" aria-hidden="true"></i><p>No filter or sort to index: this query has nothing for an index to speed up.</p></div>';
        return;
      }
      this.adv.innerHTML = result.advice.map((a, i) => {
        if (a.satisfied) {
          return '<div class="ma-advice ok"><i class="fa-solid fa-circle-check" aria-hidden="true"></i><p><b>Index already optimal.</b> ' +
            (a.existing ? '<code>' + esc(a.existing) + '</code> matches the ' + a.order + ' shape for this query.' : 'No index shape would make this plan meaningfully cheaper.') + '</p></div>';
        }
        const chip = (cls, letter, f) => '<span class="ma-esr ' + cls + '" data-tip="' + ({ e: 'Equality', s: 'Sort', r: 'Range' }[cls]) + '"><b>' + letter + '</b>' + esc(f) + '</span>';
        const parts = a.key.map(([f, d]) => {
          if (a.parts.equality.includes(f)) return chip('e', 'E', f);
          if (a.parts.sort.some((s) => s[0] === f)) return chip('s', 'S', f + (d < 0 ? ' ↓' : ' ↑'));
          return chip('r', 'R', f);
        }).join('<i class="fa-solid fa-chevron-right ma-esr-sep" aria-hidden="true"></i>');
        const gain = a.after ? '<div class="ma-gain"><span>' + ms(a.before.estMs) + '</span><i class="fa-solid fa-arrow-right" aria-hidden="true"></i><b>' + ms(a.after.estMs) + '</b><small>' + compact(Math.max(a.before.keys || 0, a.before.docs)) + ' → ' + compact(Math.max(a.after.keys, a.after.docs)) + ' reads</small></div>' : '';
        return '<div class="ma-advice' + (open[0] === a ? ' is-primary' : '') + '">' +
          '<div class="ma-advice-head"><i class="fa-solid fa-wand-magic-sparkles" aria-hidden="true"></i><b>' + (a.kind === 'lookup' ? 'Index the join' : 'Recommended index') + '</b><span class="jb-badge accent" data-tip="' + (a.order === 'ESR' ? 'Equality, Sort, Range' : 'Equality, Range, Sort') + '">' + a.order + '</span></div>' +
          '<div class="ma-esr-row">' + parts + '</div>' +
          '<pre class="ma-cmd"><code>' + esc(a.command) + '</code></pre>' +
          '<p class="ma-why">' + esc(a.rationale) + '</p>' + gain +
          '<div class="ma-advice-actions"><button type="button" class="jb-btn primary sm" data-create="' + i + '"' + (open[0] === a ? ' data-tip="Shortcut: I"' : '') + '><i class="fa-solid fa-plus" aria-hidden="true"></i> Create index</button>' +
          '<button type="button" class="jb-icon-btn sm" data-copy="' + i + '" aria-label="Copy createIndex command" data-tip="Copy command"><i class="fa-regular fa-copy" aria-hidden="true"></i></button></div>' +
        '</div>';
      }).join('');
      JB.motion.refresh(this.adv);
    }
  }
  return IndexPanel;
});

/* ---- js/ui/metrics-panel.js ---- */
/**
 * MetricsPanel: "The golden rule check". Grade, the three original stat cells
 * (total steps, speed rating, index used), tweened counters with before/after
 * deltas, the two charts, the in-memory sort meter, the senior-dev review and a
 * run history log.
 */
JB.module('pg.mongoArchitect.MetricsPanel', (JB) => {
  const Component = JB.require('core.Component');
  const { esc, qs, replay } = JB.require('dom');
  const { compact, ms } = JB.require('pg.mongoArchitect.cost');
  const { EfficiencyDonut, VolumeBars } = JB.require('pg.mongoArchitect.charts');
  const tween = JB.require('pg.mongoArchitect.tween');

  const ICON = { danger: 'fa-triangle-exclamation', warning: 'fa-circle-exclamation', success: 'fa-circle-check', info: 'fa-circle-info' };
  const pad = (n) => String(n).padStart(2, '0');

  class MetricsPanel extends Component {
    init() {
      this.$ = (k) => qs('[data-m="' + k + '"]', this.el);
      this.donut = new EfficiencyDonut(this.$('donut')).mount();
      this.bars = new VolumeBars(this.$('bars')).mount();
      this.log = this.$('log');
    }

    render(result, previous, reason) {
      const m = result.metrics;
      const grade = this.$('grade');
      grade.textContent = m.grade;
      grade.dataset.grade = m.grade;
      if (grade.dataset.last !== m.grade) replay(grade, 'jb-anim-pop');
      grade.dataset.last = m.grade;
      this.$('speed').textContent = m.speed;
      this.$('speed').dataset.grade = m.grade;
      tween(this.$('time'), m.estMs, (v) => 'est. ' + ms(v));

      tween(this.$('stages'), m.stages, (v) => String(Math.round(v)));
      const scan = this.$('scan');
      scan.innerHTML = '<i class="fa-solid ' + (m.collscan ? 'fa-triangle-exclamation' : m.grade === 'A' ? 'fa-bolt' : 'fa-gauge') + '" aria-hidden="true"></i> ' + esc(m.speed);
      scan.dataset.grade = m.grade;
      const ix = this.$('index');
      if (ix.textContent !== m.indexUsed) { ix.textContent = m.indexUsed; ix.title = m.indexUsed; replay(ix, 'ma-pop'); }
      ix.classList.toggle('is-none', m.indexUsed === 'none');

      const compare = previous && reason !== 'preset' ? previous.metrics : null;
      [['returned', 'nReturned'], ['keys', 'keysExamined'], ['docs', 'docsExamined']].forEach(([k, f]) => {
        tween(this.$(k), m[f], (v) => compact(Math.round(v)));
        this.delta(this.$(k + '-delta'), compare ? compare[f] : null, m[f], f !== 'nReturned');
      });

      this.donut.render(m);
      this.bars.render(m);
      this.$('ratio-note').textContent = compact(m.nReturned) + ' returned for ' + compact(m.examined) + ' examined';

      const sortBox = this.$('sort');
      sortBox.hidden = !m.sort;
      if (m.sort) {
        const pct = Math.min(1, m.sort.pct);
        const meter = qs('.jb-meter', sortBox);
        meter.style.setProperty('--v', Math.max(1.5, pct * 100).toFixed(1) + '%');
        meter.dataset.level = m.sort.pct > 1 ? 'danger' : m.sort.pct > 0.5 ? 'warning' : 'ok';
        meter.setAttribute('aria-valuenow', String(Math.round(m.sort.pct * 100)));
        this.$('sort-text').textContent = JB.math.formatBytes(m.sort.bytes) + ' of 100 MB' + (m.sort.topK ? ' · top-' + m.sort.topK : '');
      }

      const list = this.$('review');
      list.innerHTML = result.findings.map((f, i) =>
        '<li class="ma-finding" data-level="' + f.level + '" style="--d:' + i * 70 + 'ms"><i class="fa-solid ' + ICON[f.level] + '" aria-hidden="true"></i>' +
        '<div><b>' + esc(f.title) + '</b><p>' + esc(f.text) + '</p></div></li>').join('');
    }

    delta(el, before, after, lowerIsBetter) {
      if (!el) return;
      if (before == null || before === after) { el.hidden = true; return; }
      const better = lowerIsBetter ? after < before : after > before;
      const pct = before === 0 ? null : Math.round(((after - before) / before) * 100);
      el.hidden = false;
      el.className = 'ma-delta ' + (better ? 'good' : 'bad');
      el.innerHTML = '<i class="fa-solid fa-arrow-' + (after < before ? 'down' : 'up') + '" aria-hidden="true"></i>' + (pct == null ? 'new' : Math.abs(pct) > 999 ? compact(Math.abs(Math.round(after / Math.max(1, before)))) + '×' : Math.abs(pct) + '%');
      el.title = 'Was ' + JB.math.formatNumber(before);
      replay(el, 'jb-anim-pop');
    }

    addLog(text, level) {
      const d = new Date();
      const row = document.createElement('div');
      row.innerHTML = '<time>' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()) + '</time><span class="' + (level || 'info') + '"></span>';
      row.lastChild.textContent = text;
      this.log.prepend(row);
      this.log.dataset.count = String((+this.log.dataset.count || 0) + 1);
      while (this.log.children.length > 12) this.log.lastChild.remove();
    }

    retheme() { this.donut.retheme(); this.bars.retheme(); }
  }
  return MetricsPanel;
});

/* ---- js/main/actions.js ---- */
/** What the visitor can do. */
JB.module('pg.mongoArchitect.main.actions', (JB) => (app) => {
  const { qs, qsa } = JB.dom;
  const MA = JB.pg.mongoArchitect;
  const { compact } = MA.cost;
  Object.assign(app, { loadPreset, analyze, setEditing, createFromAdvice, resetIndexes, copy, copyExplain });

  app.hl = (f) => { app.tree.highlight(f); qsa('.ma-legend-item', app.legend).forEach((b) => b.classList.toggle('is-on', b.dataset.family === f)); };

  function loadPreset(id) {
    if (app.editor.editable) setEditing(false);
    app.engine.loadPreset(id);
  }

  function analyze(reason) {
    app.engine.setText(app.editor.value);
    const r = app.engine.analyze(reason || 'run');
    app.editor.flash();
    if (reason === 'run' && r) JB.smallScreen.show(qs('.ma-plan'));
    if (reason === 'run' || reason === 'shortcut') {
      if (r) JB.toast('Plan analyzed: ' + r.metrics.stages + ' steps, ' + r.metrics.speed.toLowerCase(), { type: 'success', icon: 'fa-play' });
      else JB.toast('Fix the query first: ' + app.engine.error.message, { type: 'error' });
    }
    return r;
  }

  function setEditing(on) {
    app.editToggle.checked = on;
    app.editor.setEditable(on);
    app.modeBadge.textContent = on ? 'Editing' : 'Read-only';
    app.modeBadge.classList.toggle('accent', on);
    if (on) qs('#ma-editor').removeAttribute('data-tip'); else qs('#ma-editor').dataset.tip = 'Read-only example. Switch on Edit (E) to change it.';
  }

  function createFromAdvice(advice) {
    const a = advice || (app.engine.result && app.engine.result.advice.find((x) => !x.satisfied));
    if (!a) { JB.toast('Nothing to create: the indexes already fit this query', { type: 'info', icon: 'fa-circle-check' }); return; }
    const before = app.engine.result.metrics;
    app.freshIndex = { name: a.name };
    app.engine.createIndex(a.collection, a.key);
    const after = app.engine.result.metrics;
    const was = Math.max(before.examined, 1), now = Math.max(after.examined, 1);
    JB.toast('Created ' + a.name + (now < was ? ': ' + compact(Math.round(was / now)) + '× fewer reads' : ''), { type: 'success', icon: 'fa-wand-magic-sparkles', duration: 3200 });
  }

  function resetIndexes() {
    app.engine.resetIndexes();
    JB.toast('Indexes restored to the example', { icon: 'fa-rotate-left' });
  }

  /* ---------- clipboard ---------- */
  function copy(text, okMsg) {
    const fallback = () => {
      const ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
      document.body.appendChild(ta); ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      ta.remove();
      JB.toast(ok ? okMsg : 'Copy blocked by the browser', { type: ok ? 'success' : 'error', icon: ok ? 'fa-copy' : null });
    };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(() => JB.toast(okMsg, { type: 'success', icon: 'fa-copy' }), fallback);
    else fallback();
  }
  function copyExplain() {
    const e = app.engine.explain();
    if (!e) { JB.toast('Nothing to copy: the query does not parse', { type: 'error' }); return; }
    copy(JSON.stringify(e, null, 2), 'Simulated explain() JSON copied');
  }
});

/* ---- js/main/views.js ---- */
/** The engine and its views. */
JB.module('pg.mongoArchitect.main.views', (JB) => (app) => {
  const { qs, esc } = JB.dom;
  const MA = JB.pg.mongoArchitect;

  app.store = new JB.core.Store('jb.mongo-architect');

  /* ---------- engine + views ---------- */
  const engine = app.engine = new MA.Architect();
  app.presetBar = new MA.PresetBar(qs('#ma-presets'), { presets: engine.presets }).mount();
  app.editor = new MA.QueryEditor(qs('#ma-editor')).mount();
  app.tree = new MA.PlanTree(qs('#ma-stage')).mount();
  app.detail = new MA.StageDetail(qs('#ma-detail')).mount();
  app.indexes = new MA.IndexPanel(qs('.ma-indexes')).mount();
  app.metrics = new MA.MetricsPanel(qs('.ma-metrics')).mount();
  app.status = qs('#ma-status');
  app.editToggle = qs('#ma-edit');
  app.modeBadge = qs('#ma-mode');

  /* ---------- legend (stage families; hover / focus highlights the map) ---------- */
  const legend = app.legend = qs('#ma-legend');
  legend.innerHTML = MA.stages.LEGEND.map((s) => {
    const i = MA.stages.info(s);
    return '<button type="button" class="ma-legend-item" role="listitem" data-family="' + s + '" data-tone="' + i.tone + '" aria-label="Highlight ' + esc(i.legend) + ' steps"><i class="ma-swatch" aria-hidden="true"></i>' + esc(i.legend) + '</button>';
  }).join('');
  app.pinned = null;
});

/* ---- js/main/events.js ---- */
/** What the engine and views report. */
JB.module('pg.mongoArchitect.main.events', (JB) => (app) => {
  const { qs, esc } = JB.dom;
  const MA = JB.pg.mongoArchitect;
  const { compact, ms } = MA.cost;

  app.legend.addEventListener('mouseover', (e) => { const b = e.target.closest('.ma-legend-item'); if (b) app.hl(b.dataset.family); });
  app.legend.addEventListener('mouseleave', () => app.hl(app.pinned));
  app.legend.addEventListener('focusin', (e) => { const b = e.target.closest('.ma-legend-item'); if (b) app.hl(b.dataset.family); });
  app.legend.addEventListener('focusout', () => app.hl(app.pinned));
  app.legend.addEventListener('click', (e) => { const b = e.target.closest('.ma-legend-item'); if (!b) return; app.pinned = app.pinned === b.dataset.family ? null : b.dataset.family; b.setAttribute('aria-pressed', String(app.pinned === b.dataset.family)); app.hl(app.pinned); });

  /* ---------- engine -> views ---------- */
  app.engine.on('preset', ({ preset }) => {
    app.editor.setText(preset.query);
    app.detail.reset();
    app.tree.select(null);
    app.store.set('preset', preset.id);
  });

  app.freshIndex = null;
  app.engine.on('result', ({ result, previous, reason }) => {
    app.editor.clearError();
    qs('#ma-stage').classList.remove('is-stale');
    app.tree.render(result.plan);
    app.metrics.render(result, previous, reason);
    app.indexes.render(app.engine, result, app.freshIndex);
    app.freshIndex = null;
    app.presetBar.setActive(app.engine.preset && app.engine.preset.id, app.engine.isCustom);
    app.status.className = 'ma-status';
    app.status.innerHTML = '<i class="fa-solid fa-circle-check" aria-hidden="true"></i><span>' + esc(result.summary) + '</span>';
    const m = result.metrics;
    const label = reason === 'preset' ? 'Loaded ' + (app.engine.preset ? app.engine.preset.label : 'query') : { create: 'Index created', drop: 'Index dropped', enable: 'Index re-created', reset: 'Indexes reset', edit: 'Query edited', run: 'Re-analyzed', shortcut: 'Re-analyzed' }[reason] || 'Analyzed';
    app.metrics.addLog(label + ': ' + (m.collscan ? 'COLLSCAN' : 'IXSCAN ' + m.indexUsed) + ', ' + compact(m.examined) + ' read → ' + compact(m.nReturned) + ' (' + ms(m.estMs) + ')', m.grade === 'A' || m.grade === 'B' ? 'ok' : m.grade === 'C' ? 'warn' : 'err');
    if (app.detail.current) {
      const same = result.plan.nodes.find((n) => n.id === app.detail.current.id);
      if (same) { app.tree.select(same.id); } else app.detail.reset();
    }
  });

  app.engine.on('error', ({ error }) => {
    app.editor.showError(error);
    qs('#ma-stage').classList.add('is-stale');
    const at = MA.literal.lineCol(app.engine.text, error.pos);
    app.status.className = 'ma-status is-error';
    app.status.innerHTML = '<i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i><span>Line ' + at.line + ', col ' + at.col + ': ' + esc(error.message) + '</span>';
  });

  /* ---------- view -> engine ---------- */
  app.tree.on('select', (n) => (n ? app.detail.show(n) : app.detail.reset()));
  app.detail.on('close', () => app.tree.select(null));
  app.presetBar.on('pick', (id) => app.loadPreset(id));
});

/* ---- js/main/controls.js ---- */
/** Buttons and switches. */
JB.module('pg.mongoArchitect.main.controls', (JB) => (app) => {
  const { qs } = JB.dom;
  const sc = JB.shortcuts;

  app.editToggle.addEventListener('change', () => app.setEditing(app.editToggle.checked));

  let debounce = 0;
  app.editor.on('input', () => { clearTimeout(debounce); debounce = setTimeout(() => app.analyze('edit'), 380); });

  qs('#ma-run').addEventListener('click', () => app.analyze('run'));
  qs('#ma-copy').addEventListener('click', app.copyExplain);
  qs('#ma-zoom-in').addEventListener('click', () => app.tree.zoomBy(1.25));
  qs('#ma-zoom-out').addEventListener('click', () => app.tree.zoomBy(0.8));
  qs('#ma-zoom-reset').addEventListener('click', () => app.tree.reset());
  qs('#ma-reset-ix').addEventListener('click', app.resetIndexes);

  app.indexes.on('toggle', ({ collection, name, on }) => {
    app.engine.toggleIndex(collection, name, on);
    JB.toast((on ? 'Re-created ' : 'Dropped ') + name, { type: on ? 'success' : 'info', icon: on ? 'fa-plus' : 'fa-trash-can' });
  });
  app.indexes.on('create', (advice) => app.createFromAdvice(advice));
  app.indexes.on('copy', (text) => app.copy(text, 'createIndex command copied'));

  /* ---------- theme: charts and particles re-read token colours ---------- */
  JB.theme.onChange(() => { app.metrics.retheme(); app.tree.retheme(); });
  app.engine.presets.forEach((p, i) => sc.register({ key: String(i + 1), label: i ? p.label : 'Load example 1–' + app.engine.presets.length + ' (number keys)', hidden: i > 0, run: () => app.loadPreset(p.id) }));
});

/* ---- js/main/shortcuts.js ---- */
/** Keyboard shortcuts and the first plan. */
JB.module('pg.mongoArchitect.main.shortcuts', (JB) => (app) => {
  const MA = JB.pg.mongoArchitect;
  const sc = JB.shortcuts;

  sc.register({ key: 'r', label: 'Analyze flow (re-run the planner)', run: () => app.analyze('shortcut') });
  sc.register({ key: 'mod+enter', label: 'Analyze while editing', allowInInputs: true, run: () => app.analyze('shortcut') });
  sc.register({ key: 'e', label: 'Toggle edit mode', run: () => app.setEditing(!app.editor.editable) });
  sc.register({ key: 'escape', label: 'Leave the editor / close the explanation', allowInInputs: true, when: () => document.activeElement === app.editor.ta || !!app.detail.current, run: () => { if (document.activeElement === app.editor.ta) { app.editor.ta.blur(); app.setEditing(false); } else app.tree.select(null); } });
  sc.register({ key: 'i', label: 'Create the recommended index', run: () => app.createFromAdvice() });
  sc.register({ key: 'x', label: 'Reset indexes to the example', run: app.resetIndexes });
  sc.register({ key: 'c', label: 'Copy explain() JSON', run: app.copyExplain });
  sc.register({ key: ['=', '+'], label: 'Zoom in', run: () => app.tree.zoomBy(1.25) });
  sc.register({ key: '-', label: 'Zoom out', run: () => app.tree.zoomBy(0.8) });
  sc.register({ key: '0', label: 'Fit the plan to view', run: () => app.tree.reset() });
  sc.register({ key: 'g', label: 'Focus the plan root (then arrow keys walk the tree)', run: () => { const r = app.engine.result; if (r) app.tree.focusNode(r.plan.root.id); } });

  /* ---------- go ---------- */
  const fromUrl = new URLSearchParams(location.search).get('preset');
  const start = [fromUrl, app.store.get('preset')].find((id) => id && MA.presets.byId(id)) || MA.presets.DEFAULT_ID;
  app.engine.loadPreset(start);
  MA.app = { engine: app.engine, tree: app.tree, editor: app.editor, detail: app.detail, indexes: app.indexes, metrics: app.metrics, presetBar: app.presetBar, loadPreset: app.loadPreset, analyze: app.analyze, setEditing: app.setEditing };
});

/* ---- js/main.js ---- */
/**
 * MongoQuery Architect composition root: wires the pure engine (core/) to the
 * views (ui/), registers keyboard shortcuts and persists the last example.
 * Nothing here computes a plan; it only connects events.
 */
JB.dom.ready(() => {
  const app = {}; // what the parts share: views, state and actions
  const { main } = JB.pg.mongoArchitect;
  [main.actions, main.views, main.events, main.controls, main.shortcuts].forEach((install) => install(app));
});
