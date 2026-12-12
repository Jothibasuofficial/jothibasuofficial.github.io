/**
 * Attention sandbox constants: model sizes, control ranges, pipeline timing.
 * The only place these numbers live; core and UI read them from here.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.attentionSandbox.config', function () {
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
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
