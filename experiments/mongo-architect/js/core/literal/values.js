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
