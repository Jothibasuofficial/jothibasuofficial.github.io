/*! Built from the parts listed in bundle.json. Edit those, then run "npm run build". */
'use strict';

/* ---- js/data/config.js ---- */
/**
 * Attention sandbox constants: model sizes, control ranges, pipeline timing.
 * The only place these numbers live; core and UI read them from here.
 */
JB.module('pg.attentionSandbox.config', () => {
  return Object.freeze({
    /** Width of every toy embedding vector (real models use 768 to 12,288). */
    D_MODEL: 16,
    /** Width of each head's query/key/value vectors. */
    D_K: 8,
    /** Hard cap so the matrix stays readable (24 x 24 = 576 weights). */
    MAX_TOKENS: 24,
    /** Characters accepted by the sentence input. */
    MAX_CHARS: 160,
    /** Size of the pretend vocabulary used to derive token ids. */
    VOCAB_SIZE: 32000,
    /** Seed for the W_Q / W_K / W_V projection matrices. */
    SEED: 1337,
    /** Scale applied to sinusoidal positional encodings before they are added to embeddings. */
    PE_SCALE: 0.5,
    /** Gain applied to the random projection matrices of the untrained head. */
    W_GAIN: 1.3,
    /** Cosine similarity above which the embedding map draws a neighbour line. */
    SIMILARITY_EDGE: 0.3,
    DEFAULT_TEXT: 'The heavy keys opened the dark lock',
    TEMPERATURE: Object.freeze({ min: 0.1, max: 3, step: 0.05, value: 1 }),
    SPEED: Object.freeze({ min: 0.5, max: 2, step: 0.1, value: 1 }),
    TOKENIZERS: Object.freeze([
      Object.freeze({ id: 'word', label: 'Words', hint: 'Split on whitespace; punctuation stays attached' }),
      Object.freeze({ id: 'punct', label: 'Punct', hint: 'Words and punctuation marks become separate tokens' }),
      Object.freeze({ id: 'subword', label: 'Subword', hint: 'Toy WordPiece: rare words break into ## pieces' }),
    ]),
    /** Staged pipeline played by Run: progress % and base delay (ms, divided by the speed control). */
    PIPELINE: Object.freeze([
      Object.freeze({ id: 'tokenize', progress: 10, delay: 0 }),
      Object.freeze({ id: 'embed', progress: 40, delay: 250 }),
      Object.freeze({ id: 'attend', progress: 75, delay: 250 }),
      Object.freeze({ id: 'done', progress: 100, delay: 200 }),
    ]),
    LOG_LIMIT: 40,
    STORE_KEY: 'jb.attention-sandbox',
  });
});

/* ---- js/data/heads.js ---- */
/**
 * Attention heads ("lenses") and their plain-English copy.
 * `kind: 'pattern'` heads score pairs with hand-written rules that imitate
 * behaviours researchers observe in trained models; `kind: 'qk'` computes a real
 * Q·Kᵀ/√d_k with seeded random weights; `kind: 'mean'` averages the others.
 * Copy uses *word* for emphasis (rendered as <em> after escaping).
 */
JB.module('pg.attentionSandbox.heads', () => {
  const INTRO = 'Think of this like a *lively cocktail party*. Words are guests. When someone speaks, notice who they make eye contact with to understand the full conversation context.';

  const HEADS = [
    {
      id: 'syntactic', key: '1', kind: 'pattern', icon: 'fa-diagram-project',
      name: 'Grammar structure', hint: 'Verb + noun',
      analogy: { title: 'Grammar rules analogy', icon: 'fa-palette', text: 'The model connects actions to targets. It tracks how descriptors (like *heavy* or *dark*) lock focus directly onto the items they modify.' },
      how: 'Score = e^(−0.9·|i−j|) for closeness, +2 when a noun or pronoun looks at a verb, +2 when a determiner or adjective looks at the noun it modifies.',
    },
    {
      id: 'semantic', key: '2', kind: 'pattern', icon: 'fa-brain',
      name: 'Conceptual logic', hint: 'Deep meanings',
      analogy: { title: 'Concept matching analogy', icon: 'fa-brain', text: 'The AI groups words belonging to the same story. Notice how *keys*, *opened* and *lock* form an invisible connection loop because they describe an unlock sequence.' },
      how: 'Score = 2.4 when two words share a theme in the toy lexicon, or when a pronoun looks back at a noun it may refer to; 0.2 otherwise.',
    },
    {
      id: 'positional', key: '3', kind: 'pattern', icon: 'fa-arrows-left-right',
      name: 'Word order', hint: 'Proximity bias',
      analogy: { title: 'Proximity bias analogy', icon: 'fa-ruler-horizontal', text: 'The model defaults to observing direct neighbours. Words that are sitting physically close together look at each other first.' },
      how: 'Score = 2.5 for the immediate neighbours, 1.0 for the word itself, 0.1 for everything else.',
    },
    {
      id: 'random', key: '4', kind: 'qk', icon: 'fa-dice',
      name: 'Chaotic / unfocused', hint: 'Untrained Q·Kᵀ',
      analogy: { title: 'Stochastic exploration analogy', icon: 'fa-dice', text: 'This simulates raw potential. Before the network practises learning patterns, connections fire like randomised biological synapses.' },
      how: 'Real scaled dot-product attention, Q·Kᵀ/√d_k, with seeded random W_Q and W_K: this is what a head looks like before training.',
    },
    {
      id: 'mean', key: '5', kind: 'mean', icon: 'fa-layer-group',
      name: 'All heads', hint: 'Multi-head mean',
      analogy: { title: 'Committee analogy', icon: 'fa-people-group', text: 'Real transformers run many heads *in parallel*, each with its own lens. This view averages the four maps so you can see where they agree.' },
      how: 'Mean of the four heads’ weight matrices. A real layer concatenates each head’s output and mixes them with a learned W_O.',
    },
  ];

  const byId = (id) => HEADS.find((h) => h.id === id) || null;
  const ids = () => HEADS.map((h) => h.id);
  const PATTERN_IDS = HEADS.filter((h) => h.kind !== 'mean').map((h) => h.id);

  return { INTRO, HEADS, byId, ids, PATTERN_IDS, DEFAULT: 'syntactic' };
});

/* ---- js/data/presets.js ---- */
/**
 * Preset sentences. Each one shows off a different head; the first is the
 * original sandbox sentence and the default on first visit.
 */
JB.module('pg.attentionSandbox.presets', () => {
  return Object.freeze([
    { id: 'lock', label: 'Keys & lock', text: 'The heavy keys opened the dark lock', note: 'Descriptors attach to nouns; keys, opened and lock share a theme.' },
    { id: 'cat', label: 'Pronoun “it”', text: 'The cat sat on the mat because it was tired', note: '“it” looks back at the animal it refers to.' },
    { id: 'river', label: 'River bank', text: 'She sat on the river bank and watched the water', note: '“bank” sits with river and water here.' },
    { id: 'money', label: 'Money bank', text: 'The bank raised interest rates again', note: 'Same word, different neighbours: “bank” joins money words.' },
    { id: 'code', label: 'Bug fix', text: 'The old programmer quickly fixed the broken code', note: 'Subjects and objects lock onto the verb.' },
    { id: 'subword', label: 'Subwords', text: 'Unbelievably, transformers learned tokenization quickly!', note: 'Try the Subword tokenizer: rare words split into ## pieces.' },
  ].map(Object.freeze));
});

/* ---- js/data/lexicon.js ---- */
/**
 * Toy lexicon: a tiny hand-written dictionary of parts of speech and themes.
 * Real models learn these relationships from billions of words; the sandbox
 * hard-codes a few hundred so the pattern heads have something to work with.
 * Unknown words fall back to suffix heuristics (see core/patterns.js).
 */
JB.module('pg.attentionSandbox.lexicon', () => {
  const words = (s) => s.trim().split(/\s+/);

  const POS = {
    det: words('the a an this that these those his her its their my your our some every each no any'),
    pron: words('it he she they we i you him them us me itself himself herself'),
    prep: words('on in into onto by with at from to of for over under through near behind across about after before'),
    conj: words('and or but because so while although if when then'),
    adv: words('quickly slowly softly again very really now always never'),
    adj: words('heavy dark old cold broken tired small big quick bright red new warm quiet loud happy sad tall long green sharp soft hot young huge tiny brave empty full rusty clever'),
    verb: words('opened open opens unlocked unlock locked closed close sat sit sits slept sleep was is are were be been raised raise ran run learn learned learns matter matters saw see ate eat wrote write writes read jumped chased found made built broke drank drink poured pour watched watch fixed fix fixes chases barked flew swam'),
    noun: words('keys key lock locks door doors gate safe cat cats dog dogs bird fish horse mouse mat bed chair water river bank glass cup sea rain money rates interest loan programmer code bug computer model words word tokens token attention transformers transformer sentence ball park house street city king queen man woman boy girl child'),
  };

  /** Themes used by the semantic head and to pull related embeddings together. */
  const GROUPS = {
    access: words('key keys lock locks locked unlock unlocked opened open opens door doors gate safe closed close'),
    qualities: words('heavy dark bright cold hot warm old new broken sharp soft rusty'),
    animals: words('cat cats dog dogs bird fish horse mouse barked chases chased'),
    rest: words('sat sit sits slept sleep tired mat bed chair'),
    water: words('water river bank poured pour glass cup drank drink sea rain swam watched'),
    money: words('bank money rates interest loan raised paid'),
    code: words('programmer code bug fixed fix fixes computer broken'),
    language: words('transformers transformer learn learned learns words word tokens token attention model sentence tokenization'),
    people: words('she he they man woman boy girl child king queen programmer'),
  };

  /** Nouns a personal pronoun is likely to refer to (used for the coreference rule). */
  const ANIMATE = new Set(GROUPS.animals.concat(GROUPS.people).concat(words('programmer')));

  /** Subword pieces for the toy WordPiece tokenizer (longest first). */
  const PREFIXES = words('trans under over dis pre un re');
  const SUFFIXES = words('ization ational ously ingly ation ness ment ably able ible less ful ing ers est ize ion ly ed er s');

  const KNOWN = new Set(Object.values(POS).flat());

  return { POS, GROUPS, ANIMATE, PREFIXES, SUFFIXES, KNOWN };
});

