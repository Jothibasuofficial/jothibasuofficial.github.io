# Courses

`caching/` and `ai-agents/` are courses: a page of levels, then lessons with four steps (story, try, check, recap). They share `shared/course/`, so a new course is mostly content:

1. `js/data/lessons.js`: `LEVELS`, the lesson list and `WORDS`. Each lesson names its places (`nodes`, everyday and real), a `demo`, `modes`, `actions`, one question and a recap with `tips`.
2. `js/core/lab.js`: a class that extends `JB.course.Sim` with one rule for each lesson. A rule calls `sim.beat(caption, { move, carry, land, result })` and sets `sim.done` when the goal is met.
3. `js/ui/art.js`: extra drawings, added with `JB.course.art.add()`.
4. In `assets/js/playgrounds/learning.js`, add `course: true` to the entry. The build puts the lesson list on its card, and the experiments page shows the visitor's progress. It reads `jb.<id>.course`, so use that as `key` below.
5. `js/main.js`: `JB.course.start({ key, name, title, intro, lessons, Sim, Live, hello })`. `Live` is optional and only needed for a lesson with `live: true`.

Test that every goal can be reached the right way and not the wrong way; `ai-agents/tests/ai-agents.test.js` is a good model.
