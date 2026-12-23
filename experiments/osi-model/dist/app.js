/*! Built from the parts listed in bundle.json. Edit those, then run "npm run build". */
'use strict';

/* ---- js/data/layers.js ---- */
/**
 * The seven OSI layers: the playground's reference content.
 * Ordered top (L7) to bottom (L1). Colours are NOT stored here: each layer maps
 * to the token-derived custom property `--osi-l<num>` defined in css/osi-model.css.
 *
 *   tier      historical label used by the console ids (L4_TRANSPORT_TIER)
 *   label     the short protocol caption shown on the stack card
 *   desc      what the layer is responsible for
 *   examples  protocols / technologies usually taught at this layer
 *   pdu       protocol data unit name at this layer
 *   addressing / devices   quick facts for the expanded card
 *   encap / decap          console narration while a request passes this layer
 */
JB.module('pg.osiModel.layers', () => {
  const layers = [
    {
      num: 7, key: 'application', name: 'Application', tier: 'Application Tier', label: 'HTTPS / DNS',
      desc: 'The interface for end-user processes and network services. Orchestrates high-level protocols for seamless application access.',
      examples: ['HTTP', 'HTTPS', 'DNS', 'SMTP', 'FTP', 'SSH'],
      pdu: 'Data', addressing: 'URLs, hostnames, mailboxes', devices: 'Browsers, servers, API gateways',
      encap: 'Executing Layer 7 application-tier synthesis. Data encapsulation confirmed.',
      decap: 'Delivering reconstituted application-tier payload to the target service endpoint.',
    },
    {
      num: 6, key: 'presentation', name: 'Presentation', tier: 'Presentation Tier', label: 'SSL / TLS 1.3',
      desc: 'Ensures data is formatted and encrypted correctly. Handles syntax translation and data compression.',
      examples: ['SSL', 'TLS', 'JPEG', 'GIF', 'MPEG', 'ASCII'],
      pdu: 'Data', addressing: 'None (formats and encodings)', devices: 'TLS libraries, codecs',
      encap: 'Synthesizing structural data representations. Implementing end-to-end TLS encryption protocols.',
      decap: 'Executing cryptographic decryption algorithms to recover original data syntax.',
    },
    {
      num: 5, key: 'session', name: 'Session', tier: 'Session Tier', label: 'TCP SOCKET',
      desc: 'Manages communication sessions between hosts. Establishes, maintains, and terminates logical connections.',
      examples: ['NetBIOS', 'RPC', 'Sockets', 'SOCKS', 'PPTP'],
      pdu: 'Data', addressing: 'Session / connection identifiers', devices: 'OS socket layer',
      encap: 'Orchestrating session lifecycle tokens and stateful socket persistence.',
      decap: 'Finalizing session-tier validation and closing stateful tracking mechanisms.',
    },
    {
      num: 4, key: 'transport', name: 'Transport', tier: 'Transport Tier', label: 'TCP / UDP',
      desc: 'Provides end-to-end communication services. Handles data segmentation, flow control, and error-correction.',
      examples: ['TCP', 'UDP', 'SCTP', 'DCCP', 'QUIC'],
      pdu: 'Segment / Datagram', addressing: 'Port numbers (443, 53, 22)', devices: 'Host OS kernel, load balancers (L4)',
      encap: 'Decomposing higher-level data structures into discrete transmission segments.',
      decap: 'Aggregating discrete segments into a unified transport stream.',
    },
    {
      num: 3, key: 'network', name: 'Network', tier: 'Network Tier', label: 'IPv4 / IPv6',
      desc: 'Facilitates packet routing across diverse networks. Determines optimal logical paths using IP addressing.',
      examples: ['IPv4', 'IPv6', 'ICMP', 'IPsec', 'IGMP'],
      pdu: 'Packet', addressing: 'IP addresses (end to end)', devices: 'Routers, L3 switches',
      encap: 'Assigning network-tier addressing and strategic routing coordinates.',
      decap: 'Validating network-tier routing headers and confirming destination alignment.',
    },
    {
      num: 2, key: 'datalink', name: 'Data Link', tier: 'Data Link Tier', label: 'ETHERNET / MAC',
      desc: 'Handles node-to-node data transfer. Manages hardware MAC addressing and frame synchronization.',
      examples: ['Ethernet', 'Wi-Fi (802.11 MAC)', 'Switch', 'Bridge', 'PPP', 'L2TP'],
      pdu: 'Frame', addressing: 'MAC addresses (rewritten at every hop)', devices: 'Switches, bridges, NICs',
      encap: 'Validating hardware (MAC) addressing and framing logic.',
      decap: 'Confirming hardware endpoint integrity and processing data-link overhead.',
    },
    {
      num: 1, key: 'physical', name: 'Physical', tier: 'Physical Tier', label: 'FIBER / BITS',
      desc: 'The hardware foundation of the stack. Transmits raw bitstreams over physical mediums.',
      examples: ['Fiber Optics', 'Hub', 'Repeater', 'Cables', 'Wi-Fi (radio)'],
      pdu: 'Bits', addressing: 'None (signals)', devices: 'Cables, transceivers, hubs, repeaters',
      encap: 'Translating data frames into serialized high-frequency physical-tier signals.',
      decap: 'Reconstituting physical signals into validated data frame structures.',
    },
  ];

  const byNum = (n) => layers.find((l) => l.num === n) || null;
  /** Console id used by the original dashboard, e.g. "L4_TRANSPORT_TIER". */
  const consoleId = (n) => { const l = byNum(n); return l ? 'L' + n + '_' + l.tier.toUpperCase().replace(/\s+/g, '_') : ''; };

  return { list: layers, byNum, consoleId, NUMS: [7, 6, 5, 4, 3, 2, 1] };
});

/* ---- js/data/scenarios/links.js ---- */
/** Addresses and link layers the scenarios share. */
JB.module('pg.osiModel.parts.ScenariosLinks', () => {
  const CLIENT = { ip: '192.0.2.10', mac: '02:00:00:0a:00:0a', gatewayMac: '02:00:00:0a:00:01' };
  const ETH = (fields) => ({
    name: 'Ethernet II', header: 14, trailer: 4,
    fields: fields || [['Destination MAC', CLIENT.gatewayMac + ' (gateway)'], ['Source MAC', CLIENT.mac], ['EtherType', '0x0800 (IPv4)'], ['FCS', 'CRC-32 · 4 B trailer'], ['Frame', '{total} B']],
    note: 'The destination MAC is the next hop (your router), not the server. MAC addresses are rewritten at every hop; IP addresses are not.',
  });
  const PHY = {
    name: 'Preamble + SFD', header: 8, wire: true,
    fields: [['Preamble', '7 × 10101010'], ['Start frame delimiter', '10101011'], ['Medium', 'Single-mode fiber (DWDM)'], ['Line code', '64b/66b at 10 Gb/s']],
    note: 'Layer 1 adds no addresses. The alternating preamble lets the receiver lock its clock; the SFD marks where the frame begins.',
  };

  return { CLIENT, ETH, PHY };
});

/* ---- js/data/scenarios.js ---- */
/**
 * Protocol scenarios: what actually travels through the stack.
 *
 * Each scenario defines the request payload, the response, and one header
 * definition per layer (`levels[n]`). Header sizes are real wire sizes:
 *   TLS 1.3 record 5 B header + 16 B AEAD tag + 1 B inner content type,
 *   TCP 20 B (no options), UDP 8 B, IPv4 20 B (no options),
 *   Ethernet II 14 B header + 4 B FCS, PHY preamble 7 B + SFD 1 B.
 * `virtual: true` marks layers that add no bytes in the TCP/IP world (shown dashed).
 * Field values may use placeholders the engine resolves at wrap time:
 *   {inner} bytes being wrapped · {total} bytes after wrapping · {body} total minus header · {segments}
 * `response.fields[n]` overrides fields for the reply (addresses and ports swap).
 *
 * Addresses: the client uses the RFC 5737 documentation range (192.0.2.0/24) and
 * locally-administered MACs; 185.199.108.153 is a published GitHub Pages address,
 * 1.1.1.1 a public DNS resolver.
 */
JB.module('pg.osiModel.scenarios', (JB) => {
  const { CLIENT, ETH, PHY } = JB.require('pg.osiModel.parts.ScenariosLinks');

  const scenarios = [
    {
      id: 'https', name: 'HTTPS page load', short: 'HTTPS', icon: 'fa-lock', tip: 'TLS 1.3 over TCP :443',
      summary: 'GET the portfolio home page over TLS 1.3 on TCP port 443.',
      url: 'jothibasuofficial.github.io',
      client: { label: 'Client browser', ip: CLIENT.ip },
      server: { label: 'GitHub Pages edge', ip: '185.199.108.153', node: 'github.io' },
      request: { label: 'HTTP request', text: 'GET / HTTP/1.1\r\nHost: jothibasuofficial.github.io\r\nAccept: text/html\r\n\r\n' },
      response: {
        label: 'HTTP response', text: 'HTTP/1.1 200 OK\r\nContent-Type: text/html', bytes: 18432, tag: '200 OK',
        fields: {
          7: [['Status', '200 OK'], ['Content-Type', 'text/html'], ['Body', '18 KB (whole message)'], ['Message', '{inner} B']],
          6: [['Content type', '23 (application_data)'], ['Records', '2 (16 KB plaintext max each)'], ['Record 1 length', '16,401 B'], ['Cipher suite', 'TLS_AES_128_GCM_SHA256'], ['Trailer', '16 B auth tag + 1 B type']],
          4: [['Source port', '443'], ['Destination port', '52814'], ['Sequence', '1 (relative)'], ['Flags', 'ACK'], ['Segment', '1 of {segments} (MSS 1460 B)'], ['Header', '20 B']],
          3: [['Source', '185.199.108.153'], ['Destination', CLIENT.ip], ['TTL', '64 (decremented per router hop)'], ['Protocol', '6 (TCP)'], ['Total length', '{total} B'], ['Flags', 'DF']],
          2: [['Destination MAC', CLIENT.mac], ['Source MAC', CLIENT.gatewayMac + ' (gateway)'], ['EtherType', '0x0800 (IPv4)'], ['FCS', 'CRC-32 · 4 B trailer'], ['Frame', '{total} B']],
        },
      },
      copy: {
        process: { pdu: 'L7_REQUEST_HANDLED', status: 'SERVICE_PROCESSING', detail: 'The edge matched Host: jothibasuofficial.github.io and is sending the HTML back: about 18 KB, split into {segments} TCP segments.' },
      },
      levels: {
        7: { name: 'HTTP/1.1', header: 0, fields: [['Method', 'GET'], ['Path', '/'], ['Host', 'jothibasuofficial.github.io'], ['Accept', 'text/html'], ['Message', '{inner} B']],
          note: 'At layer 7 the data is the HTTP message itself: a request line plus headers, in plain text.' },
        6: { name: 'TLS 1.3 record', header: 5, trailer: 17, encrypts: true,
          fields: [['Content type', '23 (application_data)'], ['Legacy version', '0x0303'], ['Length', '{body} B'], ['Cipher suite', 'TLS_AES_128_GCM_SHA256'], ['Trailer', '16 B auth tag + 1 B type']],
          note: 'TLS encrypts the HTTP message and appends an authentication tag. From here down, nobody on the path can read the URL path or headers.' },
        5: { name: 'Session', header: 0, virtual: true,
          fields: [['Socket', CLIENT.ip + ':52814 ↔ 185.199.108.153:443'], ['State', 'ESTABLISHED'], ['Handshakes', 'TCP SYN / SYN-ACK / ACK, then TLS 1.3']],
          note: 'TCP/IP has no separate session header. The session is the open TCP connection plus the TLS session built by the handshakes before this request.' },
        4: { name: 'TCP', header: 20,
          fields: [['Source port', '52814 (ephemeral)'], ['Destination port', '443'], ['Sequence', '1 (relative)'], ['Acknowledgment', '1 (relative)'], ['Flags', 'PSH, ACK'], ['Window', '64240'], ['Segment', '1 of {segments}']],
          note: 'TCP numbers every byte so the receiver can reorder, acknowledge and request retransmission. Ports identify the processes on each host.' },
        3: { name: 'IPv4', header: 20,
          fields: [['Source', CLIENT.ip], ['Destination', '185.199.108.153'], ['TTL', '64'], ['Protocol', '6 (TCP)'], ['Total length', '{total} B'], ['Flags', 'DF (don\'t fragment)']],
          note: 'IP addresses identify the two end hosts. Each router decrements TTL and picks the next hop toward the destination.' },
        2: ETH(),
        1: PHY,
      },
    },
    {
      id: 'dns', name: 'DNS lookup', short: 'DNS', icon: 'fa-address-book', tip: 'Plain DNS over UDP :53',
      summary: 'Resolve the portfolio hostname with a plain DNS query over UDP port 53.',
      url: 'jothibasuofficial.github.io',
      client: { label: 'Client resolver', ip: CLIENT.ip },
      server: { label: 'DNS resolver', ip: '1.1.1.1', node: 'resolver' },
      request: { label: 'DNS query', text: 'jothibasuofficial.github.io. IN A ?', dns: { name: 'jothibasuofficial.github.io', answers: 0 } },
      response: {
        label: 'DNS answer', text: 'jothibasuofficial.github.io. 3600 IN A 185.199.108.153', dns: { name: 'jothibasuofficial.github.io', answers: 1 }, tag: 'NOERROR',
        fields: {
          7: [['ID', '0x5c1a'], ['Flags', 'QR, RD, RA · NOERROR'], ['Answer', 'A 185.199.108.153'], ['TTL', '3600 s'], ['Message', '{inner} B']],
          4: [['Source port', '53'], ['Destination port', '53124'], ['Length', '{total} B'], ['Checksum', '0x91c3']],
          3: [['Source', '1.1.1.1'], ['Destination', CLIENT.ip], ['TTL', '64'], ['Protocol', '17 (UDP)'], ['Total length', '{total} B'], ['Flags', 'DF']],
          2: [['Destination MAC', CLIENT.mac], ['Source MAC', CLIENT.gatewayMac + ' (gateway)'], ['EtherType', '0x0800 (IPv4)'], ['FCS', 'CRC-32 · 4 B trailer'], ['Frame', '{total} B']],
        },
      },
      copy: {
        process: { pdu: 'L7_QUERY_RESOLVED', status: 'SERVICE_PROCESSING', detail: 'The resolver looked up jothibasuofficial.github.io (from cache or by asking the authoritative servers) and is answering.' },
        done: { pdu: 'AUDIT_SUCCESSFUL', status: 'NOERROR', detail: 'Name resolved: jothibasuofficial.github.io → 185.199.108.153. The browser can now open a TCP connection to that address.' },
      },
      levels: {
        7: { name: 'DNS', header: 0, fields: [['ID', '0x5c1a'], ['Flags', 'RD (recursion desired)'], ['QNAME', 'jothibasuofficial.github.io'], ['QTYPE', 'A (1)'], ['Message', '{inner} B']],
          note: 'A DNS message is a 12 B header plus the question: each label is length-prefixed, ending with a zero byte.' },
        6: { name: 'No TLS', header: 0, virtual: true, fields: [['Encoding', 'DNS wire format (RFC 1035)'], ['Encryption', 'None']],
          note: 'Plain DNS is unencrypted. DNS over TLS (port 853) or over HTTPS would add a TLS record here.' },
        5: { name: 'No session', header: 0, virtual: true, fields: [['Model', 'Connectionless request / response'], ['Matching', 'Transaction ID 0x5c1a + source port']],
          note: 'UDP keeps no connection. The 16-bit transaction ID and the source port tie the answer to the question.' },
        4: { name: 'UDP', header: 8, fields: [['Source port', '53124 (ephemeral)'], ['Destination port', '53'], ['Length', '{total} B'], ['Checksum', '0x4f2e']],
          note: 'UDP adds only ports, a length and a checksum: no handshake, ordering or retransmission. That is why DNS is fast.' },
        3: { name: 'IPv4', header: 20, fields: [['Source', CLIENT.ip], ['Destination', '1.1.1.1'], ['TTL', '64'], ['Protocol', '17 (UDP)'], ['Total length', '{total} B'], ['Flags', 'DF (don\'t fragment)']],
          note: 'Same IP header as any other traffic; only the protocol number (17) says a UDP datagram is inside.' },
        2: ETH(),
        1: PHY,
      },
    },
  ];

  const byId = (id) => scenarios.find((s) => s.id === id) || null;
  return { list: scenarios, byId, ids: scenarios.map((s) => s.id), DEFAULT: 'https', CLIENT };
});

