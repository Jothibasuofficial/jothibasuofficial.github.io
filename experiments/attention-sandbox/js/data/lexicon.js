/**
 * Toy lexicon: a tiny hand-written dictionary of parts of speech and themes.
 * Real models learn these relationships from billions of words; the sandbox
 * hard-codes a few hundred so the pattern heads have something to work with.
 * Unknown words fall back to suffix heuristics (see core/patterns.js).
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.attentionSandbox.lexicon', function () {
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
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
