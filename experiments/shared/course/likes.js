/**
 * course.likes: one course, taught with the visitor's own interests. A lesson says what stays the same; a "like" says
 * what the everyday picture is about. The default is the lesson as it is written.
 *
 * A course has one file for each like in js/data/likes/:
 *   { start, want,                   words for the course page: what it starts with, what the first picture is after
 *     words, nodes, items,           for the story of every lesson: its {words}, its places, its things
 *     lessons: { lessonId: {
 *       story, title, say, icon,     the text, the caption of the second half, and what is carried around
 *       nodes, words,                places and {words} of the story only
 *       fill } } }                   {words} of the whole lesson: the story, the exercise, its buttons and its code
 */
JB.module('course.likes', () => {
  const LIST = [
    { id: 'everyday', name: 'Everyday life', icon: 'fa-mug-hot' },
    { id: 'sports', name: 'Sports', icon: 'fa-futbol' },
    { id: 'movies', name: 'Movies', icon: 'fa-film' },
    { id: 'music', name: 'Music', icon: 'fa-music' },
    { id: 'games', name: 'Games', icon: 'fa-gamepad' },
  ];

  /** "The {near} is empty" with words. {Near} is the same word with a capital. Unknown words stay as they are. */
  function fill(text, words) {
    return text.replace(/\{(\w+)\}/g, (all, key) => {
      if (words[key] != null) return words[key];
      const low = key[0].toLowerCase() + key.slice(1), word = low === key ? null : words[low];
      return word == null ? all : word[0].toUpperCase() + word.slice(1);
    });
  }

  /** The lesson in the clothes of a like. */
  function dress(lesson, like) {
    const own = ((like && like.lessons) || {})[lesson.id] || {}, base = lesson.words || {}, both = Object.assign({}, lesson.fill, own.fill);
    const words = { story: Object.assign({}, both, like && like.words, base.story, own.words), real: Object.assign({}, both, base.real) };
    const places = (list, view) => list.map(([art, name]) => [fill(art, words[view]), fill(name, words[view])]);
    const out = Object.assign({}, lesson, { words, items: like && like.items, icon: Object.assign({}, lesson.icon, own.icon && { story: own.icon }) });
    ['title', 'try', 'goal', 'code'].forEach((k) => { out[k] = fill(own[k] || lesson[k], words.real); });
    if (lesson.live) return out;
    out.story = fill(own.story || lesson.story, words.story);
    out.nodes = { story: places(own.nodes || (like && like.nodes) || lesson.nodes.story, 'story'), real: places(lesson.nodes.real, 'real') };
    out.actions = lesson.actions.map(([id, label, icon]) => [id, fill(label, words.real), fill(icon, words.real)]);
    if (lesson.modes) out.modes = lesson.modes.map(([id, label]) => [id, fill(label, words.real)]);
    if (own.say) out.demo = lesson.demo.map((d) => (d.say ? Object.assign({}, d, { say: own.say }) : d));
    return out;
  }

  /** What a course offers from its lessons: the list and look-ups, and the same for another like. */
  function wardrobe(lessons, likes) {
    const wear = (id) => {
      const list = lessons.map((l) => dress(l, likes[id]));
      return { list, byId: (x) => list.find((l) => l.id === x) || null, inLevel: (n) => list.filter((l) => l.level === n) };
    };
    return Object.assign({ likes, wear }, wear('everyday'));
  }

  return { LIST, fill, dress, wardrobe };
});
