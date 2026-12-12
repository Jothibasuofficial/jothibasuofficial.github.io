/**
 * CardGrid: shows / hides / re-orders the server-rendered cards with FLIP
 * layout animation, so filtering feels physical instead of jumping.
 * Also adds roving arrow-key focus and "Visited" marks.
 */
(function (JB) {
  'use strict';
  var api = JB.module('home.CardGrid', function (JB) {
    const Component = JB.require('core.Component');

    class CardGrid extends Component {
      static defaults = { duration: 520, easing: 'cubic-bezier(.2,.8,.2,1)' };

      init() {
        this.items = new Map(Array.from(this.el.children).map((li) => [li.dataset.id, li]));
        this.listen(this.el, 'keydown', (e) => this.onKey(e));
      }

      /** Show exactly `ids`, in that order, animating moves (FLIP) and entries. */
      show(ids) {
        const reduce = JB.dom.prefersReducedMotion();
        const before = new Map();
        this.items.forEach((li, id) => { if (!li.hidden) before.set(id, li.getBoundingClientRect()); });

        const want = new Set(ids);
        this.items.forEach((li, id) => { li.hidden = !want.has(id); });
        ids.forEach((id) => { const li = this.items.get(id); if (li) this.el.appendChild(li); });
        if (reduce || typeof Element.prototype.animate !== 'function') return;

        ids.forEach((id, i) => {
          const li = this.items.get(id);
          if (!li) return;
          const now = li.getBoundingClientRect();
          const was = before.get(id);
          if (was) {
            const dx = was.left - now.left, dy = was.top - now.top;
            if (!dx && !dy) return;
            li.classList.add('is-in'); // a card that moves must not wait on scroll-reveal
            li.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: this.opts.duration, easing: this.opts.easing });
          } else {
            li.classList.add('is-in');
            li.animate([{ opacity: 0, transform: 'translateY(16px) scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: this.opts.duration, easing: this.opts.easing, delay: Math.min(i * 35, 280), fill: 'backwards' });
          }
        });
      }

      markVisited(visitedIds) {
        this.items.forEach((li, id) => {
          if (!visitedIds.includes(id) || li.querySelector('.pg-visited')) return;
          const badges = li.querySelector('.pg-badges');
          if (badges) badges.insertAdjacentHTML('beforeend', '<span class="jb-badge accent pg-visited" title="You opened this before"><i class="fa-solid fa-check" aria-hidden="true"></i> Visited</span>');
        });
      }

      /** Briefly spotlight a card (used by "Surprise me"). */
      pulse(id) {
        const li = this.items.get(id);
        if (!li) return null;
        const card = li.querySelector('.pg-card');
        JB.dom.replay(card, 'pg-pulse');
        return card;
      }

      visibleCards() { return Array.from(this.el.children).filter((li) => !li.hidden).map((li) => li.querySelector('.pg-card')); }

      /** Arrow keys move focus between cards, respecting the visual grid columns. */
      onKey(e) {
        if (!/^Arrow(Left|Right|Up|Down)$|^Home$|^End$/.test(e.key)) return;
        const cards = this.visibleCards().filter((c) => c.tagName === 'A');
        const i = cards.indexOf(document.activeElement);
        if (i < 0) return;
        const cols = Math.max(1, Math.round(this.el.clientWidth / cards[0].getBoundingClientRect().width));
        const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols }[e.key];
        const target = e.key === 'Home' ? 0 : e.key === 'End' ? cards.length - 1 : Math.min(cards.length - 1, Math.max(0, i + step));
        e.preventDefault();
        cards[target].focus();
      }
    }
    return CardGrid;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
