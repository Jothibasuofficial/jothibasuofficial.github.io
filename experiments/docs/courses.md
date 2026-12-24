# Courses

`caching/` and `ai-agents/` are courses: a page of levels, then lessons with four steps (story, try, check, recap). The course page asks what the visitor likes and tells every lesson with it. They share `shared/course/`, so a new course is mostly content:

1. `js/data/lessons.js`: `LEVELS`, the lesson list and `WORDS`. Each lesson names its places (`nodes`, everyday and real), a `demo`, `modes`, `actions`, one question and a recap with `tips`.
2. `js/core/lab.js`: a class that extends `JB.course.Sim` with one rule for each lesson. A rule calls `sim.beat(caption, { move, carry, land, result })` and sets `sim.done` when the goal is met.
3. `js/ui/art.js`: extra drawings, added with `JB.course.art.add()`.
4. In `assets/js/playgrounds/learning.js`, add `course: true` to the entry. The build puts the lesson list on its card, and the experiments page shows the visitor's progress. It reads `jb.<id>.course`, so use that as `key` below.
5. `js/main.js`: `JB.course.start({ key, name, title, intro, lessons, Sim, Live, hello })`. `Live` is optional and only needed for a lesson with `live: true`.

## Examples: "What do you like?"

The visitor picks Everyday life (the default), Sports, Movies, Music or Games on the course page, or in the menu at the top of any lesson. The choice is kept for all courses in `jb.courses:like`. What a lesson teaches, its question and its answer never change; only the picture does.

- `shared/course/likes.js` lists the examples and puts one on a lesson (`dress`). Its first comment says what each field does.
- `js/data/likes/<example>.js` in a course has the texts of one example, lesson by lesson. The default is the text in `lessons.js` itself.
- In a lesson, `{word}` is filled in: from `fill` for the whole lesson, from `words` for its story. `{Word}` is the same with a capital.
- `shared/course/art-likes.js` has the drawings they need.

To change a story, edit it in the course's file for that example. To add an example, add it to `LIST` in `likes.js`, write a file for each course and name it in that course's `lessons.js` and `bundle.json`. `tests/helpers/likes.js` checks that every lesson is told in every example, that no words of the default are left, and that every goal can still be reached. To make a course without examples to choose from, give `wardrobe()` only `everyday`.

Test that every goal can be reached the right way and not the wrong way; `ai-agents/tests/ai-agents.test.js` is a good model.
