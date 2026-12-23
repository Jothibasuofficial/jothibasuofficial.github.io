/**
 * Share: a [data-share] button that shares the current page.
 * Phones and tablets get the system share sheet; everything else gets a small
 * menu (copy link, LinkedIn, WhatsApp, X, email). Boot wires every [data-share].
 * The link keeps ?query and #hash, so a filter or a course lesson can be shared too.
 */
(function (JB) {
  'use strict';
  var api = JB.module('share', function (JB) {
    const { h, qs, canHover } = JB.require('dom');

    /** Public link of a page. From file:// the canonical link is the only one that works for others. */
    function pageUrl(loc, canonical) {
      if (loc.protocol === 'file:' && canonical) return canonical;
      const hash = loc.hash === '#main' ? '' : loc.hash; // left behind by the skip link
      return loc.origin + loc.pathname.replace(/index\.html$/, '') + loc.search + hash;
    }

    function targets(url, title) {
      const u = encodeURIComponent(url), t = encodeURIComponent(title);
      return [
        { id: 'linkedin', label: 'LinkedIn', icon: 'fa-brands fa-linkedin', href: 'https://www.linkedin.com/sharing/share-offsite/?url=' + u },
        { id: 'whatsapp', label: 'WhatsApp', icon: 'fa-brands fa-whatsapp', href: 'https://wa.me/?text=' + encodeURIComponent(title + ' ' + url) },
        { id: 'x', label: 'X (Twitter)', icon: 'fa-brands fa-twitter', href: 'https://twitter.com/intent/tweet?url=' + u + '&text=' + t },
        { id: 'email', label: 'Email', icon: 'fa-solid fa-envelope', href: 'mailto:?subject=' + t + '&body=' + u },
      ];
    }

    function current() {
      const canonical = qs('link[rel="canonical"]');
      return { title: document.title, url: pageUrl(location, canonical && canonical.href) };
    }

    async function copy(url) {
      try { await navigator.clipboard.writeText(url); JB.toast('Link copied', { type: 'success' }); }
      catch (e) { JB.toast('Could not copy. Copy the link from the address bar.', { type: 'error', duration: 3500 }); }
    }

    function bind(btn) {
      let menu = null;
      btn.setAttribute('aria-expanded', 'false');

      const onOutside = (e) => { if (!menu.contains(e.target) && !btn.contains(e.target)) close(); };
      const onEsc = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); btn.focus(); } };

      function close() {
        if (!menu) return;
        document.removeEventListener('pointerdown', onOutside, true);
        document.removeEventListener('keydown', onEsc, true);
        menu.remove();
        menu = null;
        btn.setAttribute('aria-expanded', 'false');
      }

      function open() {
        const { url, title } = current();
        const icon = (cls) => h('i', { class: cls, 'aria-hidden': 'true' });
        menu = h('div', { class: 'jb-share-menu', role: 'group', 'aria-label': 'Share this page' },
          h('button', { type: 'button', 'data-share-to': 'copy', onclick: () => { close(); btn.focus(); copy(url); } }, icon('fa-solid fa-link'), 'Copy link'),
          targets(url, title).map((t) => h('a', { href: t.href, 'data-share-to': t.id, target: t.id === 'email' ? null : '_blank', rel: 'noopener', onclick: () => close() }, icon(t.icon), t.label)));
        // keys pressed in the menu belong to the menu, not to the playground's shortcuts
        menu.addEventListener('keydown', (e) => e.stopPropagation());
        menu.addEventListener('focusout', (e) => { if (e.relatedTarget && menu && !menu.contains(e.relatedTarget) && e.relatedTarget !== btn) close(); });
        btn.after(menu);
        btn.setAttribute('aria-expanded', 'true');
        document.addEventListener('pointerdown', onOutside, true);
        document.addEventListener('keydown', onEsc, true);
        menu.firstChild.focus({ preventScroll: true });
      }

      btn.addEventListener('click', () => {
        if (menu) { close(); return; }
        if (navigator.share && !canHover()) {
          navigator.share(current()).catch((e) => { if (e.name !== 'AbortError') open(); }); // AbortError: the visitor closed the sheet
        } else open();
      });
    }

    return { bind, pageUrl, targets };
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
