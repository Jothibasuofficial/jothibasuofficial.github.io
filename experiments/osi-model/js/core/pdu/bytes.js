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
