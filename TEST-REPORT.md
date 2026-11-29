# Test report: Vassalia enhanced edition

Tested on 27 and 28 November 2026, in a Linux cloud container, with headless Chromium 158 driven by Playwright 1.63. That machine has no graphics card, so WebGL ran on SwiftShader, Chrome's software renderer.

**What this means for numbers:** the draw-call and triangle counts below are real counts from the renderer. No frame rates or timings are given as benchmarks, because software rendering says nothing about speed on real hardware.

## Cunning rivals (29 November 2026)

Headless, all 8 campaigns, 80 seeded computer-only games per campaign per mode at Normal (1,280 games), with house 0 played by the classic bot as a stand-in for a steady player. Full table: `node tests/rivals-sim.js 80`.

| Measure (average over the 8 campaigns) | Classic rivals | Cunning rivals |
| --- | --- | --- |
| The leader at round 8 goes on to win | 46% | 35% |
| Winner's lead over second place | 13.1 | 13.6 |
| Games won by taking every capital | 3% | 5% |
| Attacks per game | 47 | 54 |
| Pacts signed / broken per game | 9.8 / 0.95 | 11.7 / 0.53 |
| Stand-in player wins (fair share about 26%) | 29% | 26% |
| Stand-in with +1 goods a turn (a stronger player) | 44% | 32% |

Every game finished in all modes, and at Relaxed and Ruthless too. On Relaxed the stand-in wins 30% with cunning rivals (33% classic).

| Check | Result |
| --- | --- |
| `node tests/engine-sim.js js` (cunning off) | **PASS.** Fingerprint `7c47a663ab2a27939f4a0b41c844e8f39e4e9389`, same as the original. |
| `node tests/rivals-checks.js` | **PASS.** A rival you attack refuses your pact and names the place, unless outmatched; the grudge fades; a runaway leader is refused; nobody gangs up on Relaxed; 120 games finish; 42 of 42 broken pacts were signalled at least a round ahead. |

## Campaign playtest pass (29 November 2026)

All 8 campaigns on the current main (after PR 23 and 24), at 1440×900 with the 3D board on.

| Check | Result |
| --- | --- |
| `node tests/engine-sim.js js` | **PASS.** Fingerprint 7c47a663…9389, same as the original. |
| 960 bot-only games (the same harness with 40 seeds per map and variant) | **PASS.** No crashes, no games that failed to end, no negative armies, resources or bad owners. |
| `node tests/campaign-playtest.js` (new): one 8-round game per campaign through the real interface, with 4 random button presses in the province card and drawers on each of your turns, then End turn | **PASS on all 8.** 0 page errors, 0 console errors, 0 stuck turns, 0 layout problems on setup, introduction, board, drawers and result. 256 presses covered recruit, move, attack, market, give, trade, research, non-aggression pacts, swaps and pact breaks. |
| `node tests/board-perf.js` (new): draw calls and triangles per frame, board build time, memory | No errors, no memory growth when switching campaigns (56–119 MB). Board: 307 (Iraq) to 1,811 (Britain) draw calls and 0.34–0.77 M triangles per frame. Title harbour: 1,925 draw calls and 2.2 M triangles per frame, the heaviest scene in the game. |
| `node tests/laptop-layout.js` at 1280×720, 1366×768@125% and 1280×720@150% | Clean, except the known 1280×720@150% case (853 px wide falls into the phone layout, out of scope). |

Worth a look on a real laptop: the title harbour and the Britain and Turkey boards issue the most draw calls, so they are the likeliest to drop frames on integrated graphics.

## Laptop and browser QA pass (28 November 2026)

Laptop screens only, as asked: no phone or tablet work. Tested in headless Chromium 158 (Playwright 1.63) and in **WebKit, Safari's engine** (WebKitGTK 2.52 MiniBrowser, driven through its WebDriver, `Safari/605.1.15` user agent), both with software WebGL. Browser zoom is emulated the way browsers do it: a CSS viewport of size ÷ zoom at a device pixel ratio equal to the zoom.

