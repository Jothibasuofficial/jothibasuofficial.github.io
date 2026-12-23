/**
 * AttentionModel: the playground engine. Holds the user's settings, runs the
 * whole toy transformer layer (tokenize -> embed -> Q/K/V -> scores -> softmax
 * -> A·V) synchronously and emits 'change' with the result. DOM-free.
 *
 *   const m = new AttentionModel({ text: 'The cat sat' });
 *   m.on('change', ({ result, changed }) => render(result));
 *   m.set({ head: 'semantic', temperature: 0.5 });
 */
JB.module('pg.attentionSandbox.AttentionModel', (JB) => {
  const config = JB.require('pg.attentionSandbox.config');
  const headsData = JB.require('pg.attentionSandbox.heads');
  const tokenizer = JB.require('pg.attentionSandbox.tokenizer');
  const patterns = JB.require('pg.attentionSandbox.patterns');
  const embeddings = JB.require('pg.attentionSandbox.embeddings');
  const attention = JB.require('pg.attentionSandbox.attention');
  const la = JB.require('pg.attentionSandbox.linalg');
  const AttentionModelReports = JB.require('pg.attentionSandbox.parts.ModelReports');

  const DEFAULTS = Object.freeze({ text: config.DEFAULT_TEXT, tokenizer: 'word', head: headsData.DEFAULT, temperature: config.TEMPERATURE.value, causal: false });
  const KEYS = Object.keys(DEFAULTS);

  /** Coerce a (possibly persisted / user-supplied) state into a valid one. */
  function normalize(s) {
    const T = config.TEMPERATURE;
    const t = Number(s.temperature);
    return {
      text: String(s.text == null ? '' : s.text).slice(0, config.MAX_CHARS),
      tokenizer: tokenizer.MODES.includes(s.tokenizer) ? s.tokenizer : DEFAULTS.tokenizer,
      head: headsData.byId(s.head) ? s.head : DEFAULTS.head,
      temperature: Number.isFinite(t) ? JB.math.round(JB.math.clamp(t, T.min, T.max), 2) : DEFAULTS.temperature,
      causal: !!s.causal,
    };
  }

  class AttentionModel extends AttentionModelReports {
    constructor(state, opts) {
      super();
      const o = Object.assign({ dModel: config.D_MODEL, dK: config.D_K, seed: config.SEED }, opts);
      this.dims = { dModel: o.dModel, dK: o.dK };
      this.W = {
        Q: embeddings.projection('W_Q', o.dModel, o.dK, o.seed, config.W_GAIN),
        K: embeddings.projection('W_K', o.dModel, o.dK, o.seed, config.W_GAIN),
        V: embeddings.projection('W_V', o.dModel, o.dK, o.seed, 1),
      };
      this.state = normalize(Object.assign({}, DEFAULTS, state));
      this.result = this.compute();
    }

    /** Merge a patch; recompute and emit 'change' only if something actually changed. */
    set(patch) {
      const next = normalize(Object.assign({}, this.state, patch));
      const changed = KEYS.filter((k) => next[k] !== this.state[k]);
      if (!changed.length) return false;
      this.state = next;
      this.result = this.compute();
      this.emit('change', { state: this.state, result: this.result, changed });
      return true;
    }

    reset() { return this.set(DEFAULTS); }

    /** Run the full layer for the current state. Pure function of state + seeded weights. */
    compute() {
      const s = this.state;
      const tk = tokenizer.tokenize(s.text, s.tokenizer);
      const tokens = tk.tokens.map((t) => Object.assign({}, t, { pos: patterns.posOf(t.word), groups: patterns.groupsOf(t.word) }));
      const { E, PE, X } = embeddings.embed(tokens, { dModel: this.dims.dModel });
      const Q = la.matmul(X, this.W.Q);
      const K = la.matmul(X, this.W.K);
      const V = la.matmul(X, this.W.V);
      const opts = { temperature: s.temperature, causal: s.causal };

      const heads = {};
      headsData.PATTERN_IDS.forEach((id) => {
        const scores = id === 'random' ? attention.scaledScores(Q, K) : patterns.scores(id, tokens);
        heads[id] = { scores, weights: attention.weights(scores, opts) };
      });
      heads.mean = { scores: null, weights: attention.mean(headsData.PATTERN_IDS.map((id) => heads[id].weights)) };

      const current = heads[s.head];
      return {
        state: s,
        tokens, total: tk.total, truncated: tk.truncated,
        E, PE, X, Q, K, V,
        heads,
        scores: current.scores,
        weights: current.weights,
        output: attention.apply(current.weights, V),
        entropy: current.weights.map(attention.entropy),
        map: la.pca2(E),
        similarity: embeddings.similarity(E),
      };
    }
  }

  AttentionModel.DEFAULTS = DEFAULTS;
  AttentionModel.normalize = normalize;
  return AttentionModel;
});
