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
(function (JB) {
  'use strict';
  var api = JB.module('pg.osiModel.layers', function () {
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
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