/* ---- js/core/tokenizer.js ---- */
/**
 * Tokenizer: text -> tokens with character offsets and stable toy ids.
 * Pure and deterministic. Three modes:
 *   word     split on whitespace (punctuation stays attached), the original behaviour
 *   punct    words and each punctuation mark become separate tokens
 *   subword  toy WordPiece: known words stay whole, rare long words split into
 *            prefix / stem / suffix pieces; continuation pieces start with "##"
 */
JB.module('pg.attentionSandbox.tokenizer', (JB) => {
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

/* ---- js/core/linalg.js ---- */
/**
 * Tiny dense linear algebra on plain arrays (row-major number[][]).
 * Enough for a 24-token, 16-dimension toy transformer; no allocation tricks.
 */
JB.module('pg.attentionSandbox.linalg', (JB) => {
  const zeros = (r, c) => Array.from({ length: r }, () => new Array(c).fill(0));
  const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
  const norm = (a) => Math.sqrt(dot(a, a));
  const add = (a, b) => a.map((v, i) => v + b[i]);
  const scale = (a, k) => a.map((v) => v * k);
  const cosine = (a, b) => { const d = norm(a) * norm(b); return d ? dot(a, b) / d : 0; };
  const transpose = (M) => (M.length ? M[0].map((_, j) => M.map((row) => row[j])) : []);

  /** A (n x k) · B (k x m) -> n x m */
  function matmul(A, B) {
    const n = A.length, k = B.length, m = k ? B[0].length : 0;
    const C = zeros(n, m);
    for (let i = 0; i < n; i++) for (let p = 0; p < k; p++) { const a = A[i][p]; if (a) for (let j = 0; j < m; j++) C[i][j] += a * B[p][j]; }
    return C;
  }

  /** Deterministic standard-normal vector (Box-Muller over JB.math.rng). */
  function gaussian(seed, d, sd) {
    const r = JB.math.rng(seed);
    const out = new Array(d);
    for (let i = 0; i < d; i += 2) {
      const u = Math.max(r(), 1e-12), v = r();
      const mag = Math.sqrt(-2 * Math.log(u)) * (sd == null ? 1 : sd);
      out[i] = mag * Math.cos(2 * Math.PI * v);
      if (i + 1 < d) out[i + 1] = mag * Math.sin(2 * Math.PI * v);
    }
    return out;
  }

  /**
   * Project rows onto their top-2 principal components (power iteration with
   * deflation, deterministic start). Returns [[x, y], ...]; each axis rescaled to [-1, 1].
   */
  function pca2(rows) {
    const n = rows.length;
    if (!n) return [];
    const d = rows[0].length;
    const mean = new Array(d).fill(0);
    rows.forEach((r) => r.forEach((v, j) => { mean[j] += v / n; }));
    const X = rows.map((r) => r.map((v, j) => v - mean[j]));
    let C = zeros(d, d);
    X.forEach((r) => { for (let a = 0; a < d; a++) for (let b = 0; b < d; b++) C[a][b] += r[a] * r[b]; });
    const comps = [];
    for (let c = 0; c < 2; c++) {
      let v = new Array(d).fill(0).map((_, j) => 1 / Math.sqrt(d) + (j === c ? 0.5 : 0));
      let lambda = 0;
      for (let it = 0; it < 80; it++) {
        const w = C.map((row) => dot(row, v));
        const len = norm(w);
        if (len < 1e-12) { lambda = 0; break; }
        v = w.map((x) => x / len);
        lambda = len;
      }
      // Sign convention: largest-magnitude component positive, so the layout does not mirror between renders.
      let big = 0;
      v.forEach((x, j) => { if (Math.abs(x) > Math.abs(v[big])) big = j; });
      if (v[big] < 0) v = v.map((x) => -x);
      comps.push({ v, lambda });
      C = C.map((row, a) => row.map((val, b) => val - lambda * v[a] * v[b]));
    }
    const pts = X.map((r) => comps.map((c) => (c.lambda > 1e-9 ? dot(r, c.v) : 0)));
    // Centre each axis on its range and rescale it to [-1, 1] so the cloud fills the plot.
    const fit = [0, 1].map((a) => {
      const vals = pts.map((p) => p[a]);
      const lo = Math.min(...vals), hi = Math.max(...vals);
      return { mid: (lo + hi) / 2, half: (hi - lo) / 2 };
    });
    return pts.map((p) => fit.map((f, a) => (f.half > 1e-9 ? (p[a] - f.mid) / f.half : 0)));
  }

  return { zeros, dot, norm, add, scale, cosine, transpose, matmul, gaussian, pca2 };
});

/* ---- js/core/patterns.js ---- */
/**
 * Pattern heads: hand-written score rules that imitate behaviours found in
 * trained transformers (previous-token heads, syntactic heads, coreference).
 * Each returns raw scores (logits) S[i][j] = how much query i wants key j;
 * attention.js turns them into probabilities with a softmax.
 */
JB.module('pg.attentionSandbox.patterns', (JB) => {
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

/* ---- js/core/embeddings.js ---- */
/**
 * Toy embeddings. NOT from a trained model: each token gets a deterministic
 * pseudo-random vector (seeded by its text), nudged toward shared "theme" and
 * part-of-speech directions from the toy lexicon so related words land near
 * each other. Sinusoidal positional encodings (Vaswani et al., 2017) are added
 * to form the transformer input X = E + PE.
 */
JB.module('pg.attentionSandbox.embeddings', (JB) => {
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

/* ---- js/core/attention.js ---- */
/**
 * Scaled dot-product attention, the core of a transformer:
 *   Attention(Q, K, V) = softmax(Q·Kᵀ / √d_k) · V
 * plus the helpers the UI reads (temperature, causal mask, entropy, mean of heads).
 */
JB.module('pg.attentionSandbox.attention', (JB) => {
  const la = JB.require('pg.attentionSandbox.linalg');

  /** Q·Kᵀ / √d_k  (n x n). */
  function scaledScores(Q, K) {
    const dk = Q.length ? Q[0].length : 1;
    const s = 1 / Math.sqrt(dk);
    return Q.map((q) => K.map((k) => la.dot(q, k) * s));
  }

  /**
   * Row-wise softmax with temperature T (divides the logits) and an optional
   * causal mask (query i may only see keys j <= i, as in GPT-style decoders).
   */
  function weights(scores, opts) {
    const T = Math.max((opts && opts.temperature) || 1, 1e-3);
    const causal = !!(opts && opts.causal);
    return scores.map((row, i) => {
      const masked = causal ? row.map((v, j) => (j > i ? -Infinity : v)) : row;
      return JB.math.softmax(masked, T);
    });
  }

  /** A·V: each output row is the attention-weighted mix of value vectors. */
  const apply = (A, V) => la.matmul(A, V);

  /** Shannon entropy of a probability row, in bits (0 = laser focus, log2 n = uniform). */
  const entropy = (row) => row.reduce((h, p) => (p > 0 ? h - p * Math.log2(p) : h), 0);

  /** Element-wise mean of equally sized matrices. */
  function mean(mats) {
    if (!mats.length) return [];
    return mats[0].map((row, i) => row.map((_, j) => mats.reduce((s, M) => s + M[i][j], 0) / mats.length));
  }

  /** Indices of the k largest values in a row, highest first. */
  function topK(row, k) {
    return row.map((w, j) => ({ j, w })).sort((a, b) => b.w - a.w || a.j - b.j).slice(0, k);
  }

  return { scaledScores, weights, apply, entropy, mean, topK };
});

/* ---- js/core/model/reports.js ---- */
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

/* ---- js/core/model.js ---- */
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

/* ---- js/ui/util.js ---- */
/**
 * Small UI helpers shared by the attention views: theme colours for canvas,
 * safe *emphasis* rendering for copy, and number formatting.
 */
JB.module('pg.attentionSandbox.ui', (JB) => {
  /** Resolve design tokens to concrete colours (canvas cannot read var()). Call again on theme change. */
  function palette() {
    const cs = getComputedStyle(document.documentElement);
    const v = (n, fb) => (cs.getPropertyValue(n) || '').trim() || fb;
    return {
      accent: v('--jb-accent', '#1447e6'),
      accent2: v('--jb-accent-2', '#ee1e9e'),
      text: v('--jb-text', '#11111c'),
      muted: v('--jb-muted', '#5a5a70'),
      subtle: v('--jb-subtle', '#8b8ba0'),
      line: v('--jb-line', '#e7e7ef'),
      lineStrong: v('--jb-line-strong', '#d5d5e0'),
      surface: v('--jb-surface', '#f9f9fc'),
      elevated: v('--jb-elevated', '#ffffff'),
      mono: v('--jb-mono', 'monospace'),
    };
  }

  /** Escape, then turn *word* into <em>word</em>. */
  const emph = (s) => JB.dom.esc(s).replace(/\*([^*]+)\*/g, '<em>$1</em>');

  const pct = (w, dp) => (w * 100).toFixed(dp == null ? 1 : dp) + '%';

  /** Shorten a label to fit `max` characters. */
  const clip = (s, max) => (s.length <= max ? s : s.slice(0, Math.max(1, max - 1)) + '…');

  return { palette, emph, pct, clip };
});

/* ---- js/ui/controls/state.js ---- */
/** Keeping the controls in step with the model. */
JB.module('pg.attentionSandbox.parts.ControlsState', (JB) => {
  const Component = JB.require('core.Component');
  const { replay } = JB.require('dom');
  const config = JB.require('pg.attentionSandbox.config');
  const presets = JB.require('pg.attentionSandbox.presets');

  const fill = (input) => {
    const lo = +input.min, hi = +input.max;
    input.style.setProperty('--fill', (((+input.value - lo) / (hi - lo)) * 100).toFixed(1) + '%');
  };

  class ControlsState extends Component {
    onHeadKey(e) {
      const dir = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (!dir) return;
      e.preventDefault();
      e.stopPropagation();
      const idx = this.headBtns.findIndex((b) => b.getAttribute('aria-checked') === 'true');
      const next = this.headBtns[(idx + dir + this.headBtns.length) % this.headBtns.length];
      next.focus();
      this.emit('patch', { head: next.dataset.head });
    }

    updateChars() { this.chars.textContent = this.input.value.length + '/' + config.MAX_CHARS; }

    moveThumb() {
      const on = this.tokBtns.find((b) => b.getAttribute('aria-pressed') === 'true') || this.tokBtns[0];
      this.thumb.style.width = on.offsetWidth + 'px';
      this.thumb.style.transform = 'translateX(' + (on.offsetLeft - 3) + 'px)';
    }

    paintSpeed(v) { fill(this.speed); this.speedOut.textContent = v.toFixed(1) + '×'; }

    /** Reflect model state (and speed) into the controls. */
    sync(state, speed) {
      if (this.input.value !== state.text && document.activeElement !== this.input) this.input.value = state.text;
      this.updateChars();
      this.tokBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tokenizer === state.tokenizer)));
      this.tokHint.textContent = config.TOKENIZERS.find((t) => t.id === state.tokenizer).hint;
      this.moveThumb();
      this.headBtns.forEach((b) => {
        const on = b.dataset.head === state.head;
        b.setAttribute('aria-checked', String(on));
        b.tabIndex = on ? 0 : -1;
      });
      if (+this.temp.value !== state.temperature) this.temp.value = state.temperature;
      fill(this.temp);
      const tText = state.temperature.toFixed(2);
      if (this.tempOut.textContent !== tText) { this.tempOut.textContent = tText; replay(this.tempOut, 'as-pop'); }
      this.causal.checked = state.causal;
      if (speed != null) { this.speed.value = speed; this.paintSpeed(speed); }
      this.presetBtns.forEach((b) => {
        const on = presets.find((p) => p.id === b.dataset.preset).text === state.text;
        b.classList.toggle('active', on);
        b.setAttribute('aria-pressed', String(on));
      });
    }

    setCount(n, total) {
      this.count.textContent = n + ' token' + (n === 1 ? '' : 's') + (total > n ? ' (cap ' + n + ' of ' + total + ')' : '');
      this.count.classList.toggle('is-warn', total > n);
    }

    shake() { replay(this.input, 'jb-anim-shake'); this.input.focus(); }
  }

  return ControlsState;
});

/* ---- js/ui/controls.js ---- */
/**
 * Controls: the sidebar. Renders presets, tokenizer and head pickers from data,
 * reflects model state back into the inputs (sync) and turns user input into
 * intents. Never touches the model directly.
 * Emits 'text' (live, debounced), 'run', 'preset' (id), 'patch' (model patch), 'speed' (number).
 */
JB.module('pg.attentionSandbox.Controls', (JB) => {
  const { h } = JB.require('dom');
  const config = JB.require('pg.attentionSandbox.config');
  const headsData = JB.require('pg.attentionSandbox.heads');
  const presets = JB.require('pg.attentionSandbox.presets');
  const ControlsState = JB.require('pg.attentionSandbox.parts.ControlsState');

  class Controls extends ControlsState {
    static defaults = { debounce: 110 };

    init() {
      const q = (s) => this.el.querySelector(s);
      this.form = q('#as-form');
      this.input = q('#as-input');
      this.chars = q('#as-chars');
      this.count = q('#as-count');
      this.temp = q('#as-temp');
      this.tempOut = q('#as-temp-out');
      this.causal = q('#as-causal');
      this.speed = q('#as-speed');
      this.speedOut = q('#as-speed-out');
      this.tokHint = q('#as-tokenizer-hint');
      this.input.maxLength = config.MAX_CHARS;

      // Data-driven pickers
      this.presetBtns = presets.map((p) => h('button', { type: 'button', class: 'jb-chip', dataset: { preset: p.id }, title: p.text }, p.label));
      q('#as-presets').append(...this.presetBtns);

      this.seg = q('#as-tokenizer');
      this.thumb = h('span', { class: 'jb-seg-thumb', 'aria-hidden': 'true' });
      this.tokBtns = config.TOKENIZERS.map((t) => h('button', { type: 'button', dataset: { tokenizer: t.id }, 'aria-pressed': 'false', 'data-tip': t.hint }, t.label));
      this.seg.append(this.thumb, ...this.tokBtns);

      this.headBtns = headsData.HEADS.map((hd) => h('button', { type: 'button', class: 'as-head', role: 'radio', 'aria-checked': 'false', dataset: { head: hd.id } },
        h('i', { class: 'fa-solid ' + hd.icon, 'aria-hidden': 'true' }),
        h('span', null, h('b', null, hd.name), h('small', null, hd.hint)),
        h('kbd', { class: 'jb-kbd', 'aria-hidden': 'true' }, hd.key)));
      q('#as-heads').append(...this.headBtns);

      [['temp', config.TEMPERATURE], ['speed', config.SPEED]].forEach(([k, r]) => { Object.assign(this[k], { min: r.min, max: r.max, step: r.step }); });

      // Intents
      let timer = 0;
      this.listen(this.form, 'submit', (e) => { e.preventDefault(); clearTimeout(timer); this.emit('run', this.input.value); });
      this.listen(this.input, 'input', () => {
        this.updateChars();
        clearTimeout(timer);
        timer = setTimeout(() => this.emit('text', this.input.value), this.opts.debounce);
      });
      this.addCleanup(() => clearTimeout(timer));
      this.listen(this.el, 'click', '[data-preset]', (e, b) => this.emit('preset', b.dataset.preset));
      this.listen(this.seg, 'click', '[data-tokenizer]', (e, b) => this.emit('patch', { tokenizer: b.dataset.tokenizer }));
      this.listen(this.el, 'click', '[data-head]', (e, b) => this.emit('patch', { head: b.dataset.head }));
      this.listen(q('#as-heads'), 'keydown', (e) => this.onHeadKey(e));
      this.listen(this.temp, 'input', () => this.emit('patch', { temperature: +this.temp.value }));
      this.listen(this.causal, 'change', () => this.emit('patch', { causal: this.causal.checked }));
      this.listen(this.speed, 'input', () => { this.paintSpeed(+this.speed.value); this.emit('speed', +this.speed.value); });
      this.observe(new ResizeObserver(() => this.moveThumb())).observe(this.seg);
    }
  }
  return Controls;
});

/* ---- js/ui/token-strip.js ---- */
/**
 * TokenStrip (L1): one chip per token. Chips are diffed by index + text, so
 * only new tokens pop in while you type. While a token is focused, every chip
 * is tinted by how much attention the focused query pays to it.
 * Emits 'hover' (index | -1) and 'pick' (index).
 */
JB.module('pg.attentionSandbox.TokenStrip', (JB) => {
  const Component = JB.require('core.Component');
  const { h } = JB.require('dom');

  class TokenStrip extends Component {
    init() {
      this.chips = [];
      this.empty = h('p', { class: 'as-tokens-empty' }, 'Type a sentence to see its tokens.');
      this.listen(this.el, 'pointerover', '.as-token', (e, b) => this.emit('hover', +b.dataset.i));
      this.listen(this.el, 'pointerleave', () => this.emit('hover', -1));
      this.listen(this.el, 'focusin', '.as-token', (e, b) => this.emit('hover', +b.dataset.i));
      this.listen(this.el, 'focusout', () => this.emit('hover', -1));
      this.listen(this.el, 'click', '.as-token', (e, b) => this.emit('pick', +b.dataset.i));
    }

    render(result) {
      const tokens = result.tokens;
      let fresh = 0;
      tokens.forEach((t, i) => {
        let chip = this.chips[i];
        if (!chip || chip.dataset.text !== t.text) {
          const next = h('button', {
            type: 'button', class: 'as-token is-new' + (t.piece ? ' is-piece' : ''),
            dataset: { i: String(i), text: t.text },
            'aria-label': 'Token ' + i + ': ' + t.text + ', id ' + t.id + ', ' + t.pos,
          }, h('b', null, String(i)), h('span', null, t.text));
          next.style.setProperty('--d', Math.min(fresh++ * 28, 280) + 'ms');
          next.addEventListener('animationend', () => next.classList.remove('is-new'), { once: true });
          if (chip) chip.replaceWith(next); else this.el.appendChild(next);
          this.chips[i] = chip = next;
        }
        chip.title = 'id ' + t.id + ' · ' + t.pos + (t.groups.length ? ' · ' + t.groups.join(', ') : '');
      });
      this.chips.splice(tokens.length).forEach((c) => c.remove());
      if (!tokens.length) { if (!this.empty.isConnected) this.el.appendChild(this.empty); }
      else if (this.empty.isConnected) this.empty.remove();
    }

    /** @param {number} f focused index  @param {number[]|null} row attention of f  @param {number} pinned */
    setFocus(f, row, pinned) {
      this.chips.forEach((c, j) => {
        c.classList.toggle('is-focus', j === f);
        c.setAttribute('aria-pressed', String(j === pinned));
        if (row && f >= 0) c.style.setProperty('--w', row[j].toFixed(3)); else c.style.removeProperty('--w');
      });
      this.el.classList.toggle('has-focus', f >= 0);
    }
  }
  return TokenStrip;
});

/* ---- js/ui/embedding-map/draw.js ---- */
/** Painting the map. */
JB.module('pg.attentionSandbox.parts.EmbeddingMapDraw', (JB) => {
  const Component = JB.require('core.Component');
  const config = JB.require('pg.attentionSandbox.config');
  const ui = JB.require('pg.attentionSandbox.ui');

  class EmbeddingMapDraw extends Component {
    refreshColors() { this.colors = ui.palette(); this.dirty = true; }

    draw(time) {
      const { ctx, w, h, dpr, colors: c, opts: o } = this;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const innerW = Math.max(1, w - o.pad * 2);
      const innerH = Math.max(1, h - o.padTop - o.padBottom);
      this.nodes.forEach((n, i) => {
        n.px = o.pad + ((n.x + 1) / 2) * innerW + (time ? Math.sin(time + i * 2) * 5 : 0);
        n.py = o.padTop + (1 - (n.y + 1) / 2) * innerH + (time ? Math.cos(time + i * 3) * 3 : 0);
      });

      ctx.font = '600 10px ' + c.mono;
      ctx.fillStyle = c.subtle;
      ctx.textAlign = 'right';
      ctx.fillText('PC1 →', w - 12, h - 10);
      ctx.textAlign = 'left';
      ctx.fillText('↑ PC2', 12, 16);

      // Map the focus onto the first copy of a duplicated token, which carries the label and edges.
      const fn = this.nodes[this.focus];
      const f = fn ? this.nodes.findIndex((n) => n.text.toLowerCase() === fn.text.toLowerCase()) : -1;
      ctx.lineCap = 'round';
      this.edges.forEach((e) => {
        const a = this.nodes[e.i], b = this.nodes[e.j];
        if (!a || !b) return;
        const strength = (e.s - config.SIMILARITY_EDGE) / (1 - config.SIMILARITY_EDGE);
        const on = f >= 0 && (e.i === f || e.j === f);
        ctx.strokeStyle = on ? c.accent2 : c.accent;
        ctx.globalAlpha = (on ? 0.45 + 0.5 * strength : 0.12 + 0.35 * strength) * (f >= 0 && !on ? 0.35 : 1) * Math.min(a.s, b.s);
        ctx.lineWidth = on ? 2.4 : 1;
        ctx.beginPath(); ctx.moveTo(a.px, a.py); ctx.lineTo(b.px, b.py); ctx.stroke();
      });
      ctx.globalAlpha = 1;

      this.nodes.forEach((n, i) => {
        const on = i === f;
        const r = 6 * n.s;
        if (on) { ctx.globalAlpha = 0.18; ctx.fillStyle = c.accent2; ctx.beginPath(); ctx.arc(n.px, n.py, 15, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; }
        ctx.beginPath(); ctx.arc(n.px, n.py, r, 0, Math.PI * 2);
        ctx.fillStyle = on ? c.accent2 : c.accent;
        ctx.globalAlpha = f >= 0 && !on ? 0.55 : 1;
        ctx.fill();
        ctx.lineWidth = 2; ctx.strokeStyle = c.surface; ctx.stroke();
      });

      ctx.font = '700 11px ' + c.mono;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      // Greedy label placement: above, below, right, left; first spot that does not collide wins.
      const placed = [];
      const hits = (r) => placed.some((q) => r.x < q.x + q.w && q.x < r.x + r.w && r.y < q.y + q.h && q.y < r.y + r.h);
      const order = this.nodes.map((n, i) => i).sort((a, b) => (a === f ? -1 : b === f ? 1 : a - b));
      order.forEach((i) => {
        const n = this.nodes[i];
        if (n.dup) return;
        const on = i === f;
        const label = n.label;
        const tw = ctx.measureText(label).width + 12;
        const spots = [[0, -17], [0, 19], [tw / 2 + 12, 0], [-tw / 2 - 12, 0]];
        let lx = n.px, ly = n.py - 17;
        for (const [dx, dy] of spots) {
          const r = { x: n.px + dx - tw / 2, y: n.py + dy - 9, w: tw, h: 18 };
          if (!hits(r)) { lx = n.px + dx; ly = n.py + dy; break; }
        }
        placed.push({ x: lx - tw / 2, y: ly - 9, w: tw, h: 18 });
        ctx.globalAlpha = (f >= 0 && !on ? 0.6 : 1) * n.s;
        ctx.fillStyle = c.elevated;
        ctx.strokeStyle = on ? c.accent2 : c.line;
        ctx.lineWidth = 1;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(lx - tw / 2, ly - 9, tw, 18, 6); else ctx.rect(lx - tw / 2, ly - 9, tw, 18);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = on ? c.accent2 : n.piece ? c.muted : c.text;
        ctx.fillText(label, lx, ly + 0.5);
      });
      ctx.globalAlpha = 1;
      ctx.textBaseline = 'alphabetic';
    }
  }

  return EmbeddingMapDraw;
});

/* ---- js/ui/embedding-map/data.js ---- */
/** Points and hit testing. */
JB.module('pg.attentionSandbox.parts.EmbeddingMapData', (JB) => {
  const config = JB.require('pg.attentionSandbox.config');
  const ui = JB.require('pg.attentionSandbox.ui');
  const EmbeddingMapDraw = JB.require('pg.attentionSandbox.parts.EmbeddingMapDraw');

  class EmbeddingMapData extends EmbeddingMapDraw {
    resize() {
      const r = this.el.getBoundingClientRect();
      this.dpr = Math.min(2, globalThis.devicePixelRatio || 1);
      this.w = Math.max(1, r.width);
      this.h = Math.max(1, r.height);
      this.canvas.width = Math.round(this.w * this.dpr);
      this.canvas.height = Math.round(this.h * this.dpr);
      this.canvas.style.width = this.w + 'px';
      this.canvas.style.height = this.h + 'px';
      this.dirty = true;
    }

    setData(result) {
      const prev = this.nodes;
      this.nodes = result.tokens.map((t, i) => {
        const [tx, ty] = result.map[i];
        const old = prev[i];
        const node = old && old.text === t.text ? old : { x: old ? old.x : tx * 0.3, y: old ? old.y : ty * 0.3, s: 0 };
        return Object.assign(node, { text: t.text, piece: t.piece, tx, ty });
      });
      // Identical tokens ("The" / "the") share one vector: label the first copy "×k", hide the rest.
      const seen = new Map();
      this.nodes.forEach((n) => { const k = n.text.toLowerCase(); seen.set(k, (seen.get(k) || 0) + 1); });
      const first = new Set();
      this.nodes.forEach((n) => {
        const k = n.text.toLowerCase();
        n.dup = first.has(k);
        first.add(k);
        n.label = ui.clip(n.text, 14) + (!n.dup && seen.get(k) > 1 ? ' ×' + seen.get(k) : '');
      });
      this.edges = [];
      const sim = result.similarity;
      for (let i = 0; i < sim.length; i++) for (let j = i + 1; j < sim.length; j++) {
        if (sim[i][j] >= config.SIMILARITY_EDGE && !this.nodes[i].dup && !this.nodes[j].dup) this.edges.push({ i, j, s: sim[i][j] });
      }
      this.dirty = true;
    }

    hit(e) {
      const r = this.canvas.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      let best = -1, bestD = 22;
      this.nodes.forEach((n, i) => {
        const d = Math.min(Math.hypot(x - n.px, y - n.py), Math.hypot(x - n.px, y - (n.py - 16)));
        if (d < bestD) { bestD = d; best = i; }
      });
      return best;
    }
  }

  return EmbeddingMapData;
});

/* ---- js/ui/embedding-map.js ---- */
/**
 * EmbeddingMap (L2): canvas scatter of the 2-D PCA projection of each token's
 * toy embedding. Lines join pairs whose cosine similarity clears a threshold.
 * Nodes ease toward new positions when the sentence changes, pop in when new,
 * and drift gently (paused under prefers-reduced-motion).
 * Emits 'hover' (index | -1) and 'pick' (index | -1).
 */
JB.module('pg.attentionSandbox.EmbeddingMap', (JB) => {
  const ui = JB.require('pg.attentionSandbox.ui');
  const { damp } = JB.math;
  const EmbeddingMapData = JB.require('pg.attentionSandbox.parts.EmbeddingMapData');

  class EmbeddingMap extends EmbeddingMapData {
    static defaults = { pad: 48, padTop: 34, padBottom: 26, drift: true };

    init() {
      this.canvas = this.el.querySelector('canvas');
      this.ctx = this.canvas.getContext('2d');
      this.nodes = [];
      this.edges = [];
      this.focus = -1;
      this.hoverIdx = -1;
      this.dirty = true;
      this.colors = ui.palette();
      this.observe(new ResizeObserver(() => this.resize())).observe(this.el);
      this.resize();
      this.listen(this.canvas, 'pointermove', (e) => {
        const i = this.hit(e);
        this.canvas.style.cursor = i >= 0 ? 'pointer' : '';
        if (i !== this.hoverIdx) { this.hoverIdx = i; this.emit('hover', i); }
      });
      this.listen(this.canvas, 'pointerleave', () => { if (this.hoverIdx !== -1) { this.hoverIdx = -1; this.emit('hover', -1); } });
      this.listen(this.canvas, 'click', (e) => this.emit('pick', this.hit(e)));
      this.every((dt, now) => this.frame(dt, now));
    }

    setFocus(f) { if (f !== this.focus) { this.focus = f; this.dirty = true; } }

    frame(dt, now) {
      const reduce = JB.dom.prefersReducedMotion();
      let moving = false;
      this.nodes.forEach((n) => {
        if (reduce) { n.x = n.tx; n.y = n.ty; n.s = 1; return; }
        n.x = damp(n.x, n.tx, 7, dt); n.y = damp(n.y, n.ty, 7, dt); n.s = damp(n.s, 1, 9, dt);
        if (Math.abs(n.x - n.tx) + Math.abs(n.y - n.ty) + (1 - n.s) > 0.002) moving = true;
      });
      const drifting = !reduce && this.opts.drift && this.nodes.length > 0;
      if (!drifting && !moving && !this.dirty) return;
      this.dirty = false;
      this.draw(drifting ? now / 1600 : 0);
    }
  }
  return EmbeddingMap;
});

/* ---- js/ui/attention-flow/kit.js ---- */
/** Shared by the parts of attention-flow.js. */
JB.module('pg.attentionSandbox.parts.AttentionFlowKit', () => {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = (tag, attrs) => { const el = document.createElementNS(NS, tag); Object.keys(attrs || {}).forEach((k) => el.setAttribute(k, attrs[k])); return el; };

  return { svg };
});

/* ---- js/ui/attention-flow/build.js ---- */
/** Laying out and drawing the arcs. */
JB.module('pg.attentionSandbox.parts.AttentionFlowBuild', (JB) => {
  const Component = JB.require('core.Component');
  const ui = JB.require('pg.attentionSandbox.ui');
  const { svg } = JB.require('pg.attentionSandbox.parts.AttentionFlowKit');

  class AttentionFlowBuild extends Component {
    layout(force) {
      const r = this.result;
      const w = Math.round(this.el.clientWidth), h = Math.round(this.el.clientHeight);
      const sig = r.tokens.map((t) => t.text).join('\u0001') + '|' + w + 'x' + h;
      if (force || sig !== this.sig) { this.sig = sig; this.build(w, h); }
      this.update();
    }

    build(w, h) {
      const { tokens } = this.result;
      const n = tokens.length;
      const o = this.opts;
      this.svg.replaceChildren();
      this.svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
      this.paths = [];
      this.nodes = [];
      if (!n || w < 10 || h < 60) return;
      const mx = Math.min(64, Math.max(26, w * 0.06));
      const step = n > 1 ? (w - mx * 2) / (n - 1) : 0;
      const xs = tokens.map((_, i) => (n > 1 ? mx + i * step : w / 2));
      const y0 = o.top + 8, y1 = h - o.bottom, mid = (y0 + y1) / 2;
      const maxChars = Math.max(2, Math.floor((n > 1 ? step : w) / 7.4));

      const arcs = svg('g', { class: 'as-arcs' });
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          const p = svg('path', { d: 'M' + xs[i] + ' ' + y0 + ' C' + xs[i] + ' ' + mid + ' ' + xs[j] + ' ' + mid + ' ' + xs[j] + ' ' + y1, 'data-i': i, 'data-j': j });
          arcs.appendChild(p);
          this.paths.push(p);
        }
      }
      const nodes = svg('g', { class: 'as-nodes' });
      tokens.forEach((t, i) => {
        const g = svg('g', { class: 'as-node', 'data-i': i, tabindex: '-1' });
        g.appendChild(svg('rect', { class: 'as-hit', x: xs[i] - Math.max(14, step / 2), y: 0, width: Math.max(28, step), height: h }));
        g.appendChild(svg('circle', { class: 'q', cx: xs[i], cy: y0, r: 5 }));
        g.appendChild(svg('circle', { class: 'k', cx: xs[i], cy: y1, r: 5 }));
        const label = ui.clip(t.text, maxChars);
        const tq = svg('text', { class: 'lbl', x: xs[i], y: y0 - 12, 'text-anchor': 'middle' }); tq.textContent = label;
        const tk = svg('text', { class: 'lbl', x: xs[i], y: y1 + 20, 'text-anchor': 'middle' }); tk.textContent = label;
        const pc = svg('text', { class: 'pct', x: xs[i], y: y1 + 34, 'text-anchor': 'middle' });
        g.append(tq, tk, pc);
        nodes.appendChild(g);
        this.nodes.push({ g, pc });
      });
      const cap = (txt, y, cls) => { const el = svg('text', { class: 'as-cap ' + cls, x: 8, y, 'text-anchor': 'start' }); el.textContent = txt; return el; };
      this.svg.append(arcs, nodes, cap('Q', y0 + 4, 'q'), cap('K', y1 + 4, 'k'));
    }
  }

  return AttentionFlowBuild;
});

/* ---- js/ui/attention-flow.js ---- */
/**
 * AttentionFlow (L3): bipartite SVG. Queries on top, keys below, one curve per
 * (query, key) pair whose width and opacity follow the attention weight.
 * Geometry is rebuilt only when tokens or size change; value changes only
 * restyle paths, so CSS transitions ease the arcs between states.
 * Colours come from CSS tokens (classes), so theme switches need no repaint.
 * Emits 'hover' (index | -1) and 'pick' (index).
 */
JB.module('pg.attentionSandbox.AttentionFlow', (JB) => {
  const { svg } = JB.require('pg.attentionSandbox.parts.AttentionFlowKit');
  const AttentionFlowBuild = JB.require('pg.attentionSandbox.parts.AttentionFlowBuild');

  class AttentionFlow extends AttentionFlowBuild {
    static defaults = { top: 34, bottom: 44 };

    init() {
      this.svg = svg('svg', { class: 'as-flow-svg', role: 'img', 'aria-label': 'Attention arcs from each query token (top) to each key token (bottom)' });
      this.el.appendChild(this.svg);
      this.result = null;
      this.focus = -1;
      this.sig = '';
      this.observe(new ResizeObserver(() => { if (this.result) this.layout(true); })).observe(this.el);
      this.listen(this.svg, 'pointerover', '.as-node', (e, g) => this.emit('hover', +g.dataset.i));
      this.listen(this.svg, 'pointerleave', () => this.emit('hover', -1));
      this.listen(this.svg, 'click', '.as-node', (e, g) => this.emit('pick', +g.dataset.i));
    }

    setData(result) { this.result = result; this.layout(false); }

    setFocus(f) { this.focus = f; this.update(); }

    update() {
      const r = this.result;
      if (!r || !this.paths) return;
      const W = r.weights, f = this.focus, n = r.tokens.length;
      this.svg.classList.toggle('has-focus', f >= 0);
      this.paths.forEach((p, idx) => {
        const i = (idx / n) | 0, j = idx % n;
        const w = (W[i] && W[i][j]) || 0;
        let alpha = w * 0.85;
        let cls = '';
        if (f >= 0) {
          if (j === f) { alpha = w * 1.6; cls = 'is-in'; }
          if (i === f) { alpha = w * 1.4; cls = 'is-out'; }
          if (i !== f && j !== f) alpha = w * 0.04;
        }
        p.setAttribute('class', cls);
        p.style.opacity = Math.min(1, alpha < 0.005 ? 0 : alpha).toFixed(3);
        p.style.strokeWidth = (1 + w * 11).toFixed(2) + 'px';
      });
      this.nodes.forEach((nd, i) => {
        nd.g.classList.toggle('is-focus', i === f);
        nd.pc.textContent = f >= 0 && W[f] ? Math.round(W[f][i] * 100) + '%' : '';
      });
    }
  }
  return AttentionFlow;
});

/* ---- js/ui/heatmap.js ---- */
/**
 * Heatmap (L3): the n x n attention matrix as a CSS grid. Each cell's colour
 * is driven by a registered custom property (--w), so values ease between
 * states via CSS transitions. Rows are queries, columns are keys.
 * Emits 'cell' ({ i, j } | null) and 'pick' (row index).
 */
JB.module('pg.attentionSandbox.Heatmap', (JB) => {
  const Component = JB.require('core.Component');
  const { h } = JB.require('dom');
  const ui = JB.require('pg.attentionSandbox.ui');

  class Heatmap extends Component {
    static defaults = { numbersUpTo: 9 };

    init() {
      this.grid = this.el.querySelector('.as-heat');
      this.readout = this.el.querySelector('.as-heat-readout');
      this.cells = [];
      this.rows = [];
      this.cols = [];
      this.sig = '';
      this.result = null;
      this.listen(this.grid, 'pointerover', '[data-j]', (e, c) => this.emit('cell', { i: +c.dataset.i, j: +c.dataset.j }));
      this.listen(this.grid, 'pointerleave', () => this.emit('cell', null));
      this.listen(this.grid, 'click', '[data-i]', (e, c) => this.emit('pick', +c.dataset.i));
    }

    setData(result) {
      this.result = result;
      const n = result.tokens.length;
      const sig = result.tokens.map((t) => t.text).join('\u0001');
      if (sig !== this.sig) { this.sig = sig; this.build(result.tokens); }
      const showNum = n <= this.opts.numbersUpTo;
      this.grid.classList.toggle('show-num', showNum);
      result.weights.forEach((row, i) => row.forEach((w, j) => {
        const c = this.cells[i * n + j];
        c.style.setProperty('--w', w.toFixed(4));
        c.classList.toggle('is-hot', w >= 0.5);
        c.classList.toggle('is-masked', result.state.causal && j > i);
        if (showNum) c.textContent = w >= 0.995 ? '1' : (w * 100).toFixed(0);
        else if (c.textContent) c.textContent = '';
      }));
    }

    build(tokens) {
      const n = tokens.length;
      this.grid.replaceChildren();
      this.grid.style.setProperty('--n', String(Math.max(n, 1)));
      this.cells = []; this.rows = []; this.cols = [];
      if (!n) { this.grid.appendChild(h('p', { class: 'as-heat-empty' }, 'No tokens yet.')); return; }
      this.grid.appendChild(h('span', { class: 'as-heat-corner', 'aria-hidden': 'true' }, 'q \\ k'));
      tokens.forEach((t, j) => {
        const c = h('span', { class: 'as-heat-col', title: t.text }, h('span', null, ui.clip(t.text, 9)));
        this.cols.push(c); this.grid.appendChild(c);
      });
      tokens.forEach((t, i) => {
        const r = h('span', { class: 'as-heat-row', title: t.text, dataset: { i: String(i) } }, ui.clip(t.text, 9));
        this.rows.push(r); this.grid.appendChild(r);
        tokens.forEach((u, j) => {
          const c = h('span', { class: 'as-cell', dataset: { i: String(i), j: String(j) } });
          this.cells.push(c); this.grid.appendChild(c);
        });
      });
    }

    /** Highlight a token's row and column, or a single cell's row and column. */
    setFocus(f, cell) {
      const r = this.result;
      if (!r) return;
      const n = r.tokens.length;
      const ri = cell ? cell.i : f, cj = cell ? cell.j : f;
      this.grid.classList.toggle('has-focus', ri >= 0);
      this.cells.forEach((c, idx) => {
        const i = (idx / n) | 0, j = idx % n;
        c.classList.toggle('in-row', i === ri);
        c.classList.toggle('in-col', j === cj);
        c.classList.toggle('is-cell', !!cell && i === cell.i && j === cell.j);
      });
      this.rows.forEach((el, i) => el.classList.toggle('on', i === ri));
      this.cols.forEach((el, j) => el.classList.toggle('on', j === cj));
      if (cell && r.weights[cell.i]) {
        const w = r.weights[cell.i][cell.j];
        this.readout.innerHTML = '<b>' + JB.dom.esc(r.tokens[cell.i].text) + '</b> → <b>' + JB.dom.esc(r.tokens[cell.j].text) + '</b> <span class="jb-mono">' + (r.state.causal && cell.j > cell.i ? 'masked' : ui.pct(w)) + '</span>';
      } else if (f >= 0 && r.tokens[f]) {
        this.readout.innerHTML = 'Row <b>' + JB.dom.esc(r.tokens[f].text) + '</b> (as query) · column (as key)';
      } else {
        this.readout.textContent = 'Rows are queries, columns are keys; every row sums to 1.';
      }
    }
  }
  return Heatmap;
});

/* ---- js/ui/inspector.js ---- */
/**
 * Inspector: live readouts for the whole matrix (token count, dimensions,
 * mean entropy, sharpest weight) and, when a token is focused, its top keys,
 * focus entropy, row sum and context vector z = Σ a·v.
 * Changed numbers pop via JB.dom.replay.
 */
JB.module('pg.attentionSandbox.Inspector', (JB) => {
  const Component = JB.require('core.Component');
  const { esc, replay } = JB.require('dom');
  const ui = JB.require('pg.attentionSandbox.ui');

  class Inspector extends Component {
    init() {
      this.el.innerHTML =
        '<div class="as-kpis">' +
          '<div><b data-k="tokens">0</b><span>Tokens</span></div>' +
          '<div><b data-k="dims">16·8</b><span>Model · head dims</span></div>' +
          '<div><b data-k="entropy">0</b><span>Mean entropy</span></div>' +
          '<div><b data-k="peak">0</b><span>Peak weight</span></div>' +
        '</div>' +
        '<div class="as-focus" data-focus></div>';
      this.kpi = {};
      this.el.querySelectorAll('[data-k]').forEach((b) => { this.kpi[b.dataset.k] = b; });
      this.focusEl = this.el.querySelector('[data-focus]');
      this.lastKey = '';
    }

    setValue(key, text) {
      const el = this.kpi[key];
      if (el.textContent === text) return;
      el.textContent = text;
      replay(el, 'as-pop');
    }

    /** Matrix-level numbers. */
    summary(result, meanEntropy, dims) {
      const peak = result.weights.reduce((m, row) => Math.max(m, ...row), 0);
      this.setValue('tokens', String(result.tokens.length) + (result.truncated ? '+' : ''));
      this.setValue('dims', dims.dModel + '·' + dims.dK);
      this.setValue('entropy', result.tokens.length ? meanEntropy.toFixed(2) + ' bits' : '–');
      this.setValue('peak', result.tokens.length ? ui.pct(peak, 0) : '–');
    }

    /** Focused-token detail; `stats` from AttentionModel#rowStats or null. */
    show(stats, result) {
      if (!stats) {
        this.lastKey = '';
        this.focusEl.innerHTML = '<div class="jb-empty as-focus-empty"><i class="fa-regular fa-hand-pointer" aria-hidden="true"></i>' +
          '<span class="only-touch">Tap a token to see where it looks.</span><span class="only-keys">Hover or tap a token, or press <kbd class="jb-kbd">←</kbd> <kbd class="jb-kbd">→</kbd>, to see where it looks.</span></div>';
        return;
      }
      const t = stats.token;
      const sim = result.similarity[stats.i] || [];
      let near = -1;
      sim.forEach((s, j) => { if (j !== stats.i && (near < 0 || s > sim[near])) near = j; });
      const sharp = stats.maxEntropy > 0 ? 1 - stats.entropy / stats.maxEntropy : 1;
      const bars = stats.output.map((v) => {
        const hgt = Math.min(1, Math.abs(v) / 2);
        return '<i class="' + (v < 0 ? 'neg' : '') + '" style="--h:' + hgt.toFixed(3) + '" title="' + v.toFixed(3) + '"></i>';
      }).join('');
      const key = stats.i + '|' + t.text;
      this.focusEl.innerHTML =
        '<div class="as-focus-head"><span class="as-token is-static"><b>' + stats.i + '</b><span>' + esc(t.text) + '</span></span>' +
          '<span class="jb-tag">' + esc(t.pos) + '</span><span class="jb-tag">id ' + t.id + '</span></div>' +
        '<p class="as-focus-sub">As a query, it attends to:</p>' +
        '<ol class="as-top" role="list">' + stats.top.map((k) =>
          '<li><span class="as-top-t">' + esc(k.token.text) + '<small>#' + k.j + '</small></span>' +
          '<span class="jb-meter"><i style="--v:' + (k.w * 100).toFixed(1) + '%"></i></span>' +
          '<b class="jb-mono">' + ui.pct(k.w) + '</b></li>').join('') + '</ol>' +
        '<dl class="as-facts">' +
          '<div><dt>Focus</dt><dd><b class="jb-mono">' + Math.round(sharp * 100) + '%</b> sharp · ' + stats.entropy.toFixed(2) + ' of ' + stats.maxEntropy.toFixed(2) + ' bits</dd></div>' +
          '<div><dt>Row sum</dt><dd class="jb-mono" data-sum>Σ = ' + stats.sum.toFixed(3) + '</dd></div>' +
          (near >= 0 ? '<div><dt>Nearest meaning</dt><dd>' + esc(result.tokens[near].text) + ' <span class="jb-mono">cos ' + sim[near].toFixed(2) + '</span></dd></div>' : '') +
        '</dl>' +
        '<div class="as-z"><span>Context vector z = Σ a·v</span><div class="as-z-bars" aria-hidden="true">' + bars + '</div></div>';
      if (key !== this.lastKey) replay(this.focusEl, 'as-swap');
      this.lastKey = key;
    }
  }
  return Inspector;
});

/* ---- js/ui/log-panel.js ---- */
/**
 * LogPanel: the inference log. Tagged lines (INFO / COMPUTE / MATRIX / SUCCESS /
 * WARN), capped at config.LOG_LIMIT, auto-scrolled to the newest entry.
 */
JB.module('pg.attentionSandbox.LogPanel', (JB) => {
  const Component = JB.require('core.Component');
  const { h } = JB.require('dom');
  const config = JB.require('pg.attentionSandbox.config');
  const CLS = { INFO: 'muted', COMPUTE: 'info', MATRIX: 'pink', SUCCESS: 'ok', WARN: 'warn' };

  class LogPanel extends Component {
    static defaults = { limit: config.LOG_LIMIT };

    init() { this.scroller = this.el.closest('.jb-scroll') || this.el; }

    add(type, msg) {
      const t = new Date();
      const stamp = [t.getHours(), t.getMinutes(), t.getSeconds()].map((v) => JB.math.pad(v)).join(':');
      this.el.appendChild(h('div', { class: 'as-log-' + (CLS[type] || 'muted') }, h('time', null, stamp), h('span', { class: 'tag' }, type), h('span', { class: 'msg' }, msg)));
      while (this.el.children.length > this.opts.limit) this.el.firstChild.remove();
      this.scroller.scrollTop = this.scroller.scrollHeight;
    }

    clear() { this.el.replaceChildren(); }

    get size() { return this.el.children.length; }
  }
  return LogPanel;
});

/* ---- js/ui/pipeline-runner.js ---- */
/**
 * PipelineRunner: plays the staged "Run" animation from AttentionModel#pipelinePlan:
 * advances the progress meter, writes log lines and emits 'stage' so views can
 * reveal themselves in order (tokens -> embeddings -> attention). Delays are
 * divided by the speed control. Ignores re-entry while running (like the original).
 */
JB.module('pg.attentionSandbox.PipelineRunner', (JB) => {
  const Component = JB.require('core.Component');

  class PipelineRunner extends Component {
    init() {
      this.bar = this.el.querySelector('i');
      this.busy = false;
      this.set(0);
    }

    set(p) {
      this.el.style.setProperty('--v', p + '%');
      this.el.setAttribute('aria-valuenow', String(p));
    }

    /** @returns {Promise<boolean>} false if a run was already in flight or there is nothing to run */
    run(plan, speed) {
      if (this.busy || !plan) return Promise.resolve(false);
      this.busy = true;
      this.el.classList.add('is-running');
      this.emit('start');
      const k = Math.max(0.1, speed || 1);
      return new Promise((resolve) => {
        const step = (idx) => {
          const st = plan[idx];
          this.set(st.progress);
          this.emit('stage', st);
          if (idx + 1 < plan.length) { this.later(() => step(idx + 1), plan[idx + 1].delay / k); return; }
          this.busy = false;
          this.el.classList.remove('is-running');
          this.emit('done');
          resolve(true);
        };
        this.later(() => step(0), plan[0].delay / k);
      });
    }
  }
  return PipelineRunner;
});

/* ---- js/main/render.js ---- */
/** Drawing what the model says. */
JB.module('pg.attentionSandbox.main.render', (JB) => (app) => {
  const { qs, esc, replay } = JB.dom;
  const NS = JB.pg.attentionSandbox;
  const headsData = NS.heads;
  const ui = NS.ui;
  Object.assign(app, { paintFocus, stepFocus, render, setStatus });

  const current = app.current = () => {
    const n = app.model.result.tokens.length;
    const f = app.focus.cell ? app.focus.cell.i : app.focus.hover >= 0 ? app.focus.hover : app.focus.pinned;
    return f >= 0 && f < n ? f : -1;
  };
  function paintFocus() {
    const r = app.model.result;
    const f = current();
    app.strip.setFocus(f, f >= 0 ? r.weights[f] : null, app.focus.pinned);
    app.map.setFocus(f);
    app.flow.setFocus(f);
    app.heat.setFocus(app.focus.cell ? -1 : f, app.focus.cell);
    app.inspector.show(f >= 0 ? app.model.rowStats(f) : null, r);
  }

  function stepFocus(dir) {
    const n = app.model.result.tokens.length;
    if (!n) return;
    const from = current();
    app.focus.hover = -1; app.focus.cell = null;
    app.focus.pinned = from < 0 ? (dir > 0 ? 0 : n - 1) : (from + dir + n) % n;
    paintFocus();
  }

  /* ---------- render ---------- */
  function paintAnalogy() {
    const hd = headsData.byId(app.model.state.head);
    qs('#as-analogy-title').innerHTML = '<i class="fa-solid ' + esc(hd.analogy.icon) + '" aria-hidden="true"></i> ' + esc(hd.analogy.title);
    qs('#as-analogy-text').innerHTML = ui.emph(hd.analogy.text);
    qs('#as-how').textContent = hd.how;
    qs('#as-heat-head').textContent = hd.name;
    replay(qs('#as-analogy-body'), 'as-swap');
  }

  function render(changed) {
    const r = app.model.result;
    const n = r.tokens.length;
    if (app.focus.pinned >= n) app.focus.pinned = -1;
    if (app.focus.hover >= n) app.focus.hover = -1;
    if (app.focus.cell && (app.focus.cell.i >= n || app.focus.cell.j >= n)) app.focus.cell = null;
    app.controls.sync(app.model.state, app.speed);
    app.controls.setCount(n, r.total);
    app.strip.render(r);
    app.map.setData(r);
    app.flow.setData(r);
    app.heat.setData(r);
    app.inspector.summary(r, app.model.meanEntropy(), app.model.dims);
    if (!changed || changed.includes('head')) paintAnalogy();
    paintFocus();
    app.store.set('state', app.model.state);
  }
  function setStatus(busy) {
    app.status.classList.toggle('live', !busy);
    app.status.classList.toggle('accent', busy);
    app.status.lastElementChild.textContent = busy ? 'Computing…' : 'Attention kernel live';
  }
});

/* ---- js/main/actions.js ---- */
/** What the visitor can do. */
JB.module('pg.attentionSandbox.main.actions', (JB) => (app) => {
  const { qs } = JB.dom;
  const NS = JB.pg.attentionSandbox;
  const config = NS.config;
  const headsData = NS.heads;
  const presets = NS.presets;
  Object.assign(app, { run, applyPatch, loadPreset, reset });

  function run(opts) {
    app.model.set({ text: app.input.value });
    const plan = app.model.pipelinePlan();
    if (!plan) {
      app.PENDING.forEach((s) => qs(s).classList.remove('is-pending'));
      if (opts && opts.quiet) return;
      app.controls.shake();
      app.log.add('WARN', 'Nothing to tokenize: the sentence is empty.');
      JB.toast('Type a sentence first', { type: 'error' });
      return;
    }
    if (app.runner.busy) return;
    const n = app.model.result.tokens.length;
    app.runner.run(plan, app.speed).then((ok) => {
      if (ok && !(opts && opts.quiet)) JB.toast('Attention computed for ' + n + ' token' + (n === 1 ? '' : 's'), { type: 'success' });
    });
  }
  function applyPatch(patch, viaKey) {
    const prev = app.model.state;
    if (!app.model.set(patch)) return;
    const s = app.model.state;
    const n = app.model.result.tokens.length;
    if (prev.head !== s.head) {
      const hd = headsData.byId(s.head);
      app.log.add('MATRIX', 'Lens view re-indexed: [' + s.head.toUpperCase() + '] ' + hd.name);
      if (viaKey) JB.toast('Head ' + hd.key + ': ' + hd.name, { icon: hd.icon });
    }
    if (prev.tokenizer !== s.tokenizer) {
      const tk = config.TOKENIZERS.find((t) => t.id === s.tokenizer);
      app.log.add('COMPUTE', 'Tokenizer → ' + tk.label + ': ' + n + ' token' + (n === 1 ? '' : 's'));
      if (viaKey) JB.toast('Tokenizer: ' + tk.label, { icon: 'fa-puzzle-piece' });
    }
    if (prev.causal !== s.causal) {
      app.log.add('MATRIX', s.causal ? 'Causal mask on: each token sees only itself and earlier tokens' : 'Causal mask off: every token sees the whole sentence');
      if (viaKey) JB.toast(s.causal ? 'Causal mask on' : 'Causal mask off', { icon: 'fa-mask' });
    }
    if (prev.temperature !== s.temperature) {
      clearTimeout(app.tempLog);
      app.tempLog = setTimeout(() => app.log.add('COMPUTE', 'Temperature T = ' + app.model.state.temperature.toFixed(2) + (app.model.state.temperature < 1 ? ' (sharper)' : app.model.state.temperature > 1 ? ' (flatter)' : ' (neutral)')), 400);
      if (viaKey) JB.toast('Temperature ' + s.temperature.toFixed(2), { icon: 'fa-temperature-half' });
    }
  }
  function loadPreset(id) {
    const idx = presets.findIndex((p) => p.id === id);
    if (idx < 0) return;
    const p = presets[idx];
    app.presetIdx = idx;
    app.focus.pinned = -1; app.focus.hover = -1; app.focus.cell = null;
    app.input.value = p.text;
    app.log.add('INFO', 'Preset loaded: “' + p.label + '”');
    run({ quiet: true });
    JB.toast(p.label + ': ' + p.note, { icon: 'fa-wand-magic-sparkles' });
  }
  app.nextPreset = () => loadPreset(presets[(app.presetIdx + 1) % presets.length].id);

  function reset() {
    app.focus.pinned = -1; app.focus.hover = -1; app.focus.cell = null;
    app.speed = config.SPEED.value;
    app.store.set('speed', app.speed);
    app.model.reset();
    app.input.value = app.model.state.text;
    app.render(null);
    app.presetIdx = 0;
    app.log.add('INFO', 'Sandbox reset to defaults');
    JB.toast('Reset to defaults', { icon: 'fa-rotate-left' });
  }
});

/* ---- js/main/copy.js ---- */
/** Copying the matrix. */
JB.module('pg.attentionSandbox.main.copy', (JB) => (app) => {
  const NS = JB.pg.attentionSandbox;
  Object.assign(app, { copyCSV });

  function legacyCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    ta.remove();
    return ok;
  }
  async function copyCSV() {
    const n = app.model.result.tokens.length;
    if (!n) { JB.toast('Nothing to copy yet', { type: 'error' }); return false; }
    const csv = app.model.toCSV();
    let ok = false;
    try {
      if (!navigator.clipboard) throw new Error('no clipboard');
      // Some browsers leave the promise pending while a permission prompt is open; do not hang the UI on it.
      await Promise.race([navigator.clipboard.writeText(csv), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 1200))]);
      ok = true;
    } catch (e) { ok = legacyCopy(csv); }
    NS.app.lastCopy = csv;
    app.log.add(ok ? 'SUCCESS' : 'WARN', ok ? 'Copied the ' + n + '×' + n + ' weight matrix as CSV' : 'Clipboard unavailable; CSV kept in JB.pg.attentionSandbox.app.lastCopy');
    JB.toast(ok ? 'Copied ' + n + '×' + n + ' matrix as CSV' : 'Clipboard blocked by the browser', { type: ok ? 'success' : 'error' });
    return ok;
  }
});

