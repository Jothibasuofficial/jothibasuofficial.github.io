/* Playgrounds: interfaces, and what comes next. */
PLAYGROUND_CATALOG.push({
  id: 'handle-card', name: 'Handle Card', path: 'handle-card/index.html', category: 'Interface', status: 'live', isNew: true,
  icon: 'fa-id-card', color: '#6b5cff', cta: 'Make your card',
  summary: 'Turn a username from GitHub, GitLab, DEV, Stack Overflow, Bluesky and more into a card with its own engraved seal, in eight patterns and finishes from obsidian to brushed titanium. Share it with one link that recreates it, or as an image.',
  tags: ['Public APIs', 'Shareable links', 'Generative art', 'PNG export'],
  os: { id: 'handle-card', glyph: '🪪', c1: '#8F8CFF', c2: '#5546FF', topic: 'Profile' }
}, {
  id: 'os-portfolio', name: 'macOS Desktop Portfolio', path: 'os-portfolio/index.html', category: 'Interface', status: 'live',
  icon: 'fa-desktop', color: '#4f46e5', cta: 'Open the desktop',
  summary: 'This portfolio as a working macOS-style desktop: draggable and snappable windows, Finder with Quick Look, Safari, Messages, Mail, Notes, Terminal, System Settings, Spotlight search, Control Center, and light/dark themes.',
  tags: ['Vanilla JS', 'Window manager', 'Spotlight', 'Dark mode'],
  shell: false
}, {
  id: 'kinetic-xox', name: 'Kinetic XOX Arena', path: 'kinetic-xox/index.html', category: 'Interface', status: 'live',
  icon: 'fa-xmarks-lines', color: '#0d9488', cta: 'Enter the arena',
  summary: 'An interaction study: a spring-physics grid that warps under the cursor, procedurally drawn vector marks and a custom Web Audio synth.',
  tags: ['Spring physics', 'Web Audio', 'Canvas', 'Motion design'],
  os: { id: 'kinetic-xox', glyph: '⭕', c1: '#40E0D0', c2: '#00B3A4', topic: 'Interaction' }
}, {
  id: 'convnet-matrix', name: 'ConvNet Layer Matrix', category: 'AI & ML', status: 'soon',
  icon: 'fa-brain', color: '#06b6d4',
  summary: 'A WebGL playground for convolutional networks. Draw a digit and watch kernel filtering, max-pooling and dense-layer activations.',
  tags: ['CNN', 'WebGL', 'Computer vision']
}, {
  id: 'sorting-lab', name: 'Sorting Algorithm Lab', category: 'Foundations', status: 'planned',
  icon: 'fa-chart-simple', color: '#64748b',
  summary: 'Watch index pointers swap values inside a dataset during Bubble and Insertion sort passes.',
  tags: ['Sorting', 'Big-O', 'Algorithms']
}, {
  id: 'dom-tree', name: 'DOM Tree Breakdown', category: 'Foundations', status: 'planned',
  icon: 'fa-sitemap', color: '#64748b',
  summary: 'A plain-English node inspector showing how changing HTML alters nodes down the document tree.',
  tags: ['DOM', 'HTML', 'Browser internals']
});
