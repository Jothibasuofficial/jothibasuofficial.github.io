# Agent Instruction & Architectural Reference: macOS Portfolio

> **Target Path**: `experiments/os-portfolio/`  
> **Host Environment**: Static GitHub Pages & local `file:///` (Zero-dependency, Vanilla HTML/CSS/JS)  
> **Design Philosophy**: macOS Liquid Glass + Human-Computer Interaction (HCI) Principles

---

## 1. Directory & File Structure

When making modifications, refactoring, or extending features, strictly adhere to the following folder structure:

```
experiments/os-portfolio/
├── index.html                           # Main entry point & semantic DOM skeleton
├── README.md                            # High-level overview & developer guide
├── AGENTS.md                            # This agent specification & architecture document
├── css/
│   ├── styles.css                       # Master stylesheet importing all modular CSS files
│   ├── base.css                         # System reset, typography, design tokens, light/dark themes
│   ├── liquid-glass.css                 # Liquid glass surfaces & specular gradient highlights
│   ├── desktop.css                      # Boot screen, wallpaper, desktop icons, context menu, lock screen
│   ├── menubar.css                      # 28px menu bar, dropdown menus, control center popover
│   ├── dock.css                         # Bottom dock, parabolic spring magnification, tooltips, indicators
│   ├── windows.css                      # Window chrome, titlebars, traffic lights, resize handles, animations
│   ├── finder.css                       # Finder layout, sidebar, project cards, filter chips, detail modal
│   ├── apps.css                         # TextEdit, Safari, Terminal, Contact form, Spotlight, Notifications
│   └── responsive.css                   # Responsive breakpoints (<768px tablet, <480px mobile)
└── js/
    ├── app.js                           # Application lifecycle, boot sequence, auto-launcher
    ├── data/
    │   └── portfolio-data.js            # PROJECTS (11 items), SKILLS, and EXPERIENCE datasets
    ├── components/
    │   ├── window-manager.js            # Window creation, focus hierarchy, drag physics, resize, maximize/minimize
    │   ├── menubar.js                   # Live clock, dropdown menus, action router, theme toggle
    │   ├── dock.js                      # Parabolic spring magnification, bounce animation, indicator dots
    │   ├── desktop.js                   # Desktop icons, context menu, lock screen, global keyboard shortcuts
    │   ├── spotlight.js                 # Spotlight search engine, search indexing, keyboard navigation
    │   └── control-center.js            # Quick settings tiles, sliders, notifications stack
    └── apps/
        ├── finder.js                    # Finder explorer, sidebar navigation, project filtering, detail modal
        ├── textedit.js                  # About me document, skills grid, experience, clipboard copy
        ├── safari.js                    # Browser window, URL bar, navigation controls, iframe embedding
        ├── terminal.js                  # Interactive terminal REPL, command execution, tab completion, history
        └── contact.js                   # Contact form, floating labels, validation, submission feedback
```

---

## 2. Component Responsibility Matrix

| File / Folder | Primary Responsibility | Key Functions / Variables |
|---|---|---|
| `index.html` | Top-level DOM structure for all OS surfaces | Declares script tags and links `css/styles.css` |
| `css/base.css` | CSS tokens, color schemes, reset, fonts | `--accent`, `--bg-glass`, `[data-theme="dark"]`, `[data-theme="light"]` |
| `css/liquid-glass.css` | Specular highlights, blur, saturation | `.liquid-glass`, `.specular-highlight::before` |
| `css/windows.css` | Window styling, traffic lights, shadows | `.window`, `.win-titlebar`, `.tl-group`, `.tl-red`, `.win-resize` |
| `css/dock.css` | Dock geometry & spring physics | `#dock`, `.dock-item`, `--dock-item-scale`, `.dock-bounce` |
| `js/data/portfolio-data.js` | Portfolio data source | `PROJECTS`, `SKILLS`, `EXPERIENCE` |
| `js/components/window-manager.js` | Window lifecycle & physics | `createWindow()`, `focusWindow()`, `closeWindow()`, `minimizeWindow()`, `setupDrag()`, `setupResize()` |
| `js/components/menubar.js` | System clock, menus, actions | `updateClock()`, `toggleTheme()`, `closeAllMenus()`, `handleAction()` |
| `js/components/dock.js` | Dock magnification & indicators | `dockMagnify()`, `dockReset()`, `dockBounce()`, `updateDockDot()` |
| `js/components/desktop.js` | Desktop icons, context menu, shortcuts | `selectDesktopIcon()`, `showContextMenu()`, `openLockScreen()`, keyboard listener |
| `js/components/spotlight.js` | Universal search overlay | `openSpotlight()`, `closeSpotlight()`, `spotlightSearch()`, `spotlightKeydown()` |
| `js/components/control-center.js` | Quick settings & notification stack | `toggleControlCenter()`, `toggleCCTile()`, `showNotification()`, `dismissNotification()` |
| `js/apps/finder.js` | Finder file browser & project modal | `getFinderContent()`, `renderProjectGrid()`, `openProjectDetail()` |
| `js/apps/textedit.js` | Bio, credentials, resume download | `getTextEditContent()`, `copyEmail()` |
| `js/apps/safari.js` | Embedded browser experience | `getSafariContent()`, `safariReload()`, `safariNavigate()` |
| `js/apps/terminal.js` | Interactive command prompt | `getTerminalContent()`, `termPrint()`, `termRun()`, `termTabComplete()` |
| `js/apps/contact.js` | Interactive messaging form | `getContactContent()`, `submitContactForm()`, `checkFieldValue()` |
| `js/app.js` | Initialization & startup orchestration | `runBoot()`, `DOMContentLoaded` listener |

