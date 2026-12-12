/**
 * Tokenizer + parser for mongo-shell literals: relaxed JSON with unquoted keys,
 * single or double quotes, trailing commas, comments, /regex/flags and helper
 * calls such as ISODate("..."), ObjectId("...") and NumberLong(5).
 *
 * Pure and DOM-free. The same token stream drives the editor's syntax
 * highlighting (ui/query-editor.js), so what is coloured is what is parsed.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.mongoArchitect.literal', function () {
    class ParseError extends Error {
      constructor(message, pos) { super(message); this.name = 'ParseError'; this.pos = pos == null ? -1 : pos; }
    }

    /** A typed shell value that is a scalar for query purposes (dates, ids, regexes). */
    class Special {
      constructor(kind, value, extra) { this.kind = kind; this.value = value; if (extra) Object.assign(this, extra); }
      toJSON() {
        if (this.kind === 'regex') return { $regex: this.value, $options: this.flags || '' };
        return { ['$' + this.kind]: this.value };
      }
      toString() { return this.kind === 'regex' ? '/' + this.value + '/' + (this.flags || '') : this.kind + '(' + JSON.stringify(this.value) + ')'; }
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
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
