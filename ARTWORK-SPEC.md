# Artwork delivery guide

How to add commissioned artwork to Anatolia 81. You drop files into folders and run one command; no code changes are needed.

Ready-to-paste prompts for making the missing paintings with ChatGPT or another image generator are in [docs/art/IMAGE-PROMPTS.md](docs/art/IMAGE-PROMPTS.md).

## The short version

1. Find the subject's id in **ARTWORK-COVERAGE.md**. It lists every character, house, campaign, event, research discovery and resource, with its current status.
2. Save the image as `assets/<folder>/<id>/<slot>.webp`. For example, a portrait of Ibn Khaldun goes in `assets/characters/ibn-khaldun/avatar.webp` and `card.webp`.
3. Add a `meta.json` file beside it (see below).
4. Run `node tools/scan-artwork.js`. This updates the game's registry, `assets/manifest.json` and ARTWORK-COVERAGE.md.
5. Optionally run `python3 tools/build-standalone.py` to refresh the single-file build.

Run `node tools/scan-artwork.js --check` before shipping. It exits with an error if any folder or file name doesn't match the game.

## Folders, ids and images

| Kind | Folder | Id | Images (slot names) |
| --- | --- | --- | --- |
| Historical characters | `assets/characters/<id>/` | Slug of the name: `adam-smith`, `mehmed-ii` | `avatar` 512×512, face centred, for a circular crop (required). `card` 1200×900 (4:3), head and shoulders, no painted text. `full` 1200×1600 (3:4), optional |
| Houses (factions) | `assets/houses/<id>/` | House id: `tur0` to `tur7`, `gbr0` … | `scene` 1920×1080 (16:9), keep the subject in the middle 60% (required). `crest` 512×512 transparent, optional |
| Campaigns | `assets/campaigns/<id>/` | Map id: `tur`, `irq`, `chn`, `jpn`, `gbr`, `pak` … | `title` 1920×1080, left third kept calm for the menu (required). `victory` and `defeat` 1920×1080, optional |
| Events | `assets/events/<id>/` | `<map>-<kind>`, kind is `dis` (disaster), `ban` (raiders), `har` (harvest), `tra` (trade boom) | `image` 1200×675 (16:9) |
| Research | `assets/research/<id>/` | Tech id from the coverage list | `image` 800×800 |
| Resources | `assets/resources/<id>/` | `food`, `materials`, `gold` | `icon` 256×256 transparent |

**Several widths.** For large images you may supply sizes with a width suffix, such as `scene-1024.webp` and `scene-1920.webp`. The game picks the right one for the screen. A file without a suffix is used as it is.

**Formats.** WebP is recommended (quality about 82 for paintings, lossless or alpha for icons and crests). AVIF, PNG and JPEG are also accepted.

**One person, one id.** A character who sits on the council in several campaigns, such as Adam Smith, has one folder, and their portrait appears in every campaign.

## Campaign variants

To use a different painting of the same subject in one campaign, put it in a subfolder named after the campaign: `assets/characters/adam-smith/tur/card.webp`. That campaign uses the variant; all others use the main image. A variant folder may have its own `meta.json`, which overrides the main one.

## meta.json

```json
{
  "status": "final",
  "alt": "Portrait of Adam Smith in a dark coat, seated at a desk",
  "credit": "Painted by …, 2027",
  "source": "Commission brief #12, file AS_portrait_v3.psd",
  "note": "Anything the team should know"
}
```

- `status` is `final` for commissioned artwork or `concept` for placeholder concept art. A folder without meta.json counts as final.
- `alt` is read by screen readers; describe the picture, not the person's biography.
- `credit`, `source` and `note` are for the team and appear in the manifest.
- `focus` (house scenes and other cropped paintings, optional): `"x% y%"`, where the main figure's face is in the painting. Wherever the frame crops the painting, the crop is centred on this point, so the face is never cut off.
- `perSlot` (optional): per-image overrides when one folder holds several images, for example a campaign's `victory` and `defeat` paintings beside its `title`: `"perSlot": { "victory": { "alt": "…", "focus": "60% 45%", "credit": "…" } }`. Anything not given falls back to the folder's own fields.

## What happens when art is missing

The game always shows something, and it never shows the wrong person.

- Lookups are by exact id only. A character without a portrait gets their own drawn emblem. It never gets another person's portrait, a portrait of someone with the same seat, or a generic face.
- Drawn fallbacks are marked `data-art="fallback"` and carry a tooltip saying "no painting has been made yet". They are never presented as commissioned work.
- If an image file is missing or fails to load, the game logs a warning, shows the drawn fallback, and lists the file under Settings › Artwork.
- Events and research discoveries without art are announced in text only, as before.

## Checking progress

- **ARTWORK-COVERAGE.md** has a summary table and every id with its status.
- **assets/manifest.json** is the same information as data, for a spreadsheet or a script.
- **Settings › Artwork** in the game shows the counts and lists what is still drawn.

## Errors the scanner reports

| Message | Meaning |
| --- | --- |
| `"xyz" is not a character id in the game` | The folder name is misspelt. Nothing will use it. Check the id in ARTWORK-COVERAGE.md |
| `not a known slot name` | The file name isn't one of the slots above, such as `portrait.webp` instead of `avatar.webp` |
| `variant folders must be named after a campaign` | A subfolder isn't a map id |
| `status must be "final" or "concept"` | A typo in meta.json |
| warning: `no "alt" text` | Add a description for screen readers |
| warning: `missing the "avatar" image` | The required slot is missing; the drawn fallback is used there |
