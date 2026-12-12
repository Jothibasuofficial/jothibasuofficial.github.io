/**
 * Pattern heads: hand-written score rules that imitate behaviours found in
 * trained transformers (previous-token heads, syntactic heads, coreference).
 * Each returns raw scores (logits) S[i][j] = how much query i wants key j;
 * attention.js turns them into probabilities with a softmax.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.attentionSandbox.patterns', function (JB) {
    const lexicon = JB.require('pg.attentionSandbox.lexicon');

    const clean = (w) => String(w || '').toLowerCase().replace(/^##/, '').replace(/[^\p{L}\p{N}'’]/gu, '');
    const POS_ORDER = ['det', 'pron', 'prep', 'conj', 'adv', 'adj', 'verb', 'noun'];

    /** Part of speech from the toy lexicon, then suffix heuristics; 'punct' for symbols. */
    function posOf(word) {
      const w = clean(word);
      if (!w) return 'punct';
      for (const p of POS_ORDER) if (lexicon.POS[p].includes(w)) return p;
      if (/^\d+$/.test(w)) return 'num';
      if (/ly$/.test(w)) return 'adv';
      if (/(ed|ing)$/.test(w)) return 'verb';
      if (/(ous|ful|ive|able|ible|al)$/.test(w)) return 'adj';
      return 'noun';
    }

    function groupsOf(word) {
      const w = clean(word);
      return Object.keys(lexicon.GROUPS).filter((g) => lexicon.GROUPS[g].includes(w));
    }

    const isNounish = (p) => p === 'noun' || p === 'pron';

    /** Index of the first noun at or after `from`, or -1. */
    function nextNoun(tags, from) {
      for (let k = from; k < tags.length; k++) if (tags[k] === 'noun') return k;
      return -1;
    }

    const RULES = {
      /** Closeness decay, plus noun/pronoun -> verb and modifier -> head-noun bonuses. */
      syntactic(tokens, tags) {
        const n = tokens.length;
        const target = tags.map((t, i) => ((t === 'adj' || t === 'det') ? nextNoun(tags, i + 1) : -1));
        return tokens.map((_, i) => tokens.map((__, j) => {
          let s = Math.exp(-Math.abs(i - j) * 0.9);
          if (isNounish(tags[i]) && tags[j] === 'verb') s += 2.0;
          if (target[i] === j) s += 2.0;
          return n ? s : 0;
        }));
      },
      /** Shared theme -> 2.4; pronoun -> earlier (animate) noun -> 2.4 / 1.2; else 0.2. */
      semantic(tokens, tags) {
        const groups = tokens.map((t) => new Set(groupsOf(t.word)));
        const words = tokens.map((t) => clean(t.word));
        return tokens.map((_, i) => tokens.map((__, j) => {
          for (const g of groups[i]) if (groups[j].has(g)) return 2.4;
          if (tags[i] === 'pron' && j < i && tags[j] === 'noun') return lexicon.ANIMATE.has(words[j]) ? 2.4 : 1.2;
          return 0.2;
        }));
      },
      /** Immediate neighbours 2.5, self 1.0, everything else 0.1. */
      positional(tokens) {
        return tokens.map((_, i) => tokens.map((__, j) => (Math.abs(i - j) === 1 ? 2.5 : i === j ? 1.0 : 0.1)));
      },
    };

    /** Raw scores for a pattern head; tags are derived from each token's source word. */
    function scores(headId, tokens) {
      const rule = RULES[headId];
      if (!rule) throw new RangeError('Unknown pattern head "' + headId + '"');
      const tags = tokens.map((t) => posOf(t.word));
      return rule(tokens, tags);
    }

    return { posOf, groupsOf, scores, RULES: Object.keys(RULES) };
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