| Check | Result |
| --- | --- |
| Layout sweep, Chromium (`node tests/laptop-layout.js`): 1280×720, 1366×768, 1440×900 and 1920×1080, each at 100%, 125% and 150%, on 12 screens each (title, setup, introduction, board, inspector, the five drawers, settings, result) | **Before the fix: the bottom map controls overlapped other panels at every one of the 11 laptop-width size and zoom pairs (1280×720 at 150% falls into the phone layout; see below). After the fix: clean at all 11 laptop-width pairs.** No page scroll, nothing off screen, no clipped modals or button text. |
| The same sweep in WebKit (`tests/webkit-layout.js`) | **Same bug before the fix, clean after it at all 11 laptop-width pairs.** 3D board on, no script errors. |
| A full Turkey campaign through the real buttons (settle, raise armies, markets, attacks, research, end turn), 1366×768 | **PASS.** All 20 rounds were played to "Victory on points": 76 settlements, 65 battles, 7 revolts and 5 pacts. Play again returned to setup. 0 page or console errors. |
| China campaign, the same way, 1440×900 | **PASS.** The scripted player was beaten in round 6, which tested the defeat path: the "Your house has fallen" screen appeared, and Play again worked. 0 errors. |
| A full Iraq campaign the same way, on the fixed build, 1280×720 | **PASS.** All 20 rounds were played to the result screen, where Characene won on points. There were 37 battles and 12 settlements, and Play again returned to setup. 0 errors. |
| Rules unchanged (`node tests/engine-sim.js js`) | **PASS.** Fingerprint `7c47a663ab2a27939f4a0b41c844e8f39e4e9389`. |
| Artwork pipeline (`node tests/artwork-pipeline.js`) | **PASS.** |

**What was found and fixed:**

1. **The map controls collided with the other panels on laptop screens.** The bar of map controls (Find, rotate, zoom, view toggles) is centred at the bottom of the screen. On 1280–1440 px screens it ran under the side drawer and the council portraits whenever a drawer was open. At 125% and 150% zoom it also ran under the End turn box and hid the right-hand buttons. `fitDock()` in `js/ui.js` now keeps the bar in the gap between those panels, trying these steps in order:
   - it keeps the usual centred place when that fits;
   - it hides the council portrait strip (the House panel shows the same council);
   - it hides the Find box;
   - it lifts the bar into a row above the End turn box, moving the minimap, chronicle and map key up with it, and narrowing the buttons slightly if needed.
   
   This runs on resize, when a drawer opens or closes, when switching between 3D and 2D, and once the fonts load.
2. **The blur behind panels was missing in Safari 17 and older.** The `-webkit-backdrop-filter` prefix was added next to the four `backdrop-filter` rules. This is cosmetic only.

**Checked and not a bug:**
- Inspector buttons sometimes timed out under Playwright's click "stability" check. Software WebGL on the larger China board ran at about one frame a second, and that check waits for two animation frames. The game re-renders nothing in that time. This happens only on the test machine, and the clicks work.
- A green "+1" laid over the resource numbers in one screenshot. That is the gain animation at the start of a turn. The tribute badges themselves never overlap, which was measured at every width and zoom.

**Not tested or not fixed:**
- **Firefox:** not tested. This environment's network policy blocks Playwright's browser download (`cdn.playwright.dev`) and Mozilla's servers. The game uses standard WebGL, Web Audio and CSS, plus `color-mix()`, which needs Firefox 113 or later.
- **Real Safari on a Mac:** WebKitGTK uses the same engine but is not Safari itself. Sound was not checked in WebKit.
- **1280×720 at 150% zoom:** this leaves 853 px of CSS width, which falls into the phone layout (860 px and below). There the side drawer and the inspector stack as bottom sheets over each other. That layout is out of scope for now, and 1920×1080 at 150% (the common Windows default) is clean.

## Soundtrack Edition (28 November 2026)

| Check | Result |
| --- | --- |
| Rules unchanged (`node tests/engine-sim.js js`) | **PASS.** Fingerprint `7c47a663ab2a27939f4a0b41c844e8f39e4e9389`, identical to the original. |
| Artwork pipeline (`node tests/artwork-pipeline.js`) | **PASS, all checks.** |
| Soundtrack (`node tests/music-tests.js`) | **15 PASS, 0 FAIL.** Details below. |
| Whole game in a browser (`node tests/browser-tests.js`), full run with the soundtrack in | **44 PASS, 0 FAIL, 0 NOT TESTED.** |

The soundtrack checks ran in headless Chromium, which plays media but has no speakers. They read each audio element's play state, position and volume.

