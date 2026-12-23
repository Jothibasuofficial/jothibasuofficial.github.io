/** Details of one object. */
JB.module('pg.stackVsHeap.parts.InspectorObjects', (JB) => {
  const Component = JB.require('core.Component');
  const { esc, replay } = JB.require('dom');

  const ICONS = { start: 'fa-flag-checkered', call: 'fa-layer-group', return: 'fa-reply', pop: 'fa-arrow-up-from-bracket', alloc: 'fa-plus', 'copy-value': 'fa-clone', 'copy-ref': 'fa-link', assign: 'fa-pen', drop: 'fa-link-slash', repoint: 'fa-arrow-right-arrow-left', mutate: 'fa-pen-to-square', unreachable: 'fa-ghost', collect: 'fa-recycle', compare: 'fa-scale-balanced', info: 'fa-circle-info', error: 'fa-triangle-exclamation', limit: 'fa-hand' };
  const bytes = (v) => Math.round(v) + ' B';

  /** `code` spans in narrator text -> <code>, everything else escaped. */
  const rich = (text) => esc(text).replace(/`([^`]+)`/g, '<code>$1</code>');

  /** Detail HTML for one heap object (shared by the popover and the inspector panel). */
  function objectDetail(n, referrers) {
    const rows = n.fields.map((f) => '<tr><th>' + esc(n.kind === 'array' || n.kind === 'set' ? '[' + f.key + ']' : f.key) + '</th><td class="' + (f.value.kind === 'ref' ? 't-ref' : 't-' + f.value.type) + '">' + esc(f.value.kind === 'ref' ? '→ #' + f.value.ref : f.value.display) + '</td></tr>').join('');
    return '<div class="svh-od-head"><b>#' + n.id + ' ' + esc(n.label) + '</b><span class="jb-badge ' + (n.state === 'garbage' ? 'new' : 'live') + '">' + (n.state === 'garbage' ? 'unreachable' : '<i></i>live') + '</span></div>' +
      '<dl class="svh-od-meta"><dt>Address</dt><dd class="jb-mono">' + esc(n.address) + '</dd><dt>Size</dt><dd class="jb-mono">≈ ' + n.size + ' B</dd><dt>Referenced by</dt><dd>' +
      (referrers.length ? referrers.map((r) => '<code>' + esc(r) + '</code>').join(' ') : '<span class="jb-muted">nothing (no path from a root)</span>') + '</dd></dl>' +
      (rows ? '<table class="svh-od-fields">' + rows + '</table>' : '<p class="jb-muted svh-od-none">' + (n.kind === 'function' || n.kind === 'class' ? 'Function object: code plus a pointer to its captured scope.' : 'No own enumerable fields.') + '</p>') +
      (n.more ? '<p class="jb-muted svh-od-none">+' + n.more + ' more not captured</p>' : '');
  }

  class InspectorObjects extends Component {
    showObject(n, referrers) {
      if (!n) { this.objPanel.hidden = true; return; }
      const was = this.objPanel.hidden;
      this.objPanel.hidden = false;
      this.objBody.innerHTML = objectDetail(n, referrers);
      if (was) replay(this.objPanel, 'jb-anim-rise');
    }

    /** Floating detail card beside a heap card (pointer devices). */
    popover(n, referrers, anchor) {
      const pop = this.pop;
      if (!n || !anchor) { pop.classList.remove('is-open'); pop.hidden = true; return; }
      pop.innerHTML = objectDetail(n, referrers);
      pop.hidden = false;
      const r = anchor.getBoundingClientRect(), pw = pop.offsetWidth, ph = pop.offsetHeight;
      let x = r.right + 12, y = r.top;
      if (x + pw > innerWidth - 8) x = r.left - pw - 12;
      if (x < 8) x = Math.max(8, Math.min(innerWidth - pw - 8, r.left));
      if (x === r.left || x < r.left && x + pw > r.left) y = r.bottom + 10;
      y = Math.max(8, Math.min(innerHeight - ph - 8, y));
      pop.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)';
      requestAnimationFrame(() => pop.classList.add('is-open'));
    }
  }

  return { InspectorObjects, bytes, ICONS, rich, objectDetail };
});
