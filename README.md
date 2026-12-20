# Histomingo

**Nine daily world history games** starring **Mingo**, the time-traveling pink flamingo.

All games run as static HTML, CSS, and vanilla JavaScript with zero build step — ready to deploy on GitHub Pages.

## The 9 Games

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

## Lab

Trial games on the home screen, kept apart from the 9 games' stats: three Events formats (`lab/bank`, `lab/place`, `lab/quiz`) **Timeline** (`lab/timeline`): drag 7 moments of history (events, births and deaths from `data/history.js`) into order in 3 checks; and **Portraits** (`lab/portraits`): name 9 historical figures from public-domain portraits that start pixelated and sharpen with each miss. Portraits data is built by `tools/portraits/fetch.py` + `build.py` (rules in `build.py`); images are copied to `img/portraits/`, with author and licence in `data/portraits.js`.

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
