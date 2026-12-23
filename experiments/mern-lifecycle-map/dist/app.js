/*! Built from the parts listed in bundle.json. Edit those, then run "npm run build". */
'use strict';

/* ---- js/data/nodes.js ---- */
/**
 * The four tiers of the MERN request lifecycle, the links between them, the
 * Express middleware rows drawn inside the server node, the step kinds and the
 * two map layouts (wide for desktop, tall for phones).
 * Pure data: no DOM, safe to require() from node:test.
 */
JB.module('pg.mernLifecycleMap.nodes', () => {
  /** Tier metadata. `tone` names the token that colours the node (see css). */
  const NODES = {
    browser: { id: 'browser', label: 'React Client', tech: 'React 18 + Axios', icon: 'fa-brands fa-react', tone: 'accent',
      tip: 'Renders UI from state and sends HTTP requests.' },
    network: { id: 'network', label: 'HTTPS / TLS', tech: 'TLS 1.3 tunnel', icon: 'fa-solid fa-lock', tone: 'info',
      tip: 'Encrypts the request and response in transit.' },
    server: { id: 'server', label: 'Node + Express', tech: 'Middleware → handler', icon: 'fa-brands fa-node-js', tone: 'success',
      tip: 'Parses, authenticates and handles the request.' },
    database: { id: 'database', label: 'MongoDB Store', tech: 'WiredTiger + indexes', icon: 'fa-solid fa-database', tone: 'warning',
      tip: 'Stores documents and answers queries via indexes.' },
  };
  const ORDER = ['browser', 'network', 'server', 'database'];

  /** Physical links (undirected). A request and its response use opposite lanes of the same link. */
  const LINKS = [['browser', 'network'], ['network', 'server'], ['server', 'database']];

  /** Rows of the Express pipeline drawn inside the server node; `handle` steps light one up. */
  const SERVER_ROWS = [
    { id: 'parse', label: 'express.json()' },
    { id: 'auth', label: 'requireAuth' },
    { id: 'controller', label: 'route handler' },
    { id: 'respond', label: 'res.status().json()' },
  ];

  /** Step kinds: badge text for the insight panel. */
  const KINDS = {
    type: { badge: 'onChange event' },
    click: { badge: 'User event' },
    transit: { badge: 'Network hop' },
    handle: { badge: 'Middleware' },
    query: { badge: 'Query' },
    persist: { badge: 'Write' },
    reject: { badge: 'Write error' },
    render: { badge: 'Re-render' },
  };

  /**
   * Map layouts in SVG user units. `wide`: browser → network → server in a row,
   * database under the server. `tall` (phones): a 2×2 loop.
   */
  const LAYOUTS = {
    wide: {
      id: 'wide', w: 820, h: 500,
      nodes: {
        browser: { x: 20, y: 66, w: 220, h: 180 },
        network: { x: 322, y: 126, w: 150, h: 60 },
        server: { x: 572, y: 56, w: 190, h: 200 },
        database: { x: 592, y: 334, w: 150, h: 118 },
      },
      labels: { browser: 'below', network: 'below', server: 'above', database: 'below' },
    },
    tall: {
      id: 'tall', w: 428, h: 494,
      nodes: {
        browser: { x: 8, y: 36, w: 204, h: 180 },
        network: { x: 268, y: 96, w: 116, h: 60 },
        server: { x: 236, y: 250, w: 180, h: 200 },
        database: { x: 30, y: 291, w: 150, h: 118 },
      },
      labels: { browser: 'below', network: 'above', server: 'below', database: 'below' },
    },
  };

  return { NODES, ORDER, LINKS, SERVER_ROWS, KINDS, LAYOUTS };
});

/* ---- js/data/copy.js ---- */
/**
 * Static copy for panels that is not tied to a single step.
 */
JB.module('pg.mernLifecycleMap.copy', () => {
  return {
    /** Shown in the console before a run (dimmed). */
    bootLogs: ['> libuv thread pool initialised', '> MERN sandbox listening on :3000', '> MongoDB connection pool ready'],
    standby: {
      label: 'Core logic',
      title: 'Architectural awareness',
      body: 'System on standby. Run the simulation (Space) to follow one request from a React state change, through Express and MongoDB, and back to the UI. Step with ← / →, or drag the timeline.',
    },
    complete: {
      success: (sc, status) => ({ title: 'Round trip complete · ' + status, body: 'One request, ' + sc.steps.length + ' steps, four tiers. Press Space to replay, pick another scenario, or click any step on the right to revisit it.' }),
      error: (sc, status) => ({ title: 'Handled failure · ' + status, body: 'The database refused the write and every tier reported it cleanly: the user sees a helpful message instead of a crash. Press Space to replay or try another scenario.' }),
    },
    start: (sc) => 'Initializing ' + sc.name.toLowerCase() + ' pipeline...',
    finish: 'Full-Stack Lifecycle Simulation Finished.',
    speeds: [0.5, 1, 2, 4],
  };
});

/* ---- js/data/scenarios/messages.js ---- */
/** Requests and responses the stories share. */
JB.module('pg.mernLifecycleMap.parts.ScenariosMessages', () => {
  const EMAIL = 'jothibasu@example.com';
  const MASK = '••••••••••••';
  const OID = '665f1c2e9b1d4a0012ab34cd';
  const HASH = '$2b$12$Q9t…(60 chars)';

  /* ------------------------------------------------------------------ shared hops */
  const requestOut = (label, url) => ({
    id: 'req-net', kind: 'transit', from: 'browser', to: 'network', dir: 'request', label, duration: 1300,
    title: 'Request leaves the browser',
    log: { text: '[NETWORK] REQUEST ' + label + ' ' + url + ' → encrypted with TLS', level: 'info' },
    insight: 'Packet encapsulation: the browser opens (or reuses) a TLS 1.3 connection. Headers and body are encrypted, so anyone on the network path sees only ciphertext, and any tampering is detected.',
    payload: { label: 'On the wire', json: { protocol: 'HTTP/1.1 over TLS 1.3', cipher: 'TLS_AES_128_GCM_SHA256', observerSees: 'ciphertext only' } },
  });
  const requestIn = (label, url) => ({
    id: 'net-srv', kind: 'transit', from: 'network', to: 'server', dir: 'request', label, duration: 1100,
    title: 'Arrives at the API server',
    log: { text: '[NETWORK] TLS terminated, request handed to Node', level: 'info' },
    insight: 'TLS is terminated at the edge (a reverse proxy such as Nginx, or Node\'s own https server). The decrypted bytes go through Node\'s HTTP parser, which builds the req and res objects Express works with.',
    payload: { label: 'Decrypted request', json: { requestLine: label + ' ' + url + ' HTTP/1.1', parsedBy: 'llhttp (Node\'s HTTP parser)', creates: ['req', 'res'] } },
  });
  const responseOut = (label, dir) => ({
    id: 'srv-net', kind: 'transit', from: 'server', to: 'network', dir: dir || 'response', label, duration: 1100,
    title: 'Response heads back',
    log: { text: '[NETWORK] RESPONSE ' + label + ' → encrypted on the same TLS connection', level: dir === 'error' ? 'warn' : 'info' },
    insight: 'Response stream: the server has finished its work. The JSON response is encrypted and sent back over the same TLS connection, which keep-alive leaves open for the next request.',
    payload: { label: 'On the wire', json: { status: label, encrypted: true, connection: 'keep-alive' } },
  });
  const responseIn = (label, dir) => ({
    id: 'net-browser', kind: 'transit', from: 'network', to: 'browser', dir: dir || 'response', label, duration: 1100,
    title: 'Browser receives the response',
    log: { text: '[NETWORK] response ' + label + ' delivered to the browser', level: dir === 'error' ? 'warn' : 'info' },
    insight: dir === 'error'
      ? 'The browser decrypts the response and the XHR completes. Axios treats any status outside 2xx as a failure, so the awaited promise rejects instead of resolving.'
      : 'The browser decrypts the response and the XHR completes. Axios parses the JSON body and resolves the promise that the component is awaiting.',
    payload: { label: 'Axios', json: dir === 'error' ? { promise: 'rejected', 'error.response.status': Number(label) } : { promise: 'resolved', 'response.status': Number(label) } },
  });

  return { EMAIL, MASK, OID, HASH, requestOut, requestIn, responseOut, responseIn };
});

/* ---- js/data/scenarios/register.js ---- */
/** Story: a new account. */
JB.module('pg.mernLifecycleMap.parts.ScenariosRegister', (JB) => {
  const { EMAIL, MASK, OID, HASH, requestOut, requestIn, responseOut, responseIn } = JB.require('pg.mernLifecycleMap.parts.ScenariosMessages');

  /* ------------------------------------------------------------------ 1. register */
  const register = {
    id: 'register', name: 'User registration', short: 'Register', icon: 'fa-user-plus', method: 'POST', url: '/api/auth/register',
    summary: 'POST a sign-up form: React state → Express → bcrypt → insert into MongoDB → 201 → success UI.',
    screen: { url: 'jothibasuofficial.github.io/signup', heading: 'Create account', button: 'Create account', busy: 'Creating…',
      fields: [{ id: 'email', label: 'Email' }, { id: 'password', label: 'Password', mask: true }] },
    db: { collection: 'users', docs: 2 },
    code: [
      '// [CLIENT] SignupForm.jsx (React)',
      "const [form, setForm] = useState({ email: '', password: '' });",
      "const [status, setStatus] = useState('idle');",
      '',
      'const onChange = (e) =>',
      '  setForm({ ...form, [e.target.name]: e.target.value });',
      '',
      'const onSubmit = async (e) => {',
      '  e.preventDefault();',
      "  setStatus('loading');",
      "  await api.post('/api/auth/register', form);",
      "  setStatus('success');",
      '};',
      '',
      '// [SERVER] server.js + routes/auth.js (Express)',
      'app.use(express.json());',
      "app.use('/api/auth', authRouter);",
      "authRouter.post('/register', async (req, res) => {",
      '  const { email, password } = req.body;',
      '  const hash = await bcrypt.hash(password, 12);',
      '  const user = await User.create({ email, password: hash });',
      '  res.status(201).json({ id: user._id, email: user.email });',
      '});',
    ],
    steps: [
      { id: 'type-email', kind: 'type', node: 'browser', field: 'email', text: EMAIL, duration: 1400, code: [5, 6],
        title: 'Type the email',
        log: { text: '[BROWSER] onChange → setForm({ email })', level: 'info' },
        insight: 'Each keystroke fires React\'s synthetic onChange event. setForm() stores the new value in component state and schedules a re-render, so this controlled input always shows exactly what state holds.',
        payload: { label: 'React state · form', live: 'form' } },
      { id: 'type-password', kind: 'type', node: 'browser', field: 'password', text: 's3cure-pass!', duration: 1200, code: [5, 6],
        title: 'Type the password',
        log: { text: '[BROWSER] onChange → setForm({ password })', level: 'info' },
        insight: 'Same controlled-input loop. type="password" only masks what the browser paints: React state still holds the real string, which is why it must only ever travel over HTTPS.',
        payload: { label: 'React state · form', live: 'form' } },
      { id: 'submit', kind: 'click', node: 'browser', duration: 1000, code: [8, 11],
        title: 'Submit the form',
        log: { text: "[BROWSER] onSubmit → setStatus('loading') → api.post()", level: 'info' },
        insight: 'React\'s root listener (event delegation) dispatches onSubmit. e.preventDefault() stops a full page reload, setStatus(\'loading\') re-renders the button, and api.post() serialises the form with JSON.stringify under a Content-Type: application/json header.',
        payload: { label: 'HTTP request', json: { method: 'POST', url: '/api/auth/register', headers: { 'Content-Type': 'application/json' }, body: { email: EMAIL, password: MASK } } } },
      requestOut('POST', '/api/auth/register'),
      requestIn('POST', '/api/auth/register'),
      { id: 'parse', kind: 'handle', node: 'server', stage: 'parse', duration: 1200, code: [16, 18],
        title: 'express.json() parses the body',
        log: { text: '[SERVER] POST /api/auth/register - Processing', level: 'ok' },
        insight: 'The request is handled on Node\'s event loop. Express runs middleware in order: express.json() checks the Content-Type, reads the stream and fills req.body, then the router matches POST /register to its handler.',
        payload: { label: 'req (Express)', json: { method: 'POST', path: '/api/auth/register', body: { email: EMAIL, password: MASK } } } },
      { id: 'hash', kind: 'handle', node: 'server', stage: 'controller', duration: 1300, code: [19, 20],
        title: 'Validate and hash the password',
        log: { text: '[SERVER] bcrypt.hash(password, 12)', level: 'info' },
        insight: 'Never store plain-text passwords. The handler hashes with bcrypt (cost factor 12). The native bcrypt module runs this on libuv\'s thread pool, so the event loop keeps serving other requests meanwhile.',
        payload: { label: 'Document to insert', json: { email: EMAIL, password: HASH } } },
      { id: 'srv-db', kind: 'transit', from: 'server', to: 'database', dir: 'request', label: 'insert', duration: 1100, code: [21, 21],
        title: 'Mongoose sends an insert',
        log: { text: '[DRIVER] insert into users over the MongoDB wire protocol', level: 'info' },
        insight: 'User.create() validates the data against the Mongoose schema, then the MongoDB driver borrows a connection from its pool and sends an insert command, encoded as BSON, to the database.',
        payload: { label: 'Wire command (BSON)', json: { insert: 'users', documents: [{ email: EMAIL, password: HASH }], ordered: true } } },
      { id: 'persist', kind: 'persist', node: 'database', duration: 1400,
        title: 'Write the document',
        log: { text: '[DB] COMMITTING TO USERS...', level: 'info' },
        insight: 'I/O commitment: WiredTiger writes the document and updates every index on the collection (_id and the unique email index) as one atomic single-document operation. With the default write concern, w: "majority", the write is acknowledged once most replica-set members have it.',
        payload: { label: 'Stored document', json: { _id: 'ObjectId("' + OID + '")', email: EMAIL, password: HASH, __v: 0 } } },
      { id: 'db-srv', kind: 'transit', from: 'database', to: 'server', dir: 'response', label: 'ack', duration: 1000,
        title: 'Write acknowledged',
        log: { text: '[DRIVER] { ok: 1, n: 1 } acknowledged', level: 'ok' },
        insight: 'MongoDB replies with an acknowledgement. The driver resolves its promise and Mongoose hands the handler a User document that now carries its generated _id.',
        payload: { label: 'Server reply', json: { ok: 1, n: 1 } } },
      { id: 'respond', kind: 'handle', node: 'server', stage: 'respond', status: 201, statusText: 'Created', duration: 1000, code: [22, 22],
        title: 'Send 201 Created',
        log: { text: '[SERVER] 201 Created (password hash left out)', level: 'ok' },
        insight: 'The handler answers 201 Created with only safe fields. Leaving the password hash out of the response is deliberate: secrets are never serialised back to the client.',
        payload: { label: 'HTTP response', json: { status: 201, statusText: 'Created', headers: { 'Content-Type': 'application/json' }, body: { id: OID, email: EMAIL } } } },
      responseOut('201'),
      responseIn('201'),
      { id: 'render', kind: 'render', node: 'browser', outcome: 'success', message: 'Account created!', detail: EMAIL, duration: 1500, code: [12, 12],
        title: 'React re-renders the success state',
        log: { text: '[BROWSER] Account Created!', level: 'ok' },
        insight: 'UI reconciliation: the awaited promise resolves and setStatus(\'success\') schedules a re-render. React diffs the new element tree against the previous one and commits only the DOM nodes that changed.',
        payload: { label: 'React state', json: { status: 'success', form: { email: EMAIL, password: MASK } } } },
    ],
  };

  return { register };
});