/* ---- js/data/copy.js ---- */
/**
 * Copy, timings and constants for the transmission trace.
 * Console strings keep the original dashboard's vocabulary (PDU id / status / detail).
 * Tones map to colours in the UI: idle → subtle, accent, layer (per-layer colour),
 * warning (on the wire), success (response / delivered).
 */
JB.module('pg.osiModel.copy', () => {
  return {
    console: {
      idle: { pdu: 'SYSTEM_STATE_AWAITING_INITIALIZATION', status: 'ARCHITECTURE_STABLE', detail: 'Bootstrapping Global Infrastructure Mapping System...', tone: 'idle' },
      input: { pdu: 'SERVICE_HANDSHAKE_INITIATED', status: 'ESTABLISHING_SESSION_CONTINUITY', detail: 'Client agent resolving DNS topology and initializing multi-tier encapsulation.', tone: 'accent' },
      encapStatus: 'ABSTRACTING_SERVICE_LAYERS',
      decapStatus: 'SERVICE_RECONSTITUTION',
      transit: { pdu: 'INFRASTRUCTURE_TRAVERSAL', status: 'DWDM_PROPAGATION_ACTIVE', detail: 'Multiplexing payload across distinct optical wavelengths via high-bandwidth transit pipeline.', tone: 'warning' },
      process: { pdu: 'SERVICE_PROCESSING', status: 'REQUEST_ACCEPTED', detail: 'The server is handling the request.', tone: 'success' },
      response: { pdu: 'SERVICE_ACK_RESPONSE', status: 'REVERSE_TRAVERSAL_PATH', detail: 'Resource discovery successful. Initiating downstream propagation of requested assets.', tone: 'success' },
      deliver: { pdu: 'CLIENT_RECONSTITUTION', status: 'SERVICE_RECONSTITUTION', detail: 'The client stack strips Ethernet, IP, transport and TLS in turn and hands the response to the browser.', tone: 'success' },
      done: { pdu: 'AUDIT_SUCCESSFUL', status: '200 OK', detail: 'Transmission Lifecycle Complete. 200 OK Status. Enterprise resources successfully delivered via global infrastructure.', tone: 'success' },
    },

    /** Status pill in the title bar. */
    status: { idle: 'Nominal', playing: 'Transmitting', stepping: 'Stepping', paused: 'Paused', done: 'Delivered' },

    /** Captions for the two protocol stacks (the original "zones"). */
    zones: { client: 'Data Abstraction', server: 'Transactional Logic' },

    /** Browser viewport states on the client. */
    browser: {
      standby: 'Standby for Inbound Transaction',
      loading: 'Retrieving Resources...',
      /** Mirrors the live portfolio hero (index.html) so the "rendered page" is recognisably the real site. */
      portfolio: {
        logo: '../../2019/img/logo.png',
        nav: ['Focus', 'Projects', 'Playgrounds', 'Contact'],
        role: 'Co-Founder & CTSO \u00b7 Smart Audit \u00b7 2x Founder',
        lead: 'Engineering',
        name: 'Jothibasu',
        blurb: 'Co-Founder & CTSO at Smart Audit. 2x founder building AI-driven, audit-ready platforms with enterprise-grade security and global scale.',
        primary: 'Selected Ecosystems',
        secondary: 'Download CV',
        stats: [['10+', 'Years building'], ['2x', 'Founder'], ['8', 'Production ecosystems'], ['13', 'Live playgrounds']],
      },
    },

    /** DWDM channels on the 100 GHz ITU grid; colours come from these tokens. */
    wavelengths: [
      { thz: '193.1', token: '--jb-info' },
      { thz: '193.2', token: '--jb-blue' },
      { thz: '193.3', token: '--jb-pink' },
      { thz: '193.4', token: '--jb-success' },
    ],

    /** Step durations in ms at 1× speed. */
    durations: { input: 1700, encap: 1000, transit: 2000, decap: 850, process: 1000, respond: 1600, return: 1600, deliver: 1400, render: 1100 },
    speeds: [0.5, 1, 2, 4],

    /** Public IP lookup (opt-in, user-initiated). */
    ipLookup: { url: 'https://api.ipify.org?format=json', timeout: 3500, fallback: '127.0.0.1 (localhost)' },
  };
});

/* ---- js/core/pdu/bytes.js ---- */
/** Sizes and bytes of a payload. */
JB.module('pg.osiModel.parts.PduBytes', (JB) => {
  const MTU = 1500;
  const MSS = 1460;
  const ETH_MIN_PAYLOAD = 46;
  const PREAMBLE = '10101010'.repeat(7) + '10101011';

  /** UTF-8 byte length without relying on TextEncoder. */
  function utf8Bytes(str) {
    let n = 0;
    for (const ch of String(str)) {
      const c = ch.codePointAt(0);
      n += c < 0x80 ? 1 : c < 0x800 ? 2 : c < 0x10000 ? 3 : 4;
    }
    return n;
  }

  /** Wire length of a DNS name: each label is length-prefixed, plus the root zero byte. */
  function qnameBytes(name) {
    const labels = String(name).replace(/\.$/, '').split('.').filter(Boolean);
    return labels.reduce((n, l) => n + 1 + l.length, 0) + 1;
  }

  /** DNS message size: 12 B header + question (QNAME + QTYPE + QCLASS) + compressed A answers (16 B each). */
  function dnsBytes(name, answers) { return 12 + qnameBytes(name) + 4 + (answers || 0) * 16; }

  /** Bytes of an application payload description. */
  function payloadBytes(p) {
    if (p == null) return 0;
    if (typeof p.bytes === 'number') return p.bytes;
    if (p.dns) return dnsBytes(p.dns.name, p.dns.answers);
    return utf8Bytes(p.text || '');
  }

  const segmentsFor = (bytes, mss) => Math.max(1, Math.ceil(bytes / (mss || MSS)));

  function resolve(template, vars) {
    return String(template).replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? JB.math.formatNumber(vars[k]) : m));
  }

  /** Deterministic pseudo-random bits for display (seeded so tests and renders agree). */
  function bits(seed, n) {
    const r = JB.math.rng(seed);
    let s = '';
    for (let i = 0; i < n; i++) s += r() < 0.5 ? '0' : '1';
    return s;
  }

  /** Deterministic hex "ciphertext" of the same length class as the plaintext. */
  function cipher(text, seed, maxBytes) {
    const r = JB.math.rng(seed || utf8Bytes(text));
    const n = Math.min(maxBytes || 24, Math.max(4, utf8Bytes(text)));
    let s = '';
    for (let i = 0; i < n; i++) s += Math.floor(r() * 256).toString(16).padStart(2, '0') + (i % 2 ? ' ' : '');
    return s.trim();
  }

  return { MTU, MSS, ETH_MIN_PAYLOAD, PREAMBLE, utf8Bytes, qnameBytes, dnsBytes, payloadBytes, segmentsFor, resolve, bits, cipher };
});

/* ---- js/core/pdu/facts.js ---- */
/** Sizes and names read off a unit. */
JB.module('pg.osiModel.parts.PduFacts', (JB) => {
  const { payloadBytes, MTU } = JB.require('pg.osiModel.parts.PduBytes');

  class PduFacts {
    constructor(payload, levels) {
      this.payload = Object.freeze(Object.assign({}, payload, { bytes: payloadBytes(payload) }));
      this.levels = Object.freeze((levels || []).slice());
      Object.freeze(this);
    }

    get outer() { return this.levels.length ? this.levels[this.levels.length - 1] : null; }
    /** Outermost layer number, or null for a bare payload. */
    get layer() { return this.outer ? this.outer.layer : null; }
    get depth() { return this.levels.length; }

    has(layer) { return this.levels.some((l) => l.layer === layer); }
    level(layer) { return this.levels.find((l) => l.layer === layer) || null; }

    /** Frame bytes: payload plus every non-wire header/trailer (and padding). */
    get size() {
      for (let i = this.levels.length - 1; i >= 0; i--) if (!this.levels[i].wire) return this.levels[i].total;
      return this.payload.bytes;
    }

    /** Bytes on the medium, including the layer-1 preamble when present. */
    get wireBytes() { return this.size + this.levels.filter((l) => l.wire).reduce((n, l) => n + l.header, 0); }

    /** Total bytes added by all levels in this PDU. */
    get overhead() { return this.levels.reduce((n, l) => n + l.header + l.trailer + l.padding, 0); }

    /** Application bytes carried by this PDU (segment 1 when TCP split the data). */
    get appBytes() { const l4 = this.level(4); return l4 && l4.segments > 1 ? Math.min(this.payload.bytes, l4.carried) : this.payload.bytes; }

    /** Share of the bytes on the wire that are application data (0..1). */
    get efficiency() { const w = this.wireBytes; return w ? this.appBytes / w : 1; }

    get encrypted() { return this.levels.some((l) => l.encrypts); }

    /** Segments TCP needed for the payload (1 when not segmented or no L4 yet). */
    get segments() { const l4 = this.level(4); return l4 ? l4.segments : 1; }

    /** Standard PDU name for the outermost layer. */
    get name() { return this.constructor.nameFor(this.layer, this.level(4)); }

    /** True when the layer-3 packet fits the path MTU. */
    fitsMtu(mtu) { const l3 = this.level(3); return !l3 || l3.total <= (mtu || MTU); }
  }

  return PduFacts;
});

/* ---- js/core/pdu.js ---- */
/**
 * Pdu: an immutable protocol data unit and the encapsulation / decapsulation engine.
 * DOM-free and deterministic (unit-tested in tests/osi-model.test.js).
 *
 *   let p = Pdu.create({ text: 'GET / ...' });          // bare application payload
 *   p = p.wrap(7, def7).wrap(6, def6) ... .wrap(1, def1); // must go strictly downward: 7 → 1
 *   p.size        frame bytes (everything up to and including layer 2)
 *   p.wireBytes   size + layer-1 preamble/SFD
 *   p.name        Data · Segment / Datagram · Packet · Frame · Bits
 *   p.unwrap()    peel the outermost level off (strictly upward: 1 → 7)
 *
 * Real-world rules modelled:
 *   - TCP splits data larger than the MSS (1460 B); the PDU then represents segment 1 of N.
 *   - Ethernet pads payloads shorter than 46 B.
 *   - Layers marked `virtual` add 0 bytes (e.g. the session layer in TCP/IP).
 *   - Layers marked `wire` (L1) do not count toward the frame size.
 */
