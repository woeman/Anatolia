# Anatolia 81: Suno Audio Candidate Catalog

**Prepared:** 28 November 2026  
**Purpose:** candidate library and Claude integration handoff  
**Game source:** `DEVELOPMENT-CHECKPOINT.md`, `js/audio.js`, `js/music.js`, and `js/maps.js`

## Status and handling

These are generated candidates in Will's Suno library. They are **not yet copied into the repository or approved for release**. Every generation below returns two alternatives; audition both and select the better fit. Check each clip's level, trim point, loop seam and mix before integration.

The existing Web Audio sound effects remain the fallback. Preserve them until recorded clips are tested in the game. For the ambience beds, keep the current off-by-default setting and use a soft crossfade when changing biome. For campaign music, use the existing `MUSIC_SETS` fallback behavior in `js/music.js`; do not replace the established Turkey set.

## Environmental ambience

| Intended region / use | Candidate A | Candidate B | Suggested eventual file |
| --- | --- | --- | --- |
| Aegean coast / harbour | [A](https://suno.com/song/3270637b-d1e5-415e-a20c-daf8737838ba) · [B](https://suno.com/song/4d411092-0f14-4673-888d-4d5047379726) |  | `audio/ambience/tur-coast.mp3` |
| Central Anatolian steppe | [A](https://suno.com/song/54fafd2c-0162-45c2-9bfe-10872d9a503f) · [B](https://suno.com/song/d92ad41c-98f2-4963-ac35-4e6dcd1030a1) |  | `audio/ambience/tur-steppe.mp3` |
| Eastern highlands | [A](https://suno.com/song/62716235-d1e5-415e-a20c-daf8737838ba) · [B](https://suno.com/song/07cea4fd-b236-4a0a-9396-196feccc4a48) |  | `audio/ambience/tur-highlands.mp3` |
| Walled city / courtyard | [A](https://suno.com/song/24a58498-2513-4669-9d06-d8e5f5330ae9) · [B](https://suno.com/song/e4a2b912-2779-444a-a5e9-b5aab5563067) |  | `audio/ambience/tur-city.mp3` |
| Earlier Aegean shore pilot | [A](https://suno.com/song/c2de814a-56c9-4721-9358-a43ab8856e25) · [B](https://suno.com/song/c99116ad-dc02-4b60-8b9b-ad135e93eb47) |  | Retain only if it beats the coast pair |

## Sound effects

Each row maps to an existing cue name in `CUES` in `js/audio.js`. Candidate files could use `audio/sfx/<cue>.mp3` after audition and selection.

| Existing cue | Candidate A | Candidate B |
| --- | --- | --- |
| `click` | [A](https://suno.com/song/6e2eadea-ef58-4ba8-8ff1-7afd791ce029) | [B](https://suno.com/song/025788e6-d601-4615-afc3-cc2c83c286f3) |
| `dice` | [A](https://suno.com/song/570ce548-4edd-4749-853a-ab0e4412e20d) | [B](https://suno.com/song/d0e74f77-0322-41f6-970c-8e1cdb003aae) |
| `coin` | [A](https://suno.com/song/1c51ff0e-84fc-4fed-ae67-b081e3935b67) | [B](https://suno.com/song/e0d5b852-372d-4d06-9e0d-01d299bd12ec) |
| `settle` | [A](https://suno.com/song/b9b2ce42-2b01-446a-af49-461c43a94c0a) | [B](https://suno.com/song/21d1884a-8ce5-4089-9aae-c17a8c7271f7) |
| `build` | [A](https://suno.com/song/801f1a28-3a41-4180-9781-6c1ebcf74300) | [B](https://suno.com/song/8407cfd7-005b-4284-a695-9a479977aab3) |
| `recruit` | [A](https://suno.com/song/b3ffd31f-ed30-4777-a78b-234a0b471c57) | [B](https://suno.com/song/42dcae6f-2a81-4d8b-9e3d-344458695fa4) |
| `march` | [A](https://suno.com/song/e8f10ea1-1e80-469f-9f63-94f2e5a8b0f8) | [B](https://suno.com/song/096f641c-6359-407a-9e84-523f12e7d560) |
| `battle` | [A](https://suno.com/song/46b6c660-89b4-45d4-a4f6-bc72d0a309c3) | [B](https://suno.com/song/61f735d7-13a8-4490-9ada-7ce4c7e13937) |
| `conquer` | [A](https://suno.com/song/732fb3d9-53be-42f3-80ba-27e2f4fbbe3d) | [B](https://suno.com/song/85082c88-bc68-4747-8314-bdacda413ed4) |
| `lose` | [A](https://suno.com/song/bfb081c1-60b2-41bf-a8d3-9d4ed6df14ad) | [B](https://suno.com/song/099a06d6-8d9b-43c6-b09a-a2ab249ad295) |
| `revolt` | [A](https://suno.com/song/9ea581c9-221e-401d-b477-70ec32bf068f) | [B](https://suno.com/song/fe4611ec-96e2-4601-b680-a64357e1823b) |
| `research` | [A](https://suno.com/song/2a137d49-55fe-4bba-b82c-68f85557848c) | [B](https://suno.com/song/926a4e6b-a1d8-403c-9561-154f432b24e9) |
| `appoint` | [A](https://suno.com/song/b945625b-d02f-4851-9635-9cb201d968b8) | [B](https://suno.com/song/ae58d12b-6461-48fc-871e-e803fe813cca) |
| `trade` | [A](https://suno.com/song/de065e03-c78c-491a-8431-fb2a16895874) | [B](https://suno.com/song/96927b03-1102-4fbd-8db0-c935a2c6d9c9) |
| `pact` | [A](https://suno.com/song/e2cb9316-5072-494d-9bf9-2186cbbcc992) | [B](https://suno.com/song/822b4d32-227f-486c-8547-df1abcbab4f4) |
| `deny` | [A](https://suno.com/song/8b429b64-a93c-4072-a819-720bfde961e9) | [B](https://suno.com/song/40e6782b-c1c5-40c9-8280-f31a20364073) |
| `turn` | [A](https://suno.com/song/afe7afca-7b06-47eb-90cb-7bb3b27c71ae) | [B](https://suno.com/song/7b24f648-a475-4d93-9401-8def46f3696b) |
| `victory` | [A](https://suno.com/song/847a2749-22dd-4c04-946c-378406935f6a) | [B](https://suno.com/song/11e3b286-792a-4d7a-a4d6-932ce7f07c45) |
| `defeat` | [A](https://suno.com/song/a5dd0608-5e10-4763-bd20-ba94514dca2c) | [B](https://suno.com/song/e642049d-9e9d-452f-b8c6-4a66d21bdd5b) |
| `quizright` | [A](https://suno.com/song/4998a839-1013-4a22-8d3f-5e06b585a70e) | [B](https://suno.com/song/99d3237b-76c5-4148-a922-6ee15b867d83) |
| `quizwrong` | [A](https://suno.com/song/b1d5c7e5-980d-47ad-ac74-2c65f7fec1b3) | [B](https://suno.com/song/da3c0a8f-d408-47e4-87e8-44be18c34e8e) |

## Campaign music

The existing Turkey set stays as it is. The other maps can use one peace and one war cue through `MUSIC_SETS.<map>`. Suggested paths are `audio/music/<map>-peace.mp3` and `audio/music/<map>-war.mp3`; the exact map ids are verified against `js/maps.js`.

| Campaign / map id | Peace candidates | War candidates |
| --- | --- | --- |
| Iraq / `irq` | [A](https://suno.com/song/4b559993-1b82-42a5-a3a6-a4cd89f7af83) · [B](https://suno.com/song/f2c1d81d-b35a-4414-8107-dbcff1ad9294) | [A](https://suno.com/song/a32835dc-20d3-483d-8bf6-229aaf117600) · [B](https://suno.com/song/b310d759-d07d-4077-bada-6ec54a355678) |
| China / `chn` | [A](https://suno.com/song/40fb23c3-1313-4205-9167-3b8f7924887d) · [B](https://suno.com/song/de51efe8-e238-410d-9941-342223749cce) | [A](https://suno.com/song/b407a1b3-34c0-4ef6-99ed-60f34790dc7b) · [B](https://suno.com/song/7603aee0-08f3-4bc9-a7b8-c2a3310b622e) |
| United States / `usa` | [A](https://suno.com/song/46aaa986-9988-45ef-bdf1-c391f3afd18e) · [B](https://suno.com/song/e05d1a6e-e8d5-47d2-9974-b96fbaa87270) | [A](https://suno.com/song/d2e779ab-a053-4128-b557-13f3f9cd4ae9) · [B](https://suno.com/song/5c29527f-f8ad-45bd-98a4-a68bc4e4bc12) |
| Japan / `jpn` | [A](https://suno.com/song/939d7a1f-196a-4a83-999c-05147742e8bb) · [B](https://suno.com/song/c9c5df40-b8be-4ab1-8776-eeb9984149ac) | [A](https://suno.com/song/2c8520dd-5f47-4068-bc36-4c30370169c0) · [B](https://suno.com/song/472668c8-8c89-42de-a43e-d1ab3f0113d9) |
| Ireland / `irl` | [A](https://suno.com/song/48bcdb23-97c0-4414-90e4-e03059f1f085) · [B](https://suno.com/song/045c5b4f-3987-4335-bd6b-e1cb3f48364d) | [A](https://suno.com/song/8c9cfa7a-c1c8-40d9-a339-67187de9bb19) · [B](https://suno.com/song/e12ad948-ff50-4c8d-b3c7-71fe0d345686) |
| United Kingdom / `gbr` | [A](https://suno.com/song/f1011498-3696-4e73-91ec-27d96c86c374) · [B](https://suno.com/song/6d20de7f-9358-4281-a32a-fa15071d8af1) | [A](https://suno.com/song/2cd72381-7783-4cfb-bac3-c1fd8c4c7243) · [B](https://suno.com/song/c0f994d8-7460-41f8-a101-8f67c512eb22) |
| Pakistan / `pak` | [A](https://suno.com/song/1527ff58-cdb5-4c9e-be02-374c1dc765b5) · [B](https://suno.com/song/5371c077-ddb7-4727-9628-9f0f15c0d6c3) | [A](https://suno.com/song/78ba304b-6e22-4e3a-b684-20442e5eec27) · [B](https://suno.com/song/5e4a8ce0-cdc8-4cce-9014-c3b508aaaf71) |

## Handoff checklist

1. Listen to both variants in each pair and mark the selected Suno ID in this catalog.
2. Download only approved selections, convert/trim/level-match to the project's format, and add them to the suggested folders.
3. For music, add the selected ids to `MUSIC_TRACKS` and `MUSIC_SETS` in `js/music.js`, matching the existing −17 LUFS target and crossfade behavior.
4. For sound effects, map each recorded file to its existing cue name while retaining the synthesized fallback when a file cannot load.
5. Add biome ambience behind the existing `SFX.ambience()` option, preserving its default-off setting and volume control.
6. Run the project's documented audio, browser and standalone-build checks after integration. Do not edit `js/maps.js` or `js/engine.js`.

## Generated total

The library now contains **30 generation requests** for this project: 5 ambience explorations (including the first pilot), 21 cue effects and 14 campaign music cues. Each request generated two versions, for **60 Suno candidates**. The music request count is 14; 7 are peace and 7 are war. The links above retain the actual generated titles and source clips.

> Suno's audio generation produced candidates. Human listening and final in-game mix review are still required before selecting and shipping any of them.
