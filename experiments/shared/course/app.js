/**
 * course.start(course): runs a whole course in #main. Routes between the course
 * page (#course) and a lesson step (#hit/2), and remembers finished lessons.
 *   { key, name, title, intro, lessons: { LEVELS, list, byId, inLevel }, Sim, Live, hello: { say, mode, actions } }
 * See README.md, "Courses".
 */
(function (JB) {
  'use strict';
  JB.module('course.start', () => function start(course) {
    const { qs, h, esc } = JB.dom;
    const M = JB.course, { LEVELS, list, byId, inLevel } = course.lessons;
    const store = new JB.core.Store(course.key);
    const done = new Set(store.get('done', []).filter(byId));
    const root = qs('#main');
    const pageTitle = document.title;
    let player = null, hero = null;

    const nextOpen = () => list.find((l) => !done.has(l.id)) || null;
    const isDone = (level) => inLevel(level).every((l) => done.has(l.id));

    /* ---------- course page ---------- */
    function home() {
      close();
      const next = nextOpen(), started = done.size > 0;
      root.innerHTML = '<div class="cx-home"><section class="cx-hero"><div><h1>' + esc(course.title) + '</h1>' +
        '<p>' + esc(course.intro) + '</p>' +
        '<a class="jb-btn primary lg" href="#' + (next || list[0]).id + '">' + (next ? (started ? 'Continue: ' + esc(next.title) : 'Start the first lesson') : 'Start again') + '</a>' +
        '<p class="cx-progress"><span class="jb-meter" style="--v:0%"><i></i></span>' + (started ? done.size + ' of ' + list.length + ' lessons done' : list.length + ' short lessons, no experience needed') + '</p></div><div class="cx-demo"></div></section>' +
        LEVELS.map((lv, n) => {
          const lessons = inLevel(n);
          return '<section class="cx-level' + (isDone(n) ? ' complete' : '') + '" aria-labelledby="lv-' + lv.id + '"><header><h2 id="lv-' + lv.id + '">' + lv.name + '</h2><p>' + esc(lv.about) + '</p></header>' +
            '<ol class="cx-stops" role="list" style="--n:' + lessons.length + '">' + lessons.map((l) =>
              '<li class="' + (done.has(l.id) ? 'done' : '') + (l === next ? ' next' : '') + '"><a href="#' + l.id + '"><span class="dot"><i class="fa-solid fa-check" aria-hidden="true"></i></span><b>' + esc(l.title) + '</b>' + (done.has(l.id) ? '<span class="jb-sr"> (done)</span>' : '') + '</a></li>').join('') + '</ol></section>';
        }).join('') + '</div>';
      requestAnimationFrame(() => { const m = qs('.cx-progress .jb-meter'); if (m) m.style.setProperty('--v', (done.size / list.length) * 100 + '%'); });
      demo(qs('.cx-demo'));
      document.title = pageTitle;
    }

    /** The first lesson’s picture, played once as an invitation. */
    async function demo(box) {
      const l = list[0], { say, mode, actions } = course.hello, sim = new course.Sim(l, 'story', mode);
      const stage = hero = new M.Stage(box).mount();
      stage.setNodes(l.nodes.story, l); stage.apply(sim.snap()); stage.say(say);
      await new Promise((r) => setTimeout(r, 1100));
      for (const a of actions) if (hero !== stage || !(await stage.play(sim.act(a).beats, 1))) return;
    }

    function close() {
      if (player) { player.destroy(); player = null; }
      if (hero) { const s = hero; hero = null; s.destroy(); }
    }

    /* ---------- lesson ---------- */
    function openLesson(l, step) {
      if (!player || player.opts.lesson !== l) {
        close();
        root.innerHTML = '<div class="cx-player"></div>';
        const peers = inLevel(l.level), after = list[list.indexOf(l) + 1];
        player = new M.Player(root.firstChild, { lesson: l, course, where: LEVELS[l.level].name + ' ' + (peers.indexOf(l) + 1) + ' of ' + peers.length, nextLabel: after ? 'Next: ' + after.title : 'Finish the course' });
        player.on('step', (n) => { location.hash = l.id + '/' + (n + 1); });
        player.on('exit', () => { location.hash = 'course'; });
        player.on('finish', () => { location.hash = after ? after.id : 'course'; });
        player.on('done', finished);
        player.mount();
        document.title = l.title + ' | ' + course.name + ' | Jothibasu';
      }
      player.show(Math.min(Math.max(1, step || 1), l.steps.length) - 1);
    }

    function finished(id) {
      if (done.has(id)) return;
      const level = byId(id).level;
      done.add(id);
      store.set('done', [...done]);
      if (!isDone(level)) return;
      const all = done.size === list.length;
      confetti();
      qs('.cx-step').append(h('p', { class: 'cx-won', role: 'status' }, all ? 'You finished the whole course.' : LEVELS[level].name + ' level complete.' + (LEVELS[level + 1] ? ' ' + LEVELS[level + 1].name + ' is next.' : '')));
    }

    function confetti() {
      if (JB.dom.prefersReducedMotion()) return;
      const box = h('div', { class: 'cx-confetti', 'aria-hidden': 'true' });
      document.body.append(box);
      for (let i = 0; i < 44; i++) {
        const p = h('i', { style: { background: 'var(--jb-' + ['blue', 'pink', 'success', 'warning'][i % 4] + ')', left: '50%', top: '34%' } });
        box.append(p);
        const a = Math.random() * Math.PI * 2, r = 120 + Math.random() * 320;
        p.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: 'translate(' + Math.cos(a) * r + 'px,' + (Math.sin(a) * r * 0.6 - 80) + 'px) rotate(300deg)', opacity: 1, offset: 0.5 }, { transform: 'translate(' + Math.cos(a) * r * 1.15 + 'px,' + (Math.sin(a) * r * 0.6 + 340) + 'px) rotate(700deg)', opacity: 0 }], { duration: 1500 + Math.random() * 900, easing: 'cubic-bezier(.15,.7,.4,1)', fill: 'both' });
      }
      setTimeout(() => box.remove(), 2600);
    }

    /* ---------- routing ---------- */
    function route() {
      const [id, step] = decodeURIComponent(location.hash.slice(1)).split('/');
      const l = byId(id);
      if (l) openLesson(l, Number(step));
      else if (!id || id === 'course' || !root.firstElementChild) { home(); window.scrollTo(0, 0); }
    }
    window.addEventListener('hashchange', route);

    const inLesson = () => !!player && !JB.shortcuts.dialog;
    JB.shortcuts.register({ key: 'arrowright', label: 'Next step', when: inLesson, run: () => player.go(1) });
    JB.shortcuts.register({ key: 'arrowleft', label: 'Previous step', when: inLesson, run: () => player.go(-1) });
    [1, 2, 3].forEach((n) => JB.shortcuts.register({ key: String(n), label: 'Choose answer ' + n, hidden: n > 1, when: () => inLesson() && player.opts.lesson.steps[player.step] === 'check', run: () => player.answer(n - 1) }));

    course.app = { get player() { return player; }, done, route };
    route();
    return course.app;
  });
})(globalThis.JB);