JB.module('pg.osiModel.Pdu', (JB) => {
  const { payloadBytes, MTU, MSS, ETH_MIN_PAYLOAD, segmentsFor, resolve, PREAMBLE, utf8Bytes, qnameBytes, dnsBytes, bits, cipher } = JB.require('pg.osiModel.parts.PduBytes');
  const PduFacts = JB.require('pg.osiModel.parts.PduFacts');

  class Pdu extends PduFacts {
    static create(payload) { return new Pdu(payload || { text: '' }, []); }

    static nameFor(layer, l4) {
      if (layer == null || layer >= 5) return 'Data';
      if (layer === 4) return l4 && /udp/i.test(l4.name) ? 'Datagram' : 'Segment';
      return { 3: 'Packet', 2: 'Frame', 1: 'Bits' }[layer];
    }

    /**
     * Add the header for `layer` around the current PDU.
     * @param {number} layer  must be exactly one below the current outermost (7 for a bare payload)
     * @param {object} def    { name, header, trailer, virtual, wire, encrypts, fields: [[k, v]], note }
     */
    wrap(layer, def) {
      const expected = this.layer == null ? 7 : this.layer - 1;
      if (expected < 1) throw new RangeError('Pdu.wrap: layer 1 is already the outermost level');
      if (layer !== expected) throw new RangeError('Pdu.wrap: expected layer ' + expected + ', got ' + layer);
      if (!def) throw new TypeError('Pdu.wrap: missing header definition for layer ' + layer);
      let inner = this.size;
      let segments = 1, carried = inner;
      if (layer === 4 && !def.virtual && inner > MSS) { segments = segmentsFor(inner, MSS); carried = MSS; inner = MSS; }
      const header = def.wire ? (def.header || 0) : (def.virtual ? 0 : def.header || 0);
      const trailer = def.virtual || def.wire ? 0 : def.trailer || 0;
      const padding = layer === 2 && !def.virtual && inner < ETH_MIN_PAYLOAD ? ETH_MIN_PAYLOAD - inner : 0;
      const total = def.wire ? inner : inner + padding + header + trailer;
      const vars = { inner, total, body: total - header, segments };
      const level = Object.freeze({
        layer, name: def.name, header, trailer, padding, total, inner, segments, carried,
        virtual: !!def.virtual, wire: !!def.wire, encrypts: !!def.encrypts,
        note: def.note || '',
        fields: Object.freeze((def.fields || []).map(([k, v]) => Object.freeze([k, resolve(v, vars)]))),
      });
      return new Pdu(this.payload, this.levels.concat(level));
    }

    /** Remove the outermost level. */
    unwrap() {
      if (!this.levels.length) throw new RangeError('Pdu.unwrap: nothing to remove');
      return new Pdu(this.payload, this.levels.slice(0, -1));
    }

    /** Header definition for `layer` in a scenario, with response overrides applied. */
    static defFor(scenario, layer, response) {
      const base = scenario.levels[layer];
      if (!base) throw new RangeError('Scenario "' + scenario.id + '" has no layer ' + layer);
      const over = response && scenario.response.fields && scenario.response.fields[layer];
      return over ? Object.assign({}, base, { fields: over }) : base;
    }

    /**
     * Every snapshot while encapsulating a scenario's request (or response) from L7 to L1.
     * Returns [afterL7, afterL6, ..., afterL1].
     */
    static encapsulate(scenario, response) {
      const src = response ? scenario.response : scenario.request;
      const out = [];
      let p = Pdu.create(src);
      for (let n = 7; n >= 1; n--) { p = p.wrap(n, Pdu.defFor(scenario, n, response)); out.push(p); }
      return out;
    }

    /** Every snapshot while decapsulating: [afterRemovingL1, ..., bare payload]. */
    static decapsulate(pdu) {
      const out = [];
      let p = pdu;
      while (p.depth) { p = p.unwrap(); out.push(p); }
      return out;
    }

    /** Plain summary (handy for tests and logs). */
    summary() { return { layer: this.layer, name: this.name, size: this.size, wire: this.wireBytes, levels: this.levels.map((l) => l.layer) }; }
  }

  Object.assign(Pdu, { MTU, MSS, ETH_MIN_PAYLOAD, PREAMBLE, utf8Bytes, qnameBytes, dnsBytes, payloadBytes, segmentsFor, bits, cipher });
  return Pdu;
});

/* ---- js/core/timeline/build.js ---- */
/** The steps of one request. */
JB.module('pg.osiModel.parts.TimelineBuild', (JB) => {
  const Pdu = JB.require('pg.osiModel.Pdu');

  const fmt = (n) => JB.math.formatNumber(n);

  function fill(con, vars) {
    const out = Object.assign({}, con);
    Object.keys(out).forEach((k) => { if (typeof out[k] === 'string') out[k] = out[k].replace(/\{(\w+)\}/g, (m, v) => (vars[v] != null ? vars[v] : m)); });
    return out;
  }

  function wrapLog(l, pdu) {
    if (l.virtual) return 'L' + l.layer + ' · ' + l.name + ': no header bytes';
    if (l.wire) return 'L1 · ' + l.name + ' +' + l.header + ' B → ' + fmt(pdu.wireBytes) + ' B as bits on the wire';
    let s = 'L' + l.layer + ' · ' + l.name + ' +' + l.header + ' B header';
    if (l.trailer) s += ', +' + l.trailer + ' B trailer';
    if (l.padding) s += ', +' + l.padding + ' B padding';
    if (l.segments > 1) s += ' (segment 1 of ' + l.segments + ')';
    return s + ' → ' + fmt(pdu.size) + ' B';
  }

  function unwrapLog(removed, pdu) {
    if (removed.virtual) return 'L' + removed.layer + ' · ' + removed.name + ': nothing to strip';
    if (removed.wire) return 'L1 · bits decoded into a ' + fmt(pdu.size) + ' B frame';
    return 'L' + removed.layer + ' · ' + removed.name + ' removed → ' + fmt(pdu.size) + ' B';
  }

  /**
   * @param scenario  one entry of pg.osiModel.scenarios.list
   * @param layers    pg.osiModel.layers
   * @param copy      pg.osiModel.copy
   */
  function build(scenario, layers, copy) {
    const d = copy.durations;
    const c = copy.console;
    const sc = scenario.copy || {};
    const req = Pdu.encapsulate(scenario, false);
    const reqFull = req[req.length - 1];
    const up = Pdu.decapsulate(reqFull);
    const res = Pdu.encapsulate(scenario, true);
    const resFull = res[res.length - 1];
    const resBare = Pdu.create(scenario.response);
    const vars = { segments: resFull.segments, url: scenario.url };
    const steps = [];
    const push = (s) => steps.push(Object.assign({ index: steps.length, response: false, layer: null }, s));

    push({ id: 'input', phase: 'input', node: 'client', from: 'client-app', to: 'client-app', duration: d.input, pdu: null,
      label: 'Request ' + scenario.url, console: c.input, log: scenario.client.label + ' requests ' + scenario.url + ' (' + scenario.short + ')' });

    req.forEach((p, i) => {
      const n = 7 - i, L = layers.byNum(n);
      push({ id: 'encap-' + n, phase: 'encap', node: 'client', layer: n, from: n === 7 ? 'client-app' : 'client-' + (n + 1), to: 'client-' + n,
        duration: d.encap, pdu: p, label: 'Encapsulate · L' + n + ' ' + L.name,
        console: { pdu: layers.consoleId(n), status: c.encapStatus, detail: L.encap, tone: 'layer' }, log: wrapLog(p.outer, p) });
    });

    push({ id: 'transit', phase: 'transit', node: 'link', from: 'client-1', to: 'server-1', duration: d.transit, pdu: reqFull,
      label: 'On the wire → ' + scenario.server.ip, console: c.transit, log: fmt(reqFull.wireBytes) + ' B cross the fiber as light pulses → ' + scenario.server.ip });

    up.forEach((p, i) => {
      const n = i + 1, L = layers.byNum(n), removed = reqFull.levels[reqFull.levels.length - 1 - i];
      push({ id: 'decap-' + n, phase: 'decap', node: 'server', layer: n, from: n === 1 ? 'server-1' : 'server-' + (n - 1), to: 'server-' + n,
        duration: d.decap, pdu: p, label: 'Decapsulate · L' + n + ' ' + L.name,
        console: { pdu: layers.consoleId(n), status: c.decapStatus, detail: L.decap, tone: 'success' }, log: unwrapLog(removed, p) });
    });

    push({ id: 'process', phase: 'process', node: 'server', layer: 7, from: 'server-7', to: 'server-7', duration: d.process, pdu: resBare, response: true,
      label: scenario.server.label + ' responds', console: fill(Object.assign({}, c.process, sc.process), vars),
      log: scenario.server.label + ' builds ' + scenario.response.label + ' (' + fmt(resBare.size) + ' B)' });

    push({ id: 'respond', phase: 'respond', node: 'server', from: 'server-7', to: 'server-1', duration: d.respond, pdu: resFull, frames: res, response: true,
      label: 'Encapsulate response · L7 → L1', console: c.response,
      log: 'Response encapsulated: ' + resFull.levels.filter((l) => !l.virtual).map((l) => l.name).join(' · ') + (resFull.segments > 1 ? ' (frame 1 of ' + resFull.segments + ', ' + fmt(resFull.size) + ' B)' : ' (' + fmt(resFull.size) + ' B)') });

    push({ id: 'return', phase: 'return', node: 'link', from: 'server-1', to: 'client-1', duration: d.return, pdu: resFull, response: true,
      label: 'On the wire → ' + scenario.client.ip, console: c.response, log: fmt(resFull.wireBytes) + ' B travel back to ' + scenario.client.ip });

    push({ id: 'deliver', phase: 'deliver', node: 'client', from: 'client-1', to: 'client-7', duration: d.deliver, pdu: resBare, frames: Pdu.decapsulate(resFull), response: true,
      label: 'Decapsulate response · L1 → L7', console: c.deliver, log: 'Client strips every header; ' + scenario.response.label + ' reaches the app' });

    push({ id: 'render', phase: 'render', node: 'client', layer: 7, from: 'client-7', to: 'client-app', duration: d.render, pdu: resBare, response: true,
      label: 'Rendered · ' + (scenario.response.tag || 'done'), console: fill(Object.assign({}, c.done, sc.done), vars),
      log: scenario.response.tag + ' · ' + scenario.response.text.split('\r\n')[0] });

    return steps;
  }

  return { wrapLog, unwrapLog, build };
});

/* ---- js/core/timeline.js ---- */
/**
 * Timeline: turns a scenario into the ordered list of steps of one request/response
 * round trip. Pure data in, pure data out; every step carries the PDU snapshot that
 * exists AFTER it, so any step can be rendered directly (seek, step back, scrub).
 *
 *   input → encap L7..L1 (client) → transit → decap L1..L7 (server)
 *         → process → respond (server L7→L1) → return → deliver (client L1→L7) → render
 *
 * Step shape:
 *   { index, id, phase, node: 'client'|'server'|'link', layer, from, to, duration,
 *     pdu, response, label, log, console: { pdu, status, detail, tone } }
 * `from` / `to` are anchor names the view resolves to coordinates:
 *   'client-app' · 'client-<n>' · 'server-<n>'
 */
JB.module('pg.osiModel.timeline', (JB) => {
  const { wrapLog, unwrapLog, build } = JB.require('pg.osiModel.parts.TimelineBuild');

  const totalDuration = (steps) => steps.reduce((n, s) => n + s.duration, 0);

  /* ---------- what is on screen at time t within a step (pure; views just render it) ---------- */

  /** Multi-layer steps (respond / deliver) walk through `frames`; index of the frame shown at t. */
  function frameIndex(step, t) {
    if (!step || !step.frames) return -1;
    return Math.max(0, Math.min(step.frames.length - 1, Math.floor((t || 0) * step.frames.length)));
  }

  /** The PDU visible at time t (null before the application has produced data). */
  function pduAt(step, t) {
    if (!step) return null;
    return step.frames ? step.frames[frameIndex(step, t)] : step.pdu;
  }

  /** The layer being processed at time t (null while on the wire / before data exists). */
  function layerAt(step, t) {
    if (!step) return null;
    if (!step.frames) return step.layer;
    const k = frameIndex(step, t);
    return step.phase === 'respond' ? 7 - k : k + 1;
  }

  /** Direction the data moves through the stack: 'down' (encapsulating), 'up' (decapsulating) or null. */
  function directionOf(step) {
    if (!step) return null;
    return { encap: 'down', respond: 'down', decap: 'up', deliver: 'up', process: 'up', render: 'up' }[step.phase] || null;
  }

  const range = (a, b) => { const out = []; for (let i = a; i <= b; i++) out.push(i); return out; };

  /**
   * Highlight state for the two protocol stacks drawn on the stage.
   * mode: 'encap' (headers being added) or 'decap' (headers being removed).
   */
  function rungState(step, t) {
    const blank = () => ({ active: null, done: [], mode: null });
    const S = { client: blank(), server: blank() };
    if (!step) return S;
    const L = layerAt(step, t);
    const all = range(1, 7);
    switch (step.phase) {
      case 'encap': S.client = { active: L, done: range(L + 1, 7), mode: 'encap' }; break;
      case 'transit': S.client = { active: null, done: all, mode: 'encap' }; break;
      case 'decap': S.client = { active: null, done: all, mode: 'encap' }; S.server = { active: L, done: range(1, L - 1), mode: 'decap' }; break;
      case 'process': S.server = { active: 7, done: range(1, 6), mode: 'decap' }; break;
      case 'respond': S.server = { active: L, done: range(L + 1, 7), mode: 'encap' }; break;
      case 'return': S.server = { active: null, done: all, mode: 'encap' }; break;
      case 'deliver': S.client = { active: L, done: range(1, L - 1), mode: 'decap' }; break;
      case 'render': S.client = { active: 7, done: range(1, 6), mode: 'decap' }; break;
      default: break;
    }
    return S;
  }

  return { build, totalDuration, wrapLog, unwrapLog, frameIndex, pduAt, layerAt, directionOf, rungState };
});

