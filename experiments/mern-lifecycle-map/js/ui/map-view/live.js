/** Following the story. */
JB.module('pg.mernLifecycleMap.parts.MapViewLive', (JB) => {
  const { NODES, SERVER_ROWS } = JB.require('pg.mernLifecycleMap.nodes');
  const { toggle, setText } = JB.require('pg.mernLifecycleMap.parts.MapViewKit');
  const MapViewBuild = JB.require('pg.mernLifecycleMap.parts.MapViewBuild');

  const initials = (name) => String(name).split(/\s+/).map((p) => p[0] || '').join('').slice(0, 2).toUpperCase();

  class MapViewLive extends MapViewBuild {
    renderBrowser(w) {
      const B = this.refs.nodes.browser, sc = this.scenario;
      Object.keys(B.fields).forEach((id) => {
        const f = B.fields[id];
        const v = w.fields[id] || '';
        const shown = f.mask ? '•'.repeat(v.length) : v;
        if (f.last !== shown) {
          f.val.textContent = shown;
          f.last = shown;
          let x = 7;
          try { x = 7 + (shown ? f.val.getComputedTextLength() : 0) + 1; } catch (e) { /* not rendered yet */ }
          f.caret.setAttribute('x', x);
        }
        toggle(f.caret, 'on', w.caret === id);
        toggle(f.box, 'focus', w.caret === id);
        toggle(f.box, 'bad', w.ui === 'error' && id === 'email');
      });
      const busy = w.ui === 'loading';
      toggle(B.btn, 'pressed', w.pressed);
      toggle(B.btn, 'busy', busy);
      setText(B.btnT, busy ? sc.screen.busy : sc.screen.button);
      B.btnT.setAttribute('x', busy ? (this.layout.nodes.browser.w - 24) / 2 - 8 : (this.layout.nodes.browser.w - 24) / 2);
      setText(B.err, w.ui === 'error' ? '⚠ ' + w.message : '');
      if (B.ok) {
        toggle(B.ok, 'on', w.ui === 'success');
        setText(B.okT, w.ui === 'success' ? w.message : '');
        setText(B.okD, w.ui === 'success' ? w.detail : '');
      }
      if (B.card) {
        const loaded = w.ui === 'success';
        toggle(B.card, 'loading', busy);
        toggle(B.card, 'loaded', loaded);
        setText(B.nameT, loaded ? w.message : '');
        setText(B.mailT, loaded ? w.detail : '');
        setText(B.avatarT, loaded ? initials(w.message) : '');
        setText(B.hintT, loaded ? '' : busy ? 'Fetching /api/users/me…' : 'Profile not loaded yet');
      }
    }

    renderServer(w) {
      const S = this.refs.nodes.server;
      SERVER_ROWS.forEach((r) => {
        toggle(S.rows[r.id], 'hot', w.serverStage === r.id);
        toggle(S.rows[r.id], 'done', w.serverDone.includes(r.id) && w.serverStage !== r.id);
      });
      const status = w.http.status;
      setText(S.sub, status ? 'Responded ' + status + ' ' + w.http.statusText : NODES.server.tech);
    }

    renderDatabase(w) {
      const D = this.refs.nodes.database;
      const docs = w.db.docs + w.db.added;
      D.docs.forEach((d, i) => {
        toggle(d, 'filled', i < w.db.docs);
        toggle(d, 'new', i >= w.db.docs && i < docs);
        toggle(d, 'target', i === w.db.target && w.db.seek);
        toggle(d, 'conflict', i === w.db.target && w.db.conflict);
      });
      toggle(D.g, 'writing', w.db.writing);
      setText(D.sub, docs + ' document' + (docs === 1 ? '' : 's') + (w.db.conflict ? ' · write refused' : w.db.added ? ' · +1 inserted' : ''));
    }
  }

  return MapViewLive;
});
