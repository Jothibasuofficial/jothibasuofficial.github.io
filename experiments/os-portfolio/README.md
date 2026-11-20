# macOS Portfolio

An interactive, high-fidelity portfolio web application designed around macOS Liquid Glass aesthetics and Human-Computer Interaction (HCI) principles.

## Features
- **Liquid Glass Visual System**: Authentic frosted glassmorphism with `backdrop-filter: blur(48px) saturate(1.8)`, specular top-edge light highlights, and concentric corner geometry.
- **Full Window Manager**: Focus hierarchy (`z-index`), drag with viewport clamping, corner resize handle, maximize/minimize, and interactive traffic lights with group-hover glyphs.
- **Dock with Spring Physics**: Parabolic cursor proximity magnification, launch bounce animation, active indicator dots, and hover tooltips.
- **Interactive Apps**:
  - **Finder**: Project directory with real-time category filtering (SaaS, Mobile, Labs), live search, and modal case studies.
  - **TextEdit**: Bio, full-stack tech stack chips, experience history, and clipboard email copy.
  - **Safari**: Live embedded view of the portfolio with browser navigation controls.
  - **Terminal**: Interactive CLI with command execution (`help`, `about`, `projects`, `skills`, `contact`, `neofetch`, `clear`, `open <app>`, `theme <dark|light>`), tab completion, and command history.
  - **Contact**: Interactive glass form with floating labels, input validation, and animated submission feedback.
- **Spotlight Search (⌘ + Space)**: Global search overlay indexing applications, projects, and system actions.
- **Dual Themes**: Complete macOS Dark & Light mode system support.

## Architecture
See [AGENTS.md](./AGENTS.md) for full architectural documentation, component breakdown, and extension guidelines.

```
experiments/os-portfolio/
├── index.html                           # App entry point
├── README.md                            # Documentation
├── AGENTS.md                            # Agent instructions & component reference
├── css/                                 # Modular stylesheets
└── js/                                  # Modular JavaScript (data, components, apps)
```
