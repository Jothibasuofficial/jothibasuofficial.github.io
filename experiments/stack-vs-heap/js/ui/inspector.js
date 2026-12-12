/**
 * Inspector: the analysis column. Renders the narrator's explanation (staggered
 * entries, aria-live), tweened memory stats + heap meter, the preset lesson,
 * the selected heap object's details, and captured console output.
 * Also hosts the floating object popover used on hover.
 * Emits: 'clear-selection'.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.stackVsHeap.Inspector', function (JB) {
    const Component = JB.require('core.Component');
    const NumberTween = JB.require('pg.stackVsHeap.NumberTween');
    const { qs, esc, replay } = JB.require('dom');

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

    class Inspector extends Component {
      init() {
        const el = this.el;
        this.headline = qs('#svh-headline', el);
        this.events = qs('#svh-events', el);
        this.kind = qs('#svh-kind', el);
        this.tw = {
          stack: new NumberTween(qs('#svh-stat-stack', el), { format: bytes }).mount(),
          heap: new NumberTween(qs('#svh-stat-heap', el), { format: bytes }).mount(),
          garbage: new NumberTween(qs('#svh-stat-garbage', el), { format: bytes }).mount(),
        };
        this.meter = qs('#svh-meter', el);
        this.objPanel = qs('#svh-object-panel', el);
        this.objBody = qs('#svh-object', el);
        this.consoleEl = qs('#svh-console', el);
        this.consoleCount = qs('#svh-console-count', el);
        this.lessonTitle = qs('#svh-lesson-title', el);
        this.lessonText = qs('#svh-lesson', el);
        this.listen(qs('#svh-object-close', el), 'click', () => this.emit('clear-selection'));
        this.pop = qs('#svh-pop');
      }

      narrate(n, kind) {
        this.headline.innerHTML = rich(n.headline);
        this.headline.className = 'svh-headline tone-' + (n.tone || 'info');
        replay(this.headline, 'svh-head-in');
        this.events.innerHTML = n.events.map((e, i) => '<li class="ev-' + e.type + '" style="--d:' + (i * 60) + 'ms"><i class="fa-solid ' + (ICONS[e.type] || ICONS.info) + '" aria-hidden="true"></i><span>' + rich(e.text) + '</span></li>').join('');
        if (kind) { this.kind.textContent = kind; this.kind.className = 'end jb-badge ' + (kind === 'error' ? 'danger' : kind === 'gc' ? 'live' : 'accent'); }
      }

      message(headline, text, tone) { this.narrate({ headline, tone, events: text ? [{ type: tone === 'error' ? 'error' : 'info', text }] : [] }, tone === 'error' ? 'error' : 'ready'); }

      stats(v, peak) {
        const s = v ? v.stats : { stackBytes: 0, heapBytes: 0, garbageBytes: 0, frames: 0, slots: 0, liveCount: 0, garbageCount: 0 };
        this.tw.stack.set(s.stackBytes); this.tw.heap.set(s.heapBytes); this.tw.garbage.set(s.garbageBytes);
        qs('#svh-stat-frames', this.el).textContent = s.frames + (s.frames === 1 ? ' frame · ' : ' frames · ') + s.slots + (s.slots === 1 ? ' slot' : ' slots');
        qs('#svh-stat-objects', this.el).textContent = s.liveCount + (s.liveCount === 1 ? ' object' : ' objects');
        qs('#svh-stat-gcount', this.el).textContent = s.garbageCount + (s.garbageCount === 1 ? ' block' : ' blocks') + ' pending';
        const total = s.heapBytes + s.garbageBytes;
        const pct = peak ? Math.round((total / peak) * 100) : 0;
        this.meter.style.setProperty('--v', pct + '%');
        this.meter.style.setProperty('--meter', s.garbageBytes ? 'var(--jb-warning)' : 'var(--jb-accent)');
        this.meter.setAttribute('aria-valuenow', String(pct));
        qs('#svh-meter-label', this.el).textContent = pct + '% of peak heap';
      }

      lesson(title, text) { this.lessonTitle.textContent = title; this.lessonText.innerHTML = rich(text); }

      showObject(n, referrers) {
        if (!n) { this.objPanel.hidden = true; return; }
        const was = this.objPanel.hidden;
        this.objPanel.hidden = false;
        this.objBody.innerHTML = objectDetail(n, referrers);
        if (was) replay(this.objPanel, 'jb-anim-rise');
      }

      console(lines, upto) {
        const shown = lines.filter((l) => l.step <= upto);
        this.consoleCount.textContent = shown.length ? String(shown.length) : '';
        if (!shown.length) { this.consoleEl.innerHTML = '<p class="svh-console-empty">Output of <code>console.log</code> appears here as you step.</p>'; return; }
        const cls = { log: 'info', info: 'info', warn: 'warn', error: 'err' };
        this.consoleEl.innerHTML = shown.map((l, i) => '<div><time>' + String(i + 1).padStart(2, '0') + '</time><span class="' + (cls[l.level] || 'info') + '">' + esc(l.text) + '</span></div>').join('');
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
    Inspector.objectDetail = objectDetail;
    Inspector.rich = rich;
    return Inspector;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
