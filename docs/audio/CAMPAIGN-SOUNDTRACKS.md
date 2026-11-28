# Campaign soundtracks

Every campaign now has its own seven pieces, matching the Turkey set: a menu theme, three peace pieces that rotate, a war theme, a victory piece and a defeat lament. Each was written in Suno to be as national in character as the Turkey soundtrack is Turkish, using the country's own instruments, modes and forms. All are instrumental.

Turkey keeps its original seven pieces (`tur-*.mp3`, see DEVELOPMENT-CHECKPOINT.md).

## How they were made

- **Prompts:** each piece used the same opening as the Turkey menu theme ("Historical grand strategy game soundtrack, organic acoustic instrumentation and cinematic production"), followed by the cue's mood and the country's instruments by name. Vocals, synths and pop drums were excluded. The exact prompts are saved with each song in Suno.
- **Takes:** Suno makes two takes of every prompt. Each take was auditioned with Suno's listening tool for singing, national character, quality and ending, and the better one chosen. Three pieces came out weak in both takes and were made again: the Japan victory, the USA defeat and the UK defeat. For Japan, the second take of Temple Garden Rain was stronger than either Lanterns of Edo take, so both Temple Garden Rain takes are in the peace rotation.
- **Voices:** a few chosen pieces have a short wordless vocal line (no words). The pick avoided them where the other take was as good.
- **Model:** Suno v6, about 140 to 170 seconds each.

## Processing

`python3 tools/import-music.py <folder of downloads>` turns the downloads into game files:

- The untouched download is kept as `audio/originals/<key>.mp3` (in the project folder; not committed, to keep the repository small).
- The game copy, `audio/music/<key>.mp3`, is 128 kbps stereo MP3 with a 2.5-second fade at the very end, so a piece that stops mid-phrase ends gently.
- Loudness is measured (EBU R128), and each piece gets the gain that brings it to about -17 LUFS, like the Turkey set. The script prints the `MUSIC_TRACKS` lines for `js/music.js`.
- The single-file standalone carries every piece as 48 kbps Opus instead of the MP3, which keeps the file a manageable size (see the builder).

## Fallback

If any of a campaign's files is missing or won't play, that cue uses the Turkey piece instead, with a console warning. Choosing another campaign at setup crossfades to that campaign's menu theme.

## Iraq (Mesopotamia 19)

Palette: Iraqi oud, santur, joza spike fiddle, ney, riq and darbuka, in the Iraqi maqams (Bayati, Rast, Hijaz, Saba).

