# Vassalia: development checkpoint (Soundtrack Edition)

> **In this repository:** the standalone file is `dist/Vassalia.html` and the multi-file source is the repository root. The backups mentioned below stay in the project files; the Git history now serves the same purpose.

28 November 2026. This is a stable, playable release, meant to be kept and built on in a later session.

**Play it:** open `dist/Vassalia.html`. It is one file of about 31 MB with everything inside, and it works offline. The multi-file source is in `Anatolia-81-enhanced/`; open its `index.html` directly.

**Backups in project files › `Anatolia-81-backups/`:**

| Backup | What it is |
| --- | --- |
| `Anatolia-81-enhanced-phase2-2026-11-28.zip` | Phase II build |
| `Anatolia-81-enhanced-phase3-artwork-2026-11-28.zip` | Artwork-pipeline build, the version just before the soundtrack |

The original upload, `Anatolia 81 (4).html`, is untouched.

## 1. Architecture

The game is plain HTML, CSS and JavaScript, with no build step and no server. The scripts are classic scripts that share one global scope, loaded in this order.

| File | Role |
| --- | --- |
| `js/vendor/three-r14x-orbit.js` | Three.js r147 with orbit controls (from the original) |
| `js/prelude.js` | Settings (`CFG`, saved in `anatolia81.settings`) and helpers |
| `js/maps.js` | **Original, verbatim.** The 8 campaigns' provinces, borders, houses and events |
| `js/engine.js` | **Original**, plus the cunning rivals block. Rules, bots, diplomacy, research, Scholar mode, online play and the council roster |
| `js/art.js` | **Original, verbatim.** Drawn emblems, banners and scenes, now used as fallbacks |
| `js/themes.js` | How each campaign looks in 3D (biomes, buildings, landmarks, sea) |
| `js/artwork-spec.js`, `js/artwork-registry.js` (generated), `js/artwork.js` | Artwork slots, the registry of files present, and the resolver |
| `js/audio.js` | Synthesised sound effects (Web Audio) and the optional wind and surf |
| `js/music.js` | The recorded soundtrack: cue logic, rotation, crossfades and per-track loudness |
| `js/boardfx.js` | The board's sea, wind, flags and capital arms |
| `js/world3d.js` | The 3D board |
| `js/ui.js` | The interface. Every action goes through the original engine functions |

**Contract:** `maps.js` is never edited, and `engine.js` changes only add rules that can be switched off. With the cunning rivals and historical moments (`js/chronicle.js`) off (the harness does this), `node tests/engine-sim.js js` must print the fingerprint `7c47a663ab2a27939f4a0b41c844e8f39e4e9389`, the same as the original. Saves use the original key `anatolia81.v1` and stay compatible both ways.

**Tools:**

| Command | What it does |
| --- | --- |
| `node tools/scan-artwork.js` | Regenerates the artwork registry, manifest and coverage report |
| `node tools/census.js` | Prints the content counts from the game data |
| `python3 tools/build-standalone.py` | Builds `dist/Vassalia.html` |

## 2. Implemented features

### Gameplay

These are all the original's, unchanged:

- 8 campaigns: Turkey, Iraq, China, USA, Japan, Ireland, UK and Pakistan.
- Settling, armies, markets, dice tribute, bank trade, loans, unrest and revolts, and events on a 7.
- Research (18 discoveries) and diplomacy (trade and non-aggression pacts).
- The historical council: Treasurer, Marshal and Chancellor.
- Bots, Scholar mode quizzes, online play (on the hosting platform), and save and continue.

### Presentation

- **3D board:** a live 3D world with terrain, buildings, landmarks, ships, smoke and an orbit camera. It has Low, Medium and High quality presets, a political view, and a flat 2D atlas that picks territories identically.
- **Interface:** a full-screen layout with a top bar, side panels, an inspector, a council strip, a chronicle, a minimap, heralds and dice.
- **Accessibility and layout:** keyboard play (E, Escape, 1 to 7, + and −, arrows, P and M), reduced motion, and layouts for phone, laptop and desktop.
- **Artwork pipeline:**
  - Every character, house, campaign, event, research discovery and resource has a stable id and a slot.
  - Drop files into `assets/<kind>/<id>/` and run the scanner.
  - Portraits show in every campaign the person appears in.
  - Fallbacks are marked as drawn.
  - Settings › Artwork shows coverage.
