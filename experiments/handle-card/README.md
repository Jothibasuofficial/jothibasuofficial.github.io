# Handle Card

Type a username from one of eight sites, get a card worth showing, and share it with one link. The portrait sits in an engraved seal, in the manner of a banknote.

- **The seal is generated from the username**, in one of eight patterns. The same name always gives the same engraving, and different names give different ones.
- **The bezel is real data:** 30 marks for recent public activity, clockwise, with today at twelve o'clock.

## Features

- Contributions and activity overview, as on a GitHub profile: a square for each day of the last year, and the split of commits, code review, pull requests and issues.
- Any year since the account began, or the last twelve months: pick it in the panel or press Y.
- Opens in Titanium with the Orbit pattern. The numbers and the activity bezel start hidden; switch them on under Show on the card.
- Eight patterns for the seal: Banknote, Knot, Strings, Sunflower, Contour, Facet, Circuit and Orbit. The picker previews all of them with the current username and finish.
- Eight finishes (Obsidian, Indigo, Aurora, Ember, Gilt, Titanium, Porcelain, Rose), each a lit surface with its own light, foil and grain.
- Four shapes (Fit screen, Wide 1200 × 630, Portrait 1080 × 1350, Strip 1200 × 300) and seven optional sections. The seal grows into the space that hidden sections leave. With the contributions and the languages or repositories both on it, Wide grows to 1200 × 800 and Portrait to at most 1080 × 1745.
- On the page the card turns towards the pointer and its foil catches the light; the seal is engraved line by line when a profile arrives. Both respect reduced motion.
- **The link is the state:** `?u=mira&theme=aurora&pattern=knot&layout=wide&year=2024&hide=bio,repos`. Defaults are left out and unknown values fall back to the default; `hide=none` shows every section. A shared link opens in **full view**: only the card, as large as the screen allows, with Make yours, Customize this card and Open on GitHub under it. The editor adds `&edit` to its own address, never to the link it copies, so a refresh stays where you are.
- "Fit screen" keeps the shape out of the link, so phones open Portrait and large screens Wide.
- Copy link, Copy image, Download PNG (twice the size of the card) and Copy as text.
- Accepts `name`, `@name` or a pasted profile address. An address also picks its site.
- Clear loading, empty, unknown account, offline and rate-limit states.

## Data

Straight from the browser, without a token or a server of our own. Only sites whose public data a page may read qualify; Medium, LeetCode, Reddit, Docker Hub and LinkedIn do not allow it.

| Site | Numbers | Shares | Best work | Bezel | Requests |
|---|---|---|---|---|---|
| GitHub | followers, repos, stars | languages | repositories | 30 days | 5 |
| GitLab | projects, stars, forks | languages of the 5 most starred | projects | 30 days | up to 8 |
| Codeberg | followers, repos, stars | languages | repositories | 30 days | 3 |
| DEV | articles, reactions, comments | topics | articles | 12 months | 2 |
| Stack Overflow | reputation, answers, gold badges | tags | answers | 12 months | 4 |
| Hugging Face | followers, repos, likes | models, datasets, spaces | most liked | 12 months | up to 4 |
| Bluesky | followers, posts, likes | own posts, replies, reposts | posts | 30 days | 3 |
| Hacker News | karma, stories, points | sites shared | stories | 30 days | 3 |

- A card is kept in `localStorage` (`jb.handle-card:*`) and reused for one hour. The 12 newest are kept, for up to a week, and an older copy is shown with a note when a site cannot answer.
- GitHub allows 60 requests an hour from one network, Stack Overflow 300 a day. After a limit nothing more is sent to that site until it resets, unless the visitor presses Try again or Refresh. The other sites keep working.
- A "+" means the number comes from the newest or best 100, not from everything. When a site returns a full page of activity, the bezel shows the time that page spans.
- The contribution calendar is on the cards of GitHub and Codeberg, the activity overview on those of GitHub; other sites do not offer them.
- The calendar and the overview of a GitHub profile are public, but GitHub does not let other pages read them. Two free services pass them on, and each learns the username that was typed: [github-contributions-api](https://github.com/grubersjoe/github-contributions-api) for the calendar and [Jina Reader](https://jina.ai/reader/) for the overview.
- Both are what GitHub shows on the profile, so private work counts when its owner shows it there. Counting with GitHub's search would miss all of it. An owner who turned the overview off on GitHub has none on the card either.
- They come after the card and never hold it up. What has not come within 12 seconds is left out, with a note, and asked for again after 5 minutes. A past year is kept for a week.
- GitLab and Codeberg do not let other sites copy their pictures, and Hacker News has none. Those cards show an initial.
- Stack Overflow names are not unique: a name finds the member with the most reputation, and the link keeps their number.
- Bluesky accounts that ask not to be shown to signed-out people are respected.
- Forks are not counted.

A link preview in a chat app shows the page's general image, not the person's card: that would need a server. Post the PNG for that.

## Keyboard shortcuts

| Key | Action |
|---|---|
| / | Type a username |
| C | Copy the link |
| D | Download the PNG |
| T | Next finish |
| P | Next pattern |
| Y | Contributions of the year before |
| F | Full view, and back |
| Esc | Leave full view |

`?`, `[`, `]` and `Shift+D` are the shared shortcuts.

## Architecture

```
js/data/options.js      finishes, patterns, shapes, sections, limits, sample handle
js/core/link.js         address <-> state, and reading what people type
js/core/profile.js      sums, shares, activity and the text summary, the same for every site
js/core/sites/site.js   the class every site extends; one file for each site beside it
js/core/sites.js        the list of sites, and which one an address belongs to
js/core/year.js         the contribution calendar and the activity overview
js/core/client.js       requests, cache, error kinds
js/core/seal.js         username + pattern -> engraving, activity -> bezel
js/core/patterns/*.js   one file for each pattern; kit.js says what a pattern takes and returns
js/core/scene.js        lays the card out as a flat list of shapes
js/core/svg.js          paints a scene as SVG, for the page
js/main/year.js         asks for the chosen year and draws it when it comes
js/ui/painter.js        measures text, loads the avatar, paints a scene to canvas, for the PNG
js/ui/options-panel.js  finish, shape and section controls
js/ui/pattern-picker.js the pattern choices, previewed with the visitor's own seal
js/main.js              composition root
```

The card is laid out once and painted twice, so the PNG always matches the screen. To add a finish, add an entry to `themes`: a test checks the contrast of every word against the lit surface behind it. To add a pattern, add a file to `core/patterns/`, list it in `bundle.json` and name it in `patterns` in `options.js`. To add a site, extend `Site` (its comment lists what it needs), add it to `sites.js` and `bundle.json`, and put a recorded answer in `tests/fixtures.js`.

## Tests

```bash
cd experiments
node tools/test-unit.mjs handle-card
node tests/e2e/run.mjs handle-card --shots     # the sites are stubbed
```
