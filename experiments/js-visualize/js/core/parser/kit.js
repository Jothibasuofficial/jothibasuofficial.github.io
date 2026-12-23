/** Shared by the parts of parser.js. */
JB.module('pg.jsVisualize.parts.ParserKit', () => {
  const UNSUPPORTED = {
    switch: '`switch` is not supported in this visualizer yet: use if / else',
    class: 'Classes are not supported in this visualizer yet: use functions and objects',
    import: 'Modules (import/export) are not supported in this visualizer',
    export: 'Modules (import/export) are not supported in this visualizer',
    yield: 'Generators are not supported in this visualizer',
    with: '`with` is not allowed in strict mode code',
    super: '`super` is not supported in this visualizer',
    debugger: 'Use the step controls instead of `debugger`',
  };

  return { UNSUPPORTED };
});