- **Soundtrack:** described in section 4.

## 3. Artwork and asset inventory

| Asset | Status |
| --- | --- |
| Character portraits | 3 of 184 (Adam Smith, Alexander the Great, Epictetus). These are concept quality, cut from concept sheet 05, with Ottoman backgrounds |
| House paintings | 1 of 64 (the Ottoman house, `tur0`), concept quality |
| Campaign title paintings | 1 of 8 (Turkey), concept quality |
| Victory and defeat paintings | 0 of 16 |
| Event pictures | 0 of 32 |
| Research pictures | 0 of 18 |
| Resource icons | 0 of 3 (drawn vector icons are used) |
| Concept sheets | 6, kept in `concepts/` as reference |
| Fonts | Cinzel and Alegreya Sans (OFL) |

Everything without a painting uses the original drawn art. The full list of ids is in `ARTWORK-COVERAGE.md`, and the delivery guide for artists is `ARTWORK-SPEC.md`.

## 4. The soundtrack (new)

There are seven original instrumental pieces, supplied as `Anatolia-81-Audio.zip`. The originals are kept byte for byte in `audio/originals/`, and the game uses 128 kbps stereo MP3 copies in `audio/music/` (27 MB down to 19 MB).

| File | Title | Used for |
| --- | --- | --- |
| `tur-menu.mp3` | Crossroads of Anatolia | Main menu, campaign setup and introduction (loops) |
| `tur-peace.mp3` | Caravan Routes | Peaceful play (rotation) |
| `tur-peace-02.mp3` | Anatolian Dawn | Peaceful play (rotation) |
| `tur-peace-03.mp3` | Candlelit Academies | Peaceful play (rotation) |
| `tur-war.mp3` | Imperial Advance | Military conflict (loops) |
| `tur-victory.mp3` | The Anatolian Triumph | Campaign victory (plays once) |
| `tur-defeat.mp3` | The Last Banner | Campaign defeat (plays once) |

### How the music behaves

- **Start:** music starts on the first click or key press, as browsers require.
- **Peace:** the three peace pieces rotate, never playing the same one twice in a row, and crossfade into each other near the end.
- **War:** war music starts when your house fights, whether you attack or are attacked. Battles between other houses don't count. Further battles don't restart it. It is held until two full rounds pass with no battle involving you, and for at least 40 seconds, then peace music returns.
- **Crossfades:** every change crossfades over 3 seconds, and at most two pieces ever sound at once.
- **Loudness:** each piece is matched to about −17 LUFS, so no piece jumps out.
- **Defaults:** the default music volume is 0.35, set separately from sound effects (0.6).
- **Screens and campaigns:** the main menu, Play again and the result screen switch the cue. A new, restarted or loaded campaign starts at peace.
- **Hidden tab:** music pauses while the tab is hidden.
- **Missing files:** a missing or unreadable file is skipped with a console warning. If there is no war music, the peace music carries on.

### Controls

All of these are in Settings › Motion and sound, and are saved with the other settings:

- Sound effects on or off, and effects volume.
- Soundtrack on or off, and music volume.
- The M key mutes or unmutes the music anywhere.

The synthesised effects are unchanged.

### Campaign soundtracks later

The pieces are Anatolian, so every campaign uses them for now. To give a campaign its own music, add its files to `audio/music/` and an entry in `js/music.js`:

```js
MUSIC_SETS.jpn = { peace: ['jpn-peace', 'jpn-peace-02'], war: ['jpn-war'] };
```

Any cue the entry leaves out falls back to the shared soundtrack. The standalone builder embeds each file named in `music.js` once.

## 5. Outstanding artwork

These are in priority order, with sizes in `ARTWORK-SPEC.md`.

1. **Campaign title paintings** for the other 7 campaigns. These are the first thing a player sees.
2. **Campaign-neutral portraits** of the 16 characters who sit in more than one campaign, starting with Adam Smith and Alexander. Keep the current Ottoman-background portraits as Turkey variants.
3. **The other 63 house paintings**, starting with the 7 other Turkey houses and each campaign's first house.
4. **Victory and defeat paintings**: 16, or start with one shared pair per campaign.
5. **The remaining 181 portraits.** The most-used seats are listed in ARTWORK-COVERAGE.md.
6. **Event (32) and research (18) pictures, and resource icons (3).** These are optional, because those moments already work as text.

