# Agent Instruction & Architectural Reference: macOS Portfolio

> **Target Path**: `experiments/os-portfolio/`  
> **Host Environment**: Static GitHub Pages & local `file:///` (Zero-dependency, Vanilla HTML/CSS/JS)  
> **Design Philosophy**: macOS Liquid Glass + Human-Computer Interaction (HCI) Principles

---

## 1. Directory & File Structure

```
experiments/os-portfolio/
├── index.html                  # Joined from html/: menubar, dock, widgets, overlays, login
├── bundle.json                 # Which parts make index.html, dist/app.js and dist/app.css, in order
├── css/
│   ├── base/                   # Tokens, light/dark themes, shared controls (.btn .pill .seg .switch .slider)
│   ├── liquid-glass.css        # .glass material
│   ├── desktop/                # Wallpapers, widgets, lock and login
│   ├── menubar/                # Menu bar, Control Center, Spotlight
│   ├── dock.css, windows.css, finder/
│   ├── apps/                   # Notes, Messages, Safari, Books, Mail, Settings
│   └── responsive.css          # <=1180 hide widgets, <=768 full-screen windows, <=520 compact
└── js/                         # A large file keeps its entry point (finder.js) and its parts in a folder of the same name (finder/)
    ├── app.js                  # Boot, deep links (?app ?theme ?wp ?skip), init order
    ├── data/portfolio-data.js  # PERSON, PROJECTS, LABS, ARTICLES, ARCHIVE, TESTIMONIALS, EXPERIENCE, EDUCATION, SKILLS, SITES
    ├── components/
    │   ├── prefs.js            # Theme/accent/wallpaper/dock/brightness prefs (localStorage jb-os-prefs-v2)
    │   ├── ui.js               # sym() icons, appIconSrc, el(), tech chips
    │   ├── window-manager.js   # APPS registry, open/focus/close/minimize/zoom/snap/tile, drag & resize
    │   ├── menubar.js          # Clock, status items, dynamic app menu, handleAction router
    │   ├── dock.js, spotlight.js, control-center.js
    │   └── desktop.js          # Icons, widgets, context menu, lock/sleep/power, global shortcuts
    └── apps/
        └── finder.js notes.js messages.js safari.js books.js mail.js terminal.js settings.js
```

---

## 2. Content Rule
Playgrounds (LABS) live in ONE place: `../../assets/js/playgrounds/` (`PLAYGROUND_CATALOG`, shared with `../index.html`); `portfolio-data.js` maps live entries with an `os` block into `LABS`. Projects live in ONE place: `../../assets/js/projects/` (`PROJECT_CATALOG`, based on `2019/projects/*.html`). The classic site renders its grid and case-study modal from it, and `portfolio-data.js` maps it into `PROJECTS` for Finder, Quick Look, Spotlight and Terminal. Edit the catalogue, not copies.

Use only real content from the main portfolio (`../../index.html`, `../../2019/`). Never invent metrics, clients or testimonials. Edit `portfolio-data.js`; Finder, Spotlight, Terminal, Messages and Notes all read from it.

## 3. Strict Rules for AI Agents

1. **Zero External Build Tools / Dependencies**:
   - Do **NOT** introduce npm packages, bundlers (Webpack, Vite), or remote CDN dependencies that can fail offline.
   - All code must run natively via browser loading both on GitHub Pages and double-clicking `index.html` via `file:///`.

2. **Parts and Load Order**:
   - The page loads one script and one stylesheet, `dist/app.js` and `dist/app.css`. They are joined from the files listed in `bundle.json`, in that order. `index.html` is joined from `html/` the same way.
   - Edit the parts, never the joined files. Then run `npm run build` in `experiments/` (no packages needed). Keep each part under 100 lines.
   - Data comes first, then components and apps, then `window-manager.js` (it names every app), `desktop.js` and `app.js`.

3. **Global Function Availability**:
   - Because templates dynamically construct HTML with `onclick="..."` handlers (e.g., traffic lights, project cards, filter chips), all action handler functions must be globally scoped on `window` (use top-level `function name()` declarations).

4. **Concentric Radii & Liquid Glass Formula**:
   - Follow concentric geometric curvature: $R_{inner} = \max(0, R_{outer} - P)$.
   - Every floating panel must use `backdrop-filter: blur(48px) saturate(1.8)` and a 1px specular highlight border (`linear-gradient(180deg, var(--specular-top) 0%, transparent 50%)`).

5. **Motion Physics & Reduced Motion**:
   - Spring curves: `cubic-bezier(0.22, 1, 0.36, 1)` for transitions, `cubic-bezier(0.34, 1.56, 0.64, 1)` for bounce.
   - Respect `@media (prefers-reduced-motion: reduce)`.

---

## 4. How to Extend the Application

### Adding a New App
1. Create `js/apps/<name>.js` exposing content/init functions (globals).
2. Add an entry to the `APPS` registry in `window-manager.js` (`name, icon, w, h, minW, minH, content, init`).
3. Add a dock item in `html/`, the script in `bundle.json` (before `window-manager.js`), styles in `css/apps/`, and an entry in the Spotlight app list.

### Adding a New Project
- Add it to `../../assets/js/projects/`; `portfolio-data.js` maps it into `PROJECTS`.
- The Finder grid and Spotlight index will automatically populate the new entry.

---

## 5. Verification

```bash
cd experiments
npm run build && node tests/e2e/run.mjs os-portfolio
```
Visual check (headless Chrome, no server needed): open `index.html?skip=1&app=finder&theme=dark` with `--headless=new --use-angle=swiftshader --enable-unsafe-swiftshader --screenshot=...`. Note headless Chrome has a minimum window width of ~500px.