| Soundtrack check | Result |
| --- | --- |
| Nothing plays before the first click or key press | PASS |
| Menu music starts on the first click, at the default volume | PASS. Crossroads of Anatolia, element volume 0.319 (music volume 0.35 with loudness matching) |
| Campaign setup keeps the menu music without restarting it | PASS |
| Starting a campaign crossfades to peace music, never more than two pieces | PASS |
| Peace pieces rotate without repeating the one just played | PASS. 9 pieces in a row, none repeated |
| A real battle (attack from the inspector) switches to war music; 12 more battles do not restart it | PASS. The same element kept playing, from 2.7 s to 11.1 s |
| Peace returns two rounds after the last battle, and not after one | PASS |
| Music volume slider is saved, and the M key mutes and unmutes | PASS |
| Effects volume does not change the music volume | PASS |
| Victory plays The Anatolian Triumph once, without looping, and does not restart when the result is closed | PASS |
| Play again returns to menu music | PASS |
| Defeat plays The Last Banner (Iraq campaign, shared soundtrack) | PASS |
| Reload and continue a saved game: menu music, then peace; main menu and back switch correctly | PASS |
| Missing music files: skipped with no page errors; with no war piece, the peace music continues | PASS |
| Standalone file with all network blocked: menu and peace music play from the embedded data | PASS |

## Phase III, part 1: artwork architecture (28 November 2026)

| Check | Result |
| --- | --- |
| Counts from the game data (`node tools/census.js`) | 8 campaigns, 224 roster entries, 184 unique characters (16 in more than one campaign), 64 houses, 32 events, 18 research, 3 resources. Matches the brief. |
| Rules unchanged (`node tests/engine-sim.js js`) | **PASS.** Fingerprint `7c47a663ab2a27939f4a0b41c844e8f39e4e9389`, identical to the original. 0 invariant issues. |
| Artwork pipeline (`node tests/artwork-pipeline.js`) | **PASS, all checks.** A misspelt folder and an unknown file name are reported as errors; a dropped-in portrait is counted as final; a campaign variant is used only in its campaign; other campaigns get the main portrait; a missing card falls back to the same person's avatar; a person with no art gets no picture; all 224 roster entries resolve only to their own folder. |
| `node tools/scan-artwork.js --check` | **PASS.** No errors. Characters 0 final, 3 concept, 181 drawn; houses 0/1/63; campaigns 0/1/7; events, research and resources all drawn. |
| Browser suite, full run | **44 PASS, 0 FAIL, 0 NOT TESTED.** Includes a new check that, on all 8 campaigns, every portrait shown belongs to the person on that card and no Ottoman scene appears outside Turkey. |
| Every campaign's setup screen, index.html and the standalone | **PASS.** Portraits shown: Turkey 3, Iraq 2 (Adam Smith, Alexander), China, Japan, UK and Pakistan 1 (Adam Smith), USA and Ireland none. 0 wrong-person images; every other card shows a drawn emblem marked `data-art="fallback"` (21 to 24 per campaign). No errors and no network requests from the standalone. |

**A fault in the Phase II delivery:** `tests/browser-tests.js` as delivered in Phase II had a syntax error, so it would not start. A `//` comment added in the last minimap fix swallowed the rest of its line. The fix itself had been checked on its own, not in a full run. It is fixed, and the 44/44 run above is the whole suite.

Screenshot: `screenshots/50-settings-artwork.png` (Settings › Artwork).

## Summary

| Area | Result |
| --- | --- |
| Original file preserved | **PASS.** `original/Anatolia-81-original.html` has the same SHA-256 as the uploaded `Anatolia 81 (4).html` (a8c3233d…). |
| Rules unchanged (engine regression harness) | **PASS.** 48 bot-only campaigns (8 maps × 3 rule variants × 2 seeds) with invariant checks. 0 invariant issues. The original and this build give the identical fingerprint `7c47a663ab2a27939f4a0b41c844e8f39e4e9389`. |
| Browser suite (`tests/browser-tests.js`), final full run | **43 PASS, 1 FAIL, 0 NOT TESTED.** The failure was in the test itself, not the game; it was fixed and the check re-run (details below). |
| Picking parity, 3D and 2D, all 8 campaigns | **PASS.** Every territory centre that was not under a panel picked its own territory in both renderers (for example 81/81 in Turkey when nothing was covered, and 93/93 in the UK). |
| Standalone single file (`dist/`) | **PASS.** It opens from file:// with no network requests and no errors. The title painting, the 5 setup images and the Cinzel font all load from inlined data, and the 3D board starts. |
| Console and page errors | **PASS.** None in the final run, apart from the software renderer's own driver warnings. |

## Browser suite, final run

