# OSI Model Explorer

Send a real request through all seven OSI layers. Each header wraps the payload with its real byte count, the frame crosses a fiber link as DWDM light pulses, and the server peels the headers off again. The response then travels back and the page renders.

Open `osi-model/index.html` (works from `file://` too). Catalogue id: `osi-model`.

## What it teaches

- **Encapsulation and decapsulation.** L7 → L1 on the sender, L1 → L7 on the receiver, drawn as nested boxes: the outermost box is the lowest layer.
- **Real header sizes.** TLS 1.3 record (5 B header, 17 B trailer), TCP 20 B, UDP 8 B, IPv4 20 B, Ethernet II 14 B header + 4 B FCS, PHY preamble + SFD 8 B. HTTPS request: 72 B of HTTP becomes a 152 B frame (160 B on the wire).
- **PDU names.** Data, Segment / Datagram, Packet, Frame, Bits.
- **Segmentation and MTU.** The 18 KB HTTPS response is split at the 1,460 B MSS into 13 segments. Each full frame is exactly 1,518 B, and the IP packet fills the 1,500 B MTU.
- **Ethernet minimum-payload padding** (46 B), shown when it applies (covered by unit tests).
- **Layers that add no bytes in TCP/IP.** The session layer, and the presentation layer for plain DNS, are drawn dashed, with an explanation.
- **Addressing.** Destination MACs point to the next hop (the gateway), not the server. IPs are end to end. Ports identify the processes.
- **TCP vs UDP.** Two scenarios: an HTTPS page load (TLS over TCP :443) and a DNS lookup (UDP :53, NOERROR answer).

## Features (inventory and parity with the original)

| Original feature | Now |
|---|---|
| "Deploy Protocol Verification" play button, disabled while running | **Send request** button that becomes Pause / Resume / Replay. Plus step back/forward, reset, a timeline scrubber, and 0.5× / 1× / 2× / 4× speed |
| "Operational Status: Nominal" pill | Status badge: Nominal → Transmitting / Stepping / Paused → Delivered · 200 OK (or NOERROR) |
| Operations Dashboard: active-PDU readout (`SYSTEM_STATE_AWAITING_INITIALIZATION`) | Operations console panel: PDU id, status, narration. Same strings, same sequence |
| Footer status dot + status text + detail pane | Console panel status dot (tone per phase, pulses while running), status text, detail (aria-live) |
| Seven layer cards (L7–L1, colour badge, tier name, protocol label), dimmed until active | Seven cards, readable at all times. The active layer is ringed (accent while encapsulating, success while decapsulating, as the original used indigo / emerald rings) |
| Arrows between layer cards, flipping down (encap) / up (decap) | Same arrows, flipping with the direction and tinted |
| Click a layer → popup with description + "Industry Examples" (auto-hides after 30 s) | Click / press 1–7 → the card expands inline with description, PDU / addressing / devices facts, industry examples, and what the layer adds in the current scenario. Stays until closed (Esc) |
| Sidebar bit-stream strip (empty in the original) | Bit stream shows the preamble + SFD and frame bits while bits are on the wire |
| Host A browser: traffic lights, lock, URL typed with blinking cursor, URL bar flashes green | Same: typed URL, blinking caret, success flash on send |
| Browser views: "Standby for Inbound Transaction", "Retrieving Resources..." spinner, mini portfolio slides up | Same three states. The DNS scenario shows the A-record answer instead of the page |
| "Client Origin Endpoint" with an automatic ipify lookup, fallback `127.0.0.1 (localhost)` | Documentation address 192.0.2.10 by default. The public-IP lookup is now **opt-in** (crosshair button), with a real timeout and the same fallback |
| Host B server rack: NODE_01 / NODE_02, blinking LEDs, amber glow while processing, emerald success | Same, themed. Busy (warning) during decapsulation, OK (success) from processing onwards |
| "Resource Destination Node: 199.7.4.3" | GitHub Pages edge 185.199.108.153 (a published Pages address for the URL being fetched). DNS: resolver 1.1.1.1 |
| Zones "Data Abstraction" / "Transactional Logic" | Captions above the client (encapsulation) and server (decapsulation) stacks |
| Packet assembler: HTTP tag (L7), TLS bars + shield (L6), session ring (L5), split segments (L4), IP brackets (L3), frame ring (L2), bit overlay + shake (L1) | The packet token gains one coloured ring per header, a lock once TLS encrypts, a bit texture and a shake at L1. The encapsulation view shows every header as a nested box with its real size. L4 shows "seg 1/13" when TCP segments |
| Packet tag: DATA_OBJECT → TCP_SEGMENT → NETWORK_PACKET → ETHERNET_FRAME → SERIALIZED_BITS, 200_OK_SOURCE on return | Tag shows the standard PDU name + bytes (Data, Segment, Packet, Frame, Bits). The response is tinted success and labelled 200 OK |
| Fiber pipe with DWDM pulses: 4 ITU-grid wavelengths (193.1–193.4 THz), 8 interleaved bursts, 6–10-pulse trains, standard vs jumbo frames, serialization delay, propagation jitter | Same model, planned by the pure seeded `dwdm.plan()` and drawn in SVG with WAAPI. Wavelength legend with THz labels. Pulses also run on the return path |
| Flow arrows zone→pipe, pipe→zone, return arrows | Moving chevrons inside the link show the direction (forward / back) |
| Stage dimmer during the run | Inactive ladder rungs dim while a trace runs |
| Return journey straight back to Host A, then render | The response is encapsulated on the server (L7→L1), crosses back, and is decapsulated on the client (L1→L7), then the page renders |
| Mobile overlay "High-Fidelity Experience Detected / Continue Anyway" | Removed: the playground is fully usable at 390 px |

