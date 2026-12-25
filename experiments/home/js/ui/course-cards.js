/**
 * CourseCards: keeps the course cards in step with the visitor's progress: the
 * bar, the line under it, the button and where the card leads. The cards are
 * complete without it; new visitors see them exactly as the build wrote them.
 */
JB.module('home.CourseCards', (JB) => {
  const Component = JB.require('core.Component');
  const Store = JB.require('core.Store');
  const progressOf = JB.require('home.courseProgress');

  class CourseCards extends Component {
    init() {
      this.cards = JB.dom.qsa('[data-course]', this.el).map((bar) => {
        const card = bar.closest('.pg-card');
        return { id: bar.closest('.pg-item').dataset.id, levels: JSON.parse(bar.dataset.course), bar, card, path: card.getAttribute('href'), cta: card.querySelector('.pg-cta'), first: { line: bar.querySelector('small').textContent, cta: card.querySelector('.pg-cta').innerHTML } };
      });
      this.refresh();
      // Coming back with the browser's Back button, or finishing a lesson in another tab.
      this.listen(window, 'pageshow', (e) => { if (e.persisted) this.refresh(); });
      this.listen(window, 'storage', () => this.refresh());
    }

    /** { state, done, total, next, href } for one course, or null if `id` is not a course. */
    of(id) {
      const c = this.cards.find((x) => x.id === id);
      if (!c) return null;
      const p = progressOf(c.levels, new Store(progressOf.storeKey(id)).get('done', []));
      return Object.assign(p, { href: p.state === 'started' ? c.path + '#' + p.next.id : c.path });
    }

    refresh() {
      const esc = JB.dom.esc;
      this.cards.forEach((c) => {
        const p = this.of(c.id);
        c.card.href = p.href;
        c.bar.dataset.state = p.state;
        c.bar.querySelectorAll('i').forEach((seg, i) => seg.style.setProperty('--v', (p.levels[i].done / p.levels[i].total) * 100 + '%'));
        const line = c.bar.querySelector('small'), arrow = ' <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>';
        if (p.state === 'new') { line.textContent = c.first.line; c.cta.innerHTML = c.first.cta; return; }
        if (p.state === 'finished') {
          line.textContent = 'All ' + p.total + ' lessons done';
          c.cta.innerHTML = 'Go over it again' + arrow;
          return;
        }
        line.innerHTML = '<b>' + p.done + ' of ' + p.total + '</b> lessons done. Next: ' + esc(p.next.title);
        c.cta.innerHTML = 'Continue the course' + arrow;
      });
      this.emit('change');
    }
  }
  return CourseCards;
});
