# AI Agents Course

Seventeen short lessons in four levels, written for people who have never used an AI agent. Each one tells an everyday story, shows the same picture as a real system with a goal, asks one question and ends with a recap. The visitor chooses what the examples are about: everyday life, sports, movies, music or games.

| Level | Lessons |
|---|---|
| Basic | what an agent is, tools, the agent loop, clear instructions |
| Intermediate | context window, memory, MCP, human approval |
| Advanced | verification, retries and limits, model routing, prompt injection |
| Expert | teams of agents, coordination, evals, sandboxing, a live team |

- `js/data/lessons.js`: all lesson text. `js/core/lab.js`: what each lesson does.
- `js/data/likes/`: the same lessons told with sports, movies, music and games (see `../docs/courses.md`).
- `js/core/swarm.js`: the simulated team in the last lesson. `js/ui/scene.js`: its 3D view (three.js 0.170.0 from jsDelivr, unpkg as backup). `js/ui/live.js`: its controls.
- `js/ui/art.js`: drawings only this course needs.

Everything is simulated in the browser; no AI model is called. Prices and times are illustrative. The course page, lesson steps and animations come from `../shared/course/` (see `../README.md`, "Courses").

Test: `node tools/test-unit.mjs`, `node tests/e2e/run.mjs ai-agents`.