/* ---- js/core/transmission/kit.js ---- */
/** Shared by the parts of transmission.js. */
JB.module('pg.osiModel.parts.TransmissionKit', () => {
  const STATES = ['idle', 'playing', 'stepping', 'paused', 'done'];

  return { STATES };
});

/* ---- js/core/transmission/position.js ---- */
/** Where in the trace we are. */
JB.module('pg.osiModel.parts.TransmissionPosition', (JB) => {
  const Emitter = JB.require('core.Emitter');
  const { clamp } = JB.require('math');
  const { STATES } = JB.require('pg.osiModel.parts.TransmissionKit');

  class TransmissionPosition extends Emitter {
    constructor(steps, opts) {
      super();
      this.speed = (opts && opts.speed) || 1;
      this.state = 'idle';
      this.load(steps || []);
    }

    load(steps) {
      this.steps = steps.slice();
      this.index = -1;
      this.elapsed = 0;
      this._set('idle');
      this.emit('load', { steps: this.steps });
      return this;
    }

    get step() { return this.steps[this.index] || null; }
    get last() { return this.steps.length - 1; }
    get t() { const s = this.step; return s ? clamp(this.elapsed / s.duration, 0, 1) : 0; }
    get total() { return this.steps.reduce((n, s) => n + s.duration, 0); }
    get running() { return this.state === 'playing' || this.state === 'stepping'; }

    /** Fraction of the whole round trip completed (0..1). */
    get progress() {
      if (this.index < 0) return 0;
      let before = 0;
      for (let i = 0; i < this.index; i++) before += this.steps[i].duration;
      return this.total ? clamp((before + Math.min(this.elapsed, this.step.duration)) / this.total, 0, 1) : 0;
    }

    /** Jump to step i in its settled state (-1 = before the first step). */
    seek(i) {
      i = clamp(Math.round(i), -1, this.last);
      if (i < 0) { this.reset(); return this; }
      const wasPlaying = this.state === 'playing';
      this._enter(i, i >= this.index ? 1 : -1, true);
      this._set(i === this.last ? 'done' : wasPlaying ? 'playing' : 'paused');
      return this;
    }

    reset() {
      this.index = -1;
      this.elapsed = 0;
      this._set('idle');
      this.emit('reset', {});
      return this;
    }

    setSpeed(x) {
      if (!(x > 0) || !isFinite(x)) throw new RangeError('Transmission.setSpeed: speed must be a positive number');
      this.speed = x;
      this.emit('speed', x);
      return this;
    }

    _enter(i, direction, instant) {
      const prev = this.step;
      this.index = i;
      this.elapsed = instant ? this.steps[i].duration : 0;
      this.emit('step', { index: i, step: this.steps[i], prev, direction, instant: !!instant });
      this._progress();
    }

    _progress() { this.emit('progress', { index: this.index, step: this.step, t: this.t }); }

    _set(state) {
      if (!STATES.includes(state)) throw new RangeError('Unknown state ' + state);
      if (state === this.state) return;
      const prev = this.state;
      this.state = state;
      this.emit('state', { state, prev });
    }
  }

  return TransmissionPosition;
});

/* ---- js/core/transmission.js ---- */
/**
 * Transmission: the playback state machine for a timeline of steps.
 * Time is injected through tick(dtMs) (the UI feeds it from JB.core.ticker), so the
 * machine is deterministic and has no timers, no DOM and no animation code.
 *
 * States:  idle ──play──▶ playing ──(last step ends)──▶ done
 *            ▲   ◀─pause/play─▶ paused   ◀── stepping (plays ONE step, then pauses)
 *            └──────────── reset ──────────────┘
 *
 * Events:
 *   'step'     { index, step, prev, direction: 1 | -1, instant }   entering a step
 *              (instant = true for seeks / step-back: render without transitions)
 *   'progress' { index, step, t }                                   t ∈ [0, 1] within the step
 *   'state'    { state, prev }
 *   'done'     {}            'reset' {}          'speed' speed       'load' { steps }
 */
JB.module('pg.osiModel.Transmission', (JB) => {
  const { STATES } = JB.require('pg.osiModel.parts.TransmissionKit');
  const TransmissionPosition = JB.require('pg.osiModel.parts.TransmissionPosition');

  class Transmission extends TransmissionPosition {
    play() {
      if (!this.steps.length || this.state === 'playing') return false;
      if (this.state === 'done') this.reset();
      if (this.index < 0) this._enter(0, 1, false);
      else if (this.t >= 1) {
        if (this.index >= this.last) { this._set('done'); return false; }
        this._enter(this.index + 1, 1, false);
      }
      this._set('playing');
      return true;
    }

    pause() {
      if (!this.running) return false;
      this._set('paused');
      return true;
    }

    toggle() { return this.state === 'playing' ? this.pause() : this.play(); }

    /** Advance one step and play just that step. */
    next() {
      if (!this.steps.length || this.index >= this.last) return false;
      this._enter(this.index + 1, 1, false);
      this._set('stepping');
      return true;
    }

    /** Go back one step, shown in its settled (finished) state. */
    prev() {
      if (this.index <= 0) { const had = this.index >= 0; this.reset(); return had; }
      this._enter(this.index - 1, -1, true);
      this._set('paused');
      return true;
    }

    /** Advance simulated time by dtMs real milliseconds (scaled by speed). */
    tick(dtMs) {
      if (!this.running || !this.step) return;
      this.elapsed += Math.max(0, dtMs) * this.speed;
      let s = this.step;
      while (this.elapsed >= s.duration) {
        if (this.state === 'stepping' || this.index >= this.last) {
          this.elapsed = s.duration;
          this._progress();
          if (this.index >= this.last) { this._set('done'); this.emit('done', {}); }
          else this._set('paused');
          return;
        }
        const carry = this.elapsed - s.duration;
        this._enter(this.index + 1, 1, false);
        this.elapsed = carry;
        s = this.step;
      }
      this._progress();
    }
  }

  Transmission.STATES = STATES;
  return Transmission;
});

/* ---- js/core/dwdm.js ---- */
/**
 * DWDM burst planner: decides which light pulses cross the fiber while a frame is
 * on the wire. Pure and seeded, so a given seed always produces the same pattern.
 *
 * Model (mirrors the original effect): N bursts interleaved across C wavelength
 * channels; each burst is a train of 6-10 pulses on its own lane in the fibre core,
 * pulses are either standard (MTU 1500) or jumbo frames (MTU 9000, longer + brighter),
 * spaced by a serialization delay and travelling at a slightly varied propagation speed.
 *
 *   plan({ seed: 160 }) -> [{ channel, lane, delay, duration, jumbo }]
 *     lane     0..1   vertical position inside the core
 *     delay    ms     start offset (at 1× speed)
 *     duration ms     time to cross the link (at 1× speed)
 */
JB.module('pg.osiModel.dwdm', (JB) => {
  const { rng } = JB.require('math');
  const DEFAULTS = { seed: 1, bursts: 8, channels: 4, minTrain: 6, maxTrain: 10, burstGap: 70, serialization: 22, baseDuration: 380, jitter: 50, jumboRatio: 0.3 };

  function plan(opts) {
    const o = Object.assign({}, DEFAULTS, opts);
    const r = rng(o.seed);
    const out = [];
    for (let b = 0; b < o.bursts; b++) {
      const channel = b % o.channels;
      const lane = ((b * 3.7) % 22) / 22;
      const train = o.minTrain + Math.floor(r() * (o.maxTrain - o.minTrain + 1));
      for (let p = 0; p < train; p++) {
        out.push({
          channel,
          lane,
          delay: Math.round(b * o.burstGap + p * o.serialization),
          duration: Math.round(o.baseDuration + r() * o.jitter),
          jumbo: r() < o.jumboRatio,
        });
      }
    }
    return out;
  }

  /** Time (ms at 1×) until the last pulse leaves the link. */
  const span = (pulses) => pulses.reduce((m, p) => Math.max(m, p.delay + p.duration), 0);

  return { plan, span, DEFAULTS };
});

/* ---- js/ui/seg-control.js ---- */
/**
 * SegControl: renders a .jb-seg group of options with the sliding thumb and
 * aria-pressed state. Emits 'change' with the option value when the user picks one.
 *
 *   new SegControl(el, { options: [{ value, label, icon, tip }], value }).mount()
 */
JB.module('pg.osiModel.SegControl', (JB) => {
  const Component = JB.require('core.Component');
  const { esc } = JB.require('dom');

  class SegControl extends Component {
    static defaults = { options: [], value: null };

    init() {
      this.el.innerHTML = '<span class="jb-seg-thumb" aria-hidden="true"></span>' + this.opts.options.map((o) =>
        '<button type="button" data-value="' + esc(o.value) + '"' + (o.tip ? ' data-tip="' + esc(o.tip) + '"' : '') + '>' +
        (o.icon ? '<i class="fa-solid ' + esc(o.icon) + '" aria-hidden="true"></i>' : '') + esc(o.label) + '</button>').join('');
      this.thumb = this.el.firstChild;
      this.buttons = Array.from(this.el.querySelectorAll('button'));
      this.listen(this.el, 'click', 'button[data-value]', (e, b) => {
        const v = this.opts.options.find((o) => String(o.value) === b.dataset.value).value;
        if (v !== this.value) { this.set(v); this.emit('change', v); }
      });
      this.observe(new ResizeObserver(() => this.place())).observe(this.el);
      this.set(this.opts.value != null ? this.opts.value : this.opts.options[0].value);
    }

    set(value) {
      this.value = value;
      this.buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.value === String(value))));
      this.place();
    }

    place() {
      const on = this.buttons.find((b) => b.getAttribute('aria-pressed') === 'true');
      if (!on || !on.offsetWidth) return;
      this.thumb.style.width = on.offsetWidth + 'px';
      this.thumb.style.transform = 'translateX(' + (on.offsetLeft - 3) + 'px)';
    }
  }
  return SegControl;
});

/* ---- js/ui/layer-stack.js ---- */
/**
 * LayerStack: the seven reference cards in the sidebar (L7 at the top).
 * Each card is an accordion button that expands with the layer's description,
 * facts, industry examples and what it contributes in the current scenario.
 * While a trace runs, the active layer is ringed (accent when encapsulating,
 * success when decapsulating) and the arrows between cards flip with the direction.
 *
 * Events: 'select' (layerNum | null)
 */
JB.module('pg.osiModel.LayerStack', (JB) => {
  const Component = JB.require('core.Component');
  const { esc, qs, qsa, replay } = JB.require('dom');

  class LayerStack extends Component {
    static defaults = { layers: null };

    init() {
      const L = this.opts.layers;
      this.el.innerHTML = L.list.map((l, i) => this.card(l) + (i < L.list.length - 1 ? '<li class="osi-arrow" aria-hidden="true"><i class="fa-solid fa-arrow-down"></i></li>' : '')).join('');
      this.open = null;
      this.listen(this.el, 'click', '.osi-layer-head', (e, b) => {
        const n = +b.closest('.osi-layer').dataset.layer;
        this.select(this.open === n ? null : n);
        this.emit('select', this.open);
      });
    }

    card(l) {
      const id = 'osi-layer-' + l.num;
      return '<li class="osi-layer" data-layer="' + l.num + '" style="--lc:var(--osi-l' + l.num + ')">' +
        '<button type="button" class="osi-layer-head" id="' + id + '-btn" aria-expanded="false" aria-controls="' + id + '-body">' +
          '<span class="osi-num">L' + l.num + '</span>' +
          '<span class="osi-layer-txt"><b>' + esc(l.name) + '</b><small>' + esc(l.label) + '</small></span>' +
          '<span class="osi-layer-pdu">' + esc(l.pdu.split(' / ')[0]) + '</span>' +
          '<i class="fa-solid fa-chevron-down osi-chev" aria-hidden="true"></i>' +
        '</button>' +
        '<div class="osi-layer-body" id="' + id + '-body" role="region" aria-labelledby="' + id + '-btn">' +
          '<div class="osi-layer-inner">' +
            '<p>' + esc(l.desc) + '</p>' +
            '<dl class="osi-facts">' +
              '<div><dt>PDU</dt><dd>' + esc(l.pdu) + '</dd></div>' +
              '<div><dt>Addressing</dt><dd>' + esc(l.addressing) + '</dd></div>' +
              '<div><dt>Devices</dt><dd>' + esc(l.devices) + '</dd></div>' +
            '</dl>' +
            '<div class="jb-label">Industry examples</div>' +
            '<div class="osi-examples">' + l.examples.map((x) => '<span class="jb-tag">' + esc(x) + '</span>').join('') + '</div>' +
            '<div class="osi-trace" data-trace></div>' +
          '</div>' +
        '</div>' +
      '</li>';
    }

    item(n) { return qs('.osi-layer[data-layer="' + n + '"]', this.el); }

    /** Expand one card (accordion) or collapse all with null. */
    select(n, opts) {
      if (n === this.open && !(opts && opts.force)) return;
      qsa('.osi-layer', this.el).forEach((li) => {
        const on = +li.dataset.layer === n;
        li.classList.toggle('is-open', on);
        li.querySelector('.osi-layer-head').setAttribute('aria-expanded', String(on));
      });
      this.open = n;
      const li = n && this.item(n);
      if (li && !(opts && opts.noScroll)) {
        const box = this.el, top = li.offsetTop; // .osi-stack is position: relative
        if (top < box.scrollTop || top + 60 > box.scrollTop + box.clientHeight) box.scrollTo({ top: Math.max(0, top - 8), behavior: JB.dom.prefersReducedMotion() ? 'auto' : 'smooth' });
      }
    }

    focus(n) { const li = this.item(n); if (li) li.querySelector('.osi-layer-head').focus({ preventScroll: true }); }

    /** "In this trace" line for every card. */
    setScenario(scenario) {
      for (let n = 1; n <= 7; n++) {
        const def = scenario.levels[n];
        const bytes = def.virtual ? 'adds no bytes' : (def.wire ? def.header + ' B preamble + SFD' : def.header + ' B header' + (def.trailer ? ' + ' + def.trailer + ' B trailer' : ''));
        const el = qs('[data-trace]', this.item(n));
        el.innerHTML = '<span class="jb-label">In this ' + esc(scenario.short) + ' trace</span><b>' + esc(def.name) + '</b> · ' + esc(n === 7 ? 'the message itself' : bytes) + '<small>' + esc(def.note) + '</small>';
      }
    }

    /** Highlight the active layer; mode 'encap' | 'decap'; direction 'down' | 'up' | null. */
    highlight(n, mode, direction) {
      qsa('.osi-layer', this.el).forEach((li) => {
        const on = +li.dataset.layer === n;
        const was = li.dataset.active;
        if (on) { li.dataset.active = mode || 'encap'; if (was !== li.dataset.active) replay(li.querySelector('.osi-num'), 'osi-bump'); }
        else delete li.dataset.active;
      });
      this.el.classList.toggle('dir-up', direction === 'up');
      this.el.classList.toggle('dir-down', direction === 'down');
    }
  }
  return LayerStack;
});