/* ---- js/data/scenarios/profile.js ---- */
/** Story: reading a profile. */
JB.module('pg.mernLifecycleMap.parts.ScenariosProfile', (JB) => {
  const { EMAIL, OID, requestOut, requestIn, responseOut, responseIn } = JB.require('pg.mernLifecycleMap.parts.ScenariosMessages');

  /* ------------------------------------------------------------------ 2. profile */
  const profile = {
    id: 'profile', name: 'Load a profile', short: 'Load profile', icon: 'fa-id-card', method: 'GET', url: '/api/users/me',
    summary: 'GET with a JWT: auth middleware → findById on the _id index → 200 → profile card.',
    screen: { url: 'jothibasuofficial.github.io/profile', heading: 'My profile', button: 'Load profile', busy: 'Loading…', fields: [] },
    db: { collection: 'users', docs: 3, target: 1 },
    code: [
      '// [CLIENT] Profile.jsx (React)',
      'const [user, setUser] = useState(null);',
      "const [status, setStatus] = useState('idle');",
      '',
      'const loadProfile = async () => {',
      "  setStatus('loading');",
      "  const { data } = await api.get('/api/users/me', {",
      '    headers: { Authorization: `Bearer ${token}` },',
      '  });',
      "  setUser(data); setStatus('success');",
      '};',
      '',
      '// [SERVER] middleware/auth.js + routes/users.js (Express)',
      'const requireAuth = (req, res, next) => {',
      "  const token = req.headers.authorization?.split(' ')[1];",
      '  req.userId = jwt.verify(token, process.env.JWT_SECRET).sub;',
      '  next();',
      '};',
      "usersRouter.get('/me', requireAuth, async (req, res) => {",
      '  const user = await User.findById(req.userId)',
      "    .select('name email').lean();",
      '  res.json(user);',
      '});',
    ],
    steps: [
      { id: 'click', kind: 'click', node: 'browser', duration: 1100, code: [5, 9],
        title: 'Click “Load profile”',
        log: { text: "[BROWSER] loadProfile() → setStatus('loading') → api.get()", level: 'info' },
        insight: 'The click handler calls loadProfile. setStatus(\'loading\') re-renders a skeleton straight away, and api.get() builds a GET request. A GET carries no body: the JWT travels in the Authorization header.',
        payload: { label: 'HTTP request', json: { method: 'GET', url: '/api/users/me', headers: { Authorization: 'Bearer eyJhbGciOi…' } } } },
      requestOut('GET', '/api/users/me'),
      requestIn('GET', '/api/users/me'),
      { id: 'auth', kind: 'handle', node: 'server', stage: 'auth', duration: 1400, code: [14, 18],
        title: 'requireAuth verifies the JWT',
        log: { text: '[SERVER] GET /api/users/me - JWT verified', level: 'ok' },
        insight: 'Route-level middleware runs before the handler. jwt.verify() checks the token\'s signature and expiry with the server\'s secret, stores the user id on req and calls next(). A bad or expired token throws, and the error handler answers 401 instead.',
        payload: { label: 'Decoded JWT', json: { sub: OID, iat: 1717234200, exp: 1717237800 } } },
      { id: 'srv-db', kind: 'transit', from: 'server', to: 'database', dir: 'request', label: 'find', duration: 1100, code: [20, 21],
        title: 'findById() becomes a find command',
        log: { text: '[DRIVER] find users { _id } projection { name, email }', level: 'info' },
        insight: 'findById() is sent as a find command filtered on _id, with a projection so only name and email come back. .lean() tells Mongoose to skip building a full document and return a plain object.',
        payload: { label: 'Wire command (BSON)', json: { find: 'users', filter: { _id: 'ObjectId("' + OID + '")' }, projection: { name: 1, email: 1 }, limit: 1 } } },
      { id: 'query', kind: 'query', node: 'database', duration: 1400,
        title: 'Index seek on _id',
        log: { text: '[DB] EXECUTING INDEX SEEK...', level: 'info' },
        insight: 'Every collection has a unique index on _id, so the planner takes a fast path on it (IDHACK, or EXPRESS_IXSCAN in MongoDB 8.0) and jumps straight to one document instead of scanning the collection (COLLSCAN).',
        payload: { label: 'explain() summary', json: { winningPlan: 'IDHACK', totalKeysExamined: 1, totalDocsExamined: 1, nReturned: 1 } } },
      { id: 'db-srv', kind: 'transit', from: 'database', to: 'server', dir: 'response', label: 'doc', duration: 1000,
        title: 'The document comes back',
        log: { text: '[DRIVER] 1 document returned', level: 'ok' },
        insight: 'The database returns the projected document in a single batch. Because of .lean(), the handler receives a plain JavaScript object, which is cheaper than a full Mongoose document.',
        payload: { label: 'Query result', json: { _id: 'ObjectId("' + OID + '")', name: 'Jothibasu', email: EMAIL } } },
      { id: 'respond', kind: 'handle', node: 'server', stage: 'respond', status: 200, statusText: 'OK', duration: 1000, code: [22, 22],
        title: 'Send 200 OK',
        log: { text: '[SERVER] 200 OK', level: 'ok' },
        insight: 'res.json() serialises the object with JSON.stringify, sets Content-Type: application/json and keeps the default 200 OK status.',
        payload: { label: 'HTTP response', json: { status: 200, statusText: 'OK', body: { _id: OID, name: 'Jothibasu', email: EMAIL } } } },
      responseOut('200'),
      responseIn('200'),
      { id: 'render', kind: 'render', node: 'browser', outcome: 'success', message: 'Jothibasu', detail: EMAIL, duration: 1500, code: [10, 10],
        title: 'React renders the profile',
        log: { text: '[BROWSER] setUser(data) → profile rendered', level: 'ok' },
        insight: 'React 18 batches setUser() and setStatus() into one re-render, even after an await. The skeleton is replaced by the profile card, and reconciliation leaves the rest of the page untouched.',
        payload: { label: 'React state', json: { status: 'success', user: { name: 'Jothibasu', email: EMAIL } } } },
    ],
  };

  return { profile };
});

/* ---- js/data/scenarios/duplicate.js ---- */
/** Story: the address is taken. */
JB.module('pg.mernLifecycleMap.parts.ScenariosDuplicate', (JB) => {
  const { EMAIL, MASK, HASH, requestOut, requestIn, responseOut, responseIn } = JB.require('pg.mernLifecycleMap.parts.ScenariosMessages');

  /* ------------------------------------------------------------------ 3. duplicate */
  const duplicate = {
    id: 'duplicate', name: 'Duplicate email', short: 'Duplicate (409)', icon: 'fa-triangle-exclamation', method: 'POST', url: '/api/auth/register',
    summary: 'The unique email index rejects the insert: E11000 → 409 Conflict → inline error in React.',
    screen: { url: 'jothibasuofficial.github.io/signup', heading: 'Create account', button: 'Create account', busy: 'Creating…',
      fields: [{ id: 'email', label: 'Email' }, { id: 'password', label: 'Password', mask: true }] },
    db: { collection: 'users', docs: 3, target: 0 },
    code: [
      '// [CLIENT] SignupForm.jsx (React)',
      'const onSubmit = async (e) => {',
      '  e.preventDefault();',
      "  setStatus('loading');",
      '  try {',
      "    await api.post('/api/auth/register', form);",
      "    setStatus('success');",
      '  } catch (err) {',
      '    setError(err.response.data.message); // 409 lands here',
      '  }',
      '};',
      '',
      '// [SERVER] routes/auth.js (Express)',
      "authRouter.post('/register', async (req, res, next) => {",
      '  try {',
      '    const hash = await bcrypt.hash(req.body.password, 12);',
      '    const user = await User.create({ email: req.body.email, password: hash });',
      '    res.status(201).json({ id: user._id, email: user.email });',
      '  } catch (err) {',
      '    if (err.code === 11000)',
      "      return res.status(409).json({ message: 'Email already registered' });",
      '    next(err);',
      '  }',
      '});',
    ],
    steps: [
      { id: 'type-email', kind: 'type', node: 'browser', field: 'email', text: EMAIL, duration: 1100,
        title: 'Type an email that already exists',
        log: { text: '[BROWSER] onChange → setForm({ email })', level: 'info' },
        insight: 'The same controlled input as before, but this address is already in the users collection. Nothing on the client can know that: only the database can enforce uniqueness reliably.',
        payload: { label: 'React state · form', live: 'form' } },
      { id: 'type-password', kind: 'type', node: 'browser', field: 'password', text: 's3cure-pass!', duration: 900,
        title: 'Type the password',
        log: { text: '[BROWSER] onChange → setForm({ password })', level: 'info' },
        insight: 'State updates on every keystroke; the browser masks the painted characters only.',
        payload: { label: 'React state · form', live: 'form' } },
      { id: 'submit', kind: 'click', node: 'browser', duration: 1000, code: [2, 6],
        title: 'Submit the form',
        log: { text: "[BROWSER] onSubmit → setStatus('loading') → api.post()", level: 'info' },
        insight: 'onSubmit runs inside try/catch: if the request fails, Axios rejects and control jumps to the catch block.',
        payload: { label: 'HTTP request', json: { method: 'POST', url: '/api/auth/register', body: { email: EMAIL, password: MASK } } } },
      requestOut('POST', '/api/auth/register'),
      requestIn('POST', '/api/auth/register'),
      { id: 'hash', kind: 'handle', node: 'server', stage: 'controller', duration: 1200, code: [14, 17],
        title: 'Handler hashes and calls User.create()',
        log: { text: '[SERVER] POST /api/auth/register - Processing', level: 'ok' },
        insight: 'express.json() has already filled req.body. The handler hashes the password and calls User.create(). Checking "does this email exist?" first would be racy: two sign-ups could both pass the check.',
        payload: { label: 'Document to insert', json: { email: EMAIL, password: HASH } } },
      { id: 'srv-db', kind: 'transit', from: 'server', to: 'database', dir: 'request', label: 'insert', duration: 1100,
        title: 'Insert sent to MongoDB',
        log: { text: '[DRIVER] insert into users', level: 'info' },
        insight: 'The driver sends the insert command exactly as in a successful sign-up. The decision happens inside the storage engine.',
        payload: { label: 'Wire command (BSON)', json: { insert: 'users', documents: [{ email: EMAIL, password: HASH }] } } },
      { id: 'reject', kind: 'reject', node: 'database', duration: 1500,
        title: 'Unique index rejects the write',
        log: { text: '[DB] E11000 duplicate key error collection: app.users index: email_1', level: 'err' },
        insight: 'The users collection has a unique index on email. The key already exists in that B-tree, so the write is refused and nothing is stored. The index, not application code, guarantees uniqueness, even under concurrent sign-ups.',
        payload: { label: 'Server reply', json: { ok: 0, code: 11000, codeName: 'DuplicateKey', errmsg: 'E11000 duplicate key error … dup key: { email: "' + EMAIL + '" }' } } },
      { id: 'db-srv', kind: 'transit', from: 'database', to: 'server', dir: 'error', label: 'E11000', duration: 1000,
        title: 'Error travels back to the handler',
        log: { text: '[DRIVER] MongoServerError code 11000 → create() rejects', level: 'err' },
        insight: 'The driver turns the reply into a MongoServerError and the create() promise rejects, so the handler\'s await throws into its catch block.',
        payload: { label: 'err', json: { name: 'MongoServerError', code: 11000, keyValue: { email: EMAIL } } } },
      { id: 'respond', kind: 'handle', node: 'server', stage: 'respond', status: 409, statusText: 'Conflict', duration: 1100, code: [19, 22],
        title: 'Map E11000 to 409 Conflict',
        log: { text: '[SERVER] 409 Conflict', level: 'err' },
        insight: 'The catch block recognises code 11000 and answers 409 Conflict with a human-readable message. Any other error goes to next(err), where Express\'s error handler answers 500.',
        payload: { label: 'HTTP response', json: { status: 409, statusText: 'Conflict', body: { message: 'Email already registered' } } } },
      responseOut('409', 'error'),
      responseIn('409', 'error'),
      { id: 'render', kind: 'render', node: 'browser', outcome: 'error', message: 'Email already registered', detail: 'Try signing in instead.', duration: 1500, code: [8, 9],
        title: 'React shows an inline error',
        log: { text: "[BROWSER] 409 → setError('Email already registered')", level: 'err' },
        insight: 'Axios rejected, so the catch block runs. setError() stores the server\'s message and React re-renders the form with an inline error while keeping what the user typed.',
        payload: { label: 'React state', json: { status: 'error', error: 'Email already registered' } } },
    ],
  };

  return { duplicate };
});

