# Handle Card

Type a GitHub username, get a card worth showing, and share it with one link. The portrait sits in an engraved seal, in the manner of a banknote.

- **The seal is generated from the username.** The same name always gives the same engraving, and different names give different ones.
- **The bezel is real data:** 30 marks for the last 30 days of public activity, clockwise, with today at twelve o'clock.

## Features

- Eight finishes (Obsidian, Indigo, Aurora, Ember, Gilt, Titanium, Porcelain, Rose), each a lit surface with its own light, foil and grain.
- Four shapes (Fit screen, Wide 1200 × 630, Portrait 1080 × 1350, Strip 1200 × 300) and five optional sections. The seal grows into the space that hidden sections leave.
- On the page the card turns towards the pointer and its foil catches the light; the seal is engraved line by line when a profile arrives. Both respect reduced motion.
- **The link is the state:** `?u=mira&theme=aurora&layout=wide&hide=bio,repos`. Defaults are left out and unknown values fall back to the default. "Fit screen" keeps the shape out of the link, so phones open Portrait and large screens Wide.
- Copy link, Copy image, Download PNG (twice the size of the card) and Copy as text.
- Accepts `name`, `@name` or a pasted profile address.
- Clear loading, empty, unknown account, offline and rate-limit states.

## Data

Three public GitHub requests per new card, straight from the browser: the user, up to 100 of their repositories, and up to 100 public events. No token, no server.

- GitHub allows 60 such requests an hour from one network, about 20 new cards.
- A card is kept in `localStorage` (`jb.handle-card:*`) and reused for one hour. The 12 newest are kept, for up to a week, and an older copy is shown with a note when GitHub cannot answer.
- After a rate limit nothing more is sent until GitHub's reset time, unless the visitor presses Try again or Refresh.
- Forks are not counted. With more than 100 repositories, stars come from the 100 most recently updated and are shown with a "+".
- Languages are the share of repositories by main language, not lines of code.
- GitHub's activity feed covers 30 days. For a busy account the bezel shows the time its last 100 events span.

A link preview in a chat app shows the page's general image, not the person's card: that would need a server. Post the PNG for that.

## Keyboard shortcuts

| Key | Action |
|---|---|
| / | Type a username |
| C | Copy the link |
| D | Download the PNG |
| T | Next finish |

`?`, `[`, `]` and `Shift+D` are the shared shortcuts.

## Architecture

```
js/data/options.js      finishes, shapes, sections, limits, sample handle
js/core/link.js         address <-> state, and reading what people type
js/core/profile.js      GitHub's answers -> the card's model, text summary
js/core/github.js       requests, cache, error kinds
js/core/seal.js         username -> engraving, activity -> bezel
js/core/scene.js        lays the card out as a flat list of shapes
js/core/svg.js          paints a scene as SVG, for the page
js/ui/painter.js        measures text, loads the avatar, paints a scene to canvas, for the PNG
js/ui/options-panel.js  finish, shape and section controls
js/main.js              composition root
```

The card is laid out once and painted twice, so the PNG always matches the screen. To add a finish, add an entry to `themes`: a test checks the contrast of every word against the lit surface behind it.

## Tests

```bash
cd experiments
node tools/test-unit.mjs handle-card
node tests/e2e/run.mjs handle-card --shots     # GitHub is stubbed
```
