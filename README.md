# Vassalia

A turn-based historical strategy game played on the real provinces of Turkey and seven other countries. You lead one of the great houses: build up your provinces, raise armies, research, make alliances and govern with a council of historical figures, from Alexander the Great to Adam Smith. An optional Scholar Mode asks questions as you play.

The game was called **Anatolia 81** until November 2026. Its Turkey campaign is now called Turkey 81, like the other campaigns, and saved games from before the rename still load.

This is the **Soundtrack Edition**: the original game's rules, maps, AI and online play, with a live 3D world, a full-screen interface, concept art and a seven-piece original soundtrack.

## How to play

**Online:** play at https://woeman.github.io/Anatolia/ (once GitHub Pages is switched on; see [docs/SHARING.md](docs/SHARING.md) for the one-time setup and how the website is built).

**Offline:** open [`dist/Vassalia.html`](dist/Vassalia.html) on GitHub, press the download button (about 83 MB) and double-click the downloaded file. It is one self-contained file that runs in any modern browser, fully offline, with the music included.

**From the source folder:** download the repository (the green **Code** button, then **Download ZIP**), unzip it and open `index.html` in Chrome, Edge, Firefox or Safari. No server or install is needed. The 3D board needs WebGL; without it the game uses the flat 2D atlas.

**Controls:** drag to pan, right-drag to rotate, scroll or pinch to zoom, click a territory to inspect it. E ends the turn, 1 to 7 open the command panels, P toggles political colours and M mutes the music.

## What's in here

- `index.html`, `js/`, `css/`: the game. `js/maps.js` and `js/engine.js` are the original rules. `engine.js` now adds the "cunning rivals" bots; with that rule off, the rules and bots are exactly the original's.
- `assets/`, `concepts/`, `fonts/`: artwork, the six concept paintings and the bundled fonts. `assets/models/` holds the 24 sculpted 3D landmarks (see `tools/meshy-landmarks.json`).
- `audio/music/` is the soundtrack as played; `audio/originals/` is the supplied recordings, untouched.
- `dist/`: the single-file build. Rebuild it with `python3 tools/build-standalone.py`.
- `original/`: the original game file and implementation brief, byte for byte.
- `docs/briefs/`: the development briefs for each phase.
- `tests/`, `tools/`, `screenshots/`: test suites, the artwork scanner and screenshots of the running game.

For the full file map, artwork workflow and controls, see [PROJECT-GUIDE.md](PROJECT-GUIDE.md). Where development stands and what comes next is in [DEVELOPMENT-CHECKPOINT.md](DEVELOPMENT-CHECKPOINT.md), with history in [CHANGELOG.md](CHANGELOG.md) and test results in [TEST-REPORT.md](TEST-REPORT.md).

## Testing

```bash
node tests/engine-sim.js js       # rules check (classic rivals): must match the original's fingerprint
node tests/rivals-checks.js       # cunning rivals: grudges, ganging up, signalled betrayals
node tests/rivals-sim.js 80       # rival balance across all 8 campaigns, classic vs cunning
node tests/artwork-pipeline.js    # artwork resolver and manifest
node tests/music-tests.js         # soundtrack behaviour
node tests/browser-tests.js tests/out   # full Playwright browser suite (slow)
node tests/landmarks-shots.js           # close-up renders of the sculpted landmarks on every campaign
```

## Credits

Fonts are Cinzel and Alegreya Sans under the SIL Open Font License (licences in `fonts/`). Three.js is bundled in `js/vendor/`. The soundtrack is original instrumental music generated with Suno for this project. The sculpted landmarks were generated with Meshy (text to 3D) and baked to vertex colours by `tools/meshy-bake.py`.
