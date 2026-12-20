# Histomingo

**Ten daily world history games** starring **Mingo**, the time-traveling pink flamingo.

All games run as static HTML, CSS, and vanilla JavaScript with zero build step — ready to deploy on GitHub Pages.

## The 12 Games

| Game | Folder | Summary |
| --- | --- | --- |
| **Figures** | `figures/` | 4×4 matrix grid of 171 historical figures across eras, roles, and regions |
| **Events** | `events/` | 4×4 matrix grid of 103 landmark historical events |
| **Connections** | `connections/` | Group 16 historical figures into 4 hidden themes |
| **Top 10** | `top10/` | Name the top 10 empires, monarchs, figures, or events for each prompt (5 lives) |
| **Monuments** | `monuments/` | Match 9 of the world's 500 best-known monuments to their black-and-white photos |
| **Time Desk** | `customs/` | 5 progressive clues (Era Stamp -> Signature Moment) per historical visitor |
| **Chronicle** | `chronicle/` | Identify landmark events from a radial Era Dial & 4 progressive clues |
| **Impostor** | `impostor/` | 5 rounds of 6 historical figures: 5 true facts vs. 1 plausible myth |
| **Time Compass** | `compass/` | Chronometer dial plotting earlier (left) and later (right) events by exact year offset |
| **Portraits** | `portraits/` | Match 9 names to black-and-white portraits of famous people; each turns to colour when named (219 public-domain portraits) |
| **Timeline** | `timeline/` | Drag 7 moments of history (events, births and deaths from `data/history.js`) into order; 3 checks, right cards lock |
| **Events Quiz** | `quiz/` | 5 events, 3 multiple-choice questions each (when, who, what is true) |

Timeline and Events Quiz are one-page games built on `shared/simple.js` + `shared/simple.css` (saves in `htl-*` / `hqz-*`; `?day=` plays an archive day, `?solo` practice).

Portraits data: `tools/portraits/fetch.py` + `build.py` pick the portraits (rules in `build.py`, images in `img/portraits/`, credits in `data/portraits.js`), then `tools/portraits/game.py` writes the game's file `portraits/portraits.js`.

Image credits: every Commons image (Monuments, Portraits, Impostor faces) shows its author, licence (linked to its text) and source in the game, and all of them are listed on `credits/`. Credit lines fixed by hand live in `tools/credits/overrides.json`; the builds apply them through `tools/credits/apply.py`.

## ChronoPass & Almanac

Every daily game awards **yrs** (*years travelled*), progression ranks (`Observer` → `Immortal`), a daily streak tracker, and a 60-entry **Time Almanac** spanning six historical eras (`ANC`, `CLA`, `MED`, `EAR`, `MOD`, `CON`).

## Hosting on GitHub Pages

Push the repository to GitHub and enable **Settings → Pages → Deploy from main branch (`/ (root)`)**. Every path in `histomingo` is relative, so it works seamlessly under `https://<username>.github.io/<repo>/`.

## Optional Online Features (Firebase)

Daily, Practice, Archive, and ChronoPass work completely locally out of the box. To enable global accounts, daily leaderboards, and live multiplayer rooms (*With friends*), create a Firebase project with Realtime Database + Google Auth and paste its config into `brand/firebase-config.js`.

## Verification

```bash
node tools/check.js
```
