/**
 * Copy: UI labels and step narration in English and Tamil (the two languages
 * the original visualizer offered). Narration templates use {placeholders}
 * filled by core/narrator.js; code identifiers stay in English on purpose.
 */
JB.module('pg.jsVisualize.i18n', (JB) => {
  const { en } = JB.require('pg.jsVisualize.parts.I18nEn');
  const { ta } = JB.require('pg.jsVisualize.parts.I18nTa');

  return { en, ta, langs: ['en', 'ta'] };
});
