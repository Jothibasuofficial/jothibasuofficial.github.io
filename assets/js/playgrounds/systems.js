/* Playgrounds: runtimes, networks and planets. */
PLAYGROUND_CATALOG.push({
  id: 'js-visualize', name: 'JS-Visualizer Pro', path: 'js-visualize/', category: 'Runtime & Memory', status: 'live', desktop: true,
  icon: 'fa-code-branch', color: '#f59e0b', cta: 'Open the debugger',
  summary: 'A runtime analyzer that maps micro and macro task event loops, call stacks and heap updates, so you can step through asynchronous JavaScript one tick at a time.',
  tags: ['Event loop', 'Call stack', 'Promises', 'Async JS'],
  os: { id: 'js-visualizer', glyph: '⚙️', c1: '#FFB800', c2: '#FF8A00', topic: 'Runtime' }
}, {
  id: 'stack-vs-heap', name: 'Stack vs Heap Arena', path: 'stack-vs-heap/', category: 'Runtime & Memory', status: 'live', desktop: true,
  icon: 'fa-cubes', color: '#ef4444', cta: 'Open the visualizer',
  summary: 'A visual memory tracker showing how fixed values sit in the fast stack while complex objects get reference pointers into the dynamic heap.',
  tags: ['Stack', 'Heap', 'References', 'Memory model'],
  os: { id: 'stack-vs-heap', glyph: '🧊', c1: '#FF6B6B', c2: '#FF3B30', topic: 'Memory' }
}, {
  id: 'osi-model', name: 'OSI Model Explorer', path: 'osi-model/', category: 'Networking & DevOps', status: 'live', desktop: true,
  icon: 'fa-layer-group', color: '#8b5cf6', cta: 'Open the protocol stack',
  summary: 'An interactive protocol stack that shows data encapsulation across the seven OSI layers, with animated packet flow between network nodes.',
  tags: ['OSI model', 'Encapsulation', 'Packets', 'TCP/IP'],
  os: { id: 'osi-model', glyph: '🌐', c1: '#BF5AF2', c2: '#7D3CFF', topic: 'Networking' }
}, {
  id: 'devops-tycoon', name: 'DevOps Load Simulator', path: 'devops-tycoon/', category: 'Networking & DevOps', status: 'live', desktop: true,
  icon: 'fa-server', color: '#d97706', cta: 'Enter the command center',
  summary: 'An SRE playground: simulate global traffic spikes, manage regional node capacity and run emergency infrastructure commands across a distributed system.',
  tags: ['SRE', 'Load balancing', 'Capacity', 'Incident response'],
  os: { id: 'devops-tycoon', glyph: '🛰️', c1: '#FFD60A', c2: '#FF9F0A', topic: 'SRE' }
}, {
  id: 'earth-axis', name: 'Earth Axis Explorer', path: 'earth-axis/', category: 'Science', status: 'live', desktop: true,
  icon: 'fa-earth-americas', color: '#3b82f6', cta: 'Open the planet',
  summary: 'A 3D planetary simulation of geographic versus magnetic poles that explains axial tilt, magnetic drift and polar phenomena.',
  tags: ['3D', 'Geomagnetism', 'Axial tilt', 'Simulation'],
  os: { id: 'earth-axis', glyph: '🌍', c1: '#32ADE6', c2: '#0A84FF', topic: '3D Simulation' }
});