/* ---- js/data/scenarios.js ---- */
/**
 * Scenarios: each is one request travelling React → HTTPS → Express → MongoDB
 * and back. A step is pure data; js/core/world.js turns "time t" into what the
 * map, panels and logs show, so playback, stepping and scrubbing all agree.
 *
 * Step fields
 *   id, kind (see nodes.KINDS), node (tier that handles it; transit steps use `to`), duration (ms)
 *   title, insight (teaching copy), log { text, level: info|ok|warn|err }
 *   code [first, last]   1-based lines of `scenario.code` to highlight
 *   payload { label, json } or { label, live: 'form' } (current form state, secrets masked)
 *   kind extras: type { field, text }, transit { from, to, dir: request|response|error, label },
 *                handle { stage, status?, statusText? }, render { outcome: success|error, message, detail }
 */
JB.module('pg.mernLifecycleMap.scenarios', (JB) => {
  const { register } = JB.require('pg.mernLifecycleMap.parts.ScenariosRegister');
  const { profile } = JB.require('pg.mernLifecycleMap.parts.ScenariosProfile');
  const { duplicate } = JB.require('pg.mernLifecycleMap.parts.ScenariosDuplicate');

  const SCENARIOS = [register, profile, duplicate];
  SCENARIOS.byId = (id) => SCENARIOS.find((s) => s.id === id) || null;
  return SCENARIOS;
});

/* ---- js/core/timeline.js ---- */
/**
 * Timeline maths for a list of steps with durations. Pure and deterministic.
 *
 * Convention: time t = 0 is "standby" (nothing has happened). Step i occupies
 * (start_i, end_i]; at exactly t = end_i step i is still the current step (fully
 * done), which is where stepping and "pause at each step" land.
 */
JB.module('pg.mernLifecycleMap.timeline', () => {
  const EPS = 1e-6;

  /** [{ start, end, duration }] with cumulative times. */
  function build(steps) {
    let t = 0;
    return steps.map((s) => {
      const d = Math.max(1, Number(s.duration) || 0);
      const seg = { start: t, end: t + d, duration: d };
      t += d;
      return seg;
    });
  }

  const total = (tl) => (tl.length ? tl[tl.length - 1].end : 0);

  /** Index of the current step at time t, or -1 at standby. */
  function indexAt(tl, t) {
    if (!(t > EPS) || !tl.length) return -1;
    for (let i = 0; i < tl.length; i++) if (t <= tl[i].end + EPS) return i;
    return tl.length - 1;
  }

  /** 0..1 progress through step i at time t. */
  function progressAt(tl, i, t) {
    if (i < 0) return 0;
    const s = tl[i];
    return Math.min(1, Math.max(0, (t - s.start) / s.duration));
  }

  /** Next step boundary strictly after t (end of the current step, or of the next one when t sits on a boundary). */
  function nextBoundary(tl, t) {
    for (let i = 0; i < tl.length; i++) if (tl[i].end > t + EPS) return tl[i].end;
    return total(tl);
  }

  /** Previous step boundary strictly before t (0 = standby). */
  function prevBoundary(tl, t) {
    let b = 0;
    for (let i = 0; i < tl.length; i++) { if (tl[i].end < t - EPS) b = tl[i].end; else break; }
    return b;
  }

  return { build, total, indexAt, progressAt, nextBoundary, prevBoundary, EPS };
});

/* ---- js/core/world/kit.js ---- */
/** Shared by the parts of world.js. */
JB.module('pg.mernLifecycleMap.parts.WorldKit', () => {
  /** The tier that "handles" a step (transit steps are handled by their destination). */
  const nodeOf = (step) => step.node || step.to || null;

  return { nodeOf };
});

/* ---- js/core/world/apply.js ---- */
/** What one event changes. */
JB.module('pg.mernLifecycleMap.parts.WorldApply', (JB) => {
  const { nodeOf } = JB.require('pg.mernLifecycleMap.parts.WorldKit');

  const mask = (s) => '•'.repeat(String(s).length);

  function formState(sc, w) {
    const json = {};
    (sc.screen.fields || []).forEach((f) => { json[f.id] = f.mask ? mask(w.fields[f.id]) : w.fields[f.id]; });
    return json;
  }

  /** Apply step `s` at progress p (0..1) to world w. Transient flags are reset first, so only the current step's survive. */
  function apply(sc, w, s, p) {
    w.caret = null; w.pressed = false; w.packet = null; w.sending = null; w.serverStage = null;
    w.db.seek = false; w.db.writing = false;
    w.active = nodeOf(s);
    if (!w.visited.includes(w.active)) w.visited.push(w.active);
    switch (s.kind) {
      case 'type': {
        const n = Math.round(s.text.length * p);
        w.fields[s.field] = s.text.slice(0, n);
        if (p < 1) w.caret = s.field;
        break;
      }
      case 'click':
        w.pressed = p < 0.4;
        if (p >= 0.3) w.ui = 'loading';
        break;
      case 'transit':
        w.sending = s.from;
        w.packet = { from: s.from, to: s.to, dir: s.dir, label: s.label, p };
        if (!w.visited.includes(s.from)) w.visited.push(s.from);
        break;
      case 'handle':
        w.serverStage = s.stage;
        if (p >= 1 && !w.serverDone.includes(s.stage)) w.serverDone.push(s.stage);
        if (s.status) { w.http.status = s.status; w.http.statusText = s.statusText || ''; }
        break;
      case 'query':
        w.db.seek = true;
        break;
      case 'persist':
        w.db.writing = true;
        if (p >= 0.35) w.db.added = 1;
        break;
      case 'reject':
        w.db.writing = true;
        if (p >= 0.35) w.db.conflict = true;
        break;
      case 'render':
        w.ui = s.outcome; w.message = s.message; w.detail = s.detail || '';
        w.outcome = s.outcome;
        break;
      default:
        throw new Error('Unknown step kind "' + s.kind + '"');
    }
    w.payload = s.payload ? (s.payload.live === 'form' ? { label: s.payload.label, json: formState(sc, w) } : s.payload) : null;
  }

  return { mask, apply };
});

/* ---- js/core/world.js ---- */
/**
 * World: a pure reducer from (scenario, time) to everything the UI shows.
 * Replaying the steps up to t on every call keeps playback, stepping back and
 * scrubbing exactly consistent (there is no hidden history to get out of sync).
 *
 *   const w = worldAt(scenario, timeline.build(scenario.steps), 4200);
 *   w.index, w.progress, w.fields, w.packet, w.db, w.http, w.logs, w.payload …
 */
JB.module('pg.mernLifecycleMap.world', (JB) => {
  const TL = JB.require('pg.mernLifecycleMap.timeline');
  const copy = JB.require('pg.mernLifecycleMap.copy');
  const { apply, mask } = JB.require('pg.mernLifecycleMap.parts.WorldApply');
  const { nodeOf } = JB.require('pg.mernLifecycleMap.parts.WorldKit');

  function initial(sc) {
    const fields = {};
    (sc.screen.fields || []).forEach((f) => { fields[f.id] = ''; });
    return {
      scenario: sc.id, t: 0, index: -1, progress: 0, step: null, complete: false,
      fields, caret: null, pressed: false, ui: 'idle', message: '', detail: '',
      active: null, sending: null, visited: [], packet: null,
      serverStage: null, serverDone: [],
      db: { docs: sc.db.docs, added: 0, target: sc.db.target == null ? null : sc.db.target, seek: false, writing: false, conflict: false },
      http: { method: sc.method, url: sc.url, status: null, statusText: '' },
      outcome: null, payload: null, logs: [],
    };
  }

  /** Everything the UI needs at time t. `tl` is optional (built from the steps when omitted). */
  function worldAt(sc, tl, t) {
    tl = tl || TL.build(sc.steps);
    const end = TL.total(tl);
    t = Math.min(end, Math.max(0, Number(t) || 0));
    const w = initial(sc);
    w.t = t;
    if (t <= TL.EPS) return w;
    w.logs.push({ t: 0, text: copy.start(sc), level: 'ok', step: -1 });
    for (let i = 0; i < sc.steps.length; i++) {
      if (t <= tl[i].start + TL.EPS && i > 0) break;
      const s = sc.steps[i];
      const p = TL.progressAt(tl, i, t);
      apply(sc, w, s, p);
      w.index = i; w.progress = p; w.step = s;
      if (s.log) w.logs.push({ t: tl[i].start, text: s.log.text, level: s.log.level || 'info', step: i });
    }
    if (t >= end - TL.EPS) {
      w.complete = true;
      w.logs.push({ t: end, text: copy.finish, level: w.outcome === 'error' ? 'warn' : 'ok', step: sc.steps.length });
    }
    return w;
  }

  return { worldAt, initial, apply, nodeOf, mask };
});

/* ---- js/core/geometry.js ---- */
/**
 * Map geometry: where links run between node boxes, and where a packet sits
 * along one. Pure functions over plain { x, y, w, h } boxes (SVG user units).
 *
 * Each link has two lanes: requests travel on the "-" lane, responses and errors
 * on the "+" lane, whichever direction they flow, so the two never overlap.
 */