/* ---- js/main/views.js ---- */
/** The model and its views. */
JB.module('pg.attentionSandbox.main.views', (JB) => (app) => {
  const { qs } = JB.dom;
  const NS = JB.pg.attentionSandbox;
  const config = NS.config;

  /* ---------- state ---------- */
  const store = app.store = new JB.core.Store(config.STORE_KEY);
  app.model = new NS.AttentionModel(store.get('state', null) || {});
  const clampSpeed = app.clampSpeed = (v) => JB.math.clamp(Number(v) || config.SPEED.value, config.SPEED.min, config.SPEED.max);
  app.speed = clampSpeed(store.get('speed', config.SPEED.value));

  /* ---------- views ---------- */
  app.controls = new NS.Controls(qs('#as-controls')).mount();
  app.strip = new NS.TokenStrip(qs('#as-tokens')).mount();
  app.map = new NS.EmbeddingMap(qs('#as-map')).mount();
  app.flow = new NS.AttentionFlow(qs('#as-flow')).mount();
  app.heat = new NS.Heatmap(qs('#as-heat-panel')).mount();
  app.inspector = new NS.Inspector(qs('#as-inspector')).mount();
  app.log = new NS.LogPanel(qs('#as-log')).mount();
  app.runner = new NS.PipelineRunner(qs('#as-progress')).mount();
  app.status = qs('#as-status');
  app.input = qs('#as-input');

  /* ---------- focus: hover (transient) > pinned (click / arrows); a heatmap cell overrides both ---------- */
  const focus = app.focus = { hover: -1, pinned: -1, cell: null };
  app.onHover = (i) => { focus.hover = i; app.paintFocus(); };
  app.onPick = (i) => { focus.hover = -1; focus.pinned = i < 0 || i === focus.pinned ? -1 : i; app.paintFocus(); };
});

