/** Browser side of drawing: measures text, loads the avatar and paints a scene to a canvas for the PNG. */
JB.module('pg.handleCard.painter', () => {
  const FONT = "'Plus Jakarta Sans', 'Jakarta Fallback', system-ui, sans-serif";
  const EXPORT_SCALE = 2;
  const pen = document.createElement('canvas').getContext('2d');
  const font = (size, weight) => weight + ' ' + size + 'px ' + FONT;

  /** Measured at 100px and scaled, so widths do not depend on hinting at small sizes. */
  function measure(text, size, weight) { pen.font = font(100, weight); return pen.measureText(text).width * size / 100; }

  /** The font has separate files per script; ask for the letters this card uses before measuring. */
  const fontsFor = (text) => (document.fonts ? Promise.all([500, 600, 700, 800].map((w) => document.fonts.load(font(40, w), text))).catch(() => {}) : Promise.resolve());

  /** As a data address: a canvas with a cross-site picture could not be saved. */
  async function loadAvatar(url) {
    const u = new URL(url);
    u.searchParams.set('s', '288');
    const blob = await (await fetch(u)).blob();
    return new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(blob); });
  }

  /** Surface texture as a 256px tile, made once: fine grain, or horizontal strokes for brushed metal. */
  const tiles = {};
  function texture(kind) {
    if (tiles[kind]) return tiles[kind];
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const ctx = c.getContext('2d'), img = ctx.createImageData(256, 256);
    let seed = 20261223;
    const roll = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    for (let y = 0; y < 256; y++) {
      const stroke = roll(), phase = roll() * 6.283;
      for (let x = 0; x < 256; x++) {
        const i = (y * 256 + x) * 4;
        const v = kind === 'brushed' ? stroke * 0.75 + 0.25 * roll() + 0.12 * Math.sin((x / 256) * 6.283 + phase) : roll();
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v > 0.5 ? 255 : 0;
        img.data[i + 3] = Math.abs(v - 0.5) * (kind === 'brushed' ? 30 : 22);
      }
    }
    ctx.putImageData(img, 0, 0);
    return (tiles[kind] = { canvas: c, url: c.toDataURL() });
  }

  function ink(c, paint) {
    if (typeof paint === 'string') return paint;
    const g = c.createLinearGradient(...paint.line);
    paint.stops.forEach(([at, colour]) => g.addColorStop(at, colour));
    return g;
  }

  function text(c, o) {
    c.font = font(o.size, o.weight); c.fillStyle = ink(c, o.fill); c.textAlign = o.anchor === 'end' ? 'right' : o.anchor === 'middle' ? 'center' : 'left';
    if (!o.track) { c.fillText(o.text, o.x, o.y); return; }
    if ('letterSpacing' in c) { c.letterSpacing = o.track * o.size + 'px'; c.fillText(o.text, o.x, o.y); c.letterSpacing = '0px'; return; }
    let x = o.x - (o.anchor === 'middle' ? (c.measureText(o.text).width + o.track * o.size * o.text.length) / 2 : 0); c.textAlign = 'left'; // older Safari: place the letters one by one
    for (const ch of o.text) { c.fillText(ch, x, o.y); x += c.measureText(ch).width + o.track * o.size; }
  }
  function box(c, x, y, w, h, r) {
    c.beginPath();
    if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h);
  }

  async function toPNG(scene, picture) {
    const canvas = document.createElement('canvas');
    canvas.width = scene.w * EXPORT_SCALE; canvas.height = scene.h * EXPORT_SCALE;
    const c = canvas.getContext('2d');
    let face = null;
    if (picture) { face = new Image(); face.src = picture; await face.decode(); }
    c.scale(EXPORT_SCALE, EXPORT_SCALE);
    const cover = (paint) => { c.fillStyle = paint; c.fillRect(0, 0, scene.w, scene.h); };
    cover(ink(c, { line: [0, 0, scene.w, scene.h], stops: scene.base.map((v, i) => [i / (scene.base.length - 1), v]) }));
    scene.lights.forEach((l) => { const g = c.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r); g.addColorStop(0, l.inner); g.addColorStop(0.5, l.mid); g.addColorStop(1, l.outer); cover(g); });
    cover(c.createPattern(texture(scene.grain).canvas, 'repeat'));
    scene.nodes.forEach((o) => {
      c.save();
      if (o.type === 'text') text(c, o);
      else if (o.type === 'rect') { box(c, o.x, o.y, o.w, o.h, o.r); c.fillStyle = ink(c, o.fill); c.fill(); }
      else if (o.type === 'path') {
        c.translate(o.x, o.y); c.scale(o.scale, o.scale);
        if (o.stroke) { c.strokeStyle = ink(c, o.stroke); c.lineWidth = o.width; c.lineCap = 'round'; c.globalAlpha = o.opacity; c.stroke(new Path2D(o.d)); }
        else { c.fillStyle = ink(c, o.fill); c.fill(new Path2D(o.d)); }
      } else {
        c.beginPath(); c.arc(o.x, o.y, o.r, 0, Math.PI * 2); c.fillStyle = o.fill; c.fill();
        if (face) { c.clip(); c.drawImage(face, o.x - o.r, o.y - o.r, o.r * 2, o.r * 2); }
        else { c.font = font(o.r, 700); c.textAlign = 'center'; c.fillStyle = o.ink; c.fillText(o.letter, o.x, o.y + o.r * 0.36); }
      }
      c.restore();
    });
    return new Promise((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error('empty image'))), 'image/png'));
  }

  return { measure, fontsFor, loadAvatar, texture, toPNG };
});