| File | Title | Used for | Suno |
| --- | --- | --- | --- |
| `irq-menu.mp3` | Between the Two Rivers | Menu and setup (loops) | [song](https://suno.com/song/e938763e-86b2-47c2-b0e0-c223ee7ef5a9) |
| `irq-peace.mp3` | Gardens of Babylon | Peace rotation | [song](https://suno.com/song/d2308cea-c74a-4c73-a016-c0e0abe93455) |
| `irq-peace-02.mp3` | House of Wisdom | Peace rotation | [song](https://suno.com/song/b21119ab-1e2d-42cd-874a-78907b7ee4d6) |
| `irq-peace-03.mp3` | Reeds of the Marshes | Peace rotation | [song](https://suno.com/song/e0b2d596-849d-4783-93c1-9d281db5e7e0) |
| `irq-war.mp3` | Gates of Ishtar | War (loops) | [song](https://suno.com/song/46be0681-f3ea-4855-88db-d5a111bfcf07) |
| `irq-victory.mp3` | The Rivers Crowned | Victory (once) | [song](https://suno.com/song/90506c3d-243d-4dbe-99ba-cf41b7871fcf) |
| `irq-defeat.mp3` | Ashes of Uruk | Defeat (once) | [song](https://suno.com/song/898be29f-965c-418f-a84b-dd85ecf7b147) |

## China (China 34)

Palette: dizi, guzheng, erhu, pipa, guqin, yangqin, sheng, bianzhong bells, tanggu war drums and suona, pentatonic.

| File | Title | Used for | Suno |
| --- | --- | --- | --- |
| `chn-menu.mp3` | Gates of the Middle Kingdom | Menu and setup (loops) | [song](https://suno.com/song/7160b675-fc6f-46dc-9ded-4b93e738f100) |
| `chn-peace.mp3` | Lanterns on the Silk Road | Peace rotation | [song](https://suno.com/song/2ebdbda0-9bed-4b43-97b2-65929faa4417) |
| `chn-peace-02.mp3` | Mist Over the Li River | Peace rotation | [song](https://suno.com/song/b683ab61-394c-449c-8b24-ef36a69b94a1) |
| `chn-peace-03.mp3` | Scholars of the Imperial Academy | Peace rotation | [song](https://suno.com/song/e7103b23-df7e-4959-8b1f-6821b2806924) |
| `chn-war.mp3` | Thunder on the Great Wall | War (loops) | [song](https://suno.com/song/ae47de72-0205-4d71-b966-346125d172c3) |
| `chn-victory.mp3` | Mandate of Heaven | Victory (once) | [song](https://suno.com/song/0d9c0b5e-21ae-4895-9d2e-fcd1e4f5bd1a) |
| `chn-defeat.mp3` | The Fallen Dynasty | Defeat (once) | [song](https://suno.com/song/70b5bf29-1b23-4e96-bb0b-e8a525f67437) |

## United States (United States 50)

Palette: Appalachian fiddle, banjo, harmonica, dobro, open-fifth American orchestral strings, fife and drum corps, concert band march.

| File | Title | Used for | Suno |
| --- | --- | --- | --- |
| `usa-menu.mp3` | Fifty Stars Rising | Menu and setup (loops) | [song](https://suno.com/song/cb35c679-845e-4eb4-b9db-271197eed653) |
| `usa-peace.mp3` | Prairie Morning | Peace rotation | [song](https://suno.com/song/cab0d57d-3c39-445e-ae90-868343b12ea3) |
| `usa-peace-02.mp3` | Appalachian Hearth | Peace rotation | [song](https://suno.com/song/5d77f962-9777-4d48-93c2-0dbc56168963) |
| `usa-peace-03.mp3` | Halls of the Republic | Peace rotation | [song](https://suno.com/song/67d60dd2-69f7-44bb-8f71-fe7425cb8814) |
| `usa-war.mp3` | Fife and Drum of the Union | War (loops) | [song](https://suno.com/song/8c208e71-ae3a-4691-98cb-6a6c9efc5666) |
| `usa-victory.mp3` | From Sea to Shining Sea | Victory (once) | [song](https://suno.com/song/535a94c0-082b-4f78-8345-770dbcca8cbd) |
| `usa-defeat.mp3` | Taps at Sundown | Defeat (once) | [song](https://suno.com/song/e4799102-377f-41d7-947e-db65346af378) |

## Japan (Japan 47)

Palette: shakuhachi, koto, shamisen, biwa, sho, shinobue, taiko and odaiko, in the miyako-bushi, in and yo scales.

| File | Title | Used for | Suno |
| --- | --- | --- | --- |
| `jpn-menu.mp3` | Land of the Rising Sun | Menu and setup (loops) | [song](https://suno.com/song/82ddb271-2267-4d1f-aacc-3f41ffad7fd5) |
| `jpn-peace.mp3` | Cherry Blossom Road | Peace rotation | [song](https://suno.com/song/49005de3-406b-484b-9259-d6164bfb9e0d) |
| `jpn-peace-02.mp3` | Temple Garden Rain | Peace rotation | [song](https://suno.com/song/718dc344-90d5-4f8a-af53-45aa39be30f6) |
| `jpn-peace-03.mp3` | Temple Garden Rain II | Peace rotation | [song](https://suno.com/song/a7e538a1-e1d8-470c-b030-6f9d9a951905) |
| `jpn-war.mp3` | Taiko of the Daimyo | War (loops) | [song](https://suno.com/song/5cfdd027-f2f6-4185-9a40-c7790a420988) |
| `jpn-victory.mp3` | The Shogun Ascendant | Victory (once) | [song](https://suno.com/song/5950137f-31c4-41e7-9942-17ea4985d2f7) |
| `jpn-defeat.mp3` | Falling Petals | Defeat (once) | [song](https://suno.com/song/333827f9-78ca-4188-bfdb-53290908d949) |

## Ireland (Ireland 32)

Palette: uilleann pipes, tin and low whistle, fiddle, Celtic harp, bouzouki, bodhran; slow airs, jigs and reels.

| File | Title | Used for | Suno |
| --- | --- | --- | --- |
| `irl-menu.mp3` | The Emerald Crossroads | Menu and setup (loops) | [song](https://suno.com/song/007d2b86-2da9-4dbf-9812-4011d254a7f1) |
| `irl-peace.mp3` | Morning on the Shannon | Peace rotation | [song](https://suno.com/song/d48a4c10-382c-4925-bda5-012ee4545dbc) |
| `irl-peace-02.mp3` | Hearth and Harp | Peace rotation | [song](https://suno.com/song/36a60fdc-8125-49c1-b429-46c9b0829edf) |
| `irl-peace-03.mp3` | Fair Day in Galway | Peace rotation | [song](https://suno.com/song/6e628cf3-1983-4357-8ba2-0328c82bbcc3) |
| `irl-war.mp3` | Rising of the Clans | War (loops) | [song](https://suno.com/song/76b07b7f-f1fa-4d5e-ad6e-a24447a3b1b2) |
| `irl-victory.mp3` | The High King's Return | Victory (once) | [song](https://suno.com/song/9c19805e-3c39-4bbf-93df-0ede553c226f) |
| `irl-defeat.mp3` | Lament for the Lost | Defeat (once) | [song](https://suno.com/song/683655d9-b699-41d7-85ff-d33a45da2159) |

## United Kingdom (United Kingdom 93)

Palette: English pastoral strings and oboe, Highland pipes, Welsh harp, Elizabethan lute and viols, regimental drums, ceremonial brass and organ.

| File | Title | Used for | Suno |
| --- | --- | --- | --- |
| `gbr-menu.mp3` | Albion's Crown | Menu and setup (loops) | [song](https://suno.com/song/ac44aa84-4153-485a-8c04-0fb1d3504420) |
| `gbr-peace.mp3` | Green and Pleasant Fields | Peace rotation | [song](https://suno.com/song/8b7cba74-2138-4f43-b500-1eb8f2cb047f) |
| `gbr-peace-02.mp3` | Highland Mist | Peace rotation | [song](https://suno.com/song/ee6d2b0c-16c5-4ab7-a94a-e694ce8d2480) |
| `gbr-peace-03.mp3` | Colleges of Oxford | Peace rotation | [song](https://suno.com/song/6ae71843-e84f-4899-ae83-3a25def4693d) |
| `gbr-war.mp3` | Redcoats and Pipes | War (loops) | [song](https://suno.com/song/bb773b8f-282f-4271-ac24-a9aaf5f8cfc0) |
| `gbr-victory.mp3` | Rule of the Isles | Victory (once) | [song](https://suno.com/song/09ce9df7-9130-4c4c-8513-adfd9f241e32) |
| `gbr-defeat.mp3` | Last Post at Dusk | Defeat (once) | [song](https://suno.com/song/a3793605-0d02-41ae-a98c-6a338268e86d) |

## Pakistan (Pakistan 35)

Palette: sarangi, sitar, rabab, bansuri, santoor, harmonium, tabla, dhol, shehnai; raags Yaman, Bhupali and Bhairavi; Sufi qawwali (without voices).

| File | Title | Used for | Suno |
| --- | --- | --- | --- |
| `pak-menu.mp3` | Gateway of the Indus | Menu and setup (loops) | [song](https://suno.com/song/2db226fa-087a-4990-9a99-fcddad2b128a) |
| `pak-peace.mp3` | Gardens of Lahore | Peace rotation | [song](https://suno.com/song/93fbd904-7e31-4cc6-a176-b81e6ed7a496) |
| `pak-peace-02.mp3` | Karakoram Dawn | Peace rotation | [song](https://suno.com/song/771506fb-3d2c-4ca3-8bca-b45ed51121d1) |
| `pak-peace-03.mp3` | Shrine of the Sufi Poets | Peace rotation | [song](https://suno.com/song/12e48227-edf3-4e43-9c34-322907af4d08) |
| `pak-war.mp3` | Drums of the Khyber | War (loops) | [song](https://suno.com/song/9f670d0e-ae78-4baf-baf2-70dab9ddf4c1) |
| `pak-victory.mp3` | Crescent Triumphant | Victory (once) | [song](https://suno.com/song/86a176eb-33ee-4946-93f7-3cb37630e8e9) |
| `pak-defeat.mp3` | Lament of the Five Rivers | Defeat (once) | [song](https://suno.com/song/ed944df7-82b9-4e70-865d-ad9f4194c8cf) |

All 49 are in the private Suno playlist [Anatolia 81 — campaign soundtracks](https://suno.com/playlist/48c97e9f-7971-42cb-acbd-1a97f919e7e0).
