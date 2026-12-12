/**
 * Tokenizer: text -> tokens with character offsets and stable toy ids.
 * Pure and deterministic. Three modes:
 *   word     split on whitespace (punctuation stays attached), the original behaviour
 *   punct    words and each punctuation mark become separate tokens
 *   subword  toy WordPiece: known words stay whole, rare long words split into
 *            prefix / stem / suffix pieces; continuation pieces start with "##"
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.attentionSandbox.tokenizer', function (JB) {
    const config = JB.require('pg.attentionSandbox.config');
    const lexicon = JB.require('pg.attentionSandbox.lexicon');

    const MODES = config.TOKENIZERS.map((t) => t.id);
    const WORD_RE = /\S+/g;
    const PUNCT_RE = /[\p{L}\p{N}'’]+|[^\s\p{L}\p{N}]/gu;
    const LETTERS_RE = /^\p{L}+$/u;

    /** 32-bit FNV-1a hash: stable ids and seeds without a real vocabulary. */
    function hash(str) {
      let h = 0x811c9dc5;
      const s = String(str);
      for (let i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 0x01000193) >>> 0;
      }
      return h >>> 0;
    }

    const tokenId = (text) => hash(text.toLowerCase()) % config.VOCAB_SIZE;

    /** Split one word into WordPiece-style pieces; returns [{ text, offset }]. */
    function splitWord(word) {
      const lower = word.toLowerCase();
      if (word.length < 6 || !LETTERS_RE.test(word) || lexicon.KNOWN.has(lower)) return [{ text: word, offset: 0 }];
      let start = 0;
      let end = word.length;
      const head = [];
      const tail = [];
      const pre = lexicon.PREFIXES.find((p) => lower.startsWith(p) && end - p.length >= 4);
      if (pre) { head.push({ text: word.slice(0, pre.length), offset: 0 }); start = pre.length; }
      for (let guard = 0; guard < 3; guard++) {
        const stemLen = end - start;
        const suf = lexicon.SUFFIXES.find((s) => lower.slice(start, end).endsWith(s) && stemLen - s.length >= 3 &&
          !(s === 's' && /[su]$/.test(lower.slice(start, end - 1))));
        if (!suf) break;
        tail.unshift({ text: word.slice(end - suf.length, end), offset: end - suf.length });
        end -= suf.length;
      }
      const stem = { text: word.slice(start, end), offset: start };
      return head.concat([stem], tail);
    }

    /**
     * @param {string} text
     * @param {'word'|'punct'|'subword'} [mode]
     * @param {{ max?: number }} [opts]
     * @returns {{ tokens: Array<{index:number,text:string,word:string,start:number,end:number,id:number,piece:boolean}>, total: number, truncated: boolean, mode: string }}
     */
    function tokenize(text, mode, opts) {
      const m = MODES.includes(mode) ? mode : 'word';
      const max = (opts && opts.max) || config.MAX_TOKENS;
      const src = String(text == null ? '' : text);
      const out = [];
      const re = m === 'word' ? WORD_RE : PUNCT_RE;
      re.lastIndex = 0;
      let match;
      while ((match = re.exec(src))) {
        const w = match[0];
        const pieces = m === 'subword' ? splitWord(w) : [{ text: w, offset: 0 }];
        pieces.forEach((p, k) => {
          const shown = k > 0 ? '##' + p.text : p.text;
          out.push({ text: shown, word: w.toLowerCase(), start: match.index + p.offset, end: match.index + p.offset + p.text.length, id: tokenId(shown), piece: k > 0 });
        });
      }
      const total = out.length;
      const tokens = out.slice(0, max).map((t, index) => Object.assign({ index }, t));
      return { tokens, total, truncated: total > max, mode: m };
    }

    return { tokenize, splitWord, hash, tokenId, MODES };
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
