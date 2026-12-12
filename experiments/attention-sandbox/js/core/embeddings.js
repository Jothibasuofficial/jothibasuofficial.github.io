/**
 * Toy embeddings. NOT from a trained model: each token gets a deterministic
 * pseudo-random vector (seeded by its text), nudged toward shared "theme" and
 * part-of-speech directions from the toy lexicon so related words land near
 * each other. Sinusoidal positional encodings (Vaswani et al., 2017) are added
 * to form the transformer input X = E + PE.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.attentionSandbox.embeddings', function (JB) {
    const config = JB.require('pg.attentionSandbox.config');
    const { hash } = JB.require('pg.attentionSandbox.tokenizer');
    const patterns = JB.require('pg.attentionSandbox.patterns');
    const la = JB.require('pg.attentionSandbox.linalg');

    /** Meaning vector for one token (position-free). */
    function tokenVector(token, d) {
      const dim = d || config.D_MODEL;
      let v = la.gaussian(hash('tok:' + token.text.toLowerCase()), dim, 0.55);
      patterns.groupsOf(token.word).forEach((g) => { v = la.add(v, la.gaussian(hash('group:' + g), dim, 1)); });
      v = la.add(v, la.gaussian(hash('pos:' + patterns.posOf(token.word)), dim, 0.35));
      return v;
    }

    /** PE(pos, 2k) = sin(pos / 10000^(2k/d)),  PE(pos, 2k+1) = cos(pos / 10000^(2k/d)). */
    function positional(pos, d) {
      const dim = d || config.D_MODEL;
      const out = new Array(dim);
      for (let k = 0; k < dim; k += 2) {
        const freq = Math.pow(10000, k / dim);
        out[k] = Math.sin(pos / freq);
        if (k + 1 < dim) out[k + 1] = Math.cos(pos / freq);
      }
      return out;
    }

    /** Embed a token list. Returns { E, PE, X } (each n x d). */
    function embed(tokens, opts) {
      const d = (opts && opts.dModel) || config.D_MODEL;
      const peScale = opts && opts.peScale != null ? opts.peScale : config.PE_SCALE;
      const E = tokens.map((t) => tokenVector(t, d));
      const PE = tokens.map((_, i) => la.scale(positional(i, d), peScale));
      const X = E.map((e, i) => la.add(e, PE[i]));
      return { E, PE, X };
    }

    /** Seeded projection matrix (dIn x dOut), variance-preserving init times `gain`. */
    function projection(name, dIn, dOut, seed, gain) {
      const r = JB.math.rng(hash(name + ':' + (seed == null ? config.SEED : seed)));
      const lim = Math.sqrt(3 / dIn) * (gain == null ? 1 : gain);
      return Array.from({ length: dIn }, () => Array.from({ length: dOut }, () => (r() * 2 - 1) * lim));
    }

    /** Cosine similarity between every pair of meaning vectors. */
    const similarity = (E) => E.map((a) => E.map((b) => la.cosine(a, b)));

    return { tokenVector, positional, embed, projection, similarity };
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
