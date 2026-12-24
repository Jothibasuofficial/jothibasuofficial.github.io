/**
 * What every example (sports, movies, …) of a course must get right.
 *   checkLikes(JB, course, { mine: /words of the default example/, paths: { lessonId: [mode, 'actions that reach the goal'] } })
 */
const test = require('node:test');
const assert = require('node:assert/strict');

module.exports = function checkLikes(JB, { lessons, Sim }, { mine, paths }) {
  const art = JB.course.art, ids = JB.course.likes.LIST.map((x) => x.id), others = ids.filter((id) => id !== 'everyday');

  /** Everything a visitor reads or sees in one view of a lesson, played in every mode. */
  function read(l, view) {
    const seen = view === 'story' ? [l.title, l.story, ...l.demo.map((d) => d.say || '')] : [l.title, l.try, l.goal, l.code, ...l.actions.flat(), ...(l.modes || []).flat()];
    seen.push(...l.nodes[view].map((n) => n[1]));
    for (const mode of (l.modes || [[null]]).map((m) => m[0])) {
      const s = new Sim(l, view, mode);
      for (const d of l.demo) if (typeof d === 'string') s.act(d).beats.forEach((b) => {
        seen.push(b.say, b.snap.meter, b.result ? b.result.label : '', b.icon || '', ...Object.values(b.snap.tags).map((t) => t.think || t), ...Object.values(b.snap.stores).flat().map((x) => x.note + x.text + x.icon));
      });
    }
    return seen.join('\n');
  }

  test('likes: the page can name them all, and an unknown one is the default', () => {
    assert.deepEqual(Object.keys(lessons.likes), ids);
    ids.forEach((id) => assert.ok(lessons.likes[id].start && lessons.likes[id].want, id));
    assert.deepEqual(lessons.wear('nothing').list.map((l) => l.story), lessons.list.map((l) => l.story));
  });

  test('likes: every lesson is told in every example, with its own words and drawings that exist', () => {
    for (const id of others) for (const l of lessons.wear(id).list) {
      const at = id + '/' + l.id, usual = lessons.byId(l.id);
      ['ask', 'options', 'answer', 'why', 'recap', 'term', 'steps'].forEach((k) => assert.deepEqual(l[k], usual[k], at + ' keeps its ' + k));
      if (l.live) continue;
      assert.ok(l.story !== usual.story || JSON.stringify(l.nodes) !== JSON.stringify(usual.nodes) || read(l, 'story') !== read(usual, 'story'), at + ' is the default lesson');
      for (const view of ['story', 'real']) {
        const text = read(l, view);
        assert.doesNotMatch(text, /(?<!\$)[{]\w+[}]|undefined|NaN|\[object/, at + '/' + view);
        assert.doesNotMatch(text, /\ba [aeio]|\ban [^aeioh“]/i, at + '/' + view + ' a or an');
        if (view === 'story') assert.doesNotMatch(text, mine, at + ' still tells the default example');
        l.nodes[view].forEach(([name]) => assert.ok(art.has(name), at + ' art ' + name));
        assert.equal(l.nodes[view].length, usual.nodes[view].length, at);
      }
      assert.ok(l.story.length < 190, at + ' story is ' + l.story.length + ' long');
    }
  });

  test('likes: every goal can still be reached', () => {
    for (const id of others) for (const [lesson, [mode, actions]] of Object.entries(paths)) {
      const s = new Sim(lessons.wear(id).byId(lesson), 'real', mode);
      actions.split(' ').forEach((a) => s.act(a));
      assert.equal(s.done, true, id + '/' + lesson);
    }
  });
};
