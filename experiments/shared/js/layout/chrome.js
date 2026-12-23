/**
 * Chrome: renders the shared playground header from the catalogue, so every
 * playground gets identical navigation, theme switching, prev/next links and a
 * shortcuts sheet without copying markup.
 *
 *   <body data-playground="osi-model">   + JB.boot  ->  header is mounted automatically
 *   <div id="jb-chrome"></div>           optional placeholder (otherwise prepended to <body>)
 *
 * Paths are resolved from `depth` (folders below experiments/, default 1).
 */
(function (JB) {
  'use strict';
  var api = JB.module('chrome', function (JB) {
    const { esc, h } = JB.require('dom');

    function headerHTML(entry, nav, depth) {
      const up = '../'.repeat(depth);
      const site = up + '../';
      const link = (e, dir) => e ? '<a class="jb-icon-btn sm hide-sm" href="' + esc(up + e.path) + '" data-nav="' + dir + '" aria-label="' + (dir === 'prev' ? 'Previous' : 'Next') + ' playground: ' + esc(e.name) + '" data-tip="' + esc(e.name) + '"><i class="fa-solid fa-chevron-' + (dir === 'prev' ? 'left' : 'right') + '" aria-hidden="true"></i></a>' : '';
      return '' +
        '<div class="jb-top-in">' +
          '<a class="jb-logo" href="' + site + 'index.html" aria-label="Jothibasu, portfolio home" data-magnetic="0.15"><img src="' + site + '2019/img/logo.png" alt="Jothibasu" width="94" height="30"></a>' +
          '<nav class="jb-crumbs" aria-label="Breadcrumb">' +
            '<span class="sep hide-sm" aria-hidden="true">/</span>' +
            '<a href="' + up + 'index.html" class="hide-sm"><i class="fa-solid fa-flask" aria-hidden="true"></i> Playgrounds</a>' +
            '<span class="sep" aria-hidden="true">/</span>' +
            '<span class="here" aria-current="page"><i class="fa-solid ' + esc(entry.icon) + '" aria-hidden="true"></i><span>' + esc(entry.name) + '</span></span>' +
          '</nav>' +
          '<div class="jb-top-actions">' +
            link(nav.prev, 'prev') +
            (nav.total ? '<span class="jb-mono jb-muted hide-sm" style="font-size:.72rem;font-weight:700" aria-label="Playground ' + (nav.index + 1) + ' of ' + nav.total + '">' + String(nav.index + 1).padStart(2, '0') + '/' + String(nav.total).padStart(2, '0') + '</span>' : '') +
            link(nav.next, 'next') +
            '<button type="button" class="jb-icon-btn hide-sm" data-shortcuts aria-label="Keyboard shortcuts" data-tip="Shortcuts (?)"><i class="fa-regular fa-keyboard" aria-hidden="true"></i></button>' +
            '<button type="button" class="jb-icon-btn" data-share aria-label="Share this page" data-tip="Share"><i class="fa-solid fa-share-nodes" aria-hidden="true"></i></button>' +
            '<button type="button" class="jb-icon-btn" data-theme-toggle data-magnetic="0.2"></button>' +
          '</div>' +
        '</div>';
    }

    const chrome = {
      /** Mount the header for playground `id`. Returns the header element. */
      mount(opts) {
        const o = Object.assign({ depth: 1, ambient: true }, opts);
        const catalog = JB.require('catalog').catalog;
        if (!catalog) throw new Error('[JB] chrome needs assets/js/playgrounds.js loaded before the JB bundle');
        const entry = catalog.byId(o.id);
        if (!entry) throw new Error('[JB] Unknown playground "' + o.id + '". Add it to assets/js/playgrounds.js');

        const doc = document;
        doc.body.classList.add('jb-pg');
        doc.body.style.setProperty('--pg-color', entry.color);
        if (!doc.title || doc.title === entry.id) doc.title = entry.name + ' | Interactive Playground | Jothibasu';

        const nav = catalog.neighbors(entry.id);
        const header = h('header', { class: 'jb-top', id: 'jb-top', html: headerHTML(entry, nav, o.depth) });
        const slot = doc.getElementById('jb-chrome');
        if (slot) slot.replaceWith(header); else doc.body.prepend(header);

        if (!doc.querySelector('.jb-skip')) {
          const main = doc.querySelector('main, [role="main"]');
          if (main) { if (!main.id) main.id = 'main'; header.before(h('a', { class: 'jb-skip', href: '#' + main.id }, 'Skip to playground')); }
        }
        if (o.ambient && !doc.querySelector('.jb-ambient') && doc.body.dataset.ambient !== 'off') {
          doc.body.prepend(h('div', { class: 'jb-ambient', 'data-ambient': '', 'aria-hidden': 'true' }));
        }

        const sc = JB.require('shortcuts');
        header.querySelector('[data-shortcuts]').addEventListener('click', () => sc.toggleHelp());
        const go = (e) => { if (e) location.href = '../'.repeat(o.depth) + e.path; };
        sc.register({ key: '[', label: 'Previous playground', group: 'Navigation', run: () => go(nav.prev) });
        sc.register({ key: ']', label: 'Next playground', group: 'Navigation', run: () => go(nav.next) });
        sc.register({ key: 'shift+d', label: 'Toggle dark mode', group: 'General', run: () => JB.require('theme').toggle() });

        JB.require('visits').record(entry.id);
        doc.body.append(h('script', { src: '../'.repeat(o.depth + 1) + 'assets/js/visitors.js' })); // site-wide visitor count
        chrome.entry = entry;
        return header;
      },
      headerHTML,
      entry: null,
    };
    return chrome;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