JB.module('pg.mernLifecycleMap.geometry', () => {
  const LANE = 10;

  const center = (b) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });

  /** Lane offset for a direction: request = -1, response/error = +1, none = 0. */
  const laneOf = (dir) => (dir === 'request' ? -1 : dir ? 1 : 0);

  /**
   * Straight segment from box a's edge to box b's edge.
   * Horizontal when the boxes are further apart in x than in y, otherwise vertical.
   */
  function route(a, b, lane, gap) {
    const g = gap == null ? 6 : gap;
    const ca = center(a), cb = center(b);
    const dx = cb.x - ca.x, dy = cb.y - ca.y;
    const off = (lane || 0) * LANE;
    if (Math.abs(dx) >= Math.abs(dy)) {
      const s = Math.sign(dx) || 1;
      const y = (ca.y + cb.y) / 2 + off;
      return { x1: ca.x + s * (a.w / 2 + g), y1: y, x2: cb.x - s * (b.w / 2 + g), y2: y, axis: 'x' };
    }
    const s = Math.sign(dy) || 1;
    const x = (ca.x + cb.x) / 2 + off;
    return { x1: x, y1: ca.y + s * (a.h / 2 + g), x2: x, y2: cb.y - s * (b.h / 2 + g), axis: 'y' };
  }

  const length = (seg) => Math.hypot(seg.x2 - seg.x1, seg.y2 - seg.y1);

  /** Point and heading (degrees) at fraction t (0..1) along a segment. */
  function pointAt(seg, t) {
    const k = Math.min(1, Math.max(0, t));
    return { x: seg.x1 + (seg.x2 - seg.x1) * k, y: seg.y1 + (seg.y2 - seg.y1) * k, angle: Math.atan2(seg.y2 - seg.y1, seg.x2 - seg.x1) * 180 / Math.PI };
  }

  /** Packet pill width for a label (monospace ~6.6 units per char at the map's font size). */
  const pillWidth = (label) => Math.round(22 + String(label || '').length * 6.6);

  return { LANE, center, laneOf, route, length, pointAt, pillWidth };
});

/* ---- js/core/format.js ---- */
/**
 * Formatting helpers that produce escaped HTML strings (no DOM access), so the
 * highlighting rules are unit-testable. Every piece of text goes through `esc`.
 */
JB.module('pg.mernLifecycleMap.format', (JB) => {
  const { esc } = JB.require('dom');

  /** Pretty-printed JSON with token classes: k (key), s (string), n (number), b (boolean / null). */
  function jsonHtml(value) {
    const src = JSON.stringify(value, null, 2);
    if (src === undefined) return '';
    const RE = /("(?:\\u[a-fA-F0-9]{4}|\\[^u]|[^\\"])*")(\s*:)?|\b(?:true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g;
    let out = '', last = 0, m;
    while ((m = RE.exec(src))) {
      out += esc(src.slice(last, m.index));
      if (m[1]) out += m[2] ? '<span class="k">' + esc(m[1]) + '</span>' + esc(m[2]) : '<span class="s">' + esc(m[1]) + '</span>';
      else if (/^[tfn]/.test(m[0])) out += '<span class="b">' + m[0] + '</span>';
      else out += '<span class="n">' + m[0] + '</span>';
      last = RE.lastIndex;
    }
    return out + esc(src.slice(last));
  }

  const KEYWORDS = 'const|let|var|async|await|return|try|catch|if|else|new|throw|function';

  /** Minimal JS line highlighter: comments (c), strings (s), keywords (kw), numbers (n). */
  function jsHtml(line) {
    const RE = new RegExp('(\\/\\/.*$)|(\'(?:\\\\.|[^\'\\\\])*\'|`(?:\\\\.|[^`\\\\])*`|"(?:\\\\.|[^"\\\\])*")|\\b(' + KEYWORDS + ')\\b|\\b(\\d+)\\b', 'g');
    let out = '', last = 0, m;
    while ((m = RE.exec(line))) {
      out += esc(line.slice(last, m.index));
      const cls = m[1] ? 'c' : m[2] ? 's' : m[3] ? 'kw' : 'n';
      out += '<span class="' + cls + '">' + esc(m[0]) + '</span>';
      last = RE.lastIndex;
      if (m[0] === '') RE.lastIndex++;
    }
    return out + esc(line.slice(last));
  }

  /** Simulated clock: 1234 → "+1.23s". */
  const clock = (ms) => '+' + (Math.max(0, ms) / 1000).toFixed(2) + 's';

  /** Readout: 1234 → "1.2s". */
  const secs = (ms) => (Math.max(0, ms) / 1000).toFixed(1) + 's';

  return { jsonHtml, jsHtml, clock, secs };
});

/* ---- js/core/lifecycle/position.js ---- */
/** Where in the story we are. */
JB.module('pg.mernLifecycleMap.parts.LifecyclePosition', (JB) => {
  const Emitter = JB.require('core.Emitter');
  const TL = JB.require('pg.mernLifecycleMap.timeline');
  const { worldAt } = JB.require('pg.mernLifecycleMap.world');
  const SPEEDS = JB.require('pg.mernLifecycleMap.copy').speeds;

  class LifecyclePosition extends Emitter {
    constructor(scenarios, opts) {
      super();
      const o = Object.assign({ scenario: null, speed: 1, autoPause: false }, opts);
      if (!scenarios || !scenarios.length) throw new Error('Lifecycle needs at least one scenario');
      this.scenarios = scenarios;
      this.speed = SPEEDS.includes(o.speed) ? o.speed : 1;
      this.autoPause = !!o.autoPause;
      this.playing = false;
      this.t = 0;
      this._cache = null;
      this.load(o.scenario && this.has(o.scenario) ? o.scenario : scenarios[0].id);
    }

    has(id) { return this.scenarios.some((s) => s.id === id); }

    load(id) {
      const sc = this.scenarios.find((s) => s.id === id);
      if (!sc) throw new RangeError('Unknown scenario "' + id + '"');
      this.scenario = sc;
      this.tl = TL.build(sc.steps);
      this.playing = false;
      this.t = 0;
      this._cache = null;
      this.emit('load', sc);
      this.emit('change', this.state());
      return this;
    }

    get total() { return TL.total(this.tl); }
    get index() { return TL.indexAt(this.tl, this.t); }
    get count() { return this.scenario.steps.length; }
    get status() {
      if (this.playing) return 'running';
      if (this.t >= this.total - TL.EPS) return 'complete';
      return this.t <= TL.EPS ? 'idle' : 'paused';
    }

    /** Snapshot for views (cheap; the world is computed lazily). */
    state() {
      return { scenario: this.scenario.id, t: this.t, total: this.total, index: this.index, count: this.count, status: this.status, playing: this.playing, speed: this.speed, autoPause: this.autoPause };
    }

    /** Full derived world at the current time (memoised per t). */
    world() {
      if (!this._cache || this._cache.t !== this.t || this._cache.scenario !== this.scenario.id) this._cache = worldAt(this.scenario, this.tl, this.t);
      return this._cache;
    }

    /** The world at the end of the current step (used when motion is reduced: no in-between frames). */
    settledWorld() {
      const i = this.index;
      return i < 0 ? this.world() : worldAt(this.scenario, this.tl, this.tl[i].end);
    }

    /** First step handled by `node` (or -1). */
    firstStepAt(node) {
      return this.scenario.steps.findIndex((s) => (s.node || s.to) === node);
    }

    _set(t, force) {
      const prev = this.index;
      const changed = t !== this.t;
      this.t = t;
      const idx = this.index;
      if (idx !== prev) this.emit('step', { index: idx, prev, direction: idx > prev ? 1 : -1, step: idx >= 0 ? this.scenario.steps[idx] : null, playing: this.playing });
      if (changed || force) this.emit('change', this.state());
    }
  }

  return LifecyclePosition;
});

/* ---- js/core/lifecycle.js ---- */
/**
 * Lifecycle: the playback state machine for one scenario. DOM-free and
 * deterministic: time only moves when the caller passes milliseconds to
 * advance(), so tests (and the UI's shared ticker) drive it identically.
 *
 *   status: idle → running ⇄ paused → complete   (play() from complete restarts)
 *
 * Events
 *   'load'     scenario                 a scenario was loaded (time reset to 0)
 *   'change'   state()                  anything observable changed
 *   'step'     { index, prev, direction, step, playing }   the current step changed
 *   'play' | 'pause' ({ auto })         playback toggled (auto = paused at a step boundary)
 *   'complete' world                    reached the end while playing
 *   'speed'    speed
 */
JB.module('pg.mernLifecycleMap.Lifecycle', (JB) => {
  const TL = JB.require('pg.mernLifecycleMap.timeline');
  const SPEEDS = JB.require('pg.mernLifecycleMap.copy').speeds;
  const LifecyclePosition = JB.require('pg.mernLifecycleMap.parts.LifecyclePosition');

  class Lifecycle extends LifecyclePosition {
    static get SPEEDS() { return SPEEDS.slice(); }

    play() {
      if (this.playing) return this;
      if (this.status === 'complete') this._set(0);
      this.playing = true;
      this.emit('play');
      this.emit('change', this.state());
      return this;
    }

    pause(auto) {
      if (!this.playing) return this;
      this.playing = false;
      this.emit('pause', { auto: !!auto });
      this.emit('change', this.state());
      return this;
    }

    toggle() { return this.playing ? this.pause() : this.play(); }

    /** Move time forward by `ms` of wall-clock (scaled by speed). No-op unless playing. */
    advance(ms) {
      if (!this.playing || !(ms > 0)) return this;
      let next = this.t + ms * this.speed;
      let autoStop = false;
      if (this.autoPause) {
        const b = TL.nextBoundary(this.tl, this.t);
        if (next >= b - TL.EPS && b < this.total - TL.EPS) { next = b; autoStop = true; }
      }
      const done = next >= this.total - TL.EPS;
      this._set(Math.min(next, this.total));
      if (done) {
        this.playing = false;
        this.emit('change', this.state());
        this.emit('complete', this.world());
      } else if (autoStop) this.pause(true);
      return this;
    }

    /** Jump to time t (ms). Keeps the current play state. */
    seek(t) { this._set(Math.min(this.total, Math.max(0, Number(t) || 0))); return this; }

    /** Pause and land at the end of step i (its effects fully visible). -1 = standby. */
    seekStep(i) {
      this.pause();
      const n = Math.max(-1, Math.min(this.count - 1, Math.trunc(i)));
      this._set(n < 0 ? 0 : this.tl[n].end);
      return this;
    }

    stepForward() { this.pause(); this._set(TL.nextBoundary(this.tl, this.t)); return this; }
    stepBack() { this.pause(); this._set(TL.prevBoundary(this.tl, this.t)); return this; }
    reset() { this.playing = false; this._set(0, true); return this; }
    end() { this.pause(); this._set(this.total); return this; }

    setSpeed(x) {
      if (!SPEEDS.includes(x)) throw new RangeError('Unsupported speed ' + x);
      if (x === this.speed) return this;
      this.speed = x;
      this.emit('speed', x);
      this.emit('change', this.state());
      return this;
    }

    /** Next speed in the list (wraps). */
    cycleSpeed() { return this.setSpeed(SPEEDS[(SPEEDS.indexOf(this.speed) + 1) % SPEEDS.length]); }

    setAutoPause(on) {
      this.autoPause = !!on;
      this.emit('change', this.state());
      return this;
    }
  }
  return Lifecycle;
});

/* ---- js/ui/map-view/kit.js ---- */
/** Shared by the parts of map-view.js. */
JB.module('pg.mernLifecycleMap.parts.MapViewKit', () => {
  const SVGNS = 'http://www.w3.org/2000/svg';

  /** createElementNS helper: s('rect', { x: 1 }, child, …) */
  function s(tag, attrs) {
    const el = document.createElementNS(SVGNS, tag);
    if (attrs) Object.keys(attrs).forEach((k) => { if (attrs[k] != null) el.setAttribute(k, attrs[k]); });
    for (let i = 2; i < arguments.length; i++) if (arguments[i]) el.appendChild(arguments[i]);
    return el;
  }
  const text = (attrs, str) => { const t = s('text', attrs); t.textContent = str; return t; };
  const toggle = (el, cls, on) => { if (el && el.classList.contains(cls) !== !!on) el.classList.toggle(cls, !!on); };
  const setText = (el, v) => { if (el && el.textContent !== v) el.textContent = v; };

  return { s, text, toggle, setText };
});