| Check | Result | Notes |
| --- | --- | --- |
| Page loads with no script errors | PASS |  |
| Title screen shows, with the Turkey painting | PASS |  |
| 3D board is on by default where WebGL exists | PASS |  |
| Setup screen: portraits on matching council cards, Ottoman art for the Ottomans | PASS | Adam Smith=adam-smith-card.webp, Alexander the Great=alexander-the-great-card.webp, Epictetus=epictetus-card.webp |
| No Ottoman paintings on other campaigns | PASS |  |
| Begin campaign, introduction, take command | PASS |  |
| Top bar shows stores, next-turn tribute and score | PASS | tribute preview F +1 |
| Settle an empty neighbouring territory from the inspector | PASS | resources topped up for the test |
| Raise an army and build a market | PASS |  |
| Disabled actions say why | PASS | Army: Need 1 Food, 1 Materials, 1 Gold |
| Move armies between your territories | PASS |  |
| Attack a rival (dice battle) from the inspector | PASS | rival army placed next to the capital for the test |
| Bank trade | PASS |  |
| Research a technology | PASS |  |
| Diplomacy: propose a pact | PASS | Seljuks of Rûm refused: you are too far ahead. |
| Standings and chronicle panel | PASS | 4:7 |
| End turn: bots play and the turn comes back | PASS | round 2 |
| Keyboard: E ends the turn, Escape clears selection | PASS |  |
| Save, reload and continue | PASS |  |
| Original save format is read unchanged (same storage key) | PASS |  |
| Political view and back | PASS |  |
| Zoom extremes keep labels and picking working | PASS | labels shown: zoomed in 2, zoomed out 7 |
| Labels never overlap | PASS |  |
| Minimap click moves the view | FAIL | no move |
| Mouse click on the 3D board selects the territory under the cursor | PASS |  |
| Settings: quality presets rebuild the board | PASS | low 755 calls/206k tris, medium 764 calls/217k tris, high 766 calls/316k tris |
| Settings: reduced motion | PASS |  |
| Settings: sound mute and volume | PASS |  |
| Flat atlas (2D) and back, same selection | PASS |  |
| Scholar mode: question appears and can be answered | PASS |  |
| Image fallback: a missing painting is replaced by drawn art | PASS |  |
| New game asks before abandoning, then shows setup | PASS |  |
| Campaign tur: board builds, every visible territory picks correctly in 3D and 2D | PASS | 81 territories; 3D 57/57 picked (others under panels), 2D 58/58; 786 draw calls, 313k triangles in SwiftShader |
| Campaign irq: board builds, every visible territory picks correctly in 3D and 2D | PASS | 19 territories; 3D 19/19 picked (others under panels), 2D 19/19; 184 draw calls, 100k triangles in SwiftShader |
| Campaign chn: board builds, every visible territory picks correctly in 3D and 2D | PASS | 34 territories; 3D 33/33 picked (others under panels), 2D 32/32; 374 draw calls, 242k triangles in SwiftShader |
| Campaign usa: board builds, every visible territory picks correctly in 3D and 2D | PASS | 50 territories; 3D 41/41 picked (others under panels), 2D 41/41; 610 draw calls, 223k triangles in SwiftShader |
| Campaign jpn: board builds, every visible territory picks correctly in 3D and 2D | PASS | 47 territories; 3D 39/39 picked (others under panels), 2D 41/41; 577 draw calls, 175k triangles in SwiftShader |
| Campaign irl: board builds, every visible territory picks correctly in 3D and 2D | PASS | 32 territories; 3D 31/31 picked (others under panels), 2D 32/32; 385 draw calls, 196k triangles in SwiftShader |
| Campaign gbr: board builds, every visible territory picks correctly in 3D and 2D | PASS | 93 territories; 3D 89/89 picked (others under panels), 2D 93/93; 1025 draw calls, 205k triangles in SwiftShader |
| Campaign pak: board builds, every visible territory picks correctly in 3D and 2D | PASS | 35 territories; 3D 31/31 picked (others under panels), 2D 34/34; 329 draw calls, 161k triangles in SwiftShader |
| A 12-round campaign plays through to the result screen | PASS | Your house has fallen |
| Layout at laptop 1366×768 | PASS |  |
| Layout at desktop 1920×1080 | PASS |  |
| Layout at phone 390×844 | PASS |  |

The numbers in the notes are draw calls and triangles under SwiftShader. "Others under panels" means those territory centres were covered by the interface at that moment, so they could not be clicked; they were checked in earlier runs with nothing covering them.

### Failure in the final run, and what was done

- **Minimap click moves the view: FAIL in the final run.** An earlier full run passed this check.
  - **Cause:** the minimap hides while the territory inspector is open, which is deliberate: on smaller screens the two would overlap. A territory was still selected from the step before, so the test's click landed on the map instead.
  - **Fix:** the test now clears the selection first.
  - **Re-check:** the check was re-run on its own, starting with a territory selected. Result: **PASS** (the view moved from x=119.5 to x=203.1).
