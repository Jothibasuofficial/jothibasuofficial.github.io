/**
 * course.Stage: draws one lesson picture and plays beats from the Sim. Places stand on
 * a road, near ones close together and the source far away, so distance reads as
 * waiting time. Starting a new play always finishes the previous one first.
 */
(function (JB) {
  'use strict';
  var api = JB.module('course.Stage', function (JB) {
    const Component = JB.require('core.Component');
    const X = { 3: [11, 37, 87], 4: [10, 37, 63, 89], 5: [8, 28, 49, 71, 92] };
    const CARRY = { ask: 'fa-magnifying-glass', note: 'fa-comment-dots', bin: 'fa-trash-can', box: 'fa-box', say: 'fa-comment', act: 'fa-hand-pointer', done: 'fa-check', bad: 'fa-xmark', job: 'fa-briefcase', link: 'fa-link' };
    const CROWD = 14; // most tokens drawn for one trip

    class Stage extends Component {
      init() {
        const h = JB.dom.h;
        this.el.classList.add('cx-stagebox');
        this.scene = h('div', { class: 'cx-scene' });
        this.caption = h('p', { class: 'cx-caption', 'aria-live': 'polite' });
        this.trips = h('ol', { class: 'cx-trips', role: 'list', 'aria-label': 'Latest results' });
        this.el.append(this.scene, this.caption, this.trips);
        this.token = 0; this.pending = null; this.moving = []; this.timers = new Set();
        this.addCleanup(() => this.stop());
      }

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

      /** Everything a beat leaves behind, without the movement. */
      settle(beat) { this.apply(beat.snap); this.land(beat); if (beat.result) this.addTrip(beat.result); }

      wait(ms) { return new Promise((r) => { this.timers.add(setTimeout(r, ms)); }); }

      /** Play beats in order. `pace` 1 is reading speed; smaller is quicker. Resolves false if interrupted. */
      async play(beats, pace) {
        this.finish();
        const run = ++this.token;
        this.pending = beats.slice();
        this.el.classList.add('playing');
        while (this.pending && this.pending.length) {
          const b = this.pending[0];
          if (b.say) this.say(b.say);
          if (b.wrong) JB.dom.replay(this.scene, 'shake');
          if (b.moves) await Promise.all(b.moves.map((move) => this.travel(Object.assign({}, b, { move }))));
          else if (b.move) await this.travel(b);
          if (run !== this.token) return false;
          this.pending.shift();
          this.settle(b);
          const words = b.say ? b.say.split(' ').length : 0;
          await this.wait((b.say ? 350 + words * 130 : 150) * (pace || 1));
          if (run !== this.token) return false;
        }
        this.pending = null;
        this.el.classList.remove('playing');
        return true;
      }

      /** Jump to the end of whatever is playing. */
      finish() {
        const rest = this.pending;
        this.stop();
        if (rest) rest.forEach((b) => { this.apply(b.snap); if (b.result) this.addTrip(b.result); });
      }

      stop() {
        this.token++;
        this.timers.forEach(clearTimeout); this.timers.clear();
        this.pending = null;
        (this.moving || []).splice(0).forEach((m) => m.remove());
        if (this.nodes) this.nodes.forEach((n) => n.classList.remove('open'));
        this.el.classList.remove('playing');
      }

      centre(i) {
        const a = this.nodes[i].querySelector('.cx-art').getBoundingClientRect(), s = this.scene.getBoundingClientRect();
        return { x: a.left - s.left + a.width / 2, y: a.top - s.top + a.height / 2 };
      }

      async travel(beat) {
        const [from, to] = beat.move, a = this.centre(from), b = this.centre(to);
        this.nodes[from].classList.add('open');
        if (JB.dom.prefersReducedMotion()) { await this.wait(200); this.nodes[from].classList.remove('open'); return; }
        const width = this.scene.clientWidth, dist = Math.abs(b.x - a.x) / width;
        const total = beat.n || 1, count = Math.min(total, CROWD), duration = 260 + 1350 * dist;
        const icon = beat.carry === 'item' ? beat.icon : CARRY[beat.carry] || beat.icon;
        const runs = [];
        for (let k = 0; k < count; k++) {
          const el = JB.dom.h('div', { class: 'cx-token ' + beat.carry + (count > 4 ? ' many' : '') }, JB.dom.h('i', { class: 'fa-solid ' + icon, 'aria-hidden': 'true' }));
          if (k === 0 && total > 1) el.append(JB.dom.h('span', null, String(total)));
          this.scene.append(el); this.moving.push(el);
          const spread = count > 1 ? ((k * 7) % count) / count - 0.5 : 0, lift = Math.min(74, 26 + dist * 90) + spread * 44;
          const frames = Array.from({ length: 13 }, (_, i) => {
            const u = i / 12, e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
            return { transform: 'translate(' + (a.x + (b.x - a.x) * e) + 'px,' + (a.y + (b.y - a.y) * e - Math.sin(Math.PI * e) * lift + spread * 16) + 'px) translate(-50%,-50%) scale(' + (0.35 + 0.65 * Math.min(1, Math.min(u, 1 - u) * 7)) + ')', opacity: u === 0 || u === 1 ? 0 : 1 };
          });
          runs.push(el.animate(frames, { duration, delay: k * 34, fill: 'both' }).finished.catch(() => {}).then(() => el.remove()));
        }
        // A timer, not the animation, moves the story on: it also works when frames are throttled.
        await Promise.race([Promise.all(runs), this.wait(duration + count * 34 + 80)]);
        this.nodes[from].classList.remove('open');
      }
    }
    return Stage;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
