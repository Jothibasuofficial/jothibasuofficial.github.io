# Earth Axis Explorer

A 3D Earth that compares the **geographic** poles (where the spin axis comes out of the surface) with the **magnetic dip** poles (where field lines are vertical). It also covers **magnetic drift** from 1590 to 2025, **axial tilt and seasons**, and **polar phenomena** such as the midnight sun and polar night.

## What it teaches

- The geographic poles are fixed, but the magnetic poles wander. Scrub NOAA/IGRF pole positions from 1590 to 2025 and watch the North dip pole race from Canada toward Siberia: about 9 km/yr before 1970, about 55 km/yr around 2005, and slowing to about 37 km/yr by 2025.
- The two dip poles are not antipodal, and the best-fit dipole axis (WMM2025) is tilted 9.21° from the spin axis.
- A compass points toward the magnetic pole, not true north. The playground shows an approximate declination (the bearing to the dip pole).
- Seasons come from the 23.4° axial tilt. Pick a date to see the subsolar latitude, the tropics and polar circles, day length, noon Sun height and when the Sun stays up (or down) all day.
- The tilt itself drifts (IAU 2006 obliquity, shown for the selected year).

## Features

| Area | Features |
|---|---|
| Globe (globe.gl 2.46.2) | NASA Blue Marble (light theme) or Black Marble (dark theme) texture that switches live with the theme, a topology bump map and a night-sky background. Atmosphere, auto-rotate, country borders with a hover lift and tooltip, graticule, labels. Points for the 5 places of interest, magnetic-pole markers that move with the year, drift trails for both poles, dashed geographic-to-magnetic offset arcs, tropics, polar circles and the subsolar circle. Selecting a place gives a smooth camera fly-to and a ripple pulse. |
| Planetary diagnostics | Live view centre (`LAT / LNG / ALT`), distance to the geographic North Pole, surface rotation speed, distance to magnetic north, approximate declination, daylight hours, noon Sun height, and a polar-phenomenon badge. Numbers tween and pop when they change. |
| Poles & places | Geographic N/S, North/South magnetic pole (positioned for the selected year, with the 2005 survey reference), and Tamil Nadu (the observation zone). The "Geographic Extremes" card shows the description and live numbers. |
| Territory | Search 177 Natural Earth countries by name or ISO code (ranked, keyboard navigable). Picking one flies the camera there and shows Territory Insight: name, ISO, region, population, label point and distance to magnetic north. You can also click a country on the globe. |
| Magnetic drift | A timeline with play/pause, scrubber, milestones (1831, 1948, 2007), a 1×/2×/5× speed control and two spans (1900+ IGRF, or 1590+ gufm1 + IGRF). Shows both pole positions, their offset from the geographic pole and drift speed, a speed sparkline, and the Drift Update, Geodynamo and Dipole cards. |
| Axial tilt & seasons | Tilt, subsolar latitude and polar circle for the selected year. Equinox/solstice presets, a day-of-year slider, and a side-view tilt diagram (spin axis, magnetic offset, tropics, polar circles, the view latitude and the night side). |
| Polar map | A 2D azimuthal-equidistant map of either pole with the drift trail, 25-year ticks, the polar circle and the observer. Click it to move the observation point. It is also the **fallback** when WebGL or the CDN is unavailable. |

## Keyboard

| Key | Action |
|---|---|
| `Space` | Play / pause magnetic drift |
| `←` `→` | Previous / next year (`Shift` + arrow = 10 years) |
| `Home` `End` | First year of the span / 2025 |
| `1`–`5` | Fly to Geo N, Geo S, Mag N, Mag S, Tamil Nadu |
| `0` | Reset view |
| `V` | Switch 3D globe / polar map |
| `H` | Polar map: switch hemisphere |
| `S` | Next season preset |
| `Y` | Switch timeline span |
| `R` `A` `B` `T` `C` `L` `G` | Toggle auto-rotate, atmosphere, borders, trails, tilt circles, labels, graticule |
| `+` / `-` | Zoom |
| `/` | Search territory |

The arrow keys, `Home`/`End` and `Space` stay native while a slider or switch has focus. Press `?` for the sheet. `[`, `]` and `Shift+D` are reserved by the shared header.

## Architecture

```
earth-axis/
├── index.html            markup only (header comes from the shared chrome)
├── css/earth-axis.css    playground-only styles on var(--jb-*) tokens; the stage uses the `.dark` token scope
├── js/data/              poles.js (NOAA yearly dip-pole series 1590–2025), places.js, config.js (pinned CDN URLs, constants), copy.js
├── js/core/              pure, DOM-free, unit tested
│   ├── geo.js            great circles, bearings, slerp, declination, polar projection, centroids
│   ├── drift.js          poleAt/trail/speed/offset + Timeline (Emitter playback engine)
│   ├── sun.js            obliquity (IAU 2006), solar declination, day length, polar day/night
│   ├── countries.js      CountryIndex: normalise Natural Earth properties, ranked search
│   ├── format.js         coordinate / unit formatting
│   └── explorer.js       Explorer (Emitter): app state + snapshot() of every derived number
├── js/ui/                Component subclasses
│   ├── loader.js         WebGL check, mirror-fallback loading of scripts/images/JSON with timeouts
│   ├── globe-view.js     globe.gl adapter (render(snapshot) → layers; emits pov/place/country)
│   ├── polar-map.js      SVG renderer with the same render(snapshot) contract
│   ├── tilt-diagram.js, timeline-bar.js, territory-search.js, panels.js, controls.js (Seg, Readouts tween/pop, Sparkline)
├── js/main.js            composition root: wiring, shortcuts, persistence (Store 'jb.earth-axis'), boot/fallback
└── tests/                earth-axis.test.js (node:test) · earth-axis.e2e.mjs
```

The globe library and textures load **after** the window `load` event. Each asset has a jsDelivr mirror and an unpkg mirror, and every mirror has its own timeout. If WebGL is missing or every mirror fails, the stage switches to the polar map with a notice, and all panels keep working. Add `?globe=off` to the URL to force the fallback.

## Data sources

- Magnetic dip poles: NOAA NCEI, *Wandering of the Geomagnetic Poles*, IGRF pole locations 1590–2025 (gufm1 before 1900).
- Dipole poles and tilt: NCEI / WMM2025.
- Obliquity: IAU 2006 (Capitaine et al.). Sun position: the Astronomical Almanac low-precision formula.
- Textures: three-globe 2.45.7 examples (NASA). Borders: Natural Earth 1:110m (globe.gl 2.46.2 example dataset).

## Test

```bash
cd experiments
node --test earth-axis/tests/
node tests/e2e/run.mjs earth-axis --shots
```
