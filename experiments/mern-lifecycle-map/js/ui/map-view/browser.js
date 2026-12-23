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