/* ---- js/ui/fiber-link/kit.js ---- */
/** Shared by the parts of fiber-link.js. */
JB.module('pg.osiModel.parts.FiberLinkKit', () => {
  const NS = 'http://www.w3.org/2000/svg';

  function svg(tag, attrs) {
    const el = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach((k) => el.setAttribute(k, attrs[k]));
    return el;
  }

  return { svg };
});

/* ---- js/ui/fiber-link/light.js ---- */
/** Pulses of light. */
JB.module('pg.osiModel.parts.FiberLinkLight', (JB) => {
  const Component = JB.require('core.Component');
  const dwdm = JB.require('pg.osiModel.dwdm');
  const { svg } = JB.require('pg.osiModel.parts.FiberLinkKit');

  class FiberLinkLight extends Component {
    /** Fire one DWDM burst across the link. */
    burst(dir, speed, seed) {
      if (JB.dom.prefersReducedMotion()) return;
      const plan = dwdm.plan({ seed: seed || 1 });
      const s = speed || 1, w = this.w, h = this.h, core = h - 8;
      plan.forEach((p) => {
        const len = Math.round((p.jumbo ? 0.34 : 0.15) * w) + 8;
        const thick = p.jumbo ? 2.6 : 1.4;
        const r = svg('rect', { x: 0, y: 4 + p.lane * (core - thick), width: len, height: thick, rx: thick / 2, fill: 'url(#osi-wl-' + p.channel + '-' + dir + ')' });
        this.pulses.append(r);
        const from = dir === 'fwd' ? -len : w, to = dir === 'fwd' ? w : -len;
        const a = r.animate([{ transform: 'translateX(' + from + 'px)' }, { transform: 'translateX(' + to + 'px)' }],
          { duration: p.duration / s, delay: p.delay / s, easing: 'cubic-bezier(0.47, 0, 0.745, 0.715)', fill: 'both' });
        this.anims.push(a);
        a.onfinish = () => { r.remove(); this.anims = this.anims.filter((x) => x !== a); };
      });
    }

    pause() { this.anims.forEach((a) => a.pause()); }
    resume() { this.anims.forEach((a) => a.play()); }
    clear() { this.anims.forEach((a) => a.cancel()); this.anims = []; this.pulses.replaceChildren(); }
    get pulseCount() { return this.pulses.childElementCount; }
  }

  return FiberLinkLight;
});

/* ---- js/ui/fiber-link.js ---- */
/**
 * FiberLink: the physical link between the two hosts, drawn in SVG.
 * While a frame is on the wire it fires DWDM light pulses (planned by the pure
 * pg.osiModel.dwdm planner) with the Web Animations API, plus moving direction chevrons.
 *
 * Every SVG colour is read from a design token (`data-fill` / `data-stroke` /
 * `data-stop` hold the token name) and repainted on JB.theme.onChange.
 * Reduced motion: no pulses; the core simply lights up while transmitting.
 */
JB.module('pg.osiModel.FiberLink', (JB) => {
  const { svg } = JB.require('pg.osiModel.parts.FiberLinkKit');
  const FiberLinkLight = JB.require('pg.osiModel.parts.FiberLinkLight');

  const token = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

  class FiberLink extends FiberLinkLight {
    static defaults = { wavelengths: [], height: 22 };

    init() {
      this.anims = [];
      this.root = svg('svg', { class: 'osi-fiber', 'aria-hidden': 'true', focusable: 'false' });
      const defs = svg('defs');
      this.opts.wavelengths.forEach((w, i) => {
        ['fwd', 'back'].forEach((dir) => {
          const g = svg('linearGradient', { id: 'osi-wl-' + i + '-' + dir, x1: dir === 'fwd' ? '0' : '1', x2: dir === 'fwd' ? '1' : '0', y1: '0', y2: '0' });
          g.append(svg('stop', { offset: '0', 'stop-opacity': '0', 'data-stop': w.token }), svg('stop', { offset: '0.75', 'stop-opacity': '0.85', 'data-stop': w.token }), svg('stop', { offset: '1', 'stop-opacity': '1', 'data-stop': w.token }));
          defs.append(g);
        });
      });
      this.pipe = svg('rect', { class: 'osi-fiber-pipe', 'data-fill': '--jb-bg', 'data-stroke': '--jb-line-strong' });
      this.core = svg('line', { class: 'osi-fiber-core', 'data-stroke': '--jb-accent' });
      this.chevrons = svg('path', { class: 'osi-fiber-chev', 'data-stroke': '--jb-accent', fill: 'none' });
      this.pulses = svg('g', { class: 'osi-fiber-pulses' });
      this.root.append(defs, this.pipe, this.core, this.pulses, this.chevrons);
      this.el.append(this.root);
      this.observe(new ResizeObserver(() => this.layout())).observe(this.el);
      this.subscribe(JB.theme, 'change', () => this.repaint());
      this.layout();
      this.repaint();
    }

    layout() {
      const w = Math.max(20, this.el.clientWidth), h = this.opts.height;
      this.w = w; this.h = h;
      this.root.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
      this.root.setAttribute('width', w);
      this.root.setAttribute('height', h);
      Object.entries({ x: 1, y: 1, width: w - 2, height: h - 2, rx: (h - 2) / 2 }).forEach(([k, v]) => this.pipe.setAttribute(k, v));
      Object.entries({ x1: h / 2, x2: w - h / 2, y1: h / 2, y2: h / 2 }).forEach(([k, v]) => this.core.setAttribute(k, v));
      let d = '';
      for (let x = h; x < w - h; x += 18) d += 'M' + x + ' ' + (h / 2 - 3.5) + 'l3.5 3.5l-3.5 3.5';
      this.chevrons.setAttribute('d', d);
    }

    /** Re-read every token-driven colour (called on theme change). */
    repaint() {
      this.root.querySelectorAll('[data-fill]').forEach((el) => el.setAttribute('fill', token(el.dataset.fill)));
      this.root.querySelectorAll('[data-stroke]').forEach((el) => el.setAttribute('stroke', token(el.dataset.stroke)));
      this.root.querySelectorAll('[data-stop]').forEach((el) => el.setAttribute('stop-color', token(el.dataset.stop)));
      this.palette = this.opts.wavelengths.map((w) => token(w.token));
    }

    /** Light the link for a direction ('fwd' | 'back') or switch it off (null). */
    setActive(dir) {
      this.root.classList.toggle('is-fwd', dir === 'fwd');
      this.root.classList.toggle('is-back', dir === 'back');
      this.root.classList.toggle('is-on', !!dir);
    }

    destroy() { this.clear(); super.destroy(); }
  }
  return FiberLink;
});

/* ---- js/ui/topology/token.js ---- */
/** The travelling message. */
JB.module('pg.osiModel.parts.TopologyToken', (JB) => {
  const Component = JB.require('core.Component');
  const timeline = JB.require('pg.osiModel.timeline');
  const { qsa, replay, prefersReducedMotion } = JB.require('dom');
  const { clamp, ease, formatNumber } = JB.require('math');

  const BUSY = { decap: 'busy' };
  const OK = { process: 1, respond: 1, return: 1, deliver: 1, render: 1 };

  class TopologyToken extends Component {
    anchor(name) { if (this.dirty || !this.anchors) this.measure(); return this.anchors[name] || this.anchors['client-app']; }

    /* ---------- per-frame render ---------- */
    render(step, t) {
      this.step = step; this.t = t || 0;
      const phase = step ? step.phase : 'idle';
      const reduce = prefersReducedMotion();

      // Browser (Host A)
      const len = this.scenario ? this.scenario.url.length : 0;
      let bstate = 'standby', url = '';
      if (phase === 'input') { url = this.scenario.url.slice(0, Math.ceil(clamp(t / 0.7, 0, 1) * len)); }
      else if (step) { url = this.scenario.url; bstate = phase === 'render' && (t > 0.3 || reduce) ? 'page' : 'loading'; }
      this.set('browser', bstate, () => { this.browser.dataset.state = bstate; });
      if (this.url.textContent !== url) this.url.textContent = url;
      this.browser.classList.toggle('is-typing', phase === 'input' && t < 0.85);
      this.set('sent', phase === 'input' && t >= 0.85, (v) => { if (v) replay(this.url.parentNode, 'osi-sent'); });

      // Server rack (Host B)
      const rstate = BUSY[phase] || (OK[phase] ? 'ok' : 'idle');
      this.set('rack', rstate, () => { this.rack.dataset.state = rstate; });

      // Link
      const dir = phase === 'transit' ? 'fwd' : phase === 'return' ? 'back' : null;
      this.set('link', dir, () => this.link.setActive(dir));

      // Ladders
      const rs = timeline.rungState(step, t);
      ['client', 'server'].forEach((side) => {
        const st = rs[side];
        this.set('rung-' + side, JSON.stringify(st), () => {
          this.ladders[side].dataset.mode = st.mode || '';
          qsa('.osi-rung', this.ladders[side]).forEach((r) => {
            const n = +r.dataset.layer;
            const active = n === st.active;
            if (active && !r.classList.contains('is-active')) replay(r, 'osi-bump');
            r.classList.toggle('is-active', active);
            r.classList.toggle('is-done', st.done.includes(n));
            if (active) r.setAttribute('aria-current', 'step'); else r.removeAttribute('aria-current');
          });
        });
      });

      // PDU token
      const pdu = timeline.pduAt(step, t);
      const visible = !!(step && pdu && phase !== 'input');
      this.packet.classList.toggle('is-visible', visible);
      if (!visible) return;
      this.set('pdu', pdu, () => this.paintToken(pdu, step));
      const from = this.anchor(step.from), to = this.anchor(step.to);
      let e;
      if (phase === 'transit' || phase === 'return') e = ease.inOutCubic(t);
      else if (step.frames) e = clamp((t * step.frames.length - 0.5) / (step.frames.length - 1), 0, 1);
      else if (phase === 'render') e = ease.inOutCubic(clamp(t / 0.6, 0, 1));
      else e = ease.inOutCubic(clamp(t / 0.45, 0, 1));
      if (reduce && !step.frames) e = 1;
      const x = from.x + (to.x - from.x) * e, y = from.y + (to.y - from.y) * e;
      const scale = phase === 'render' ? 1 - 0.6 * e : 1;
      this.packet.style.transform = 'translate(' + (x - this.pw / 2).toFixed(1) + 'px,' + (y - this.th / 2).toFixed(1) + 'px) scale(' + scale.toFixed(3) + ')';
      this.packet.style.opacity = phase === 'render' ? String(1 - e) : '1';
    }

    /** Run fn only when the value under key changes (keeps per-frame work tiny). */
    set(key, value, fn) { if (this.keys[key] === value) return; this.keys[key] = value; fn(value); }

    paintToken(pdu, step) {
      const rings = pdu.levels.filter((l) => l.layer < 7 && !l.wire && !l.virtual);
      this.token.style.boxShadow = rings.map((l, i) => '0 0 0 ' + (i + 1) * 3 + 'px var(--osi-l' + l.layer + ')').join(', ') || 'none';
      this.packet.classList.toggle('is-bits', pdu.has(1));
      this.packet.classList.toggle('is-locked', pdu.encrypted);
      this.packet.classList.toggle('is-response', !!step.response);
      const name = step.response && !pdu.depth ? (this.scenario.response.tag || 'Data') : pdu.name;
      const text = name + ' · ' + formatNumber(pdu.wireBytes) + ' B';
      if (this.tag.textContent !== text) { this.tag.textContent = text; replay(this.tag, 'osi-bump'); }
      this.dirty = true;
    }
  }

  return TopologyToken;
});