---

## 3. Strict Rules for AI Agents

1. **Zero External Build Tools / Dependencies**:
   - Do **NOT** introduce npm packages, bundlers (Webpack, Vite), or remote CDN dependencies that can fail offline.
   - All code must run natively via browser loading both on GitHub Pages and double-clicking `index.html` via `file:///`.

2. **Script Loading Order in `index.html`**:
   Ensure scripts in `index.html` maintain their dependency hierarchy:
   ```html
   <script src="js/data/portfolio-data.js"></script>
   <script src="js/components/control-center.js"></script>
   <script src="js/components/menubar.js"></script>
   <script src="js/components/dock.js"></script>
   <script src="js/components/spotlight.js"></script>
   <script src="js/apps/finder.js"></script>
   <script src="js/apps/textedit.js"></script>
   <script src="js/apps/safari.js"></script>
   <script src="js/apps/terminal.js"></script>
   <script src="js/apps/contact.js"></script>
   <script src="js/components/window-manager.js"></script>
   <script src="js/components/desktop.js"></script>
   <script src="js/app.js"></script>
   ```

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

### Adding a New Window / App
1. **Create an app component** in `js/apps/<app-name>.js`:
   ```javascript
   function getMyAppContent() {
     return '<div class="myapp-container">...</div>';
   }
   function initMyApp() {
     // Optional DOM event listeners
   }
   ```
2. **Register the app config** in `js/components/window-manager.js`:
   ```javascript
   // Inside openOrFocusWindow(id):
   configs['myapp'] = { title: 'My App', w: 600, h: 450 };
   
   // Inside getWindowContent(id):
   if (id === 'myapp') return getMyAppContent();
   
   // Inside initWindowContent(id):
   if (id === 'myapp') initMyApp();
   ```
3. **Add app launcher** to `index.html`:
   - Add to Desktop Icons (`#desktop-icons`) or Dock (`#dock`).
   - Add to `SPOTLIGHT_APPS` in `js/components/spotlight.js`.
   - Add `open myapp` to `TERM_COMMANDS` in `js/apps/terminal.js`.
4. **Link styles** in `css/apps.css` and register the script tag in `index.html`.

### Adding a New Project
- Update the `PROJECTS` array in `js/data/portfolio-data.js`.
- The Finder grid and Spotlight index will automatically populate the new entry.

---

## 5. Verification Command for Agents

After making modifications to any JavaScript file, run the following verification command to guarantee zero syntax errors and valid combined execution:

```bash
node -e "
const fs = require('fs');
const files = [
  'experiments/os-portfolio/js/data/portfolio-data.js',
  'experiments/os-portfolio/js/components/control-center.js',
  'experiments/os-portfolio/js/components/menubar.js',
  'experiments/os-portfolio/js/components/dock.js',
  'experiments/os-portfolio/js/components/spotlight.js',
  'experiments/os-portfolio/js/apps/finder.js',
  'experiments/os-portfolio/js/apps/textedit.js',
  'experiments/os-portfolio/js/apps/safari.js',
  'experiments/os-portfolio/js/apps/terminal.js',
  'experiments/os-portfolio/js/apps/contact.js',
  'experiments/os-portfolio/js/components/window-manager.js',
  'experiments/os-portfolio/js/components/desktop.js',
  'experiments/os-portfolio/js/app.js'
];
files.forEach(f => new Function(fs.readFileSync(f, 'utf8')));
console.log('ALL JS FILES VALID!');
"
```
