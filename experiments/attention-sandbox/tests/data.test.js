/** Unit tests: attention-sandbox, data. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { heads, config, presets, tokenizer } = require('./support');

const texts = (r) => r.tokens.map((t) => t.text);

/* ---------- data ---------- */
test('data: every head has copy, an icon and a unique shortcut key', () => {
  const keys = new Set();
  heads.HEADS.forEach((h) => {
    assert.ok(h.name && h.hint && h.icon && h.how && h.analogy.title && h.analogy.text, h.id);
    keys.add(h.key);
  });
  assert.equal(keys.size, heads.HEADS.length);
  assert.deepEqual(heads.PATTERN_IDS, ['syntactic', 'semantic', 'positional', 'random']);
  assert.ok(heads.INTRO.includes('cocktail party'));
});

test('data: presets are unique, non-empty and fit the token cap', () => {
  assert.equal(new Set(presets.map((p) => p.id)).size, presets.length);
  assert.equal(presets[0].text, config.DEFAULT_TEXT);
  presets.forEach((p) => config.TOKENIZERS.forEach((t) => {
    const r = tokenizer.tokenize(p.text, t.id);
    assert.ok(r.tokens.length > 0 && !r.truncated, `${p.id}/${t.id}`);
  }));
});

/* ---------- tokenizer ---------- */
test('tokenizer: word mode splits on any whitespace and keeps punctuation attached', () => {
  assert.deepEqual(texts(tokenizer.tokenize('The heavy keys opened the dark lock')), ['The', 'heavy', 'keys', 'opened', 'the', 'dark', 'lock']);
  assert.deepEqual(texts(tokenizer.tokenize('  hello\t\n world,  ok!  ')), ['hello', 'world,', 'ok!']);
});

test('tokenizer: empty, whitespace-only and nullish input give zero tokens', () => {
  ['', '   ', '\n\t', null, undefined].forEach((v) => {
    const r = tokenizer.tokenize(v, 'word');
    assert.equal(r.tokens.length, 0);
    assert.equal(r.truncated, false);
  });
});

test('tokenizer: punct mode separates punctuation, keeps contractions, handles unicode', () => {
  assert.deepEqual(texts(tokenizer.tokenize("Don't stop, ok?! café 42", 'punct')), ["Don't", 'stop', ',', 'ok', '?', '!', 'café', '42']);
  assert.deepEqual(texts(tokenizer.tokenize('hi 👋 there', 'punct')), ['hi', '👋', 'there']);
});

test('tokenizer: subword mode keeps known words whole and splits rare ones into ## pieces', () => {
  assert.deepEqual(texts(tokenizer.tokenize('Unbelievably, tokenization works', 'subword')), ['Un', '##believ', '##ably', ',', 'token', '##ization', 'works']);
  assert.deepEqual(texts(tokenizer.tokenize('programmer glass keys', 'subword')), ['programmer', 'glass', 'keys']);
  const r = tokenizer.tokenize('Unbelievably', 'subword');
  assert.deepEqual(r.tokens.map((t) => t.piece), [false, true, true]);
  assert.ok(r.tokens.every((t) => t.word === 'unbelievably'));
});
