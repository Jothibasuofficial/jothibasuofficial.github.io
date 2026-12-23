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
