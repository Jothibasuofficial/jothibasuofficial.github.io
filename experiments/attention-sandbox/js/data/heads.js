/**
 * Attention heads ("lenses") and their plain-English copy.
 * `kind: 'pattern'` heads score pairs with hand-written rules that imitate
 * behaviours researchers observe in trained models; `kind: 'qk'` computes a real
 * Q·Kᵀ/√d_k with seeded random weights; `kind: 'mean'` averages the others.
 * Copy uses *word* for emphasis (rendered as <em> after escaping).
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.attentionSandbox.heads', function () {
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
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
