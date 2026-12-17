# Vassalia pocket edition (phone prototype)

A simplified, phone-first version of Vassalia on a 3D tabletop. It lives on the `phone-prototype` branch and is not part of the live game: the Pages workflow only publishes `main`.

**How it plays:** 12 regions per campaign, three resources (gold, grain, influence), up to three action cards a turn (Build, Recruit, March, Treaty), battles settled by one roll with the odds shown first, a historical moment every four turns, and an adviser's tip each turn. Rule 7 of the 12 regions within 20 turns; if no one does, the house ruling the most regions when the clock runs out wins. A game takes about 15 minutes.

**Playable now:** Mesopotamia, as any of its four houses (the Sumerians of Ur are the gentlest start, the Abbasids the hardest). The other seven campaigns show on the title screen as "Soon".

## Files

| File | What it does |
| --- | --- |
| `index.html`, `style.css` | The screens: title, game, sheets, ending |
| `geo.js` | Turns a campaign's map raster from `js/maps.js` into 12 regions (borders, neighbours, anchors) |
| `data.js` | Each campaign: regions, houses, advisers, colours, and which main-game paintings and music it uses |
| `rules.js` | The rules and the rival houses' choices, with no drawing code (also run by `tests/phone-sim.js`) |
| `board.js` | The 3D tabletop: painted map cloth, raised region tiles, the main game's buildings, figurines |
| `game.js` | The interface: cards, battle and treaty sheets, rivals' turns, tips, saving |
| `art/manifest.js` | Painted card art, once it exists (see `docs/art/PHONE-ART.md`) |
| `tools/stage.py` | Builds a self-contained copy for a private preview: `python3 phone/tools/stage.py OUT_DIR` |

## Running it

Serve the repository root (for example `python3 -m http.server`) and open `/phone/`. To check the balance: `node tests/phone-sim.js irq 300`.

## Adding a campaign

Add an entry to `PHONE_CAMPAIGNS` in `data.js` with 12 seed points (`x`, `y` in map cells), what each yields, a line of history, 4 houses with their capitals, a council, paint colours and river lines. `geo.js` grows the regions from the seed points over the campaign's real coastline. Run the simulator to check each house can win.