/* ---- js/main/events.js ---- */
/** Wiring views, model and buttons. */
JB.module('pg.attentionSandbox.main.events', (JB) => (app) => {
  const { qs } = JB.dom;
  const NS = JB.pg.attentionSandbox;
  const presets = NS.presets;

  [app.strip, app.map, app.flow].forEach((v) => { v.on('hover', app.onHover); v.on('pick', app.onPick); });
  app.heat.on('cell', (c) => { app.focus.cell = c; app.paintFocus(); });
  app.heat.on('pick', app.onPick);
  app.model.on('change', ({ changed }) => app.render(changed));

  /* ---------- staged pipeline (Run / Enter) ---------- */
  const REVEAL = { tokenize: ['#as-tokens-panel'], embed: ['#as-map-stage'], attend: ['#as-flow-stage', '#as-heat-panel'] };
  const PENDING = app.PENDING = Object.values(REVEAL).flat();
  app.runner.on('start', () => { app.setStatus(true); PENDING.forEach((s) => qs(s).classList.add('is-pending')); });
  app.runner.on('stage', (st) => {
    st.logs.forEach((l) => app.log.add(l.type, l.msg));
    (REVEAL[st.id] || []).forEach((s) => qs(s).classList.remove('is-pending'));
  });
  app.runner.on('done', () => app.setStatus(false));

  /* ---------- intents ---------- */
  app.tempLog = 0;

  app.presetIdx = presets.findIndex((p) => p.text === app.model.state.text);

  app.controls.on('text', (text) => app.model.set({ text }));
  app.controls.on('run', () => app.run());
  app.controls.on('preset', app.loadPreset);
  app.controls.on('patch', (p) => app.applyPatch(p, false));
  app.controls.on('speed', (v) => { app.speed = app.clampSpeed(v); app.store.set('speed', app.speed); });
  qs('#as-next-preset').addEventListener('click', app.nextPreset);
  qs('#as-copy').addEventListener('click', app.copyCSV);
  qs('#as-reset').addEventListener('click', app.reset);
  qs('#as-log-clear').addEventListener('click', () => { app.log.clear(); JB.toast('Log cleared', { icon: 'fa-broom' }); });
  app.input.addEventListener('keydown', (e) => { if (e.key === 'Escape') app.input.blur(); });
  JB.theme.onChange(() => app.map.refreshColors());
  app.G = 'Attention map';
});

