/** Readings of a computed matrix. */
JB.module('pg.attentionSandbox.parts.ModelReports', (JB) => {
  const Emitter = JB.require('core.Emitter');
  const config = JB.require('pg.attentionSandbox.config');
  const headsData = JB.require('pg.attentionSandbox.heads');
  const attention = JB.require('pg.attentionSandbox.attention');

  class AttentionModelReports extends Emitter {
    /** Everything the inspector needs about query token i. */
    rowStats(i, k) {
      const r = this.result;
      const row = r.weights[i];
      if (!row) return null;
      return {
        i,
        token: r.tokens[i],
        top: attention.topK(row, k || 5).map((t) => ({ j: t.j, w: t.w, token: r.tokens[t.j] })),
        entropy: r.entropy[i],
        maxEntropy: Math.log2(r.state.causal ? i + 1 : row.length),
        sum: row.reduce((a, b) => a + b, 0),
        output: r.output[i],
      };
    }

    /** Mean row entropy (bits) for the whole matrix. */
    meanEntropy() {
      const e = this.result.entropy;
      return e.length ? e.reduce((a, b) => a + b, 0) / e.length : 0;
    }

    /** Current weight matrix as CSV (rows = queries, columns = keys). */
    toCSV(dp) {
      const r = this.result;
      const q = (s) => (/[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s);
      const head = ['query \\ key'].concat(r.tokens.map((t) => q(t.text))).join(',');
      const rows = r.weights.map((row, i) => [q(r.tokens[i].text)].concat(row.map((w) => w.toFixed(dp == null ? 4 : dp))).join(','));
      return [head].concat(rows).join('\n');
    }

    /** Stage plan for the animated "Run" pipeline: progress, base delay and log lines. */
    pipelinePlan() {
      const r = this.result;
      const s = r.state;
      if (!r.tokens.length) return null;
      const head = headsData.byId(s.head);
      const tkLabel = config.TOKENIZERS.find((t) => t.id === s.tokenizer).label;
      const n = r.tokens.length;
      const formula = s.head === 'random' ? 'Q·Kᵀ/√' + this.dims.dK : s.head === 'mean' ? 'mean of 4 heads' : 'pattern scores';
      const msgs = {
        tokenize: [['INFO', 'Streaming sentence vectors into the sandbox pipeline…'],
          ['INFO', 'Tokenizer (' + tkLabel + ') produced ' + n + ' token' + (n === 1 ? '' : 's') + (r.truncated ? ' (first ' + n + ' of ' + r.total + ')' : '')]],
        embed: [['COMPUTE', 'Embedded ' + n + ' × ' + this.dims.dModel + ' toy vectors + sinusoidal positions; projected to Q, K, V (d_k = ' + this.dims.dK + ')']],
        attend: [['COMPUTE', head.name + ': softmax(' + formula + ' / T=' + s.temperature.toFixed(2) + ')' + (s.causal ? ' with causal mask' : '') + ' → ' + n + '×' + n + ' weights']],
        done: [['SUCCESS', 'Matrix stabilised. Every row sums to 1; hover a token to trace its attention.']],
      };
      return config.PIPELINE.map((st) => ({ id: st.id, progress: st.progress, delay: st.delay, logs: msgs[st.id].map(([type, msg]) => ({ type, msg })) }));
    }
  }

  return AttentionModelReports;
});