- **Earlier runs (for the record):**
  - The first run found one real bug. Switching campaign while a Scholar question was open could break the next board, because the question pointed at a province on the old map. It is fixed: changing map now closes the question.
  - The other early failures were problems in the test script: selectors, test order, and a fixed wait that was too short for a full campaign under software rendering.
  - The giant dice total shown after your own roll used to block clicks for 1.5 seconds. It now never blocks input.

### Changes made after the final full run

These were checked with focused scripts, not with a second full run.
- **Phone layout:** the top bar was taller than its slot, and the End turn control was hidden under the territory sheet.
  - **Fix:** the house name is hidden on narrow screens, the turn control now sits under the top bar, and the Scholar question opens above the sheet.
  - **Re-check at 390×844:** End turn is visible and clickable, there is no horizontal scroll, and there were no errors.
- **Political view:** the house colours are now flat and saturated, with no painted ground underneath.
  - **Re-check:** no errors, and a screenshot was taken (`screenshots/07-political-view.jpg`).

## Screenshots

All 16 images in `screenshots/` are captures of the running game at 2× pixel density, not concept art.

- **07 (political view)** was retaken after the final changes.
- **The others were taken before two small colour tweaks:**
  - the political view's stronger colours;
  - a lighter cliff colour on the earthen base along coasts.

## Not tested

| Item | Why |
| --- | --- |
| Real GPUs and frame rates | Only software WebGL was available. The three quality presets do change the load: in the Turkey campaign, about 206k triangles on Low, 217k on Medium and 316k on High. Low also turns off shadows, ships and smoke. |
| Firefox, real Safari, and Chrome on Windows or macOS | Chromium and WebKitGTK (Safari's engine) on Linux were tested; see the laptop QA pass above. Firefox could not be downloaded in the test container. |
| Touch gestures on a real phone or tablet | The phone layout was checked by emulating the viewport. Pinch-zoom and two-finger rotation use Three.js OrbitControls' touch handling, which was not exercised. |
| Whether the sound is audible, and the mix | The audio code ran (mute, volume, every effect cue and every music cue) with no errors, and playback positions advanced, but a headless browser has no speakers. Nobody has listened to the mix. |
| iPhone and iPad music volume | iOS Safari ignores volume set from script on audio elements, so the music slider and crossfades do nothing there (mute works). Not tested on a device. |
| Online play with friends | It needs the hosting platform's `window.claude` storage, which is not present on a plain file or in this test browser. The online code is the original's, unchanged. |
| Screen readers | ARIA labels and roles are in place and keyboard play works (E, Escape, 1 to 7, + and −, arrow keys, P), but no screen reader was run. |

## Known issues and limits

- **Stylised terrain:** biomes follow each map's regions, highland flags and products. They are not survey-accurate land cover. Mountains are low-poly ranges, placed only in the provinces the original marks as highland.
- **Political colours:** in 3D they are a little lighter than in the flat atlas, because the board keeps its lighting.
- **Hidden overlays:**
  - The minimap hides while the inspector is open.
  - The Recent events box hides below 1100 px wide.
  - Council names in the portrait strip show only from 1700 px wide (portraits only below that).
- **Labels on dense maps:** with Names set to "Capitals, then more as you zoom", on the UK (93 counties) and Turkey (81 provinces) most names appear only as you zoom in. "Every name" shows as many as fit without overlapping.
- **Portrait paintings:** since Phase III they appear in every campaign the person sits in. The three concept portraits have Ottoman Istanbul backgrounds, so outside Turkey they look slightly out of place until campaign-neutral portraits are painted.
- **Concept art used as reference only:** of the six concept paintings, 01 (title) and 04 (Ottoman court) are shipped as art and 05 (council) as portraits. 02 (board target), 03 (terrain atlas) and 06 (interface sheet) were used as direction for the 3D look and the interface, not as runtime images, because painted sprites do not fit a lit, rotating 3D board.
- **Ottoman painting on the Ottoman house only:** the Ottoman court painting appears only for the Ottoman house. The other Turkey houses use the original drawn house art.
- **Bot turns in tests:** a round took about 25 seconds under software rendering with fast bots. This is only an observation from the test machine, not a performance figure.
- **Standalone file:** `dist/Vassalia.html` is about 31 MB, because the paintings and the seven music pieces are inlined (each once). The multi-file build is the source; rebuild the standalone with `python3 tools/build-standalone.py`.

## How to reproduce

```
node tests/engine-sim.js js                                    # rules fingerprint for this build
node tests/engine-sim.js original/Anatolia-81-original.html    # must print the same fingerprint
node tests/browser-tests.js tests/out                          # browser suite; results.json and screenshots in tests/out
```
