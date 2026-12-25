# Shared runtime

What a playground page gets from `shared/`, and the page it starts from.

## Page skeleton

Script order matters. Scripts sit at the end of `<body>`, without `defer`.

```html
<html lang="en" class="no-js"><head>
  … meta …
  <script>/* JB_THEME_BOOT */(function(){var t='light';try{t=localStorage.getItem('jb-portfolio-theme')||'light'}catch(e){}document.documentElement.classList.add(t==='dark'?'dark':'light')})();</script>
  <link rel="preload" href="../../assets/fonts/jakarta-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="../../assets/css/fonts-icons.css">
  <link rel="stylesheet" href="../shared/dist/jb.css">
  <link rel="stylesheet" href="dist/app.css">
</head>
<body data-playground="<id>">
  <div id="jb-chrome"></div>                 <!-- shared header is rendered here from the catalogue -->
  <main class="jb-app fill" id="main"> … </main>
  <script src="../../assets/dist/playgrounds.js"></script>
  <script src="../shared/dist/jb.js"></script>   <!-- boots theme, header, motion -->
  <script src="dist/app.js"></script>
</body></html>
```

## Cheat sheet

| Need | Use |
|---|---|
| Element helpers | `JB.dom.qs/qsa/h/esc/on/replay/isTyping/prefersReducedMotion` |
| Events | `class X extends JB.core.Emitter` → `on/once/off/emit` |
| UI lifecycle | `class V extends JB.core.Component` → `init()`, `listen()`, `every(dt => …)`, `later()`, `observe()`, `destroy()` |
| Animation loop | `JB.core.ticker.add((dt, now) => …)` (one shared rAF, pauses when hidden) |
| Maths | `JB.math.clamp/lerp/damp/spring/ease/rng(seed)/softmax/formatNumber/formatBytes` |
| Persistence | `new JB.core.Store('jb.<id>')` → `get/set/update` |
| Feedback | `JB.toast(msg, { type: 'success' | 'error' | 'info' })` |
| Shortcuts | `JB.shortcuts.register({ key: 'space', label: 'Play / pause', run })` (reserved: `?`, `[`, `]`, `shift+d`) |
| Share | a `<button data-share>` anywhere (the shared header has one); logic in `shared/js/services/share.js` |
| Theme | `JB.theme.get()/toggle()/onChange(fn)` (canvas renderers should re-read colours on change). `toggle()` saves the choice at once and changes the page a moment later, with a sunset or a sunrise: `JB.themeSky`, in `js/services/theme-sky/`. Touch screens change at once and get a light ring instead (`wave.js`): keep it free of page snapshots and full-screen canvases, they freeze phones |
| Links | point at folders (`../caching/`), never at `index.html`; from a script use `JB.address.page('../caching/')` |
| Phones | `desktop: true` in the catalogue shows a note once: "better on a bigger screen", with a way to go on. `JB.smallScreen.show(el)` brings a result into view after a tap. `.only-touch` / `.only-keys` hold words for a finger or a keyboard |
| Declarative motion | `data-reveal`, `data-stagger`, `data-magnetic`, `data-spotlight`, `data-tilt`, `data-count-up`, `data-letters`, `data-ripple`; call `JB.motion.refresh(el)` after injecting markup |
| Tokens in canvas/SVG | `getComputedStyle(document.documentElement).getPropertyValue('--jb-accent')` |