/* ---- js/ui/map-view/places.js ---- */
/** Boxes of the map. */
JB.module('pg.mernLifecycleMap.parts.MapViewPlaces', (JB) => {
  const Component = JB.require('core.Component');
  const { NODES, SERVER_ROWS } = JB.require('pg.mernLifecycleMap.nodes');
  const { s, text } = JB.require('pg.mernLifecycleMap.parts.MapViewKit');

  class MapViewPlaces extends Component {
    buildNode(id, box, labelPos, sc) {
      const meta = NODES[id];
      const g = s('g', { class: 'mlm-node t-' + meta.tone, 'data-node': id, transform: 'translate(' + box.x + ',' + box.y + ')', tabindex: '0', role: 'button', 'aria-label': meta.label + ': ' + meta.tip + ' Activate to jump to its first step.' });
      const inner = s('g', { class: 'inner' });
      g.appendChild(s('rect', { class: 'ring', x: -6, y: -6, width: box.w + 12, height: box.h + 12, rx: id === 'network' ? (box.h + 12) / 2 : 16 }));
      g.appendChild(inner);
      const ref = this.refs.nodes[id] = { g, inner, box };
      if (id === 'browser') this.drawBrowser(inner, box, sc, ref);
      else if (id === 'network') this.drawNetwork(inner, box, ref);
      else if (id === 'server') this.drawServer(inner, box, ref);
      else this.drawDatabase(inner, box, sc, ref);
      const ly = labelPos === 'above' ? -30 : box.h + 22;
      g.appendChild(text({ class: 'nlabel', x: box.w / 2, y: ly, 'text-anchor': 'middle' }, meta.label));
      ref.sub = text({ class: 'nsub', x: box.w / 2, y: ly + 14, 'text-anchor': 'middle' }, meta.tech);
      g.appendChild(ref.sub);
      return g;
    }

    drawNetwork(g, b, ref) {
      const cx = b.w / 2 + 9;
      g.append(
        s('rect', { class: 'pipe', width: b.w, height: b.h, rx: b.h / 2 }),
        s('path', { class: 'shackle', d: 'M 17 27 v -4 a 5 5 0 0 1 10 0 v 4' }),
        s('rect', { class: 'lock', x: 14, y: 27, width: 16, height: 12, rx: 3 }),
        text({ class: 'n-t', x: cx, y: 28, 'text-anchor': 'middle' }, 'HTTPS'),
        text({ class: 'n-s', x: cx, y: 42, 'text-anchor': 'middle' }, 'TLS 1.3'));
      ref.pipe = g.firstChild;
    }

    drawServer(g, b, ref) {
      g.append(
        s('rect', { class: 'frame', width: b.w, height: b.h, rx: 12 }),
        text({ class: 's-h', x: 14, y: 23 }, 'express()'));
      [0, 1, 2].forEach((i) => g.appendChild(s('circle', { class: 'led', cx: b.w - 34 + i * 9, cy: 19, r: 2.6, style: 'animation-delay:' + i * 0.4 + 's' })));
      ref.rows = {};
      SERVER_ROWS.forEach((row, i) => {
        const y = 36 + i * 40;
        const rg = s('g', { class: 'row', transform: 'translate(10,' + y + ')' });
        rg.append(
          s('rect', { class: 'row-bg', width: b.w - 20, height: 32, rx: 7 }),
          text({ class: 'row-t', x: 12, y: 20 }, row.label),
          s('circle', { class: 'row-led', cx: b.w - 34, cy: 16, r: 3.5 }));
        g.appendChild(rg);
        ref.rows[row.id] = rg;
      });
      ref.floatY = b.h - 6;
    }

    drawDatabase(g, b, sc, ref) {
      const w = b.w, h = b.h, ry = 13;
      g.append(
        s('path', { class: 'can', d: 'M0 ' + ry + ' V' + (h - ry) + ' A' + w / 2 + ' ' + ry + ' 0 0 0 ' + w + ' ' + (h - ry) + ' V' + ry }),
        s('ellipse', { class: 'lid', cx: w / 2, cy: ry, rx: w / 2, ry }),
        text({ class: 'coll', x: w / 2, y: 44, 'text-anchor': 'middle' }, 'db.' + sc.db.collection));
      ref.docs = [];
      for (let i = 0; i < 4; i++) {
        const d = s('rect', { class: 'doc', x: 22, y: 52 + i * 12, width: w - 44, height: 8, rx: 3 });
        g.appendChild(d);
        ref.docs.push(d);
      }
    }
  }

  return MapViewPlaces;
});

/* ---- js/ui/map-view/browser.js ---- */
/** The browser window. */
JB.module('pg.mernLifecycleMap.parts.MapViewBrowser', (JB) => {
  const { s, text } = JB.require('pg.mernLifecycleMap.parts.MapViewKit');
  const MapViewPlaces = JB.require('pg.mernLifecycleMap.parts.MapViewPlaces');

  class MapViewBrowser extends MapViewPlaces {
    drawBrowser(g, b, sc, ref) {
      const w = b.w, h = b.h, scr = sc.screen;
      g.append(
        s('rect', { class: 'frame', width: w, height: h, rx: 12 }),
        s('path', { class: 'bar', d: 'M0 12 a12 12 0 0 1 12 -12 h' + (w - 24) + ' a12 12 0 0 1 12 12 v10 h-' + w + ' z' }),
        s('circle', { class: 'dot r', cx: 13, cy: 11, r: 3.5 }), s('circle', { class: 'dot y', cx: 25, cy: 11, r: 3.5 }), s('circle', { class: 'dot g', cx: 37, cy: 11, r: 3.5 }),
        s('rect', { class: 'url', x: 50, y: 4.5, width: w - 58, height: 13, rx: 6.5 }),
        text({ class: 'url-t', x: 58, y: 14 }, scr.url));
      const sw = w - 24;
      const screen = s('g', { class: 'screen', transform: 'translate(12,34)' });
      g.appendChild(screen);
      screen.appendChild(text({ class: 'h', x: 0, y: 8 }, scr.heading));
      ref.fields = {};
      const fields = scr.fields || [];
      fields.forEach((f, i) => {
        const y = 16 + i * 34;
        const val = text({ class: 'val', x: 7, y: y + 23.5 }, '');
        const caret = s('rect', { class: 'caret', y: y + 15, width: 1.4, height: 11, x: 7 });
        const box = s('rect', { class: 'input', x: 0, y: y + 12, width: sw, height: 17, rx: 5 });
        screen.append(text({ class: 'flabel', x: 0, y: y + 8 }, f.label), box, val, caret);
        ref.fields[f.id] = { val, caret, box, mask: !!f.mask, last: null };
      });
      if (!fields.length) {
        // profile card area: idle hint, loading skeleton, loaded card
        const card = s('g', { class: 'card' });
        card.append(
          s('circle', { class: 'avatar', cx: 18, cy: 36, r: 15 }),
          ref.avatarT = text({ class: 'avatar-t', x: 18, y: 40, 'text-anchor': 'middle' }, ''),
          s('rect', { class: 'skel a', x: 42, y: 26, width: sw - 60, height: 8, rx: 4 }),
          s('rect', { class: 'skel b', x: 42, y: 40, width: sw - 90, height: 7, rx: 3.5 }),
          ref.nameT = text({ class: 'name', x: 42, y: 34 }, ''),
          ref.mailT = text({ class: 'mail', x: 42, y: 47 }, ''),
          ref.hintT = text({ class: 'hint', x: 0, y: 70 }, 'Profile not loaded yet'));
        screen.appendChild(card);
        ref.card = card;
      }
      const by = 16 + Math.max(2, fields.length) * 34 + 4;
      ref.btn = s('g', { class: 'btn', transform: 'translate(0,' + by + ')' });
      ref.btn.append(s('rect', { class: 'btn-bg', width: sw, height: 22, rx: 7 }));
      ref.btnT = text({ class: 'btn-t', x: sw / 2, y: 14.5, 'text-anchor': 'middle' }, scr.button);
      ref.spin = s('g', { class: 'spin', transform: 'translate(' + (sw / 2 + 40) + ',11)' }, s('circle', { cx: -6, r: 1.8 }), s('circle', { cx: 0, r: 1.8 }), s('circle', { cx: 6, r: 1.8 }));
      ref.btn.append(ref.btnT, ref.spin);
      screen.appendChild(ref.btn);
      ref.err = text({ class: 'err-t', x: 0, y: by + 36 }, '');
      screen.appendChild(ref.err);
      // success overlay (forms only; the profile card is its own success state)
      if (fields.length) {
        ref.ok = s('g', { class: 'ok' });
        ref.ok.append(
          s('rect', { class: 'ok-bg', x: -4, y: -4, width: sw + 8, height: by + 30, rx: 8 }),
          s('circle', { class: 'ok-ring', cx: sw / 2, cy: 34, r: 16 }),
          s('path', { class: 'ok-tick', d: 'M ' + (sw / 2 - 7) + ' 34 l 5 5 l 9 -10' }),
          ref.okT = text({ class: 'ok-t', x: sw / 2, y: 70, 'text-anchor': 'middle' }, ''),
          ref.okD = text({ class: 'ok-d', x: sw / 2, y: 86, 'text-anchor': 'middle' }, ''));
        screen.appendChild(ref.ok);
      }
    }
  }

  return MapViewBrowser;
});

/* ---- js/ui/map-view/build.js ---- */
/** Building the map for a layout. */
JB.module('pg.mernLifecycleMap.parts.MapViewBuild', (JB) => {
  const { ORDER, LINKS, LAYOUTS } = JB.require('pg.mernLifecycleMap.nodes');
  const G = JB.require('pg.mernLifecycleMap.geometry');
  const { s, text } = JB.require('pg.mernLifecycleMap.parts.MapViewKit');
  const MapViewBrowser = JB.require('pg.mernLifecycleMap.parts.MapViewBrowser');

  class MapViewBuild extends MapViewBrowser {
    /** Pick the layout that suits the stage: tall (2×2) on narrow or portrait stages. */
    pickLayout() {
      const r = this.el.getBoundingClientRect();
      if (r.width < 640) return LAYOUTS.tall;
      // Prefer the classic left-to-right flow unless the 2×2 layout would render far larger.
      const h = Math.max(1, r.height - 60), w = r.width - 24;
      const fit = (L) => Math.min(w / L.w, h / L.h);
      return fit(LAYOUTS.tall) > fit(LAYOUTS.wide) * 1.45 ? LAYOUTS.tall : LAYOUTS.wide;
    }

    fit() {
      const L = this.pickLayout();
      if (L !== this.layout && this.scenario) { this.layout = L; this.build(); }
    }

    /* ------------------------------------------------------------ build */
    build() {
      const L = this.layout, sc = this.scenario;
      const svg = this.svg;
      svg.textContent = '';
      svg.setAttribute('viewBox', '0 0 ' + L.w + ' ' + L.h);
      svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
      svg.dataset.layout = L.id;
      this.refs = { nodes: {}, lanes: {} };
      const R = this.refs;

      const defs = s('defs', null,
        s('linearGradient', { id: 'mlm-grad-req', x1: '0', y1: '0', x2: '1', y2: '0' }, s('stop', { offset: '0' }), s('stop', { offset: '1' })),
        s('pattern', { id: 'mlm-dots', width: '6', height: '6', patternUnits: 'userSpaceOnUse' }, s('circle', { cx: '1', cy: '1', r: '0.8', class: 'pat' })));
      R.gradStops = defs.querySelectorAll('stop');
      svg.appendChild(defs);

      const laneLayer = s('g', { class: 'mlm-lanes' });
      LINKS.forEach(([a, b]) => {
        [-1, 1].forEach((lane) => {
          const seg = G.route(L.nodes[a], L.nodes[b], lane);
          const line = s('line', { x1: seg.x1, y1: seg.y1, x2: seg.x2, y2: seg.y2, class: 'lane ' + (lane < 0 ? 'req' : 'res') });
          laneLayer.appendChild(line);
          R.lanes[a + '|' + b + '|' + lane] = line;
        });
      });
      svg.appendChild(laneLayer);

      R.flow = s('line', { class: 'mlm-flow' });
      svg.appendChild(s('g', { class: 'mlm-flows' }, R.flow));

      const nodeLayer = s('g', { class: 'mlm-nodes' });
      ORDER.forEach((id) => nodeLayer.appendChild(this.buildNode(id, L.nodes[id], L.labels[id], sc)));
      svg.appendChild(nodeLayer);

      R.packet = s('g', { class: 'mlm-packet', 'aria-hidden': 'true' });
      R.halo = s('circle', { r: '18', class: 'halo' });
      R.pill = s('rect', { height: '20', y: '-10', rx: '10', class: 'pill' });
      R.nose = s('path', { d: 'M -4 -5 L 4 0 L -4 5 Z', class: 'nose' });
      R.pLabel = text({ class: 'plabel', 'text-anchor': 'middle', y: '3.6' }, '');
      R.packet.append(R.halo, R.pill, R.nose, R.pLabel);
      svg.appendChild(R.packet);

      R.fx = s('g', { class: 'mlm-fx', 'aria-hidden': 'true' });
      svg.appendChild(R.fx);

      this.paint();
    }
  }

  return MapViewBuild;
});

