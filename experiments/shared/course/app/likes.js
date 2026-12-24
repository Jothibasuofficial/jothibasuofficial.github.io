/** What the visitor likes: asked on the course page, changed there or in any lesson, and shared by all courses. */
JB.module('course.parts.AppLikes', (JB) => {
  const { LIST, fill } = JB.require('course.likes');

  class CourseAppLikes {
    constructor(course) { this.course = course; this.memory = new JB.core.Store('jb.courses'); this.wear(this.memory.get('like')); }

    /** Teach with these examples from now on. */
    wear(id) {
      const { wear, likes } = this.course.lessons;
      this.like = likes[id] ? id : LIST[0].id;
      Object.assign(this, wear(this.like));
      this.words = (text) => fill(text, likes[this.like]);
    }

    choose(id) { this.wear(id); this.memory.set('like', this.like); }

    /* ---------- course page ---------- */
    likesHTML() {
      return '<fieldset class="cx-likes"><legend>What do you like? We’ll teach with it.</legend>' + LIST.map((x) =>
        '<label><input class="jb-sr" type="radio" name="cx-like" value="' + x.id + '"' + (x.id === this.like ? ' checked' : '') + '><span><i class="fa-solid ' + x.icon + '" aria-hidden="true"></i> ' + this.esc(x.name) + '</span></label>').join('') + '</fieldset>';
    }

    /** Only what the choice changes is drawn again, so the choice keeps its focus. */
    askLikes(box, redraw) { box.addEventListener('change', (e) => { this.choose(e.target.value); redraw(); }); }

    /* ---------- lesson ---------- */
    likePicker() {
      const { h } = JB.dom;
      const select = h('select', { id: 'cx-like' }, ...LIST.map((x) => h('option', { value: x.id }, x.name)));
      select.value = this.like;
      select.addEventListener('change', () => {
        const old = this.player, l = old.opts.lesson;
        this.choose(select.value);
        this.openLesson(this.byId(l.id), old.step + 1, old.reached); // the same step, with what was already reached
        this.qs('#cx-like').focus({ preventScroll: true });
      });
      return h('label', { class: 'cx-like', for: 'cx-like', title: 'Change the examples' }, h('span', null, 'Examples'), h('i', { class: 'fa-solid ' + LIST.find((x) => x.id === this.like).icon, 'aria-hidden': 'true' }), select);
    }
  }

  return CourseAppLikes;
});
