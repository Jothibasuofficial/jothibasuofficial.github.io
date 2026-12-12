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
(function (JB) {
  'use strict';
  var api = JB.module('pg.osiModel.scenarios', function () {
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
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