/* ---- js/ui/map-view/live.js ---- */
/** Following the story. */
JB.module('pg.mernLifecycleMap.parts.MapViewLive', (JB) => {
  const { NODES, SERVER_ROWS } = JB.require('pg.mernLifecycleMap.nodes');
  const { toggle, setText } = JB.require('pg.mernLifecycleMap.parts.MapViewKit');
  const MapViewBuild = JB.require('pg.mernLifecycleMap.parts.MapViewBuild');

  const initials = (name) => String(name).split(/\s+/).map((p) => p[0] || '').join('').slice(0, 2).toUpperCase();

  class MapViewLive extends MapViewBuild {
    renderBrowser(w) {
      const B = this.refs.nodes.browser, sc = this.scenario;
      Object.keys(B.fields).forEach((id) => {
        const f = B.fields[id];
        const v = w.fields[id] || '';
        const shown = f.mask ? '•'.repeat(v.length) : v;
        if (f.last !== shown) {
          f.val.textContent = shown;
          f.last = shown;
          let x = 7;
          try { x = 7 + (shown ? f.val.getComputedTextLength() : 0) + 1; } catch (e) { /* not rendered yet */ }
          f.caret.setAttribute('x', x);
        }
        toggle(f.caret, 'on', w.caret === id);
        toggle(f.box, 'focus', w.caret === id);
        toggle(f.box, 'bad', w.ui === 'error' && id === 'email');
      });
      const busy = w.ui === 'loading';
      toggle(B.btn, 'pressed', w.pressed);
      toggle(B.btn, 'busy', busy);
      setText(B.btnT, busy ? sc.screen.busy : sc.screen.button);
      B.btnT.setAttribute('x', busy ? (this.layout.nodes.browser.w - 24) / 2 - 8 : (this.layout.nodes.browser.w - 24) / 2);
      setText(B.err, w.ui === 'error' ? '⚠ ' + w.message : '');
      if (B.ok) {
        toggle(B.ok, 'on', w.ui === 'success');
        setText(B.okT, w.ui === 'success' ? w.message : '');
        setText(B.okD, w.ui === 'success' ? w.detail : '');
      }
      if (B.card) {
        const loaded = w.ui === 'success';
        toggle(B.card, 'loading', busy);
        toggle(B.card, 'loaded', loaded);
        setText(B.nameT, loaded ? w.message : '');
        setText(B.mailT, loaded ? w.detail : '');
        setText(B.avatarT, loaded ? initials(w.message) : '');
        setText(B.hintT, loaded ? '' : busy ? 'Fetching /api/users/me…' : 'Profile not loaded yet');
      }
    }

    renderServer(w) {
      const S = this.refs.nodes.server;
      SERVER_ROWS.forEach((r) => {
        toggle(S.rows[r.id], 'hot', w.serverStage === r.id);
        toggle(S.rows[r.id], 'done', w.serverDone.includes(r.id) && w.serverStage !== r.id);
      });
      const status = w.http.status;
      setText(S.sub, status ? 'Responded ' + status + ' ' + w.http.statusText : NODES.server.tech);
    }

    renderDatabase(w) {
      const D = this.refs.nodes.database;
      const docs = w.db.docs + w.db.added;
      D.docs.forEach((d, i) => {
        toggle(d, 'filled', i < w.db.docs);
        toggle(d, 'new', i >= w.db.docs && i < docs);
        toggle(d, 'target', i === w.db.target && w.db.seek);
        toggle(d, 'conflict', i === w.db.target && w.db.conflict);
      });
      toggle(D.g, 'writing', w.db.writing);
      setText(D.sub, docs + ' document' + (docs === 1 ? '' : 's') + (w.db.conflict ? ' · write refused' : w.db.added ? ' · +1 inserted' : ''));
    }
  }

  return MapViewLive;
});

/* ---- js/ui/map-view/packet.js ---- */
/** The travelling packet, effects and tips. */
JB.module('pg.mernLifecycleMap.parts.MapViewPacket', (JB) => {
  const { NODES } = JB.require('pg.mernLifecycleMap.nodes');
  const G = JB.require('pg.mernLifecycleMap.geometry');
  const { ease } = JB.require('math');
  const { text, toggle, setText } = JB.require('pg.mernLifecycleMap.parts.MapViewKit');
  const MapViewLive = JB.require('pg.mernLifecycleMap.parts.MapViewLive');

  class MapViewPacket extends MapViewLive {
    renderPacket(w) {
      const R = this.refs, L = this.layout;
      const pk = w.packet;
      toggle(R.packet, 'on', !!pk);
      toggle(R.flow, 'on', !!pk);
      if (!pk) return;
      const lane = G.laneOf(pk.dir);
      const seg = G.route(L.nodes[pk.from], L.nodes[pk.to], lane);
      const e = this.opts.reduced ? 1 : ease.inOutCubic(pk.p);
      const len = G.length(seg);
      const pt = G.pointAt(seg, e);
      R.flow.setAttribute('x1', seg.x1); R.flow.setAttribute('y1', seg.y1);
      R.flow.setAttribute('x2', seg.x2); R.flow.setAttribute('y2', seg.y2);
      R.flow.setAttribute('stroke-dasharray', len.toFixed(1) + ' ' + len.toFixed(1));
      R.flow.setAttribute('stroke-dashoffset', (len * (1 - e)).toFixed(1));
      R.flow.setAttribute('class', 'mlm-flow on ' + pk.dir);
      R.packet.setAttribute('class', 'mlm-packet on ' + pk.dir);
      const pw = G.pillWidth(pk.label);
      R.pill.setAttribute('width', pw);
      R.pill.setAttribute('x', -pw / 2);
      setText(R.pLabel, pk.label);
      const rad = pt.angle * Math.PI / 180;
      const nx = Math.cos(rad) * (pw / 2 + 6), ny = Math.sin(rad) * 16;
      R.nose.setAttribute('transform', 'translate(' + nx.toFixed(1) + ',' + ny.toFixed(1) + ') rotate(' + pt.angle + ')');
      R.packet.setAttribute('transform', 'translate(' + pt.x.toFixed(1) + ',' + pt.y.toFixed(1) + ')');
    }

    /* ------------------------------------------------------------ transient effects */
    /** One-off flourishes when playback enters a step (never while scrubbing). */
    effect(step) {
      if (this.opts.reduced || !step) return;
      const N = this.refs.nodes;
      const node = N[step.node || step.to];
      if (node) JB.dom.replay(node.inner, 'mlm-bump');
      if (step.kind === 'handle' && step.log) {
        const S = N.server;
        const t = text({ class: 'float', x: S.box.x + S.box.w / 2, y: S.box.y + S.floatY, 'text-anchor': 'middle' }, step.log.text.replace(/^\[\w+\]\s*/, ''));
        this.refs.fx.appendChild(t);
        this.later(() => t.remove(), 1700);
      }
      if (step.kind === 'persist' || step.kind === 'reject') JB.dom.replay(N.database.inner, step.kind === 'reject' ? 'mlm-shake' : 'mlm-pulse');
      if (step.kind === 'render') JB.dom.replay(N.browser.inner, 'mlm-pulse');
    }

    /* ------------------------------------------------------------ tooltip */
    showTip(g) {
      const id = g.dataset.node, meta = NODES[id], tip = this.tipEl;
      if (!tip) return;
      tip.innerHTML = '<b><i class="' + meta.icon + '" aria-hidden="true"></i> ' + JB.dom.esc(meta.label) + '</b><span>' + JB.dom.esc(meta.tip) + '</span><small>Click to jump to its first step</small>';
      const host = this.el.getBoundingClientRect(), r = g.getBoundingClientRect();
      tip.hidden = false;
      const tw = tip.offsetWidth, th = tip.offsetHeight;
      let x = r.left - host.left + r.width / 2 - tw / 2;
      x = Math.max(8, Math.min(host.width - tw - 8, x));
      let y = r.top - host.top - th - 10;
      if (y < 8) y = r.bottom - host.top + 10;
      tip.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)';
      JB.dom.replay(tip, 'show');
    }

    hideTip() { if (this.tipEl) { this.tipEl.hidden = true; this.tipEl.classList.remove('show'); } }
  }

  return MapViewPacket;
});

/* ---- js/ui/map-view.js ---- */
/**
 * MapView: draws the four tiers, their request/response lanes and the travelling
 * packet as SVG, and repaints from a `world` snapshot (see core/world.js).
 * It owns no simulation state: render(world) is idempotent, so play, step and
 * scrub all look identical. Colours come from CSS classes bound to --jb-* tokens;
 * the packet gradient is re-read from tokens on every theme change.
 *
 * Events: 'node' (id) when a tier is clicked or activated with Enter/Space.
 */
JB.module('pg.mernLifecycleMap.MapView', (JB) => {
  const { ORDER } = JB.require('pg.mernLifecycleMap.nodes');
  const { toggle } = JB.require('pg.mernLifecycleMap.parts.MapViewKit');
  const MapViewPacket = JB.require('pg.mernLifecycleMap.parts.MapViewPacket');

  class MapView extends MapViewPacket {
    static defaults = { reduced: false };

    init() {
      this.svg = this.el.querySelector('svg');
      this.tipEl = this.el.querySelector('.mlm-tip');
      this.layout = null;
      this.scenario = null;
      this.world = null;
      this.refs = {};
      this.observe(new ResizeObserver(() => this.fit())).observe(this.el);
      this.listen(this.svg, 'click', '[data-node]', (e, g) => this.emit('node', g.dataset.node));
      this.listen(this.svg, 'keydown', '[data-node]', (e, g) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault(); e.stopPropagation();
        this.emit('node', g.dataset.node);
      });
      this.listen(this.svg, 'pointerover', '[data-node]', (e, g) => this.showTip(g));
      this.listen(this.svg, 'pointerout', '[data-node]', (e, g) => { if (!g.contains(e.relatedTarget)) this.hideTip(); });
      this.listen(this.svg, 'focusin', '[data-node]', (e, g) => this.showTip(g));
      this.listen(this.svg, 'focusout', '[data-node]', () => this.hideTip());
      this.addCleanup(JB.require('theme').onChange(() => this.paint()));
    }

    setScenario(sc) {
      this.scenario = sc;
      this.layout = this.layout || this.pickLayout();
      this.build();
    }

    /* ------------------------------------------------------------ theme */
    /** Re-read token colours for the parts SVG cannot inherit from CSS (gradient stops), then repaint. */
    paint() {
      const cs = getComputedStyle(document.documentElement);
      const tok = (n) => cs.getPropertyValue(n).trim();
      const stops = this.refs.gradStops;
      if (stops && stops.length === 2) {
        stops[0].setAttribute('stop-color', tok('--jb-accent'));
        stops[1].setAttribute('stop-color', tok('--jb-accent-2'));
      }
      this.palette = { accent: tok('--jb-accent'), accent2: tok('--jb-accent-2'), success: tok('--jb-success'), danger: tok('--jb-danger') };
      if (this.world) this.render(this.world, true);
    }

    /* ------------------------------------------------------------ render */
    render(w, force) {
      this.world = w;
      const R = this.refs;
      if (!R.nodes || !R.nodes.browser) return;
      ORDER.forEach((id) => {
        const n = R.nodes[id];
        toggle(n.g, 'is-active', w.active === id);
        toggle(n.g, 'is-sending', w.sending === id);
        toggle(n.g, 'is-visited', w.visited.includes(id));
      });
      this.renderBrowser(w);
      this.renderServer(w);
      this.renderDatabase(w);
      this.renderPacket(w);
      toggle(this.svg, 'is-complete', w.complete);
      toggle(this.svg, 'is-error', w.outcome === 'error' && w.complete);
      if (force) this.svg.dataset.theme = JB.require('theme').get();
    }
  }
  return MapView;
});