/* ---- js/ui/topology/hosts.js ---- */
/** The two hosts of a scenario. */
JB.module('pg.osiModel.parts.TopologyHosts', (JB) => {
  const { esc, qsa, replay } = JB.require('dom');
  const TopologyToken = JB.require('pg.osiModel.parts.TopologyToken');

  class TopologyHosts extends TopologyToken {
    setScenario(s) {
      this.scenario = s;
      this.$('osi-client-label').textContent = s.client.label;
      this.$('osi-server-label').textContent = s.server.label;
      this.$('osi-server-ip').textContent = s.server.ip;
      const p = this.opts.copy.browser.portfolio;
      this.$('osi-page').dataset.kind = s.id === 'dns' ? 'answer' : 'site';
      this.$('osi-page').innerHTML = s.id === 'dns'
        ? '<div class="osi-dns-answer"><span class="jb-label">Answer · NOERROR</span><b class="jb-mono">' + esc(s.url) + '</b><span class="osi-dns-a"><span class="jb-tag">A</span><b class="jb-mono">185.199.108.153</b></span><small class="jb-mono">TTL 3600 s · ' + esc(s.server.ip) + '</small></div>'
        : '<div class="osi-site">' +
            '<div class="osi-site-nav"><img src="' + esc(p.logo) + '" alt="" width="62" height="20"><span>' + p.nav.map((n) => '<i>' + esc(n) + '</i>').join('') + '</span></div>' +
            '<div class="osi-site-hero">' +
              '<span class="osi-site-role"><i></i>' + esc(p.role) + '</span>' +
              '<h4>' + esc(p.lead) + '<br><b>' + esc(p.name) + '</b></h4>' +
              '<p>' + esc(p.blurb) + '</p>' +
              '<span class="osi-site-cta"><u>' + esc(p.primary) + '</u><u class="alt">' + esc(p.secondary) + ' <i class="fa-solid fa-file-pdf" aria-hidden="true"></i></u></span>' +
            '</div>' +
            '<div class="osi-site-stats">' + p.stats.map((x) => '<div><b>' + esc(x[0]) + '</b><span>' + esc(x[1]) + '</span></div>').join('') + '</div>' +
          '</div>';
      this.keys = {};
      this.render(null, 0);
    }

    setClientIp(ip) { const el = this.$('osi-client-ip'); el.textContent = ip; replay(el, 'osi-bump'); }

    /* ---------- anchors ---------- */
    measure() {
      const nr = this.el.getBoundingClientRect();
      const pw = this.packet.offsetWidth, tw = this.token.offsetWidth, th = (this.token.offsetTop + this.token.offsetHeight / 2) * 2;
      const gap = 6 + tw / 2;
      const A = {};
      ['client', 'server'].forEach((side) => {
        qsa('.osi-rung', this.ladders[side]).forEach((r) => {
          const b = r.getBoundingClientRect();
          A[side + '-' + r.dataset.layer] = { x: side === 'client' ? b.right - nr.left + gap : b.left - nr.left - gap, y: b.top - nr.top + b.height / 2 };
        });
      });
      const br = this.browser.getBoundingClientRect();
      A['client-app'] = { x: br.left - nr.left + br.width / 2, y: br.bottom - nr.top - th / 2 - 6 };
      this.anchors = A; this.pw = pw; this.th = th; this.dirty = false;
    }
  }

  return TopologyHosts;
});

/* ---- js/ui/topology.js ---- */
/**
 * Topology: the network stage. Two hosts (a browser and a server rack), their
 * protocol stacks ("ladders"), the fiber link between them, and the PDU token
 * that travels down the client stack, across the wire and up the server stack.
 *
 * Rendering is a pure function of (step, t): render() is called every frame from
 * the transmission's 'progress' event, so pausing, scrubbing and stepping back
 * all just work. Discrete effects (light bursts, flashes) happen in onStep().
 *
 * Events: 'select' (layerNum) when a ladder rung is clicked.
 */
JB.module('pg.osiModel.Topology', (JB) => {
  const FiberLink = JB.require('pg.osiModel.FiberLink');
  const { esc, qs, replay } = JB.require('dom');
  const TopologyHosts = JB.require('pg.osiModel.parts.TopologyHosts');

  const SITE_W = 460; // px: design width of the mini portfolio page

  class Topology extends TopologyHosts {
    static defaults = { layers: null, copy: null };

    init() {
      const { layers, copy } = this.opts;
      this.$ = (id) => qs('#' + id, this.el.ownerDocument);
      this.browser = this.$('osi-browser');
      this.rack = this.$('osi-rack');
      this.packet = this.$('osi-packet');
      this.token = qs('.osi-token', this.packet);
      this.tag = this.$('osi-tag');
      this.url = this.$('osi-url');
      this.ladders = { client: this.$('osi-ladder-client'), server: this.$('osi-ladder-server') };
      Object.values(this.ladders).forEach((ol) => {
        ol.innerHTML = layers.list.map((l) => '<li><button type="button" class="osi-rung" data-layer="' + l.num + '" style="--lc:var(--osi-l' + l.num + ')" aria-label="Layer ' + l.num + ', ' + esc(l.name) + '"><span class="osi-rung-num">L' + l.num + '</span><span class="osi-rung-name">' + esc(l.name) + '</span></button></li>').join('');
      });
      this.listen(this.el, 'click', '.osi-rung', (e, b) => this.emit('select', +b.dataset.layer));
      this.$('osi-standby-text').textContent = copy.browser.standby;
      this.$('osi-loading-text').textContent = copy.browser.loading;
      this.$('osi-zone-client').innerHTML = 'Encapsulation<span class="osi-zone-name"> · ' + esc(copy.zones.client) + '</span>';
      this.$('osi-zone-server').innerHTML = 'Decapsulation<span class="osi-zone-name"> · ' + esc(copy.zones.server) + '</span>';
      this.$('osi-lambdas').innerHTML = copy.wavelengths.map((w) => '<li style="--c:var(' + esc(w.token) + ')" data-tip="DWDM channel ' + esc(w.thz) + ' THz"><i></i>' + esc(w.thz) + '</li>').join('');
      this.link = new FiberLink(this.$('osi-link'), { wavelengths: copy.wavelengths }).mount();
      this.addCleanup(() => this.link.destroy());
      this.dirty = true;
      this.observe(new ResizeObserver(() => { this.dirty = true; this.render(this.step, this.t); })).observe(this.el);
      // The rendered page is laid out at a fixed desktop width, then scaled to the browser viewport (like a real zoomed-out preview).
      const view = this.$('osi-page').parentElement, page = this.$('osi-page');
      const fit = () => page.style.setProperty('--osi-s', String(Math.max(0.2, view.clientWidth / SITE_W)));
      this.observe(new ResizeObserver(fit)).observe(view);
      fit();
      this.keys = {};
    }

    /* ---------- discrete effects when a step begins ---------- */
    onStep(step, info) {
      this.dirty = true;
      this.link.clear();
      if (!step || info.instant) return;
      if (step.phase === 'transit' || step.phase === 'return') {
        this.link.burst(step.phase === 'transit' ? 'fwd' : 'back', info.speed, step.pdu.wireBytes);
      }
      if (step.phase === 'encap' && step.layer === 1) replay(this.token, 'osi-shake');
      if (step.phase === 'process') replay(this.rack, 'osi-flash');
      if (step.phase === 'render') replay(this.browser, 'osi-flash');
    }

    pause() { this.link.pause(); }
    resume() { this.link.resume(); }
  }
  return Topology;
});

/* ---- js/ui/pdu-view/kit.js ---- */
/** Shared by the parts of pdu-view.js. */
JB.module('pg.osiModel.parts.PduViewKit', (JB) => {
  const { formatNumber } = JB.require('math');

  const B = (n) => formatNumber(n) + ' B';

  return { B };
});

/* ---- js/ui/pdu-view/markup.js ---- */
/** Markup of the nested boxes. */
JB.module('pg.osiModel.parts.PduViewMarkup', (JB) => {
  const Component = JB.require('core.Component');
  const Pdu = JB.require('pg.osiModel.Pdu');
  const { esc } = JB.require('dom');
  const { B } = JB.require('pg.osiModel.parts.PduViewKit');

  class PduViewMarkup extends Component {
    payloadHTML(pdu) {
      const p = pdu.payload;
      const enc = pdu.encrypted;
      const text = enc ? Pdu.cipher(p.text, p.bytes, 18) : String(p.text).replace(/\r\n/g, ' ⏎ ').replace(/( ⏎ )+$/, '');
      return '<div class="osi-payload' + (enc ? ' is-enc' : '') + '"><i class="fa-solid ' + (enc ? 'fa-lock' : 'fa-file-lines') + '" aria-hidden="true"></i>' +
        '<code title="' + esc(enc ? 'Ciphertext: unreadable without the session keys' : p.text) + '">' + esc(text) + '</code><em>' + B(p.bytes) + '</em></div>';
    }

    levelHTML(l, inner, pdu) {
      const cls = 'osi-lv' + (l.virtual ? ' is-virtual' : '') + (l.wire ? ' is-wire' : '') + (this.selected === l.layer ? ' is-selected' : '');
      const size = l.layer === 7 ? B(l.total) + ' msg' : l.virtual ? '0 B' : B(l.header);
      const seg = l.segments > 1 ? ' · seg 1/' + l.segments : '';
      const bits = l.wire ? '<code class="osi-bitline" aria-hidden="true">' + Pdu.PREAMBLE.slice(-16) + ' ' + Pdu.bits(pdu.size, 40) + '</code>' : '';
      const trail = l.trailer ? '<span class="osi-lv-trail">' + (l.layer === 2 ? 'FCS' : 'Tag') + ' · ' + B(l.trailer) + '</span>' : '';
      const pad = l.padding ? '<span class="osi-lv-trail is-pad">Pad · ' + B(l.padding) + '</span>' : '';
      return '<div class="' + cls + '" data-layer="' + l.layer + '" style="--lc:var(--osi-l' + l.layer + ')">' +
        '<button type="button" class="osi-lv-tab" data-layer="' + l.layer + '" aria-label="Layer ' + l.layer + ' ' + esc(l.name) + ', ' + size + '"><b>L' + l.layer + '</b><span>' + esc(l.name) + seg + '</span><em>' + size + '</em></button>' +
        bits + '<div class="osi-lv-body">' + inner + '</div>' + (trail || pad ? '<div class="osi-lv-trails">' + pad + trail + '</div>' : '') +
      '</div>';
    }

    html(pdu) {
      if (!pdu) return '<div class="jb-empty osi-nest-empty"><i class="fa-solid fa-box-open" aria-hidden="true"></i><span>' + esc(this.opts.emptyText) + '</span></div>';
      let h = this.payloadHTML(pdu);
      pdu.levels.forEach((l) => { h = this.levelHTML(l, h, pdu); });
      return h;
    }
  }

  return PduViewMarkup;
});

/* ---- js/ui/pdu-view.js ---- */
/**
 * PduView: the encapsulation view. Each level is drawn as a box that literally
 * wraps the levels inside it (L1 outermost, the application payload innermost),
 * with the header as a tab on top and trailers (TLS tag, Ethernet FCS) at the end.
 *
 * render(pdu, { animate, duration }) diffs against what is on screen:
 *   one level added   → the new box inflates around the old content (wrap)
 *   one level removed → the outer box deflates away, then is dropped (unwrap)
 *   anything else     → plain re-render (seek, scenario switch, reduced motion)
 *
 * Events: 'select' (layerNum) when a header tab is clicked.
 */
