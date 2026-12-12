# DevOps Load Simulator (`devops-tycoon`)

An SRE playground. You run a four-region edge network through a traffic surge.
Scale, cache, shed and reroute load before cluster health runs out.

## What it teaches

| Concept | Where you see it |
|---|---|
| **Capacity and saturation** | Each node serves up to its capacity (req/s). Past that it queues, then drops. |
| **Queueing delay (Little's law)** | Queue wait = queue length / service rate. Node telemetry shows it, and *Avg latency* is RTT plus queue wait, weighted by traffic. |
| **Metastable failure** | Sustained overload cuts a node's effective throughput by up to 40% (retry storms, GC pressure, pool exhaustion). *Flush Buffers* breaks the loop. |
| **Horizontal scaling** | *Auto-Scaling Node* adds +30% capacity permanently. |
| **Edge caching / CDN** | *Edge Caching Layer* serves 40% of a node's requests at the edge for 25 s. |
| **Load shedding** | *Flush Buffers* drops a stale queue to get latency back to RTT. |
| **Failover routing** | *Dharmapuri DR Vault* sends 95% of overflow to a standby site for 15 s. |
| **Weighted least-load balancing** | *Predictive Load Balancer* sends each region traffic in proportion to its free headroom (divided by its demand multiplier), not an even split. |
| **Chaos engineering** | *Inject Traffic Spike* starts a flash crowd on purpose, either globally or on the targeted node. |
| **Error budgets** | Cluster health drops 4.8 pts/s while drops exceed 500 req/s and recovers 1.2 pts/s otherwise. |

## Features

- **Scenarios:** *Peak Surge* (the original 120 s campaign with five HQ hints), *Flash Crowd* (four scheduled regional or global spikes) and *Sandbox* (no clock, $5,000).
- **Regions:** US-East (Virginia) 1,500 rps; EU-West (Frankfurt) 1,200 rps; IN-Chennai (Edge Hub) 1,000 rps with a 2x regional peak and 1.5x recovery; IN-Dharmapuri (DR Vault) 4,000 rps on standby.
- **Node cards:** a CPU meter, a live demand sparkline with a 100% line, and a state colour (ok, warm >70%, hot >90%, dropping). The status dot pulses faster as load rises. Cards show badges for cached time, vault absorbing and throughput lost to degradation. Hover, focus or targeting a card shows telemetry (ingress, local dropped, queue wait, demand). A card shakes when its node starts dropping.
- **HUD:** uptime with a goal meter, cloud credits (+$20/s, with a floating +/- delta on commands), and a cluster health meter that turns amber or red and pulses while health is burning.
- **Traffic chart:** inbound, dropped and capacity over 30 s on canvas. It scrolls smoothly, rescales its axis gradually and takes its colours from tokens, so they follow the theme.
- **Metrics:** avg latency, req/s, packet loss and global load (edge demand / edge capacity, which can go above 100%).
- **Comms bar:** HQ messages stay until you acknowledge them. Otherwise a live *SRE advisor* (`core/advisor.js`) suggests the most useful next move.
- **Command deck:** shows cost or reward, a cooldown bar, an active-effect countdown, "needs target", "can't afford" and the shortcut key. A refused command shakes and shows a toast.
- **Operations log:** timestamped entries that animate in, colour-coded by level. A short "Why it works" lesson appears the first time you use each command. The log can be cleared.
- **Result card:** victory or outage with run stats and your rank. *Reboot matrix*, *Change scenario* and *Leaderboard* buttons.
- **Leaderboard:** the top 5 runs, stored locally. Scores saved by the old page (`devops-tycoon-scores`) are migrated once.

## Keyboard shortcuts

| Key | Action |
|---|---|
| `Space` | Start / pause / resume (play again after a run) |
| `Enter` | Initialize command center (on the briefing) |
| `R` | Restart the current scenario |
| `1` `2` `3` `4` | Target a node (press again to release) |
| `0` / `Esc` | Global mode (release target) |
| `B` | Process Enterprise Batch |
| `A` | Auto-Scaling Node |
| `C` | Edge Caching Layer |
| `F` | Flush Buffers |
| `V` | Dharmapuri DR Vault |
| `L` | Predictive Load Balancer |
| `S` | Inject Traffic Spike |
| `K` | Acknowledge HQ command |
| `H` | SRE leaderboard |

`?`, `[`, `]` and `Shift+D` are reserved by the shared header.

## Architecture

```
devops-tycoon/
├── index.html                 markup only (header comes from the shared chrome)
├── css/devops-tycoon.css      playground-specific styles, tokens only
├── js/data/                   regions.js · commands.js · scenarios.js (+ simulation rules)
├── js/core/                   pure, DOM-free, deterministic
│   ├── simulation.js          Simulation extends JB.core.Emitter; fixed-step tick(dt) / advance(s); seeded by JB.math.rng
│   ├── advisor.js             advise(sim) -> next best move | null
│   ├── leaderboard.js         top-5 archive over an injected Store (+ legacy migration)
│   └── format.js              clock / money / percent helpers
├── js/ui/                     JB.core.Component subclasses
│   ├── hud.js                 tweened readouts, meters, credit deltas
│   ├── node-grid.js           node cards, sparklines, incident shake
│   ├── traffic-chart.js       DPR-aware canvas chart, theme-aware
│   ├── command-deck.js        command buttons + cooldown/active state
│   ├── ops-log.js             operations log
│   ├── comms-bar.js           HQ comms + SRE advisor
│   ├── layers.js              briefing + result overlays (workspace only, header stays usable)
│   └── leaderboard-dialog.js  archive dialog
├── js/main.js                 composition root: ticker loop, persistence, shortcuts
└── tests/                     devops-tycoon.test.js (node:test) · devops-tycoon.e2e.mjs
```

The engine emits `reset, phase, tick, sample, second, log, hint, target, command, denied, effect, incident, spike, end`, and views subscribe to those events. It runs fixed 50 ms steps, so results are the same at any frame rate. The same seed always produces the same run. `JB.pg.devopsTycoon.app` exposes the wired instances for debugging and e2e.

## Testing

From `experiments/`:

```bash
node --test devops-tycoon/tests/                     # data + engine + advisor + leaderboard
node tests/e2e/run.mjs devops-tycoon --shots         # smoke + this playground's e2e spec
```