**New:** step-through and scrubbing, step back, speed control, HTTPS / DNS scenarios, header inspector (every field, values pop on change, "In this PDU / Not added yet / Removed"), on-the-wire stats (bytes, overhead, efficiency, IP packet vs MTU meter, segment count), timestamped event log, follow-the-active-layer switch, persistence of scenario / speed / follow, a `?scenario=dns` deep link, toasts, tooltips, keyboard shortcuts, and reduced-motion support.

## Keyboard shortcuts

| Key | Action |
|---|---|
| `Space` | Send request / pause / resume (replays when finished) |
| `→` / `←` | Step forward (plays one step) / step back |
| `↑` / `↓` | Previous layer (towards L7) / next layer (towards L1) |
| `1` – `7` | Open that layer's card |
| `Esc` | Close the open layer card |
| `Home` / `End` | Jump to the start / end of the trace |
| `R` | Reset |
| `S` | Switch scenario (HTTPS ↔ DNS) |
| `F` | Cycle playback speed |

Shared keys from the header: `?` shortcuts sheet, `[` / `]` previous / next playground, `Shift+D` dark mode.

## Architecture

```
osi-model/
├── index.html            markup only (header comes from the shared chrome)
├── css/osi-model.css     layer palette (token-derived via color-mix) + playground-only layout
├── js/data/
│   ├── layers.js         7 layers: names, labels, descriptions, examples, PDU, addressing, devices, console copy
│   ├── scenarios.js      HTTPS + DNS: payloads, per-layer header definitions with real sizes and fields
│   └── copy.js           console strings, status labels, durations, DWDM channels, IP lookup config
├── js/core/              pure, DOM-free, unit-tested
│   ├── pdu.js            Pdu: immutable PDU, wrap/unwrap, sizes, MSS segmentation, Ethernet padding, MTU, bits
│   ├── timeline.js       scenario → 21 steps (input, encap ×7, transit, decap ×7, process, respond, return, deliver, render)
│   │                     + pduAt / layerAt / rungState / directionOf: what is on screen at time t
│   ├── transmission.js   Transmission extends JB.core.Emitter: idle / playing / stepping / paused / done
│   └── dwdm.js           seeded light-pulse burst planner
├── js/ui/                JB.core.Component subclasses
│   ├── seg-control.js    .jb-seg with sliding thumb
│   ├── layer-stack.js    accordion layer cards, active ring, direction arrows
│   ├── topology.js       hosts, ladders, packet token (rendered as a pure function of step + t)
│   ├── fiber-link.js     SVG link, token colours repainted on JB.theme.onChange, WAAPI pulses
│   ├── pdu-view.js       nested-box encapsulation view with wrap / unwrap transitions
│   └── inspector.js      console, header fields, wire stats, event log
├── js/main.js            composition root: wires core ↔ views, shortcuts, persistence, toasts
└── tests/
    ├── osi-model.test.js node:test for data + core
    └── osi-model.e2e.mjs drives every feature above
```

The engine never touches the DOM. Views subscribe to `step` / `progress` / `state` and render from `(step, t)`, so pause, scrub and step-back need no special cases. The clock uses `performance.now()` deltas (fed by the shared ticker plus a small heartbeat), so playback keeps real time even when rAF is throttled.

No third-party libraries. GSAP, MotionPathPlugin, TextPlugin and the Tailwind CDN are gone: motion uses the Web Animations API, CSS transitions, and the per-frame render.

Reduced motion: the packet jumps between layers instead of gliding, there are no light pulses (the link just lights up), and the shared CSS makes transitions instant. Playback still works.

## Tests

```bash
cd experiments
node --test osi-model/tests/                  # unit: data + core
node tests/e2e/run.mjs osi-model --shots      # smoke + this spec, screenshots in tests/e2e/artifacts/
```
