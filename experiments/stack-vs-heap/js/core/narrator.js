/**
 * Narrator: turns the difference between two timeline views into plain-English
 * memory analysis. Pure: (previous view, current view) -> { headline, tone, events }.
 * Text uses `backticks` for code; the UI renders them as <code>.
 *
 * Event types: start call return pop alloc copy-value copy-ref assign drop
 *              repoint mutate unreachable collect compare info error limit
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.stackVsHeap.narrator', function (JB) {
    const Timeline = JB.require('pg.stackVsHeap.Timeline');

    const B = (n) => '≈ ' + n + ' B';
    const tag = (n) => '#' + n.id + ' ' + n.label;
    const val = (v) => (v.kind === 'ref' ? '#' + v.ref : v.display);
    const same = (a, b) => a && b && a.kind === b.kind && (a.kind === 'ref' ? a.ref === b.ref : a.display === b.display && a.type === b.type);
    const list = (xs) => xs.map((x) => '`' + x + '`').join(', ');
    const escRe = (s) => s.replace(/[$]/g, '\\$');

    function nodeMap(v) { const m = new Map(); if (v) v.nodes.forEach((n) => m.set(n.id, n)); return m; }

    function describe(prev, cur) {
      const step = cur.step;
      const events = [];
      const push = (type, text) => events.push({ type, text });
      const prevNodes = nodeMap(prev), curNodes = nodeMap(cur);
      const narratedAlloc = new Set();
      const top = cur.frames[cur.frames.length - 1];
      let headline, tone = 'info';

      if (step.kind === 'start') {
        headline = 'Program start: the global frame is pushed onto the stack';
        const fns = cur.frames[0] ? cur.frames[0].slots.filter((s) => s.value.kind === 'ref') : [];
        if (fns.length) push('info', 'Function declarations are hoisted: ' + list(fns.map((s) => s.name)) + (fns.length > 1 ? ' already point to function objects' : ' already points to a function object') + ' on the heap.');
        push('info', '`let` and `const` bindings get no slot until their line runs (the temporal dead zone).');
        return { headline, tone, events };
      }
      if (step.kind === 'error') {
        headline = step.error.name + ': ' + step.error.message;
        push('error', 'Execution stopped' + (step.line ? ' on line ' + step.line : '') + '. Memory is shown as it was when the error was thrown.');
        return { headline, tone: 'error', events };
      }
      if (step.kind === 'call') {
        headline = 'Call `' + top.label + '`: a new frame is pushed';
        top.slots.forEach((s) => {
          if (s.value.kind === 'ref') push('copy-ref', 'Parameter `' + s.name + '` receives a copy of the reference to #' + s.value.ref + '. The object itself is not copied.');
          else push('copy-value', 'Parameter `' + s.name + '` gets its own slot holding ' + s.value.display + ' (a copy of the argument).');
        });
        if (!top.slots.length) push('info', 'The frame starts empty; locals appear as their lines run.');
      } else if (step.kind === 'return') {
        const rv = step.returnValue;
        headline = '`' + top.name + '` returns ' + (rv.kind === 'ref' ? 'a reference to #' + rv.ref : rv.display);
        push('pop', 'Its frame (' + (top.slots.length ? list(top.slots.map((s) => s.name)) : 'no locals') + ') is about to be popped.' + (rv.kind === 'ref' ? ' The returned reference keeps #' + rv.ref + ' alive.' : ''));
      } else {
        headline = 'Line ' + step.line + ': `' + step.snippet + '`';
      }

      // Frames popped since the previous step.
      const curFids = new Set(cur.frames.map((f) => f.fid));
      if (prev) prev.frames.forEach((f) => {
        if (curFids.has(f.fid)) return;
        push('pop', 'Frame `' + f.label + '` popped: ' + (f.slots.length ? list(f.slots.map((s) => s.name)) + ' vanish' : 'it is released') + ' instantly. Stack memory needs no garbage collector.');
      });

      // Slot changes in frames that existed before (a newly called frame was narrated above).
      const prevFrames = new Map((prev ? prev.frames : []).map((f) => [f.fid, f]));
      const alloc = (id, via) => {
        const n = curNodes.get(id);
        if (!n || prevNodes.has(id) || narratedAlloc.has(id)) return false;
        narratedAlloc.add(id);
        push('alloc', 'Allocated ' + tag(n) + ' (' + B(n.size) + ') on the heap at `' + n.address + '`' + (via ? '; ' + via : '') + '.');
        return true;
      };
      cur.frames.forEach((f) => {
        const pf = prevFrames.get(f.fid);
        if (!pf) return;
        const before = new Map(pf.slots.map((s) => [s.name, s.value]));
        f.slots.forEach((s) => {
          const old = before.get(s.name);
          const v = s.value;
          if (old && same(old, v)) return;
          if (!old) {
            if (v.kind === 'prim') {
              const m = step.snippet.match(new RegExp('\\b' + escRe(s.name) + '\\s*=\\s*([A-Za-z_$][\\w$]*)\\s*;?\\s*$'));
              const src = m && f.slots.find((o) => o.name === m[1] && o.name !== s.name);
              push('copy-value', src
                ? '`' + s.name + ' = ' + src.name + '` copies the value ' + v.display + ' into a new, independent slot.'
                : '`' + s.name + '` gets a stack slot holding ' + v.display + ' (' + v.type + ', stored by value).');
            } else if (!alloc(v.ref, '`' + s.name + '` stores its address')) {
              const others = Timeline.referrers(cur, v.ref).filter((r) => r !== s.name);
              push('copy-ref', '`' + s.name + '` copies a reference: it now points at #' + v.ref + (others.length ? ', the same object as ' + list(others) : '') + '. No new object was created.');
            }
            return;
          }
          if (v.kind === 'prim' && old.kind === 'prim') push('assign', '`' + s.name + '` changed ' + old.display + ' → ' + v.display + '. Other slots keep their own copies.');
          else if (v.kind === 'prim') push('drop', '`' + s.name + '` = ' + v.display + ': the reference to #' + old.ref + ' is dropped. The object itself is untouched.');
          else if (!alloc(v.ref, '`' + s.name + '` now stores its address')) push('repoint', '`' + s.name + '` now points at #' + v.ref + (old.kind === 'ref' ? ' instead of #' + old.ref : '') + '.');
        });
      });

      // Reference comparisons such as `a === b`.
      const cmp = step.snippet.match(/([A-Za-z_$][\w$]*)\s*(===|!==|==|!=)\s*([A-Za-z_$][\w$]*)/);
      if (cmp && top) {
        const find = (n) => { for (let k = cur.frames.length - 1; k >= 0; k--) { const s = cur.frames[k].slots.find((x) => x.name === n); if (s) return s; } return null; };
        const a = find(cmp[1]), b = find(cmp[3]);
        if (a && b && a.value.kind === 'ref' && b.value.kind === 'ref') {
          const na = curNodes.get(a.value.ref), nb = curNodes.get(b.value.ref);
          const eq = a.value.ref === b.value.ref;
          push('compare', '`' + cmp[0] + '` compares addresses, not contents: ' + (na ? na.address : '#' + a.value.ref) + ' vs ' + (nb ? nb.address : '#' + b.value.ref) + ' → ' + ((cmp[2][0] === '!') ? !eq : eq) + '.');
        }
      }

      // Heap objects: new, mutated, unreachable, reclaimed.
      cur.live.forEach((n) => {
        const p = prevNodes.get(n.id);
        if (!p) {
          const from = Timeline.referrers(cur, n.id);
          alloc(n.id, from.length ? 'referenced from ' + list(from) : '');
          return;
        }
        if (p.state !== 'live') return;
        const was = new Map(p.fields.map((f) => [f.key, f.value]));
        const changes = [];
        n.fields.forEach((f) => {
          const o = was.get(f.key);
          const key = n.kind === 'array' ? '[' + f.key + ']' : f.key;
          if (!o) changes.push('added `' + key + '` = ' + val(f.value));
          else if (!same(o, f.value)) changes.push('`' + key + '` ' + val(o) + ' → ' + val(f.value));
          was.delete(f.key);
        });
        was.forEach((o, k) => changes.push('removed `' + k + '`'));
        if (n.label !== p.label && n.kind === 'array') changes.push('length ' + p.label.replace(/\D/g, '') + ' → ' + n.label.replace(/\D/g, ''));
        if (!changes.length) return;
        const refs = Timeline.referrers(cur, n.id);
        push('mutate', tag(n) + ' mutated in place: ' + changes.slice(0, 4).join(', ') + (changes.length > 4 ? ' …' : '') + '.' + (refs.length > 1 ? ' Every reference sees it: ' + list(refs) + '.' : ''));
      });
      cur.garbage.forEach((n) => {
        const p = prevNodes.get(n.id);
        if (p && p.state === 'garbage') return;
        const inbound = Timeline.referrers(cur, n.id);
        push('unreachable', '#' + n.id + ' is unreachable: no stack slot leads to it' + (inbound.length ? ' (only ' + list(inbound) + ', itself garbage, points at it)' : '') + '. It is eligible for garbage collection.');
      });
      const reclaimed = prev ? prev.nodes.filter((n) => !curNodes.has(n.id) && n.state === 'garbage') : [];
      if (reclaimed.length) push('collect', 'GC reclaimed ' + reclaimed.map((n) => '#' + n.id).join(', ') + ' (' + B(reclaimed.reduce((s, n) => s + n.size, 0)) + ').');

      if (cur.index === cur.size - 1 && cur.garbage.length) push('info', 'This is the last step. Run the garbage collector (G) to watch it reclaim the unreachable blocks.');
      if (!events.length) push('info', step.kind === 'stmt' ? 'No memory changed: this statement only read values.' : 'No memory changed.');
      if (events.some((e) => e.type === 'unreachable')) tone = 'warn';
      return { headline, tone, events };
    }

    /** Narrative for a manual GC sweep. */
    function sweep(objects) {
      const bytes = objects.reduce((s, n) => s + n.size, 0);
      return { headline: 'Garbage collector ran: mark, then sweep', tone: 'success', events: [
        { type: 'info', text: 'Mark: starting from the roots (every stack slot), follow each reference and mark what is reachable.' },
        { type: 'collect', text: 'Sweep: reclaimed ' + objects.map((n) => '#' + n.id).join(', ') + ' (' + B(bytes) + ') because nothing reachable points at them.' },
      ] };
    }

    return { describe, sweep };
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
