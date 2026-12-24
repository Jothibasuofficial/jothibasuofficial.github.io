/** Handle Card options: themes, patterns, shapes, sections and limits. Everything a link can carry is defined here. */
JB.module('pg.handleCard.options', () => {
  /**
   * Finishes. Each is a lit material, not a flat colour:
   *   base   colour stops of the surface, from top left to bottom right
   *   lights soft light sources [x, y, radius, colour, strength]; positions are shares of the card
   *   foil   four colours of the engraving, the bezel and the language bar
   *   grain  surface texture: 'fine' or 'brushed'
   * `text` and `muted` meet WCAG AA everywhere on the lit surface (see tests).
   */
  const themes = [
    { id: 'obsidian', name: 'Obsidian', base: ['#080914', '#10122a'], lights: [[0.78, 0.36, 0.52, '#5546ff', 0.5], [1, 1, 0.55, '#d92c8a', 0.34], [0, 1.05, 0.5, '#0b7fc4', 0.3]],
      foil: ['#7de3ff', '#8f8cff', '#ee7dff', '#ffb0a8'], ink: ['#ffffff', '#c9ceff'], text: '#ffffff', muted: '#b3b8d9', grain: 'fine' },
    { id: 'indigo', name: 'Indigo', base: ['#0d1c9e', '#1f2fe0'], lights: [[0.92, 0.05, 0.6, '#ff3fae', 0.62], [0.55, 1.1, 0.55, '#0a8fd6', 0.5], [0, 0.95, 0.5, '#5a16c9', 0.6]],
      foil: ['#ffffff', '#b8e6ff', '#ffc9ee', '#ffe59a'], ink: ['#ffffff', '#dfe6ff'], text: '#ffffff', muted: '#dbe2ff', grain: 'fine' },
    { id: 'aurora', name: 'Aurora', base: ['#031a1f', '#05302f'], lights: [[0.78, 0.3, 0.55, '#0fb488', 0.5], [0.45, 1.15, 0.55, '#1683b8', 0.45], [1.05, 1, 0.4, '#8fbf2f', 0.28]],
      foil: ['#8dfbd4', '#45e0c0', '#74d9ff', '#efff9e'], ink: ['#ffffff', '#c4fbe8'], text: '#ffffff', muted: '#c6e8df', grain: 'fine' },
    { id: 'ember', name: 'Ember', base: ['#1a0610', '#3d0d1d'], lights: [[0.82, 0.25, 0.52, '#ff5a1f', 0.55], [1.05, 0.95, 0.5, '#d98a12', 0.4], [0.05, 1.1, 0.55, '#a3145a', 0.5]],
      foil: ['#fff0bf', '#ffc36b', '#ff8a5c', '#ff9fd0'], ink: ['#ffffff', '#ffdcc4'], text: '#ffffff', muted: '#f9ddd6', grain: 'fine' },
    { id: 'gilt', name: 'Gilt', base: ['#0a0908', '#1b1610'], lights: [[0.78, 0.34, 0.46, '#a87621', 0.42], [0, 1.1, 0.5, '#59390c', 0.45]],
      foil: ['#fff4cf', '#e8c266', '#b78a34', '#f8dd93'], ink: ['#fff6dc', '#e5c273'], text: '#fff9ea', muted: '#cbbd98', grain: 'fine' },
    { id: 'titanium', name: 'Titanium', base: ['#f3f4f6', '#c9ced7', '#eef0f3', '#bfc5cf'], lights: [[0.2, -0.1, 0.55, '#ffffff', 0.75], [0.8, 0.4, 0.4, '#ffffff', 0.5]],
      foil: ['#2c3444', '#5b6b8a', '#37426b', '#7a6aa8'], ink: ['#10131a', '#39414f'], text: '#12151c', muted: '#424957', grain: 'brushed' },
    { id: 'porcelain', name: 'Porcelain', base: ['#ffffff', '#f4f2fd'], lights: [[0.95, 0.1, 0.55, '#8fb8ff', 0.62], [1, 1, 0.5, '#ffb0dd', 0.6], [0.5, 1.15, 0.5, '#ffd9a6', 0.55], [0, 0, 0.45, '#c9f2e6', 0.5]],
      foil: ['#2f63f3', '#7b4df0', '#e0369a', '#ee8a1d'], ink: ['#12122a', '#33306e'], text: '#14142b', muted: '#4c4d66', grain: 'fine' },
    { id: 'rose', name: 'Rose', base: ['#fdf0ec', '#eec4bd', '#fbe6e0', '#e3aca8'], lights: [[0.15, -0.1, 0.5, '#ffffff', 0.7], [0.8, 0.36, 0.4, '#fff3ea', 0.6]],
      foil: ['#7c2741', '#b24a5f', '#8a3b7c', '#c9704a'], ink: ['#38101d', '#74283d'], text: '#38101d', muted: '#672c3b', grain: 'brushed' },
  ];

  /** Engravings of the seal. Each is drawn from the username by the file of the same name in core/patterns/. */
  const patterns = [
    { id: 'banknote', name: 'Banknote' }, { id: 'knot', name: 'Knot' }, { id: 'strings', name: 'Strings' }, { id: 'sunflower', name: 'Sunflower' },
    { id: 'contour', name: 'Contour' }, { id: 'facet', name: 'Facet' }, { id: 'circuit', name: 'Circuit' }, { id: 'orbit', name: 'Orbit' },
  ];

  /** `languages` and `repos` are named by the site: languages on GitHub, topics and articles on DEV. `calendar` and `overview` only where the site has them. */
  const sections = [
    { id: 'bio', name: 'Bio and location' },
    { id: 'stats', name: 'Numbers' },
    { id: 'languages', name: 'Languages' },
    { id: 'repos', name: 'Top repositories' },
    { id: 'calendar', name: 'Contributions' },
    { id: 'overview', name: 'Activity overview' },
    { id: 'activity', name: 'Activity bezel' },
  ];

  /** `h` is the least height: a card with everything on it grows. `fits`: the sections a shape has room for. `auto` is wide on large screens and portrait on phones. */
  const ALL = sections.map((s) => s.id);
  const layouts = [
    { id: 'auto', name: 'Fit screen', fits: ALL },
    { id: 'wide', name: 'Wide', w: 1200, h: 630, fits: ALL },
    { id: 'portrait', name: 'Portrait', w: 1080, h: 1350, fits: ALL },
    { id: 'strip', name: 'Strip', w: 1200, h: 300, fits: ['stats', 'activity'] },
  ];

  const defaults = { site: 'github', theme: 'titanium', pattern: 'orbit', layout: 'auto', year: null, hide: ['stats', 'activity'] };
  const find = (list, id, other) => list.find((x) => x.id === id) || list.find((x) => x.id === other);

  return {
    themes, patterns, layouts, sections,
    sample: 'jothibasu-smartaudit',
    defaults,
    theme: (id) => find(themes, id, defaults.theme),
    pattern: (id) => find(patterns, id, defaults.pattern),
    layout: (id) => find(layouts, id, defaults.layout),
    /** ttl: reuse a card; partialTtl: reuse one with parts missing; version: of the model; extra: longest wait for a part a card can do without; years: how many to keep */
    cache: { ttl: 60 * 60e3, partialTtl: 5 * 60e3, version: 3, extra: 12e3, years: 40, keep: 7 * 24 * 60 * 60e3, max: 12 },
    columns: 30, // steps around the bezel
  };
});
