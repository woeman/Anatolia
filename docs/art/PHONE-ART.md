# Art for the pocket edition (phone prototype)

The pocket edition (`phone/` on the `phone-prototype` branch) already uses the main game's paintings: the campaign cover, the victory and defeat paintings, the five event paintings and the council portraits. Its buildings are the main game's sculpted models, and its figurines are drawn by the game. So it plays without any new art.

What it doesn't have yet is painted art for its **four action cards** (Build, Recruit, March, Treaty). For now each card shows a gold emblem on lacquer. A painting per card is what will make the tray feel like the Agora cards.

## The four card paintings (ChatGPT)

1. Start a new ChatGPT chat and paste the **master style prompt** from section 1 of [IMAGE-PROMPTS.md](IMAGE-PROMPTS.md).
2. Paste the card preamble below, then one card prompt per message.
3. Name each image as shown (`card-build.png` and so on) and drop them into a message in the Vassalia channel. I'll crop them to 600×600, convert them to WebP, put them in `phone/art/` and switch them on in `phone/art/manifest.js`.

The cards are small on a phone (about 85 pixels wide), so each painting needs **one clear subject in the middle** that reads at a glance. Square is best; ChatGPT's square option is ideal.

```text
These four paintings are the art for four action cards in a board game, shown small on a phone. Each one is a square painting with ONE clear subject in the centre, strongly lit against a darker, simpler background, so it still reads when shown at the size of a playing card. Keep the house style, but use fewer figures and less detail than a full scene. Set them in ancient Mesopotamia (Babylon, Assyria, Sumer) unless I say otherwise. Square format, no text, no frame.
```

**card-build.png**

```text
Builders in ancient Mesopotamia raising a mud-brick wall and gate tower at golden hour: two workers laying fired bricks with bitumen, a wooden scaffold, a half-built ziggurat step behind them. The new wall is the bright centre of the picture.
```

**card-recruit.png**

```text
A young Mesopotamian spearman being handed his spear and round wicker shield in a sunlit courtyard, a veteran officer in a bronze helmet beside him, a few more recruits in a line behind, softly out of focus.
```

**card-march.png**

```text
A small column of Assyrian soldiers marching along a raised canal road toward the viewer at dawn, spears up, a red pennant on a pole at the front, palm trees and the river to one side, dust rising behind them.
```

**card-treaty.png**

```text
Two Mesopotamian rulers' envoys clasping forearms over a low table that holds a clay tablet and a cylinder seal, inside a cool palace room with a glimpse of blue-glazed brick through a doorway. Calm, formal, hopeful.
```

**If something goes wrong:** the fixes at the top of IMAGE-PROMPTS.md apply here too. If a card looks busy, reply "Same subject, but simpler: fewer people, a plainer darker background, and the subject larger in the middle."

## Later, once the prototype is agreed

These would come after Will has played it and decided what to keep, so they aren't needed now:

- **Card sets for the other seven campaigns.** The same four subjects, redone for Anatolia, China, Japan, America, Britain, Ireland and the Indus, so each country's tray feels its own. The prompts above can be adapted by swapping the setting line.
- **A painted card frame** in gilt and lacquer, with a clear centre, if the frame drawn in the game's own style isn't rich enough. I'd add a slot for it when it's asked for.
- **Painted figurine concept sheets** (one soldier per house, front and side), if the figurines should look more like painted miniatures than the game's simple pieces.

## Where the files go

| File | Goes to | Switched on in |
| --- | --- | --- |
| `card-build.png` | `phone/art/card-build.webp` (600×600) | `phone/art/manifest.js`, key `card-build` |
| `card-recruit.png` | `phone/art/card-recruit.webp` | key `card-recruit` |
| `card-march.png` | `phone/art/card-march.webp` | key `card-march` |
| `card-treaty.png` | `phone/art/card-treaty.webp` | key `card-treaty` |
