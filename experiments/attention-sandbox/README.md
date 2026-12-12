# Transformer Attention Map (`attention-sandbox`)

An interactive, in-browser visualizer for transformer self-attention. Type a sentence and watch it go through a toy transformer layer:

1. **L1 · Tokens.** The text is split into tokens: whole words, words plus punctuation, or toy WordPiece subwords.
2. **L2 · Conceptual neighbourhood map.** Each token becomes a 16-dimensional vector, plotted with a 2-D PCA projection. Lines join pairs with similar meaning (cosine similarity ≥ 0.3).
3. **L3 · Attention.** Every token (query) scores every token (key). A row-wise softmax turns the scores into weights that sum to 1. The weights then mix the value vectors into a context vector `z = Σ a·v`.

```
Attention(Q, K, V) = softmax(Q·Kᵀ / √d_k) · V
```

## Honesty notes (what is real and what is a toy)

- **The embeddings are simulated.** No trained model is involved. Each token's vector is a deterministic pseudo-random vector, seeded by its text, plus "theme" and part-of-speech directions taken from a small hand-written lexicon (`js/data/lexicon.js`). That is why related words land near each other. Identical tokens (`The` / `the`) share a vector, so the map draws them as one point labelled `×2`.
- **Positions are real.** The model adds sinusoidal positional encodings (Vaswani et al., 2017) to the embeddings, scaled by 0.5, to form the input `X`.
- **Q, K and V are real.** They are `X·W_Q`, `X·W_K` and `X·W_V`, with seeded random matrices (`d_model = 16`, `d_k = 8`).
- **Heads:**
  - *Grammar structure*, *Conceptual logic* and *Word order* are **pattern heads**. Their scores come from hand-written rules that imitate behaviour seen in trained models: syntactic heads, coreference and theme heads, and previous/next-token heads.
  - *Chaotic / unfocused* is a **genuine** `softmax(Q·Kᵀ/√d_k)` with untrained random weights. It shows what a head looks like before training.
  - *All heads* averages the four weight matrices, for visualization only. A real layer concatenates each head's output and mixes them with a learned `W_O`.
- **Temperature** divides the scores before the softmax. The **causal mask** sets future keys to −∞, as in GPT-style decoders. The softmax, entropy and mixing maths are exact.

## Features

| Area | What you can do |
|---|---|
| Sentence | Type freely: tokens pop in live (debounced) and every view updates. Press Enter or the ⚡ button to play the staged pipeline: progress bar, log lines, views revealed in order. The field takes up to 160 characters, with a live character and token count. Input is capped at 24 tokens and the UI says so. |
| Presets | Six sentences, each showing off a head: keys & lock, pronoun "it", river bank, money bank, bug fix, subwords. Use the chips, the **Next preset** button or `P`. |
| Tokenizer | Words (original whitespace split), Punct (punctuation separated, contractions kept) and Subword (toy WordPiece with `##` continuation pieces). Hover a chip for its token id, part of speech and themes. |
| Attention head | Five heads in a radio group (click, arrow keys or `1`–`5`). The plain-English analogy and the "how this head scores" rule update with the head. |
| Temperature | Slider from 0.1 to 3 with a live readout, or `-` / `=`. Lower values sharpen focus and higher values flatten it. |
| Causal mask | Switch or `M`. Masked cells are hatched in the matrix and their arcs disappear. |
| Pipeline speed | 0.5× to 2× multiplier for the staged Run animation (saved between visits). |
| Focus | Hover or tap a token anywhere: a chip, a map node, a flow node or a matrix row. That token's arcs light up (outgoing arcs in accent blue, incoming in pink), along with its matrix row and column and the chip tints. The inspector shows the top-5 keys, focus sharpness (entropy), row sum, nearest meaning and the context vector. Click to pin; `←` / `→` step through tokens and `Esc` clears. |
| Matrix | n × n heatmap whose cells ease between values (registered `--w` custom property). Percentages appear in the cells when n ≤ 9. Hovering a cell shows `query → key %`. |
| Export | **Copy CSV** or `C` copies the current weight matrix to the clipboard. |
| Log | Tagged inference log (INFO / COMPUTE / MATRIX / SUCCESS / WARN), capped at 40 lines, with a clear button. |
| Persistence | Sentence, tokenizer, head, temperature, mask and speed are saved in `localStorage` (`jb.attention-sandbox:*`). **Reset** or `0` restores the defaults. |
| Theme | Light by default, dark via the shared header (`Shift+D`). Canvas colours are re-read from tokens on `JB.theme.onChange`. The SVG and matrix use CSS variables directly. |
| Motion | Tokens pop in, map nodes ease to new positions and drift gently, arcs and cells ease between values, numbers pop when they change. Under `prefers-reduced-motion`, drift stops, positions snap and shared CSS makes transitions instant. |