/* ---- js/main/shortcuts.js ---- */
/** Keyboard shortcuts and the first run. */
JB.module('pg.attentionSandbox.main.shortcuts', (JB) => (app) => {
  const NS = JB.pg.attentionSandbox;
  const config = NS.config;
  const headsData = NS.heads;
  const sc = JB.shortcuts;
  const T = config.TEMPERATURE;

  sc.register({ key: '/', label: 'Focus the sentence input', group: app.G, run: () => { app.input.focus(); app.input.select(); } });
  sc.register({ key: 'r', label: 'Run the pipeline', group: app.G, run: () => app.run() });
  headsData.HEADS.forEach((hd) => sc.register({ key: hd.key, label: 'Head: ' + hd.name, group: app.G, run: () => app.applyPatch({ head: hd.id }, true) }));
  sc.register({ key: ['=', '+'], label: 'Raise temperature (flatter)', group: app.G, run: () => app.applyPatch({ temperature: app.model.state.temperature + 0.25 }, true) });
  sc.register({ key: ['-', '_'], label: 'Lower temperature (sharper)', group: app.G, run: () => app.applyPatch({ temperature: Math.max(T.min, app.model.state.temperature - 0.25) }, true) });
  sc.register({ key: 'm', label: 'Toggle causal mask', group: app.G, run: () => app.applyPatch({ causal: !app.model.state.causal }, true) });
  sc.register({ key: 't', label: 'Cycle tokenizer', group: app.G, run: () => {
    const ids = config.TOKENIZERS.map((t) => t.id);
    app.applyPatch({ tokenizer: ids[(ids.indexOf(app.model.state.tokenizer) + 1) % ids.length] }, true);
  } });
  sc.register({ key: 'arrowright', label: 'Inspect next token', group: app.G, run: () => app.stepFocus(1) });
  sc.register({ key: 'arrowleft', label: 'Inspect previous token', group: app.G, run: () => app.stepFocus(-1) });
  sc.register({ key: 'escape', label: 'Clear token focus', group: app.G, run: () => { app.focus.pinned = -1; app.focus.hover = -1; app.focus.cell = null; app.paintFocus(); } });
  sc.register({ key: 'p', label: 'Next preset sentence', group: app.G, run: app.nextPreset });
  sc.register({ key: 'c', label: 'Copy matrix as CSV', group: app.G, run: app.copyCSV });
  sc.register({ key: '0', label: 'Reset to defaults', group: app.G, run: app.reset });

  /* ---------- boot ---------- */
  NS.app = { model: app.model, focus: app.focus, runner: app.runner, log: app.log, current: app.current, run: app.run, copyCSV: app.copyCSV, reset: app.reset, lastCopy: null, views: { controls: app.controls, strip: app.strip, map: app.map, flow: app.flow, heat: app.heat, inspector: app.inspector } };
  app.input.value = app.model.state.text;
  app.render(null);
  app.log.add('INFO', 'Sandbox kernel ready: ' + app.model.dims.dModel + '-d toy embeddings, ' + headsData.PATTERN_IDS.length + ' heads, d_k = ' + app.model.dims.dK);
  setTimeout(() => app.run({ quiet: true }), 200);
});

/* ---- js/main.js ---- */
/**
 * Transformer Attention Map: composition root.
 * Wires the pure AttentionModel to the views (TokenStrip, EmbeddingMap,
 * AttentionFlow, Heatmap, Inspector, LogPanel), owns the shared focus state,
 * persists preferences and registers keyboard shortcuts.
 */
JB.dom.ready(() => {
  const app = {}; // what the parts share: views, state and actions
  const { main } = JB.pg.attentionSandbox;
  [main.render, main.actions, main.copy, main.views, main.events, main.shortcuts].forEach((install) => install(app));
});