/* ---- js/ui/panels/code.js ---- */
/** The code that is running. */
JB.module('pg.mernLifecycleMap.parts.PanelsCode', (JB) => {
  const Component = JB.require('core.Component');
  const { replay } = JB.require('dom');
  const F = JB.require('pg.mernLifecycleMap.format');

  /** Scroll `child` into view inside `box` only (never the page). */
  function scrollWithin(box, child, smooth) {
    if (!box || !child) return;
    const top = child.offsetTop - box.offsetTop, bottom = top + child.offsetHeight;
    const pad = 24;
    let to = null;
    if (top < box.scrollTop + pad) to = top - pad;
    else if (bottom > box.scrollTop + box.clientHeight - pad) to = bottom - box.clientHeight + pad;
    if (to != null) box.scrollTo({ top: Math.max(0, to), behavior: smooth ? 'smooth' : 'auto' });
  }

  class CodePanel extends Component {
    static defaults = { reduced: false, fileEl: null };
    setCode(sc) {
      this.el.innerHTML = sc.code.map((l, i) => '<span class="ln" data-line="' + (i + 1) + '"><i>' + (i + 1) + '</i><code>' + (F.jsHtml(l) || ' ') + '</code></span>').join('');
      this.lines = Array.from(this.el.children);
      this.key = null;
      this.el.scrollTop = 0;
      if (this.opts.fileEl) this.opts.fileEl.textContent = sc.method + ' ' + sc.url;
    }
    highlight(range) {
      const key = range ? range.join('-') : '';
      if (key === this.key) return;
      this.key = key;
      this.lines.forEach((ln, i) => {
        const hot = !!range && i + 1 >= range[0] && i + 1 <= range[1];
        ln.classList.toggle('hot', hot);
        if (hot) replay(ln, 'flash');
      });
      if (range) scrollWithin(this.el, this.lines[range[0] - 1], !this.opts.reduced);
    }
  }

  return { scrollWithin, CodePanel };
});

/* ---- js/ui/panels/logs.js ---- */
/** Logs, explanations and payloads. */
JB.module('pg.mernLifecycleMap.parts.PanelsLogs', (JB) => {
  const Component = JB.require('core.Component');
  const { esc, replay } = JB.require('dom');
  const F = JB.require('pg.mernLifecycleMap.format');
  const { NODES, KINDS } = JB.require('pg.mernLifecycleMap.nodes');
  const copy = JB.require('pg.mernLifecycleMap.copy');

  const LEVEL = { info: '', ok: 'ok', warn: 'warn', err: 'err' };

  class LogPanel extends Component {
    static defaults = { boot: [], metaEl: null };
    render(logs, key) {
      const n = logs.length;
      if (key === this.key && n === this.n) return;
      const line = (l, still) => '<div class="' + (LEVEL[l.level] || '') + (still ? ' still' : '') + '"><time>' + F.clock(l.t) + '</time><span>' + esc(l.text) + '</span></div>';
      if (key !== this.key || n < this.n || this.n == null) {
        this.el.innerHTML = this.opts.boot.map((b) => '<div class="boot still"><span>' + esc(b) + '</span></div>').join('') + logs.map((l) => line(l, true)).join('');
      } else {
        this.el.insertAdjacentHTML('beforeend', logs.slice(this.n).map((l) => line(l, false)).join(''));
      }
      this.key = key; this.n = n;
      this.el.scrollTop = this.el.scrollHeight;
      if (this.opts.metaEl) this.opts.metaEl.textContent = n ? n + ' event' + (n === 1 ? '' : 's') : 'idle';
    }
  }

  class InsightPanel extends Component {
    init() {
      const q = (id) => this.el.querySelector('#' + id);
      this.icon = q('insight-icon'); this.label = q('insight-label'); this.kind = q('insight-kind');
      this.title = q('insight-title'); this.body = q('insight-body'); this.done = q('insight-done');
    }
    render(w, sc, status) {
      const key = sc.id + ':' + w.index + ':' + w.complete + ':' + (status === 'running');
      if (key === this.key) return;
      const stepChanged = !this.key || this.key.split(':').slice(0, 2).join(':') !== key.split(':').slice(0, 2).join(':');
      this.key = key;
      const s = w.step;
      const meta = s ? NODES[s.node || s.to] : null;
      this.el.dataset.tone = meta ? meta.tone : 'accent';
      this.el.classList.toggle('running', status === 'running');
      this.icon.firstElementChild.className = meta ? meta.icon : 'fa-solid fa-shield-halved';
      this.label.textContent = meta ? meta.label : copy.standby.label;
      this.kind.hidden = !s;
      this.kind.textContent = s ? (s.kind === 'transit' ? (s.dir === 'request' ? 'Request hop' : s.dir === 'error' ? 'Error hop' : 'Response hop') : KINDS[s.kind].badge) : '';
      this.title.textContent = s ? s.title : copy.standby.title;
      this.body.textContent = s ? s.insight : copy.standby.body;
      if (w.complete) {
        const status = w.http.status + ' ' + w.http.statusText;
        const c = copy.complete[w.outcome === 'error' ? 'error' : 'success'](sc, status);
        this.done.innerHTML = '<i class="fa-solid ' + (w.outcome === 'error' ? 'fa-circle-exclamation' : 'fa-circle-check') + '" aria-hidden="true"></i> <b>' + esc(c.title) + '.</b> ' + esc(c.body);
        this.done.dataset.outcome = w.outcome || 'success';
      }
      this.done.hidden = !w.complete;
      if (stepChanged) replay(this.el, 'swap');
    }
  }

  class PayloadPanel extends Component {
    static defaults = { labelEl: null };
    render(w, key) {
      if (key === this.key && !(w.step && w.step.kind === 'type')) return;
      const changed = key !== this.key;
      this.key = key;
      const p = w.payload;
      const html = p ? F.jsonHtml(p.json) : '<span class="empty"><i class="fa-regular fa-hand-pointer" aria-hidden="true"></i> Payloads appear here as the request travels: React state, the HTTP request, the BSON command, the stored document and the response.</span>';
      if (html !== this.html) { this.el.innerHTML = html; this.html = html; }
      if (this.opts.labelEl) this.opts.labelEl.textContent = p ? p.label : 'waiting';
      if (changed && p) replay(this.el, 'pop');
    }
  }

  return { LogPanel, InsightPanel, PayloadPanel };
});

/* ---- js/ui/panels/hud.js ---- */
/** Status and choice of story. */
JB.module('pg.mernLifecycleMap.parts.PanelsHud', (JB) => {
  const Component = JB.require('core.Component');
  const { esc, replay } = JB.require('dom');

  class Hud extends Component {
    init() {
      const q = (id) => this.el.querySelector('#' + id);
      this.badge = q('status'); this.count = q('step-count');
      this.method = q('http-method'); this.url = q('http-url'); this.code = q('http-status');
    }
    render(w, sc, state) {
      const STATUS = { idle: ['Standby', ''], running: ['Running', 'accent'], paused: ['Paused', 'new'], complete: w.outcome === 'error' ? ['Complete · error', 'danger'] : ['Complete', 'live'] };
      const [label, cls] = STATUS[state.status];
      if (this.badge.textContent !== label) {
        this.badge.className = 'jb-badge ' + cls;
        this.badge.innerHTML = (cls === 'live' || cls === 'accent' ? '<i aria-hidden="true"></i>' : '') + esc(label);
        replay(this.badge, 'pop');
      }
      const c = 'Step ' + (state.index + 1) + ' / ' + state.count;
      if (this.count.textContent !== c) { this.count.textContent = c; replay(this.count, 'pop'); }
      this.method.textContent = sc.method;
      this.method.dataset.method = sc.method;
      this.url.textContent = sc.url;
      const st = w.http.status ? String(w.http.status) : '';
      if (this.code.textContent !== st) {
        this.code.textContent = st;
        this.code.hidden = !st;
        this.code.dataset.ok = String(w.http.status < 400);
        if (st) replay(this.code, 'pop');
      }
    }
  }

  /** Scenario chips (one per scenario, with its keyboard number). Emits 'select' (id). */
  class ScenarioPicker extends Component {
    static defaults = { scenarios: [] };
    init() {
      this.el.innerHTML = this.opts.scenarios.map((sc, i) => '<button type="button" class="jb-chip" data-scenario="' + esc(sc.id) + '" aria-pressed="false" data-tip="' + esc(sc.method + ' ' + sc.url + ' · key ' + (i + 1)) + '"><i class="fa-solid ' + esc(sc.icon) + '" aria-hidden="true"></i>' + esc(sc.short) + '</button>').join('');
      this.listen(this.el, 'click', '[data-scenario]', (e, b) => this.emit('select', b.dataset.scenario));
    }
    render(id) {
      this.el.querySelectorAll('[data-scenario]').forEach((b) => {
        const on = b.dataset.scenario === id;
        b.classList.toggle('active', on);
        b.setAttribute('aria-pressed', String(on));
      });
    }
  }

  return { Hud, ScenarioPicker };
});

/* ---- js/ui/panels.js ---- */
/**
 * Text panels around the map. Each is a small Component that repaints from the
 * world snapshot and only touches the DOM when its own slice actually changed.
 *   CodePanel     source with the current step's lines highlighted
 *   LogPanel      console lines (derived from the world, so scrubbing back removes them)
 *   InsightPanel  teaching copy for the current step
 *   PayloadPanel  the JSON on the wire / in state right now
 *   Hud           status badge, request line + status code, step counter
 */
JB.module('pg.mernLifecycleMap.panels', (JB) => {
  const { scrollWithin, CodePanel } = JB.require('pg.mernLifecycleMap.parts.PanelsCode');
  const { LogPanel, InsightPanel, PayloadPanel } = JB.require('pg.mernLifecycleMap.parts.PanelsLogs');
  const { Hud, ScenarioPicker } = JB.require('pg.mernLifecycleMap.parts.PanelsHud');

  return { CodePanel, LogPanel, InsightPanel, PayloadPanel, Hud, ScenarioPicker, scrollWithin };
});

/* ---- js/ui/step-list.js ---- */
/**
 * StepList: the ordered list of lifecycle steps. Doubles as a chapter index:
 * click (or Enter) any step to jump there. Emits 'select' (index).
 */
JB.module('pg.mernLifecycleMap.StepList', (JB) => {
  const Component = JB.require('core.Component');
  const { esc } = JB.require('dom');
  const { NODES } = JB.require('pg.mernLifecycleMap.nodes');
  const { scrollWithin } = JB.require('pg.mernLifecycleMap.panels');

  class StepList extends Component {
    static defaults = { reduced: false, metaEl: null };
    init() { this.listen(this.el, 'click', '[data-i]', (e, b) => this.emit('select', Number(b.dataset.i))); }

    setScenario(sc) {
      this.el.innerHTML = sc.steps.map((s, i) => {
        const n = NODES[s.node || s.to];
        const hop = s.kind === 'transit' ? '<small>' + esc(NODES[s.from].label) + ' → ' + esc(n.label) + '</small>' : '<small>' + esc(n.label) + '</small>';
        return '<li style="--d:' + i * 25 + 'ms"><button type="button" data-i="' + i + '" class="t-' + n.tone + (s.kind === 'transit' ? ' ' + s.dir : '') + '" aria-label="Step ' + (i + 1) + ': ' + esc(s.title) + '">' +
          '<span class="num">' + (i + 1) + '</span><span class="ic"><i class="' + (s.kind === 'transit' ? 'fa-solid fa-arrow-right-arrow-left' : n.icon) + '" aria-hidden="true"></i></span>' +
          '<span class="txt"><b>' + esc(s.title) + '</b>' + hop + '</span></button></li>';
      }).join('');
      this.items = Array.from(this.el.querySelectorAll('button'));
      this.key = null;
      this.el.scrollTop = 0;
      if (this.opts.metaEl) this.opts.metaEl.textContent = sc.steps.length + ' steps';
    }

    render(w) {
      const key = w.index + ':' + (w.progress >= 1);
      if (key === this.key) return;
      this.key = key;
      this.items.forEach((b, i) => {
        const done = i < w.index || (i === w.index && w.progress >= 1);
        b.classList.toggle('done', done);
        b.classList.toggle('current', i === w.index);
        if (i === w.index) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
      });
      if (w.index >= 0) scrollWithin(this.el, this.items[w.index].parentNode, !this.opts.reduced);
      else this.el.scrollTop = 0;
    }
  }
  return StepList;
});

/* ---- js/ui/transport.js ---- */
/**
 * Transport: playback controls (restart, step back, play/pause, step forward,
 * timeline scrubber with step ticks, speed segmented control, pause-each-step switch).
 * Emits intent only; the composition root decides what the engine does.
 *   'restart' | 'back' | 'play' | 'forward' | 'seek' (ms) | 'scrubstart' | 'speed' (x) | 'autopause' (bool)
 */
