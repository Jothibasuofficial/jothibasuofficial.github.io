# macOS Portfolio

A zero-dependency, macOS-style portfolio desktop.

## Highlights
- **Boot → login → desktop** flow with native-style lock screen, sleep, restart, shut down.
- **Window manager**: drag, 8-handle resize, edge snapping (top = maximize, left/right = halves), dock-directed minimize, zoom, Window menu, tile all.
- **Dock** with cosine magnification, bounce, running indicators.
- **Dynamic menu bar** that follows the active app; hover-switch between menus; live clock, real Battery API, online/offline status.
- **Apps**: Finder (icon/list/gallery, Quick Look, tags, search), Safari (tabs, history, start page), Messages (auto-reply chat from real data + endorsements), Mail (composes via `mailto:`), Notes (About, Experience, Education, Skills, Contact), Books (reading list), Terminal (virtual FS, `neofetch`, tab completion), System Settings (theme, accent, wallpaper, dock, brightness).
- **Spotlight** (⌘K, ⌘Space or `/`) across apps, projects, playgrounds, writing, endorsements, actions, plus a calculator.
- **Control Center**, notifications, desktop widgets, context menu, shortcuts sheet (Help → Keyboard Shortcuts).
- Light / Dark / Auto theme, accent colors, 5 wallpapers; preferences persist in `localStorage`.
- Responsive: ≤768px windows go full-screen with a bottom tab strip.

## Classic ⇄ macOS toggle
The main site (`../../index.html`) has a Classic | macOS switch in its header. The choice is stored in `localStorage['jb-view']` (`os` | `classic`) and the main site redirects to this desktop when it is `os`. Inside the OS use Apple menu → *Switch to Classic View*, the dock's last icon, or Spotlight. `../../index.html?view=classic` / `?view=os` force a view.

## Query parameters
`?skip=1` skip boot/login · `?app=<finder|safari|messages|mail|notes|books|terminal|settings>` · `?theme=light|dark` · `?wp=<aurora|dune|horizon|graphite|portrait>`

## Notes on honesty
This is a static site: Mail opens your mail client via `mailto:`, and external sites open in a new tab (many block embedding).

See [AGENTS.md](./AGENTS.md) for architecture and extension guidelines.
