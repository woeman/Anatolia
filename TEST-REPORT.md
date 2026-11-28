# Test report: Anatolia 81 enhanced edition

Tested on 27 and 28 November 2026, in a Linux cloud container, with headless Chromium 158 driven by Playwright 1.63. That machine has no graphics card, so WebGL ran on SwiftShader, Chrome's software renderer.

**What this means for numbers:** the draw-call and triangle counts below are real counts from the renderer. No frame rates or timings are given as benchmarks, because software rendering says nothing about speed on real hardware.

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
| Firefox, Safari, and Chrome on Windows or macOS | Only Chromium on Linux was available. The code uses standard WebGL1/2, Web Audio and CSS, with no browser-specific features. |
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
- **Standalone file:** `dist/Anatolia-81-Soundtrack-Edition.html` is about 31 MB, because the paintings and the seven music pieces are inlined (each once). The multi-file build is the source; rebuild the standalone with `python3 tools/build-standalone.py`.

## How to reproduce

```
node tests/engine-sim.js js                                    # rules fingerprint for this build
node tests/engine-sim.js original/Anatolia-81-original.html    # must print the same fingerprint
node tests/browser-tests.js tests/out                          # browser suite; results.json and screenshots in tests/out
```
