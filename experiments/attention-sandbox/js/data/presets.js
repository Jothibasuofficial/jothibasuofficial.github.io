/**
 * Preset sentences. Each one shows off a different head; the first is the
 * original sandbox sentence and the default on first visit.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.attentionSandbox.presets', function () {
    return Object.freeze([
      { id: 'lock', label: 'Keys & lock', text: 'The heavy keys opened the dark lock', note: 'Descriptors attach to nouns; keys, opened and lock share a theme.' },
      { id: 'cat', label: 'Pronoun “it”', text: 'The cat sat on the mat because it was tired', note: '“it” looks back at the animal it refers to.' },
      { id: 'river', label: 'River bank', text: 'She sat on the river bank and watched the water', note: '“bank” sits with river and water here.' },
      { id: 'money', label: 'Money bank', text: 'The bank raised interest rates again', note: 'Same word, different neighbours: “bank” joins money words.' },
      { id: 'code', label: 'Bug fix', text: 'The old programmer quickly fixed the broken code', note: 'Subjects and objects lock onto the verb.' },
      { id: 'subword', label: 'Subwords', text: 'Unbelievably, transformers learned tokenization quickly!', note: 'Try the Subword tokenizer: rare words split into ## pieces.' },
    ].map(Object.freeze));
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