JB.module('pg.osiModel.PduView', (JB) => {
  const { qs, replay, prefersReducedMotion } = JB.require('dom');
  const { B } = JB.require('pg.osiModel.parts.PduViewKit');
  const PduViewMarkup = JB.require('pg.osiModel.parts.PduViewMarkup');

  const samePayload = (a, b) => !!(a && b && a.payload.text === b.payload.text && a.payload.bytes === b.payload.bytes);

  class PduView extends PduViewMarkup {
    static defaults = { meta: null, emptyText: 'Press Send request to build a packet.' };

    init() {
      this.shown = undefined;
      this.selected = null;
      this.listen(this.el, 'click', '.osi-lv-tab', (e, b) => this.emit('select', +b.dataset.layer));
      this.render(null);
    }

    paint(pdu) {
      this.el.innerHTML = this.html(pdu);
      this.shown = pdu;
      const meta = this.opts.meta;
      if (meta) meta.textContent = pdu ? (pdu.depth ? pdu.name + ' · ' + B(pdu.wireBytes) + (pdu.depth ? ' · ' + pdu.depth + ' level' + (pdu.depth > 1 ? 's' : '') : '') : 'payload · ' + B(pdu.size)) : 'empty';
    }

    select(n) {
      this.selected = n;
      this.el.querySelectorAll('.osi-lv').forEach((el) => el.classList.toggle('is-selected', +el.dataset.layer === n));
    }

    render(pdu, opts) {
      if (pdu === this.shown) return;
      const o = opts || {};
      if (this._exit) { clearTimeout(this._exitTimer); this._exit.cancel(); this._exit = null; this.paint(this.shown); }
      const prev = this.shown;
      const dur = Math.max(140, Math.min(560, o.duration || 450));
      const animate = o.animate && !prefersReducedMotion() && samePayload(prev, pdu);

      if (animate && pdu.depth === prev.depth + 1) {               // wrap
        this.paint(pdu);
        const outer = this.el.firstElementChild;
        const cs = getComputedStyle(outer);
        outer.animate([{ padding: '0px', borderColor: 'transparent', backgroundColor: 'transparent', boxShadow: '0 0 0 0 transparent' },
          { padding: cs.padding, borderColor: cs.borderColor, backgroundColor: cs.backgroundColor, boxShadow: '0 0 0 6px color-mix(in srgb, ' + cs.borderColor + ' 30%, transparent)', offset: 0.7 },
          { padding: cs.padding, borderColor: cs.borderColor, backgroundColor: cs.backgroundColor, boxShadow: '0 0 0 0 transparent' }],
          { duration: dur, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
        qs('.osi-lv-tab', outer).animate([{ opacity: 0, transform: 'translateY(-8px) scale(0.85)' }, { opacity: 1, transform: 'none' }], { duration: dur, easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)' });
        if (pdu.outer.encrypts) replay(qs('.osi-payload', this.el), 'osi-flip');
        return;
      }
      if (animate && pdu.depth === prev.depth - 1) {               // unwrap
        const outer = this.el.firstElementChild;
        const cs = getComputedStyle(outer);
        qs('.osi-lv-tab', outer).animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(-8px) scale(0.85)' }], { duration: dur * 0.6, fill: 'forwards' });
        this._exit = outer.animate([{ padding: cs.padding, borderColor: cs.borderColor, backgroundColor: cs.backgroundColor }, { padding: '0px', borderColor: 'transparent', backgroundColor: 'transparent' }],
          { duration: dur, easing: 'cubic-bezier(0.7, 0, 0.84, 0)', fill: 'forwards' });
        this.shown = pdu;
        const exit = this._exit;
        const finish = () => {
          clearTimeout(this._exitTimer);
          if (this._exit !== exit) return;                 // superseded by a newer render
          this._exit = null;
          const keep = this.shown; this.shown = undefined; this.render(keep);
          if (prev.outer.encrypts) replay(qs('.osi-payload', this.el), 'osi-flip');
        };
        exit.onfinish = finish;
        this._exitTimer = setTimeout(finish, dur + 120);  // frames can be throttled (background tabs)
        return;
      }
      this.paint(pdu);
      if (o.animate && pdu && !samePayload(prev, pdu)) replay(this.el.querySelector('.osi-payload'), 'osi-pop');
    }
  }
  return PduView;
});

/* ---- js/ui/inspector/console.js ---- */
/** Wire view and console. */
JB.module('pg.osiModel.parts.InspectorConsole', (JB) => {
  const Component = JB.require('core.Component');
  const Pdu = JB.require('pg.osiModel.Pdu');
  const { formatNumber, round } = JB.require('math');

  class InspectorConsole extends Component {
    setConsole(c, tone) {
      this.ui.dot.dataset.tone = tone || c.tone || 'idle';
      if (tone && /^l\d$/.test(tone)) this.ui.dot.style.setProperty('--tone', 'var(--osi-' + tone + ')'); else this.ui.dot.style.removeProperty('--tone');
      this.put('status', this.ui.status, c.status);
      this.put('pduId', this.ui.pduId, c.pdu);
      this.put('detail', this.ui.detail, '“' + c.detail + '”', 'osi-fade');
    }

    /** Wire statistics for the PDU on screen (null clears). */
    setWire(pdu) {
      const u = this.ui;
      if (!pdu) {
        this.put('bytes', u.bytes, '0'); this.put('over', u.over, '0'); this.put('eff', u.eff, '–');
        this.put('mtu', u.mtuText, '0 / 1,500 B'); u.meter.style.setProperty('--v', '0%'); u.seg.textContent = 'No transport header yet';
        return;
      }
      this.put('bytes', u.bytes, formatNumber(pdu.wireBytes));
      this.put('over', u.over, formatNumber(pdu.overhead) + ' B');
      this.put('eff', u.eff, pdu.depth ? round(pdu.efficiency * 100) + '%' : '100%');
      const l3 = pdu.level(3);
      const ip = l3 ? l3.total : 0;
      this.put('mtu', u.mtuText, formatNumber(ip) + ' / ' + formatNumber(Pdu.MTU) + ' B');
      u.meter.style.setProperty('--v', Math.min(100, (ip / Pdu.MTU) * 100).toFixed(1) + '%');
      u.meter.style.setProperty('--meter', ip > Pdu.MTU ? 'var(--jb-danger)' : ip >= Pdu.MTU ? 'var(--jb-warning)' : 'var(--jb-accent)');
      const l4 = pdu.level(4);
      u.seg.textContent = !l4 ? 'No transport header yet' : l4.segments > 1 ? 'Segment 1 of ' + l4.segments + ' · data split at the 1,460 B MSS' : 'Fits in one ' + Pdu.nameFor(4, l4).toLowerCase() + (ip ? ' · no fragmentation' : '');
    }

    log(text, tone, ms) {
      const row = document.createElement('div');
      row.className = tone || 'info';
      row.innerHTML = '<time>' + (ms / 1000).toFixed(1).padStart(4, ' ') + 's</time><span></span>';
      row.lastChild.textContent = text;
      this.ui.log.append(row);
      while (this.ui.log.children.length > 80) this.ui.log.firstChild.remove();
      this.ui.log.scrollTop = this.ui.log.scrollHeight;
    }

    clearLog() { this.ui.log.replaceChildren(); }
    get logCount() { return this.ui.log.children.length; }
  }

  return InspectorConsole;
});

/* ---- js/ui/inspector.js ---- */
/**
 * Inspector: the right-hand column.
 *   console   status dot + status / PDU id / narration (the original dashboard copy)
 *   header    every field of the selected layer's header in the current PDU
 *   wire      bytes on the wire, overhead, efficiency, IP packet vs MTU, TCP segments
 *   log       timestamped trace of every step (simulated time)
 * Changing values "pop" via JB.dom.replay so the eye catches what moved.
 */
JB.module('pg.osiModel.Inspector', (JB) => {
  const { esc, qs, replay } = JB.require('dom');
  const { formatNumber } = JB.require('math');
  const InspectorConsole = JB.require('pg.osiModel.parts.InspectorConsole');

  const STATUS_LABEL = { present: 'In this PDU', pending: 'Not added yet', stripped: 'Removed', virtual: 'No bytes' };

  class Inspector extends InspectorConsole {
    static defaults = { layers: null };

    init() {
      const $ = (id) => qs('#' + id, this.el);
      this.ui = {
        dot: $('osi-dot'), status: $('osi-status-text'), pduId: $('osi-pdu-id'), detail: $('osi-detail'),
        hdrBadge: $('osi-hdr-badge'), hdrTitle: $('osi-hdr-title'), fields: $('osi-fields'), note: $('osi-note'),
        bytes: $('osi-k-bytes'), over: $('osi-k-over'), eff: $('osi-k-eff'), mtuText: $('osi-mtu-text'), meter: $('osi-mtu-meter'), seg: $('osi-seg-text'),
        log: $('osi-log'),
      };
      this.vals = {};
      this.listen($('osi-log-clear'), 'click', () => { this.clearLog(); this.emit('log-cleared'); });
    }

    /** Set text, popping the element when the value actually changed. */
    put(key, el, text, cls) {
      if (this.vals[key] === text) return;
      const first = !(key in this.vals);
      this.vals[key] = text;
      el.textContent = text;
      if (!first) replay(el, cls || 'osi-bump');
    }

    /**
     * @param n       layer number
     * @param level   resolved level (from the live PDU or the scenario reference)
     * @param status  'present' | 'pending' | 'stripped'
     */
    showLevel(n, level, status) {
      const L = this.opts.layers.byNum(n);
      const st = level && level.virtual ? 'virtual' : status;
      this.ui.hdrBadge.innerHTML = '<span class="jb-badge ' + (st === 'present' ? 'accent' : st === 'stripped' ? 'danger' : '') + '">' + esc(STATUS_LABEL[st]) + '</span>';
      const size = level ? (level.layer === 7 ? formatNumber(level.total) + ' B message' : level.virtual ? '0 B' : formatNumber(level.header) + ' B' + (level.trailer ? ' + ' + level.trailer + ' B' : '')) : '';
      this.ui.hdrTitle.innerHTML = '<span class="osi-num" style="--lc:var(--osi-l' + n + ')">L' + n + '</span><span><b>' + esc(level ? level.name : L.name) + '</b><small>' + esc(L.name) + ' layer · ' + esc(size) + '</small></span>';
      const key = n + '|' + (level ? level.fields.map((f) => f.join('=')).join(';') : '');
      if (this.vals.fieldsKey !== key) {
        const prev = this.vals.fieldsMap || {};
        const map = {};
        this.ui.fields.innerHTML = (level ? level.fields : []).map(([k, v]) => { map[k] = v; return '<div' + (prev[k] != null && prev[k] !== v && this.vals.fieldsLayer === n ? ' class="osi-changed"' : '') + '><dt>' + esc(k) + '</dt><dd class="jb-mono">' + esc(v) + '</dd></div>'; }).join('');
        this.vals.fieldsKey = key; this.vals.fieldsMap = map; this.vals.fieldsLayer = n;
        replay(this.ui.fields, 'osi-fade');
      }
      this.ui.note.textContent = level ? level.note : '';
    }
  }
  return Inspector;
});

/* ---- js/main/clock.js ---- */
/** Time for the animation. */
JB.module('pg.osiModel.main.clock', (JB) => (app) => {
  Object.assign(app, { startClock, stopClock });

  function pump() {
    const now = performance.now();
    if (document.hidden) { app.lastT = now; return; }
    const dt = app.lastT ? Math.min(250, now - app.lastT) : 0;
    app.lastT = now;
    if (dt > 0) app.tx.tick(dt);
  }
  function startClock() {
    app.lastT = performance.now();
    app.stopTick = JB.core.ticker.add(pump);
    app.beat = setInterval(() => { if (performance.now() - app.lastT > 90) pump(); }, 100);
  }
  function stopClock() { app.stopTick(); app.stopTick = null; clearInterval(app.beat); app.lastT = 0; }
});

/* ---- js/main/render.js ---- */
/** Drawing one moment of the trace. */
JB.module('pg.osiModel.main.render', (JB) => (app) => {
  const { replay } = JB.dom;
  const M = JB.pg.osiModel;
  const { copy, timeline } = M;
  const fmt = JB.math.formatNumber;
  Object.assign(app, { idle, frame });

  /* ---------- rendering ---------- */
  const DECAP_SIDE = app.DECAP_SIDE = { decap: 1, process: 1, deliver: 1, render: 1 };
  app.LOG_TONE = { input: 'info', encap: 'info', transit: 'warn', return: 'warn' };

  function idle() {
    app.state.active = null;
    app.topo.render(null, 0);
    app.nest.render(null);
    app.insp.setConsole(copy.console.idle);
    app.insp.setWire(null);
    app.stack.highlight(null, null, null);
    setFlight(null, null);
    setBits(null);
    app.syncTransport();
    app.showInspector();
  }

  function frame(step, t) {
    app.topo.render(step, t);
    const pdu = timeline.pduAt(step, t);
    const per = step.frames ? step.duration / step.frames.length : 450;
    app.nest.render(pdu, { animate: !app.state.instant, duration: per / app.tx.speed });
    app.insp.setWire(pdu);
    setFlight(step, pdu);
    setBits(pdu && pdu.has(1) ? pdu : null);
    const L = timeline.layerAt(step, t);
    if (L !== app.state.active) {
      app.state.active = L;
      app.stack.highlight(L, DECAP_SIDE[step.phase] ? 'decap' : 'encap', timeline.directionOf(step));
      if (L && app.state.follow && app.tx.running && !app.state.selected) app.stack.select(L, { noScroll: false });
    }
    app.showInspector();
  }

  function setFlight(step, pdu) {
    const name = !pdu ? 'Nothing yet' : (step.phase === 'transit' || step.phase === 'return') ? 'Light pulses' : pdu.depth ? pdu.name : (step.response ? app.state.scenario.response.tag : 'Data');
    if (app.ui.flightName.textContent !== name) { app.ui.flightName.textContent = name; replay(app.ui.flightName, 'osi-bump'); }
    app.ui.flightBytes.textContent = pdu ? fmt(pdu.wireBytes) + ' B' : '0 B';
  }

  function setBits(pdu) {
    const text = pdu ? M.Pdu.PREAMBLE + ' ' + M.Pdu.bits(pdu.size, 96) : 'idle';
    if (app.ui.bitsText.textContent !== text) app.ui.bitsText.textContent = text;
    app.ui.bits.classList.toggle('is-live', !!pdu);
  }
});

/* ---- js/main/panels.js ---- */
/** Inspector, transport and scenario. */
JB.module('pg.osiModel.main.panels', (JB) => (app) => {
  const M = JB.pg.osiModel;
  const { layers, copy, timeline } = M;
  Object.assign(app, { loadScenario, showInspector, syncTransport });

  /* ---------- scenario ---------- */
  function loadScenario(s) {
    app.state.scenario = s;
    app.steps = timeline.build(s, layers, copy);
    app.starts = app.steps.reduce((acc, st, i) => { acc.push(i ? acc[i - 1] + app.steps[i - 1].duration : 0); return acc; }, []);
    app.refs = { request: M.Pdu.encapsulate(s, false)[6], response: M.Pdu.encapsulate(s, true)[6] };
    app.topo.setScenario(s);
    app.stack.setScenario(s);
    app.tx.load(app.steps);
    app.ui.scrub.max = String(app.steps.length - 1);
    app.idle();
  }

  /** Header inspector shows the layer the user opened, else the active layer, else L7. */
  function showInspector() {
    const n = app.state.selected || app.state.active || 7;
    const step = app.tx.step;
    const pdu = step ? timeline.pduAt(step, app.tx.t) : null;
    let level, status;
    if (pdu && pdu.has(n)) { level = pdu.level(n); status = 'present'; }
    else {
      level = (step && step.response ? app.refs.response : app.refs.request).level(n);
      status = step && (app.DECAP_SIDE[step.phase] || step.phase === 'deliver') ? 'stripped' : 'pending';
    }
    app.insp.showLevel(n, level, status);
    app.nest.select(n);
    app.state.shownLayer = n;
  }

  function syncTransport() {
    const s = app.tx.state, i = app.tx.index;
    const label = { idle: ['fa-play', 'Send request'], playing: ['fa-pause', 'Pause'], stepping: ['fa-pause', 'Pause'], paused: ['fa-play', 'Resume'], done: ['fa-rotate-right', 'Replay'] }[s];
    app.ui.play.innerHTML = '<i class="fa-solid ' + label[0] + '" aria-hidden="true"></i><span>' + label[1] + '</span>';
    app.ui.play.setAttribute('aria-pressed', String(app.tx.running));
    app.ui.status.dataset.state = s;
    app.ui.status.lastChild.textContent = s === 'done' && app.state.scenario.response.tag ? copy.status.done + ' · ' + app.state.scenario.response.tag : copy.status[s];
    app.ui.prev.disabled = i < 0;
    app.ui.next.disabled = i >= app.tx.last;
    app.ui.scrub.value = String(i);
    app.ui.scrub.style.setProperty('--fill', ((i + 1) / app.steps.length * 100).toFixed(1) + '%');
    const st = app.tx.step;
    app.ui.scrub.setAttribute('aria-valuetext', st ? 'Step ' + (i + 1) + ' of ' + app.steps.length + ': ' + st.label : 'Not started');
    app.ui.count.textContent = JB.math.pad(i + 1) + '/' + JB.math.pad(app.steps.length);
    app.ui.label.textContent = st ? st.label : 'Ready. Press Send request or Space.';
    app.ui.stage.classList.toggle('is-running', app.tx.running);
    document.body.classList.toggle('osi-running', app.tx.running);
  }
});

/* ---- js/main/actions.js ---- */
/** What the visitor can do. */
JB.module('pg.osiModel.main.actions', (JB) => (app) => {
  const M = JB.pg.osiModel;
  const { scenarios, copy } = M;

  /* ---------- actions ---------- */
  const act = app.act = {
    toggle() { const wasIdle = app.tx.state === 'idle' || app.tx.state === 'done'; app.tx.toggle(); if (wasIdle && app.tx.running) { if (app.tx.index === 0) app.insp.log('— new ' + app.state.scenario.short + ' trace —', 'info', 0); } },
    next() { if (!app.tx.next()) JB.toast('Already at the last step', { icon: 'fa-flag-checkered' }); },
    prev() { app.tx.prev(); },
    reset() { if (app.tx.state === 'idle') return; app.tx.reset(); JB.toast('Trace reset', { icon: 'fa-rotate-left' }); },
    seek(i) { app.tx.seek(i); },
    scenario(id) {
      const s = scenarios.byId(id);
      if (!s || s === app.state.scenario) return;
      app.loadScenario(s);
      app.scenarioSeg.set(s.id);
      app.store.set('scenario', s.id);
      app.insp.log('Scenario → ' + s.name, 'info', 0);
      JB.toast('Scenario: ' + s.name, { icon: s.icon });
    },
    cycleScenario() { const ids = scenarios.ids; act.scenario(ids[(ids.indexOf(app.state.scenario.id) + 1) % ids.length]); },
    speed(v) {
      app.tx.setSpeed(v);
      app.speedSeg.set(v);
      app.store.set('speed', v);
      JB.toast('Speed ' + v + '×', { icon: 'fa-gauge-high' });
    },
    cycleSpeed() { const sp = copy.speeds; act.speed(sp[(sp.indexOf(app.tx.speed) + 1) % sp.length]); },
    /** Open a layer card (user intent: pins the inspector to that layer). */
    select(n, opts) {
      if (n != null && (n < 1 || n > 7)) return;
      app.state.selected = n;
      app.stack.select(n);
      if (opts && opts.focus && n) app.stack.focus(n);
      app.showInspector();
    },
    step(dir) { const cur = app.state.selected || app.state.shownLayer || 7; act.select(Math.max(1, Math.min(7, cur + dir)), { focus: true }); },
    async lookupIp() {
      const btn = app.ui.ip;
      if (btn.disabled) return;
      btn.disabled = true;
      btn.classList.add('is-busy');
      const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
      const timer = setTimeout(() => ctrl && ctrl.abort(), copy.ipLookup.timeout);
      try {
        const r = await fetch(copy.ipLookup.url, { signal: ctrl && ctrl.signal, cache: 'no-store' });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        const data = await r.json();
        if (!data || typeof data.ip !== 'string' || !/^[0-9a-f.:]{3,45}$/i.test(data.ip)) throw new Error('Unexpected response');
        app.topo.setClientIp(data.ip);
        JB.toast('Public IP ' + data.ip + ': what servers see after NAT', { type: 'success' });
      } catch (err) {
        app.topo.setClientIp(copy.ipLookup.fallback);
        JB.toast('Could not reach the IP service; showing localhost', { type: 'error' });
      } finally {
        clearTimeout(timer);
        btn.disabled = false;
        btn.classList.remove('is-busy');
      }
    },
  };
});

/* ---- js/main/views.js ---- */
/** State, trace and views. */
JB.module('pg.osiModel.main.views', (JB) => (app) => {
  const { qs } = JB.dom;
  const M = JB.pg.osiModel;
  const { layers, scenarios, copy, Transmission } = M;

  const store = app.store = new JB.core.Store('jb.osi-model');

  /* ---------- state ---------- */
  const urlScenario = new URLSearchParams(location.search).get('scenario');
  const state = app.state = {
    scenario: scenarios.byId(urlScenario) || scenarios.byId(store.get('scenario')) || scenarios.byId(scenarios.DEFAULT),
    speed: copy.speeds.includes(store.get('speed')) ? store.get('speed') : 1,
    follow: store.get('follow', true) !== false,
    selected: null,     // layer the user opened (null = follow the trace)
    shownLayer: null,   // layer currently in the header inspector
    active: null,       // layer being processed right now
    instant: false,
  };
  app.steps = [];
  app.starts = [];
  app.refs = {};
  app.stopTick = null; // unsubscribe from JB.core.ticker while not running

  /*
   * Simulation clock. Frames come from the shared ticker, but time is measured
   * with performance.now() (capped per tick) instead of the ticker's 50 ms-clamped
   * dt, and a light heartbeat keeps time flowing when rAF is throttled (background
   * targets, low-power mode). Hidden tabs do not advance.
   */
  app.lastT = 0;
  app.beat = 0;

  /* ---------- core + views ---------- */
  app.tx = new Transmission([], { speed: state.speed });
  app.stack = new M.LayerStack(qs('#osi-stack'), { layers }).mount();
  app.topo = new M.Topology(qs('#osi-net'), { layers, copy }).mount();
  app.nest = new M.PduView(qs('#osi-nest'), { meta: qs('#osi-pdu-meta') }).mount();
  app.insp = new M.Inspector(qs('.osi-insp'), { layers }).mount();
  app.scenarioSeg = new M.SegControl(qs('#osi-scenario'), { options: scenarios.list.map((s) => ({ value: s.id, label: s.short, icon: s.icon, tip: s.tip })), value: state.scenario.id }).mount();
  app.speedSeg = new M.SegControl(qs('#osi-speed'), { options: copy.speeds.map((v) => ({ value: v, label: v + '×' })), value: state.speed }).mount();

  const ui = app.ui = {
    play: qs('#osi-play'), prev: qs('#osi-prev'), next: qs('#osi-next'), reset: qs('#osi-reset'),
    scrub: qs('#osi-scrub'), count: qs('#osi-step-count'), label: qs('#osi-step-label'),
    status: qs('#osi-status'), follow: qs('#osi-follow'), ip: qs('#osi-ip'),
    bits: qs('#osi-bits'), bitsText: qs('#osi-bits-text'), flightName: qs('#osi-flight-name'), flightBytes: qs('#osi-flight-bytes'),
    stage: qs('#osi-stage'),
  };
  ui.follow.checked = state.follow;
});

/* ---- js/main/events.js ---- */
/** Wiring trace, views and buttons. */
JB.module('pg.osiModel.main.events', (JB) => (app) => {
  const fmt = JB.math.formatNumber;

  /* ---------- core events ---------- */
  app.tx.on('step', (e) => {
    app.state.instant = e.instant;
    app.topo.onStep(e.step, { instant: e.instant, speed: app.tx.speed });
    const st = e.step;
    app.insp.setConsole(st.console, st.console.tone === 'layer' ? 'l' + st.layer : st.console.tone);
    if (!e.instant && e.direction > 0) app.insp.log(st.log, app.LOG_TONE[st.phase] || 'ok', app.starts[e.index]);
    app.syncTransport();
  });
  app.tx.on('progress', (e) => { if (e.step) app.frame(e.step, e.t); app.state.instant = false; });
  app.tx.on('state', (e) => {
    app.syncTransport();
    if (e.state === 'paused') app.topo.pause();
    if (e.state === 'playing' || e.state === 'stepping') app.topo.resume();
    if (app.tx.running && !app.stopTick) app.startClock();
    if (!app.tx.running && app.stopTick) app.stopClock();
  });
  app.tx.on('done', () => {
    const res = app.refs.response;
    JB.toast(app.state.scenario.response.tag + ' · round trip ' + (app.tx.total / 1000).toFixed(1) + ' s simulated · ' + fmt(res.wireBytes) + ' B frame back', { type: 'success' });
  });
  app.tx.on('reset', () => app.idle());

  /* ---------- inputs ---------- */
  app.ui.play.addEventListener('click', app.act.toggle);
  app.ui.prev.addEventListener('click', app.act.prev);
  app.ui.next.addEventListener('click', app.act.next);
  app.ui.reset.addEventListener('click', app.act.reset);
  app.ui.scrub.addEventListener('input', () => app.act.seek(+app.ui.scrub.value));
  app.ui.follow.addEventListener('change', () => { app.state.follow = app.ui.follow.checked; app.store.set('follow', app.state.follow); JB.toast(app.state.follow ? 'Following the active layer' : 'Follow off', { icon: 'fa-location-arrow' }); });
  app.ui.ip.addEventListener('click', app.act.lookupIp);
  app.scenarioSeg.on('change', app.act.scenario);
  app.speedSeg.on('change', app.act.speed);
  app.stack.on('select', (n) => { app.state.selected = n; app.showInspector(); });
  app.topo.on('select', (n) => app.act.select(n));
  app.nest.on('select', (n) => app.act.select(n));
});

/* ---- js/main/shortcuts.js ---- */
/** Keyboard shortcuts and the first picture. */
JB.module('pg.osiModel.main.shortcuts', (JB) => (app) => {
  const M = JB.pg.osiModel;
  const sc = JB.shortcuts;

  sc.register({ key: 'space', label: 'Send request / pause / resume', run: app.act.toggle });
  sc.register({ key: 'arrowright', label: 'Step forward', run: app.act.next });
  sc.register({ key: 'arrowleft', label: 'Step back', run: app.act.prev });
  sc.register({ key: 'arrowup', label: 'Previous layer (towards L7)', run: () => app.act.step(1) });
  sc.register({ key: 'arrowdown', label: 'Next layer (towards L1)', run: () => app.act.step(-1) });
  sc.register({ key: ['1', '2', '3', '4', '5', '6', '7'], label: 'Open layer 1–7', run: (e) => app.act.select(+e.key, { focus: true }) });
  sc.register({ key: 'escape', label: 'Close the open layer card', when: () => app.state.selected != null, run: () => app.act.select(null) });
  sc.register({ key: 'home', label: 'Jump to the start', run: () => app.tx.reset() });
  sc.register({ key: 'end', label: 'Jump to the end', run: () => app.act.seek(app.tx.last) });
  sc.register({ key: 'r', label: 'Reset the trace', run: app.act.reset });
  sc.register({ key: 's', label: 'Switch scenario (HTTPS / DNS)', run: app.act.cycleScenario });
  sc.register({ key: 'f', label: 'Cycle playback speed', run: app.act.cycleSpeed });

  /* ---------- go ---------- */
  app.loadScenario(app.state.scenario);
  M.app = { tx: app.tx, stack: app.stack, topo: app.topo, nest: app.nest, insp: app.insp, state: app.state, act: app.act, get steps() { return app.steps; } };
});

/* ---- js/main.js ---- */
/**
 * OSI Model Explorer: composition root.
 * Wires the pure core (timeline + Transmission state machine) to the views
 * (LayerStack, Topology, PduView, Inspector, SegControl), owns persistence,
 * keyboard shortcuts and toasts. No simulation logic lives here.
 */
JB.dom.ready(() => {
  const app = {}; // what the parts share: views, state and actions
  const { main } = JB.pg.osiModel;
  [main.clock, main.render, main.panels, main.actions, main.views, main.events, main.shortcuts].forEach((install) => install(app));
});