## Keyboard shortcuts

Press `?` anywhere for the full sheet. Shortcuts are inactive while you are typing in a field.

| Key | Action |
|---|---|
| `Enter` (in the input) | Run the pipeline |
| `/` | Focus the sentence input (`Esc` leaves it) |
| `R` | Run the pipeline |
| `1` `2` `3` `4` `5` | Grammar · Conceptual · Word order · Chaotic · All heads |
| `=` / `+` | Raise temperature by 0.25 (flatter) |
| `-` / `_` | Lower temperature by 0.25 (sharper) |
| `M` | Toggle causal mask |
| `T` | Cycle tokenizer |
| `←` / `→` | Inspect previous / next token |
| `Esc` | Clear token focus |
| `P` | Next preset sentence |
| `C` | Copy matrix as CSV |
| `0` | Reset to defaults |

The shared header also provides `[` / `]` (previous / next playground), `Shift+D` (theme) and `?` (help).

## Architecture

```
attention-sandbox/
├── index.html                markup only; header comes from the shared chrome (#jb-chrome)
├── css/attention-sandbox.css playground-only styles on var(--jb-*) tokens
├── js/
│   ├── data/                 config.js (sizes, ranges, pipeline timing) · heads.js (heads + copy) · presets.js · lexicon.js
│   ├── core/                 pure, deterministic, DOM-free
│   │   ├── tokenizer.js      word / punct / subword modes, offsets, FNV-1a toy ids
│   │   ├── linalg.js         dot, matmul, cosine, seeded gaussian, PCA (power iteration)
│   │   ├── patterns.js       toy POS tagging + pattern-head score rules
│   │   ├── embeddings.js     token vectors, sinusoidal positions, seeded projections
│   │   ├── attention.js      scaled scores, softmax with temperature + causal mask, entropy, mean, top-k
│   │   └── model.js          AttentionModel extends JB.core.Emitter: state → result, emits 'change'
│   ├── ui/                   JB.core.Component subclasses
│   │   ├── util.js           token palette for canvas, *emphasis* renderer, formatters
│   │   ├── controls.js       sidebar: presets, tokenizer seg, heads radio group, ranges, switch
│   │   ├── token-strip.js    L1 chips (diffed, pop-in, attention tint)
│   │   ├── embedding-map.js  L2 canvas (eased PCA positions, similarity edges, label collision avoidance)
│   │   ├── attention-flow.js L3 SVG arcs (CSS-eased width/opacity)
│   │   ├── heatmap.js        L3 matrix grid
│   │   ├── inspector.js      KPIs + focused-token detail
│   │   ├── log-panel.js      inference log
│   │   └── pipeline-runner.js staged Run animation
│   └── main.js               composition root: model ↔ views, focus state, persistence, shortcuts
└── tests/
    ├── attention-sandbox.test.js  node:test unit suite (data + core)
    └── attention-sandbox.e2e.mjs  headless-Chrome spec for every feature above
```

Namespace: `JB.pg.attentionSandbox.*`. The running app is exposed as `JB.pg.attentionSandbox.app` (model, focus, views) for debugging and e2e.

## Testing

From `experiments/`:

```bash
node --test attention-sandbox/tests/                    # unit: tokenizer edge cases, row sums, masking, determinism, head rules
node tests/e2e/run.mjs attention-sandbox --shots        # smoke + feature spec; screenshots in tests/e2e/artifacts/
```