JB.module('pg.mernLifecycleMap.Transport', (JB) => {
  const Component = JB.require('core.Component');
  const { qs, replay } = JB.require('dom');
  const F = JB.require('pg.mernLifecycleMap.format');

  class Transport extends Component {
    static defaults = { speeds: [1] };

    init() {
      this.play = qs('#play', this.el);
      this.scrub = qs('#scrub', this.el);
      this.ticks = qs('#ticks', this.el);
      this.time = qs('#time', this.el);
      this.seg = qs('#speed', this.el);
      this.auto = qs('#autopause', this.el);
      this.seg.innerHTML = '<span class="jb-seg-thumb" aria-hidden="true"></span>' + this.opts.speeds.map((x) => '<button type="button" data-speed="' + x + '" aria-pressed="false">' + x + '×</button>').join('');
      this.thumb = this.seg.firstChild;
      this.listen(this.el, 'click', '[data-act]', (e, b) => { this.emit(b.dataset.act); });
      this.listen(this.seg, 'click', '[data-speed]', (e, b) => this.emit('speed', Number(b.dataset.speed)));
      this.listen(this.auto, 'change', () => this.emit('autopause', this.auto.checked));
      this.listen(this.scrub, 'pointerdown', () => this.emit('scrubstart'));
      this.listen(this.scrub, 'input', () => { this.emit('scrubstart'); this.emit('seek', Number(this.scrub.value)); });
      this.listen(window, 'resize', () => this.moveThumb(), { passive: true });
    }

    setScenario(sc, tl) {
      const total = tl.length ? tl[tl.length - 1].end : 0;
      this.scrub.max = String(total);
      this.ticks.innerHTML = tl.slice(0, -1).map((s) => '<i style="left:' + (s.end / total * 100).toFixed(2) + '%"></i>').join('');
      this.total = total;
    }

    render(state) {
      const label = { idle: 'Run simulation', running: 'Pause', paused: 'Resume', complete: 'Replay' }[state.status];
      const icon = { idle: 'fa-play', running: 'fa-pause', paused: 'fa-play', complete: 'fa-rotate-right' }[state.status];
      if (this.play.dataset.state !== state.status) {
        this.play.dataset.state = state.status;
        this.play.innerHTML = '<i class="fa-solid ' + icon + '" aria-hidden="true"></i><span>' + label + '</span>';
        this.play.setAttribute('aria-label', label);
        this.play.setAttribute('aria-pressed', String(state.status === 'running'));
        replay(this.play, 'swap');
      }
      if (Number(this.scrub.value) !== Math.round(state.t)) this.scrub.value = String(Math.round(state.t));
      this.scrub.style.setProperty('--fill', (state.total ? state.t / state.total * 100 : 0).toFixed(2) + '%');
      this.scrub.setAttribute('aria-valuetext', 'Step ' + (state.index + 1) + ' of ' + state.count + ', ' + F.secs(state.t));
      this.time.textContent = F.secs(state.t) + ' / ' + F.secs(state.total);
      const atStart = state.t <= 0, atEnd = state.t >= state.total;
      qs('[data-act="back"]', this.el).disabled = atStart;
      qs('[data-act="forward"]', this.el).disabled = atEnd;
      qs('[data-act="restart"]', this.el).disabled = atStart && !state.playing;
      if (this.speed !== state.speed) {
        this.speed = state.speed;
        this.seg.querySelectorAll('[data-speed]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.speed) === state.speed)));
        this.moveThumb();
      }
      if (this.auto.checked !== state.autoPause) this.auto.checked = state.autoPause;
    }

    moveThumb() {
      const on = this.seg.querySelector('[aria-pressed="true"]');
      if (!on || !this.thumb) return;
      this.thumb.style.width = on.offsetWidth + 'px';
      this.thumb.style.transform = 'translateX(' + (on.offsetLeft - 3) + 'px)';
    }
  }
  return Transport;
});

/* ---- js/main/render.js ---- */
/** Drawing the current step. */
JB.module('pg.mernLifecycleMap.main.render', (JB) => (app) => {
  Object.assign(app, { render, loadScenario });

  /* ---------- render ---------- */
  function render() {
    const sc = app.engine.scenario;
    const st = app.engine.state();
    // Reduced motion: show each step's settled result instead of in-between frames.
    const w = app.reduced ? app.engine.settledWorld() : app.engine.world();
    app.map.render(w);
    app.hud.render(w, sc, st);
    app.insight.render(w, sc, st.status);
    app.payload.render(w, sc.id + ':' + w.index);
    app.code.highlight(w.step && w.step.code ? w.step.code : null);
    app.logs.render(w.logs, sc.id);
    app.steps.render(w);
    app.transport.render(st);
    document.body.dataset.status = st.status;
  }

  function loadScenario(sc) {
    app.picker.render(sc.id);
    app.map.setScenario(sc);
    app.code.setCode(sc);
    app.steps.setScenario(sc);
    app.transport.setScenario(sc, app.engine.tl);
    const url = new URL(location.href);
    url.searchParams.set('scenario', sc.id);
    history.replaceState(null, '', url.pathname + url.search + url.hash);
    app.store.set('scenario', sc.id);
  }
});

/* ---- js/main/actions.js ---- */
/** What the visitor can do. */
JB.module('pg.mernLifecycleMap.main.actions', (JB) => (app) => {
  const ns = JB.pg.mernLifecycleMap;

  app.startClock = () => {
    if (app.stopTick) return;
    app.last = 0;
    app.stopTick = JB.core.ticker.add((dt, now) => {
      const ms = app.last ? Math.min(1000, now - app.last) : dt * 1000;
      app.last = now;
      app.engine.advance(ms);
    });
  };
  app.stopClock = () => { if (app.stopTick) { app.stopTick(); app.stopTick = null; } };

  /* ---------- intents ---------- */
  app.actions = {
    toggle: () => app.engine.toggle(),
    forward: () => app.engine.stepForward(),
    back: () => app.engine.stepBack(),
    restart: () => { app.engine.reset(); JB.toast('Back to standby', { icon: 'fa-rotate-left', duration: 1400 }); },
    end: () => app.engine.end(),
    start: () => app.engine.seekStep(-1),
    scenario: (id) => {
      if (id === app.engine.scenario.id) return;
      app.engine.load(id);
      JB.toast('Scenario: ' + app.engine.scenario.name, { icon: app.engine.scenario.icon });
    },
    speed: (x) => { app.engine.setSpeed(x); app.store.set('speed', x); },
    cycleSpeed: () => { app.engine.cycleSpeed(); app.store.set('speed', app.engine.speed); JB.toast('Speed ' + app.engine.speed + '×', { icon: 'fa-gauge-high', duration: 1200 }); },
    autoPause: (on) => {
      app.engine.setAutoPause(on);
      app.store.set('autoPause', app.engine.autoPause);
      JB.toast(app.engine.autoPause ? 'Pausing after every step' : 'Continuous playback', { icon: app.engine.autoPause ? 'fa-shoe-prints' : 'fa-forward', duration: 1400 });
    },
    node: (id) => {
      const i = app.engine.firstStepAt(id);
      if (i < 0) return;
      app.engine.seekStep(i);
      JB.toast('Jumped to ' + ns.nodes.NODES[id].label, { icon: 'fa-location-crosshairs', duration: 1400 });
    },
  };
});

/* ---- js/main/views.js ---- */
/** The engine and its views. */
JB.module('pg.mernLifecycleMap.main.views', (JB) => (app) => {
  const { qs } = JB.dom;
  const ns = JB.pg.mernLifecycleMap;
  const P = ns.panels;
  const scenarios = ns.scenarios;

  const store = app.store = new JB.core.Store('jb.mern-lifecycle-map');
  const reduced = app.reduced = JB.dom.prefersReducedMotion();

  /* ---------- state ---------- */
  const fromUrl = new URLSearchParams(location.search).get('scenario');
  app.engine = new ns.Lifecycle(scenarios, {
    scenario: scenarios.byId(fromUrl) ? fromUrl : store.get('scenario', 'register'),
    speed: store.get('speed', 1),
    autoPause: store.get('autoPause', false),
  });

  /* ---------- views ---------- */
  app.map = new ns.MapView(qs('#stage'), { reduced }).mount();
  app.picker = new P.ScenarioPicker(qs('#scenarios'), { scenarios }).mount();
  app.code = new P.CodePanel(qs('#code'), { reduced, fileEl: qs('#code-file') }).mount();
  app.logs = new P.LogPanel(qs('#log'), { boot: ns.copy.bootLogs, metaEl: qs('#log-meta') }).mount();
  app.insight = new P.InsightPanel(qs('#insight')).mount();
  app.payload = new P.PayloadPanel(qs('#payload'), { labelEl: qs('#payload-label') }).mount();
  app.hud = new P.Hud(qs('#stage .mlm-hud')).mount();
  app.steps = new ns.StepList(qs('#steps'), { reduced, metaEl: qs('#steps-meta') }).mount();
  app.transport = new ns.Transport(qs('#transport'), { speeds: ns.Lifecycle.SPEEDS }).mount();

  /* ---------- playback clock (shared ticker, only while playing) ---------- */
  // Uses real elapsed time (capped) rather than the ticker's clamped dt, so a slow
  // device still plays at the right speed instead of in slow motion.
  app.stopTick = null;
  app.last = 0;
});

/* ---- js/main/events.js ---- */
/** Wiring engine, views and controls. */
JB.module('pg.mernLifecycleMap.main.events', (JB) => (app) => {
  document.addEventListener('visibilitychange', () => { app.last = 0; });
  app.engine.on('load', app.loadScenario);
  app.engine.on('change', app.render);
  app.engine.on('play', app.startClock);
  app.engine.on('pause', (p) => { app.stopClock(); if (p.auto) JB.toast('Paused after: ' + app.engine.world().step.title, { icon: 'fa-pause', duration: 1500 }); });
  app.engine.on('step', (e) => { if (e.playing && e.direction > 0) app.map.effect(e.step); });
  app.engine.on('complete', (w) => {
    app.stopClock();
    const ok = w.outcome !== 'error';
    JB.toast(ok ? 'Round trip complete · ' + w.http.status + ' ' + w.http.statusText : 'Handled failure · ' + w.http.status + ' ' + w.http.statusText, { type: ok ? 'success' : 'error' });
  });

  app.transport.on('play', app.actions.toggle);
  app.transport.on('forward', app.actions.forward);
  app.transport.on('back', app.actions.back);
  app.transport.on('restart', app.actions.restart);
  app.transport.on('scrubstart', () => app.engine.pause());
  app.transport.on('seek', (t) => app.engine.seek(t));
  app.transport.on('speed', app.actions.speed);
  app.transport.on('autopause', app.actions.autoPause);
  app.picker.on('select', app.actions.scenario);
  app.steps.on('select', (i) => app.engine.seekStep(i));
  app.map.on('node', app.actions.node);
});

/* ---- js/main/shortcuts.js ---- */
/** Keyboard shortcuts and the first picture. */
JB.module('pg.mernLifecycleMap.main.shortcuts', (JB) => (app) => {
  const ns = JB.pg.mernLifecycleMap;
  const scenarios = ns.scenarios;
  const sc = JB.shortcuts;

  sc.register({ key: 'space', label: 'Run / pause / replay', run: app.actions.toggle });
  sc.register({ key: 'arrowright', label: 'Step forward', run: app.actions.forward });
  sc.register({ key: 'arrowleft', label: 'Step back', run: app.actions.back });
  sc.register({ key: 'home', label: 'Jump to standby', run: app.actions.start });
  sc.register({ key: 'end', label: 'Jump to the end', run: app.actions.end });
  sc.register({ key: 'r', label: 'Restart', run: app.actions.restart });
  sc.register({ key: 's', label: 'Cycle speed (0.5× → 4×)', run: app.actions.cycleSpeed });
  sc.register({ key: 'p', label: 'Toggle pause at each step', run: () => app.actions.autoPause(!app.engine.autoPause) });
  scenarios.forEach((s, i) => sc.register({ key: String(i + 1), label: 'Scenario: ' + s.name, run: () => app.actions.scenario(s.id) }));

  /* ---------- go ---------- */
  app.loadScenario(app.engine.scenario);
  app.render();
  ns.app = { engine: app.engine, map: app.map, transport: app.transport, steps: app.steps, actions: app.actions, reduced: app.reduced, render: app.render };
});

/* ---- js/main.js ---- */
/**
 * MERN Lifecycle Map: composition root.
 * Wires the pure Lifecycle engine (core) to the views (ui), the shared ticker,
 * persistence, the URL and keyboard shortcuts. No simulation logic lives here.
 */
JB.dom.ready(() => {
  const app = {}; // what the parts share: views, state and actions
  const { main } = JB.pg.mernLifecycleMap;
  [main.render, main.actions, main.views, main.events, main.shortcuts].forEach((install) => install(app));
});