## 6. Audio candidates and remaining integration

A first large sound library was generated on 28 November 2026. The candidate list and individual Suno links are in `docs/audio/SUNO-ASSET-CATALOG.md`.

- **Ambience:** five generation requests cover an initial Aegean shore pilot, coast, Central Anatolian steppe, eastern highlands and walled city. The game currently has only a synthesized wind/surf layer, off by default. The integration hook remains `SFX.ambience()` in `js/audio.js`.
- **Recorded sound effects:** all 21 existing cue names have two generated alternatives each. The cue names remain those in `CUES` in `js/audio.js`. Synthesized versions remain active fallbacks until the recorded options are selected and integrated.
- **Campaign music:** 14 cue requests provide a peace and a war candidate pair for each other campaign (Iraq, China, USA, Japan, Ireland, UK and Pakistan). The existing Turkey set is unchanged. `js/music.js` already supports per-campaign sets and falls back to shared Turkey music.
- **State:** all links point to clips in Suno. No generated clip has been copied into `audio/`, selected for release or tested in the game. The candidates have not yet received a human listening review. Review loop seams, transient timing, volume and fit before integration.
- **Integration:** preserve the current cue logic, level-match music to the existing mix, keep ambience off by default, and retain synthesized fallbacks. The standalone build must be refreshed after chosen files are added.

## 7. Known bugs and technical limitations

- **Testing environment:** everything was tested in headless Chromium on Linux with software WebGL. Nothing was tested on real GPUs, Firefox, Safari, real touch devices or with a screen reader. No frame rates were measured, because software rendering says nothing about real hardware.
- **Audibility:** the headless browser plays the audio, and the playback position, volume, crossfades and cue changes were all checked, but nobody has listened to it. Check the overall mix by ear on real speakers.
- **iPhone and iPad volume:** Safari on iOS ignores volume set from script on audio elements. There the music plays at the device volume, and the music slider and crossfades have no effect, although mute still works. Routing the music through Web Audio would fix this. That wasn't done because it breaks playback from `file://` in Chrome.
- **Standalone size:** the file is about 31 MB. It takes a moment to open, and each music piece is decoded only when it is first played.
- **Concept portraits:** their Ottoman backgrounds show in non-Turkey campaigns.
- **Online play:** it needs the hosting platform's storage and was not tested here. The code is the original's.
- **Small layout limits:** the minimap hides while the inspector is open, Recent events hides below 1100 px wide, and on dense maps most names appear only as you zoom.
- **Bot turns:** a bot round took about 25 seconds in the test container with fast bots. That is an observation from a slow software renderer, not a benchmark.

## 8. Recommendations for the next session

1. **Review the generated audio** in `docs/audio/SUNO-ASSET-CATALOG.md`. Audition the paired options, record the chosen ids, and test the loop beds at low volume.
2. **Polish the Turkey campaign framing.** `docs/design/TURKEY-CAMPAIGN-STORY.md` provides a historically clear counterfactual premise and house-specific introductions. Integrate the copy without changing the rules or implying a real simultaneous conflict.
3. **Integrate a first approved audio batch.** Prioritise the four biome beds and the most audible action cues, then add per-campaign peace/war tracks as files are approved. Preserve existing fallbacks and mix behavior.
4. **Run the recorded game checks** after audio is integrated: `node tests/music-tests.js tests/out`, `node tests/browser-tests.js tests/out`, and `python3 tools/build-standalone.py`.
5. **Listen and look on real hardware** (laptop and phone), including the mix, campaign transitions, loop seams and visual layout. Then test Firefox and Safari and arrange a screen reader check.
6. **Continue the art production roadmap** from section 5: other campaign titles, neutral multi-campaign portraits, Turkey house paintings, then victory/defeat art.

## 9. How to test

| Command | What it checks | Last result |
| --- | --- | --- |
| `node tests/engine-sim.js js` | The rules match the original (fingerprint above) | PASS |
| `node tests/artwork-pipeline.js` | The artwork scanner and resolver | All checks pass |
| `node tests/music-tests.js tests/out` | The soundtrack (15 checks, about 3 minutes) | 15 of 15 pass |
| `node tests/browser-tests.js tests/out` | The whole game in a browser (44 checks, about 25 minutes) | Result in TEST-REPORT.md |

Details are in `TEST-REPORT.md`.
