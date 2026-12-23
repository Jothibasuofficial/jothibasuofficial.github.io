/**
 * Inspector: the analysis column. Renders the narrator's explanation (staggered
 * entries, aria-live), tweened memory stats + heap meter, the preset lesson,
 * the selected heap object's details, and captured console output.
 * Also hosts the floating object popover used on hover.
 * Emits: 'clear-selection'.
 */
JB.module('pg.stackVsHeap.Inspector', (JB) => {
  const NumberTween = JB.require('pg.stackVsHeap.NumberTween');
  const { qs, esc, replay } = JB.require('dom');
  const { bytes, ICONS, rich, objectDetail } = JB.require('pg.stackVsHeap.parts.InspectorObjects');
  const InspectorObjects = JB.require('pg.stackVsHeap.parts.InspectorObjects').InspectorObjects;

  class Inspector extends InspectorObjects {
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

    console(lines, upto) {
      const shown = lines.filter((l) => l.step <= upto);
      this.consoleCount.textContent = shown.length ? String(shown.length) : '';
      if (!shown.length) { this.consoleEl.innerHTML = '<p class="svh-console-empty">Output of <code>console.log</code> appears here as you step.</p>'; return; }
      const cls = { log: 'info', info: 'info', warn: 'warn', error: 'err' };
      this.consoleEl.innerHTML = shown.map((l, i) => '<div><time>' + String(i + 1).padStart(2, '0') + '</time><span class="' + (cls[l.level] || 'info') + '">' + esc(l.text) + '</span></div>').join('');
    }
  }
  Inspector.objectDetail = objectDetail;
  Inspector.rich = rich;
  return Inspector;
});
