# Caching Course

Seventeen short lessons in four levels (Basic, Intermediate, Advanced, Expert), written for people who have never heard of a cache.
Every lesson has the same steps, one per screen: an everyday story, the same picture as a real system with a goal, one question, and a recap with the real term, code and tips.

| Level | Lessons |
|---|---|
| Basic | what a cache is, hits and misses, TTL, layers |
| Intermediate | cache-aside, ETags, invalidation, eviction |
| Advanced | stale-while-revalidate, cache busting, write-through and write-behind, private and shared |
| Expert | stampede, avalanche, negative caching, consistent hashing, a live system |

- `js/data/lessons.js`: all lesson text. Add a lesson here and its rule in `js/core/lab.js`.
- `js/core/lab.js`: `Sim`, the pure logic. Returns small beats for the stage to play. Times are illustrative.
- `js/core/traffic.js`, `cache.js`: simulated traffic for the live lesson.
- `js/ui/`: `art` (drawings), `stage` (animation), `player` (steps), `monitor` and `scene` (live lesson, three.js 0.170.0 from jsDelivr with unpkg as backup).

Link to a step with `#hit/2`. Finished lessons are kept in `localStorage`. Arrow keys move between steps; `1`–`3` answer.

Test: `node tools/test-unit.mjs`, `node tests/e2e/run.mjs caching`.
