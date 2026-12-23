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
