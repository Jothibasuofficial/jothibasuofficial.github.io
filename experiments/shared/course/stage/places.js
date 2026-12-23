/** The places and what they hold. */
JB.module('course.parts.StagePlaces', (JB) => {
  const Component = JB.require('core.Component');

  const X = { 3: [11, 37, 87], 4: [10, 37, 63, 89], 5: [8, 28, 49, 71, 92] };

  class StagePlaces extends Component {
    /** nodes: [[art, name], …]. opts: spaces (empty slots to draw), holds (nodes with a shelf), empty (its text when bare), talks (room for thought bubbles). */
    setNodes(nodes, opts) {
      this.stop();
      const o = opts || {}, xs = X[nodes.length], esc = JB.dom.esc;
      const holds = o.holds || nodes.map((n, i) => i).slice(1, -1);
      this.spaces = o.spaces || 0;
      this.scene.classList.toggle('talks', !!o.talks);
      this.scene.classList.toggle('bare', !holds.length);
      this.scene.classList.toggle('roomy', this.spaces > 3);
      this.scene.style.setProperty('--n', nodes.length);
      this.scene.innerHTML = '<div class="cx-meter"></div><div class="cx-road"></div>' + nodes.map(([art, name], i) =>
        '<div class="cx-node" style="--x:' + xs[i] + '%;--i:' + i + '"><div class="cx-tag"></div><div class="cx-art">' + JB.course.art.svg(art) + '</div><b>' + esc(name) + '</b>' +
        (holds.includes(i) ? '<ul class="cx-shelf" role="list" data-empty="' + esc(o.empty == null ? 'empty' : o.empty) + '"></ul>' : '') + '</div>').join('');
      this.nodes = JB.dom.qsa('.cx-node', this.scene);
      this.say(''); this.trips.innerHTML = '';
    }

    say(text) {
      if (this.caption.textContent === text) return;
      this.caption.textContent = text;
      JB.dom.replay(this.caption, 'cx-say');
    }

    /** Paint a snapshot; slots that come and go are animated. */
    apply(snap) {
      const esc = JB.dom.esc;
      this.nodes.forEach((node, i) => {
        node.classList.toggle('off', snap.off.includes(i));
        const tag = node.querySelector('.cx-tag'), raw = snap.tags[i] || '', text = raw.think || raw;
        if (tag.textContent !== text) { tag.textContent = text; tag.classList.toggle('think', !!raw.think); if (text) JB.dom.replay(tag, 'pop'); }
        const shelf = node.querySelector('.cx-shelf');
        if (!shelf) return;
        const items = snap.stores[i] || [], keep = new Set(items.map((s) => s.key));
        JB.dom.qsa('li[data-key]:not(.out)', shelf).forEach((li) => { if (!keep.has(li.dataset.key)) { li.classList.add('out'); li.removeAttribute('data-key'); setTimeout(() => li.remove(), 260); } });
        shelf.classList.toggle('small', items.length > 3 && !items[0].icon);
        items.forEach((s) => {
          let li = JB.dom.qsa('li[data-key]', shelf).find((x) => x.dataset.key === s.key);
          if (!li) { li = JB.dom.h('li', { class: 'in', dataset: { key: s.key } }); shelf.insertBefore(li, shelf.querySelector('.space')); }
          const html = '<span class="ring">' + (s.icon ? '<i class="fa-solid ' + s.icon + '" aria-hidden="true"></i>' : '') + (s.text ? '<em>' + esc(s.text) + '</em>' : '') + '</span>' + (s.note ? '<small>' + esc(s.note) + '</small>' : s.old ? '<small>too old</small>' : '');
          if (li.dataset.html !== html) { li.innerHTML = html; li.dataset.html = html; }
          li.classList.toggle('old', s.old); li.classList.toggle('timed', s.left != null); li.classList.toggle('marked', !!s.note);
          li.style.setProperty('--left', s.left == null ? 1 : s.left);
        });
        JB.dom.qsa('.space', shelf).forEach((x) => x.remove());
        for (let k = items.length; k < this.spaces; k++) shelf.append(JB.dom.h('li', { class: 'space' }));
        node.classList.toggle('empty', !items.length && !this.spaces);
      });
      const meter = this.scene.querySelector('.cx-meter');
      if (meter.textContent !== snap.meter) { meter.textContent = snap.meter; if (snap.meter) JB.dom.replay(meter, 'pop'); }
    }

    addTrip(r) {
      if (r.mark) {
        this.trips.append(JB.dom.h('li', { class: 'mark' + (r.ok ? '' : ' wrong') }, JB.dom.h('b', { class: 'fa-solid ' + (r.ok ? 'fa-circle-check' : 'fa-circle-xmark'), 'aria-hidden': 'true' }), JB.dom.h('span', null, r.label)));
        while (this.trips.children.length > (window.innerWidth < 600 ? 2 : 4)) this.trips.firstChild.remove();
        return;
      }
      const li = JB.dom.h('li', { class: (r.fast ? 'fast' : 'slow') + (r.ok ? '' : ' wrong') }, JB.dom.h('i', { 'aria-hidden': 'true' }), JB.dom.h('span', null, r.label + (r.ok ? '' : ', ' + (r.problem || 'wrong'))));
      this.trips.append(li);
      while (this.trips.children.length > (window.innerWidth < 600 ? 3 : 5)) this.trips.firstChild.remove();
    }

    land(beat) {
      if (!beat.land) return;
      if (beat.moves) { beat.moves.forEach(([, to]) => JB.dom.replay(this.nodes[to], 'land-' + beat.land)); return; }
      const node = this.nodes[beat.at != null ? beat.at : beat.move ? beat.move[1] : 1];
      JB.dom.replay(node, 'land-' + beat.land);
    }

    centre(i) {
      const a = this.nodes[i].querySelector('.cx-art').getBoundingClientRect(), s = this.scene.getBoundingClientRect();
      return { x: a.left - s.left + a.width / 2, y: a.top - s.top + a.height / 2 };
    }
  }

  return StagePlaces;
});
