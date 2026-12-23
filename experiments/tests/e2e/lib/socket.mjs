/** A small WebSocket client: Node 20 has no global WebSocket. */
import { request } from 'node:http';
import { randomBytes } from 'node:crypto';

export class Socket {
  static connect(wsUrl) {
    const u = new URL(wsUrl);
    return new Promise((resolve, reject) => {
      const req = request({ host: u.hostname, port: u.port, path: u.pathname + u.search, headers: { Connection: 'Upgrade', Upgrade: 'websocket', 'Sec-WebSocket-Version': '13', 'Sec-WebSocket-Key': randomBytes(16).toString('base64') } });
      req.on('upgrade', (res, sock) => resolve(new Socket(sock)));
      req.on('error', reject);
      req.end();
    });
  }
  constructor(sock) {
    this.sock = sock; this.buf = Buffer.alloc(0); this.frags = []; this.onmessage = null; this.onclose = null;
    sock.setNoDelay(true);
    sock.on('data', (d) => { this.buf = Buffer.concat([this.buf, d]); this.parse(); });
    sock.on('close', () => this.onclose && this.onclose());
    sock.on('error', () => {});
  }
  parse() {
    for (;;) {
      if (this.buf.length < 2) return;
      const b0 = this.buf[0], b1 = this.buf[1];
      let len = b1 & 0x7f, off = 2;
      if (len === 126) { if (this.buf.length < 4) return; len = this.buf.readUInt16BE(2); off = 4; }
      else if (len === 127) { if (this.buf.length < 10) return; len = Number(this.buf.readBigUInt64BE(2)); off = 10; }
      if (this.buf.length < off + len) return;
      const payload = this.buf.subarray(off, off + len);
      this.buf = this.buf.subarray(off + len);
      const op = b0 & 0x0f, fin = b0 & 0x80;
      if (op === 0x8) { this.sock.end(); return; }
      if (op === 0x9) { this.frame(0xa, payload); continue; }
      if (op === 0x1 || op === 0x0) {
        this.frags.push(Buffer.from(payload));
        if (fin) { const msg = Buffer.concat(this.frags).toString('utf8'); this.frags = []; this.onmessage && this.onmessage(msg); }
      }
    }
  }
  frame(op, data) {
    const payload = Buffer.isBuffer(data) ? data : Buffer.from(data);
    const len = payload.length;
    const head = len < 126 ? Buffer.from([0x80 | op, 0x80 | len]) : len < 65536 ? Buffer.from([0x80 | op, 0x80 | 126, len >> 8, len & 255]) : (() => { const b = Buffer.alloc(10); b[0] = 0x80 | op; b[1] = 0x80 | 127; b.writeBigUInt64BE(BigInt(len), 2); return b; })();
    const mask = randomBytes(4);
    const body = Buffer.alloc(len);
    for (let i = 0; i < len; i++) body[i] = payload[i] ^ mask[i & 3];
    this.sock.write(Buffer.concat([head, mask, body]));
  }
  send(text) { this.frame(0x1, text); }
  close() { try { this.frame(0x8, Buffer.alloc(0)); this.sock.end(); } catch (e) { /* ignore */ } }
}
