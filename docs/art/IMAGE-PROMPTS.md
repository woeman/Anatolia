# Artwork prompts for ChatGPT (or any image generator)

Copy-and-paste prompts for every painting the game still needs: the campaign title paintings, the 64 house (faction) scenes and the 184 council portraits. They follow the art direction in the original brief (cinematic historical romanticism in jade, antique gold and parchment) and the sizes in [ARTWORK-SPEC.md](../../ARTWORK-SPEC.md).

**Where the existing art came from.** The paintings in the game now (the Turkey title, the Ottoman scene and the Adam Smith, Alexander and Epictetus portraits) were cut from the concept sheets in the *Anatolia 81 Art Direction* pack you uploaded. Nothing in the pack says which tool made them, so these prompts are written to match their look in ChatGPT or any other generator.

## How to use this

1. **Start a new ChatGPT chat for each group**, for example "Iraq houses" or "Japan portraits". Long chats drift away from the style.
2. **Paste the master style prompt** (below) as the first message. Then paste the **group preamble** for what you're making.
3. **Paste one prompt per message** and wait for each image. One image per message gives the best results.
4. **Download each image and name it with the file name shown above its prompt**, for example `irq3.png` or `ibn-khaldun.png`. That name is how the game finds it.
5. **Send me the images** by dropping them into a message in this project. I'll crop them to the exact sizes, convert them to WebP, write their `meta.json`, register them and rebuild the game. You don't need to resize anything or touch GitHub.

If you'd rather place files yourself, the final locations are listed in [Where each file goes](#where-each-file-goes).

**If something goes wrong:**

- *Letters or words appear* (on banners, books, a signature): reply "Same image, but remove all lettering and writing."
- *A frame, border or card layout appears*: reply "Same image as a full-bleed painting, with no frame or border."
- *The face doesn't look like the person*: reply "Make the likeness closer to the well-known portraits of [name]", or regenerate. If it still isn't right, skip that person. The game never shows a stand-in face, so a missing portrait is fine but a wrong one isn't.
- *It refuses a living person*: skip them. The game keeps their drawn emblem. The seven living people are marked below.

---

## 1. Master style prompt (paste first in every chat)

```text
For every image in this chat, follow this house style unless I say otherwise.

STYLE: Cinematic historical romanticism. A richly detailed oil painting in the tradition of 19th-century academic history painting and the Hudson River School landscape painters, with the clarity of modern game concept art. Warm golden-hour light from the left, soft atmospheric haze in the distance, deep but readable shadows, fine visible brushwork, very detailed faces, fabrics, armour and architecture.

PALETTE: Deep jade green (#0F3B2E), antique gold (#C9A65B), parchment cream (#F5E7C8), burgundy (#7A1F1F), Aegean blue (#234A6B) and warm stone grey (#8B8475), blended with the natural colours of the place. Rich but not garish. Gold is an accent, not everywhere.

ACCURACY: Clothing, armour, hairstyles, buildings and landscape must belong to the subject's own period and region. No fantasy creatures, no anachronisms, no modern objects unless the subject is modern. Faces should resemble the person's well-known portraits or traditional depictions. Dignified and respectful, never caricature.

NO TEXT AT ALL: no letters, words, numbers, captions, titles, signatures, watermarks, inscriptions, or writing on books, banners, coins or signs. Books are plain and untitled. Banners show only plain colours or simple emblems.

NO FRAMES: no borders, card layouts, ornamental frames, user-interface elements or logos. Every image is a full-bleed painting edge to edge.

I will send one subject per message. Make one image each time.
```

## 2. Shapes and sizes

ChatGPT makes landscape images at about 1536×1024. That's fine: I crop them to the game's sizes. Each group preamble below already asks for the right composition.

| What | Game size | Ask the generator for | What I do with it |
| --- | --- | --- | --- |
| Campaign title | 1920×1080 (16:9) | The widest landscape it offers | Crop top and bottom to 16:9; make 1920 and 1024 versions |
| House scene | 1920×1080 (16:9) | The widest landscape it offers | Same as the title |
| Portrait card | 1200×900 (4:3) | Landscape | Crop the sides to 4:3 |
| Portrait avatar | 512×512 circle | Comes from the same image | Crop a square around the face |

---

## 3. Campaign title paintings

These are the main-menu and campaign-introduction backdrops, and the biggest images in the game. Each has its own national character, as strong as the Turkish one. The menu text sits over the **left third**, so that part is kept calm.

**Preamble (paste once after the master style):**

```text
The next images are title paintings for a historical strategy game, one per country. Shape: the widest landscape you can make (16:9 if possible). Composition: an epic sweeping panorama seen from a high viewpoint, with the main landmarks in the centre and right. Keep the LEFT THIRD calm and simple (open sky, sea, mist or soft land, slightly darker) because menu text will sit over it. Keep important details away from the top and bottom edges, because I will crop to 16:9. No people in close-up. No text.

Save each image with the file name shown, for example `irq-title.png`.

### Iraq · *Mesopotamia 19* · `irq-title.png`

```text
Title painting: Iraq. A grand panorama of Mesopotamia between the Tigris and Euphrates: in the centre-right, ancient Babylon at sunset, the deep-blue glazed Ishtar Gate with golden dragons and aurochs, the stepped Etemenanki ziggurat, terraced gardens with date palms, reed boats on the river; beyond, the round city of Abbasid Baghdad with a turquoise dome on the horizon, and the Zagros mountains faint in the north-east. Lapis blue and gold, warm mud-brick. The left third is calm golden desert sky and still river water.
```

### China · *China 34* · `chn-title.png`

```text
Title painting: China. A grand panorama of China: in the centre-right, the Great Wall winding over misty green mountains, an imperial palace of vermilion columns and golden tiled roofs below, a pagoda, terraced rice paddies and the broad Yangtze with junks under ribbed sails; karst peaks and drifting clouds beyond. Vermilion, imperial yellow and jade. The left third is calm pale misty sky and soft distant mountains, like a Song ink landscape.
```

### United States · *United States 50* · `usa-title.png`

```text
Title painting: United States. A grand panorama of America in the style of the Hudson River School: in the centre-right, a 19th-century river town with church steeples and a white-domed capitol, a steam train crossing a trestle bridge, covered wagons on a prairie trail, golden wheat fields and a paddle steamer on a wide river; beyond, the Rocky Mountains glowing at sunset and a vast sky. Stars-and-stripes flag colours, faded and painterly, not graphic. The left third is calm open sky and plains.
```

### Japan · *Japan 47* · `jpn-title.png`

```text
Title painting: Japan. A grand panorama of Japan: in the centre-right, a white castle keep with layered curved roofs on stone walls, cherry blossom and red maples, a vermilion torii gate on the shore, a five-storey pagoda, rice terraces, and wooden sailing ships in a calm bay; Mount Fuji snow-capped beyond. Ukiyo-e colour sensibility (indigo, vermilion, sakura pink) rendered as an oil painting. The left third is calm sea and sky with soft clouds.
```

### Ireland · *Ireland 32* · `irl-title.png`

```text
Title painting: Ireland. A grand panorama of Ireland: in the centre-right, a monastic site with a stone round tower and a high cross on a green hill, a Norman tower-house castle, emerald fields divided by dry-stone walls, sheep and cattle, a thatched village, and currachs and a Viking longship on a sea lough; Atlantic cliffs and soft rain-light beyond. Emerald, slate and gold. The left third is calm moody Atlantic sky and sea.
```

### United Kingdom · *United Kingdom 93* · `gbr-title.png`

```text
Title painting: United Kingdom. A grand panorama of Britain: in the centre-right, a Gothic cathedral and Tudor town on a river with tall ships, a Norman castle on a hill, patchwork green fields and hedgerows, a Welsh valley, and Scottish Highland mountains and a loch far beyond; white chalk cliffs at the edge of the sea. Navy, crimson and gold, cool silvery light breaking through clouds. The left third is calm cloudy sky and sea.
```

### Pakistan · *Pakistan 35* · `pak-title.png`

```text
Title painting: Pakistan. A grand panorama of Pakistan: in the centre-right, Lahore with the red sandstone and white marble Badshahi Mosque and the Lahore Fort, Mughal gardens with fountains, caravans on the Grand Trunk Road, golden Punjab wheat fields and the wide Indus with boats; the snowy Karakoram peaks rising far to the north. Deep green, white marble, turquoise and gold. The left third is calm pale sky and river plain.
```

### Optional: Turkey · *Anatolia 81* · `tur-title.png`

Turkey already has a title painting from the concept pack, but it is busy on the left where the menu sits. Make this only if you want a cleaner, final version.

```text
Title painting: Turkey. A grand panorama of Anatolia from the Aegean to Mount Ararat: in the centre-right, Istanbul at golden hour with the Hagia Sophia, Süleymaniye domes and slender minarets above the Bosphorus, Ottoman galleys and caiques on the water; beyond, terracotta-roofed towns, cypress and olive hills, a Seljuk caravanserai on the plateau, and snow-capped eastern mountains far away. Crimson and gold banners. Iznik-tile turquoise accents. The left third is calm open sky and Aegean sea at dusk.
```

---

## 3a. Victory and defeat paintings

These appear at the top of the end-of-campaign screen: the **victory** painting when your house wins, the **defeat** painting when it falls. Each is the same country as its title painting, on the day the war is decided. The screen shows them as a wide banner, so the top and bottom get cropped and the headline sits over the **bottom-left corner**.

**Preamble (paste once after the master style):**

```text
The next images are end-of-game paintings for a historical strategy game: one VICTORY and one DEFEAT painting per country. Shape: the widest landscape you can make (16:9 if possible). Composition: a cinematic panorama with the main landmark and the action in a horizontal band across the middle of the picture. Keep the BOTTOM-LEFT corner calm and darker (shadowed ground, still water or mist) because a headline will sit over it. Keep important details away from the top and bottom edges, because I will crop to a wide banner. People appear only as small figures in the middle distance, never in close-up, and never recognisable real people. No gore, no bodies. No text.

Save each image with the file name shown, for example `irq-victory.png`.
```

### Turkey · *Anatolia 81*

`tur-victory.png`

```text
Victory painting: Turkey. Istanbul at a blazing golden sunrise after the war is won: the domes and minarets of the Hagia Sophia and Süleymaniye glowing above the Bosphorus, crimson banners with gold emblems raised along the sea walls, caiques and galleys dressed with pennants, flocks of doves and gulls rising, small crowds on the quays waving. Warm gold, crimson and Iznik turquoise. The bottom-left is calm shadowed water.
```

`tur-defeat.png`

```text
Defeat painting: Turkey. The same Istanbul skyline under a stormy dusk after the war is lost: grey smoke drifting across the domes and minarets, torn crimson banners lowered on the sea walls, empty galleys at anchor, a lone caique crossing dark water, cold rain-light breaking through heavy clouds. Muted crimson, slate and ash. The bottom-left is calm dark water.
```

### Iraq · *Mesopotamia 19*

`irq-victory.png`

```text
Victory painting: Iraq. Babylon on the Euphrates at a golden evening of triumph: the blue-glazed Ishtar Gate with golden dragons and aurochs, the stepped ziggurat lit by rows of torches, banners of lapis blue and gold raised on the walls, reed boats garlanded with palm fronds on the river, small crowds celebrating under the date palms. Lapis, gold and warm mud-brick. The bottom-left is calm still river water.
```

`irq-defeat.png`

```text
Defeat painting: Iraq. Babylon under a dust storm at dusk after the war is lost: the Ishtar Gate dimmed by blowing sand, the ziggurat half-hidden in brown haze, smoke rising from the far city, banners lowered and tattered, abandoned reed boats drawn up on the bank, a broken chariot wheel in the sand. Ochre, ash and faded lapis. The bottom-left is calm shadowed sand and water.
```

### China · *China 34*

`chn-victory.png`

```text
Victory painting: China. An imperial palace of vermilion columns and golden roofs at a festival of triumph: red silk banners and lanterns along the terraces, fireworks blossoming in the dusk sky, a long procession with drums crossing a marble bridge, the Great Wall winding over the misty mountains beyond, junks with ribbed sails on the river. Vermilion, imperial yellow and jade. The bottom-left is calm misty water.
```

`chn-defeat.png`

```text
Defeat painting: China. The same palace and the Great Wall in cold autumn rain after the war is lost: smoke rising from a far gate tower, red banners lowered and torn, scattered lanterns dark, bare willows bending in the wind, an empty junk drifting on a grey river, mountains fading into heavy mist like a mournful ink painting. Grey, faded vermilion and cold jade. The bottom-left is calm grey mist.
```

### United States · *United States 50*

`usa-victory.png`

```text
Victory painting: United States. A 19th-century river town on the day of victory, in the style of the Hudson River School: a white-domed capitol and church steeples in golden light, flags in faded red, white and blue flying from every building, a brass band and small crowds on the main street, a paddle steamer sounding its whistle on the wide river, the Rocky Mountains glowing beyond. The bottom-left is calm river and shaded bank.
```

`usa-defeat.png`

```text
Defeat painting: United States. The same river town under a thundery dusk after the war is lost: smoke drifting over the white dome and steeples, flags at half-mast, an abandoned covered wagon with a broken wheel by the road, a burnt-out trestle bridge, the paddle steamer tied up and silent, lightning over the far mountains. Faded red, white and blue, slate and ash. The bottom-left is calm dark river.
```

### Japan · *Japan 47*

`jpn-victory.png`

```text
Victory painting: Japan. A white castle keep with layered curved roofs on a clear spring morning of triumph: cherry blossom in full bloom drifting on the wind, tall nobori banners in indigo and vermilion raised along the stone walls, small figures of samurai and townsfolk celebrating on the bridge, wooden ships dressed with streamers in the bay, Mount Fuji snow-white beyond. Ukiyo-e colour sensibility rendered as an oil painting. The bottom-left is calm moat water with floating petals.
```

`jpn-defeat.png`

```text
Defeat painting: Japan. The same castle at a smoky autumn dusk after the war is lost: red maple leaves falling in the wind, smoke curling from the far town, nobori banners lowered and torn on the walls, the torii gate standing alone on a grey shore, empty boats on dark water, Mount Fuji hidden behind heavy cloud. Indigo, ash and faded vermilion. The bottom-left is calm dark moat water.
```

### Ireland · *Ireland 32*

`irl-victory.png`

```text
Victory painting: Ireland. A green hill with a stone round tower and a high cross at a bright evening of triumph: sunlight breaking through Atlantic clouds into a rainbow, bonfires being lit on the hilltops, green and gold banners raised on a Norman tower-house, small crowds gathered by a thatched village, currachs drawn up on a shining sea lough. Emerald, slate and gold. The bottom-left is calm shadowed lough water.
```

`irl-defeat.png`

```text
Defeat painting: Ireland. The same hill and round tower in driving rain at dusk after the war is lost: smoke from a burnt thatched cottage, the tower-house castle dark and silent, green banners lowered, stone walls crossing empty fields, a lone currach on a stormy grey lough, black clouds rolling in from the Atlantic. Slate, moss and ash. The bottom-left is calm dark water.
```

### United Kingdom · *United Kingdom 93*

`gbr-victory.png`

```text
Victory painting: United Kingdom. A Gothic cathedral and Tudor town on a river on the day of victory: church bells ringing, navy and crimson banners and bunting flying from the towers and timber houses, tall ships firing a salute with puffs of white smoke, small crowds on the bridge, a Norman castle on the hill and Highland mountains far beyond in silvery breaking sunlight. Navy, crimson and gold. The bottom-left is calm river water.
```

`gbr-defeat.png`

```text
Defeat painting: United Kingdom. The same cathedral town in fog and rain at dusk after the war is lost: smoke drifting over the spires, banners lowered and soaked, the tall ships at anchor with furled sails, the castle on the hill dark, the white cliffs grey under a storm. Navy, ash and faded crimson. The bottom-left is calm misty water.
```

### Pakistan · *Pakistan 35*

`pak-victory.png`

```text
Victory painting: Pakistan. The Badshahi Mosque and Lahore Fort at a golden dusk of triumph: green and white banners raised on the red sandstone walls, oil lamps lit along the Mughal garden channels and fountains, fireworks over the white marble domes, small crowds and decorated caravans on the Grand Trunk Road, the snowy Karakoram glowing far to the north. Deep green, white marble, turquoise and gold. The bottom-left is calm garden water.
```

`pak-defeat.png`

```text
Defeat painting: Pakistan. The same mosque and fort under a dust storm at dusk after the war is lost: brown haze across the marble domes, smoke rising from the old city, banners lowered and torn, the garden fountains dry, an abandoned caravan on an empty road, the Indus flowing grey and wide. Ochre, ash and faded green. The bottom-left is calm shadowed water.
```

---

## 4. House (faction) scenes

Each house is one of the eight factions in a campaign. Its scene shows its ruler or court in front of its capital, and appears on the house panel and in diplomacy. The game crops the sides on narrower screens, so the **subject must sit in the middle 60%** of the picture.

**Preamble (paste once after the master style, in a new chat per campaign):**

```text
The next images are faction paintings for a historical strategy game. Shape: the widest landscape you can make (16:9 if possible). Composition: a ruler or ruling family and their court in the foreground, standing or riding in the CENTRE of the picture, with their capital city and its landscape behind them. Keep the people and the main building inside the middle 60% of the width; the left and right edges are only landscape and sky. Keep heads well below the top edge, because I will crop to 16:9. Each painting should feel unmistakably of its own people, place and era. No text, and no lettering on banners.
```

### Turkey

**`tur0.png`** · Ottomans (capital Bursa). *Optional: this house already has concept art from the pack. Make it only if you want a final version.*

```text
Faction painting: Ottomans. An early Ottoman sultan in a white turban and red kaftan, with his court, on a terrace above Bursa in the 14th century: the Green Mosque, domed baths, mulberry orchards for silk, and snowy Mount Uludağ behind.
```

**`tur1.png`** · Byzantines (capital İstanbul)

```text
Faction painting: Byzantines. A Byzantine emperor in a purple and gold jewelled loros and crown, with courtiers, on a palace terrace above Constantinople: the Hagia Sophia as a church (no minarets), the Theodosian land walls, the Golden Horn with dromon galleys.
```

**`tur2.png`** · Seljuks of Rûm (capital Konya)

```text
Faction painting: Seljuks of Rûm. A Seljuk sultan in a fur-trimmed kaftan and turban with his court before 13th-century Konya: the Alâeddin Mosque, a madrasa with a carved stone portal and turquoise tiles, a caravanserai and camel caravans on the steppe plateau.
```

**`tur3.png`** · Trebizond (capital Trabzon)

```text
Faction painting: Trebizond. A Komnenos emperor of Trebizond in Byzantine regalia above his citadel on a cliff over the Black Sea: green misty Pontic mountains, a cliff monastery, Genoese and Venetian trading ships in the harbour.
```

**`tur4.png`** · Artuqids (capital Diyarbakır)

```text
Faction painting: Artuqids. An Artuqid emir in Turkish court dress on the black basalt walls of 12th-century Amida (Diyarbakır): the Tigris below, a great stone bridge, and orchards along the river.
```

**`tur5.png`** · Aydınids (capital İzmir)

```text
Faction painting: Aydınids. An Aydınid emir of the 14th century and his sea captains on the Aegean coast near Smyrna: war galleys in the harbour, a castle on the hill, the İsa Bey Mosque at Ayasoluk, olive groves.
```

**`tur6.png`** · Hittites (capital Çorum)

```text
Faction painting: Hittites. A Hittite king in a tall conical cap and long robe, with chariots and spearmen, before the Lion Gate of Hattusa: massive cyclopean stone walls on a rocky plateau, Bronze Age.
```

**`tur7.png`** · Urartu (capital Van)

```text
Faction painting: Urartu. An Urartian king with bronze shields and spearmen on the great Van Fortress rock above the blue Lake Van: irrigation canals, vineyards, and a snow-capped volcano beyond. Iron Age.
```

### Iraq

**`irq0.png`** · Babylonians (capital Babil)

```text
Faction painting: Babylonians. A Neo-Babylonian king in a tall crown and embroidered robes, with priests and soldiers, before the blue glazed Ishtar Gate and the Processional Way: the Etemenanki ziggurat and the Euphrates behind.
```

**`irq1.png`** · Assyrians (capital Nineveh)

```text
Faction painting: Assyrians. An Assyrian king with a long curled beard in a war chariot, flanked by soldiers, before winged lamassu guarding the palace gate of Nineveh: carved stone reliefs, the Tigris and the city walls behind.
```

**`irq2.png`** · Sumerians of Ur (capital Dhi Qar)

```text
Faction painting: Sumerians of Ur. A Sumerian king and queen of Ur in fleece kaunakes robes and gold leaf headdresses, with musicians carrying the bull-headed lyre, before the Great Ziggurat of Ur: reed marshes and canals.
```

**`irq3.png`** · Abbasids (capital Baghdad)

```text
Faction painting: Abbasids. An Abbasid caliph in black robes with his court, scholars and astronomers, in a courtyard of the Round City of Baghdad in the 9th century: the green dome of the palace, the House of Wisdom, Tigris boats and palms.
```

**`irq4.png`** · Adiabene (capital Erbil)

```text
Faction painting: Adiabene. The Parthian-era king and Queen Helena of Adiabene, in Parthian trousers, tunics and tiaras, on the ancient citadel mound of Erbil: mud-brick walls, plains and the Zagros mountains behind.
```

**`irq5.png`** · Characene (capital Basra)

```text
Faction painting: Characene. A Parthian-era king of Characene with merchants at a busy river port on the Shatt al-Arab: ships bound for India, bales of spice and pearls, date palms.
```

**`irq6.png`** · Uruk (capital Muthanna)

```text
Faction painting: Uruk. Early city rulers and priests of Uruk, about 3000 BC, before the White Temple on its high terrace: mud-brick walls, reed huts, cylinder seals and clay tablets, Euphrates channels.
```

**`irq7.png`** · Babans (capital Sulaymaniyah)

```text
Faction painting: Babans. A Kurdish Baban pasha of the early 1800s in Kurdish dress, sash and turban, with horsemen, above the mountain town of Sulaymaniyah: Zagros peaks, oak hills and a busy bazaar.
```

### China

**`chn0.png`** · Qin (capital Shaanxi)

```text
Faction painting: Qin. The First Emperor of Qin in black robes and a tasselled crown, with ranks of armoured soldiers like the terracotta army in life, before the palace of Xianyang on the Wei River: black banners.
```

**`chn1.png`** · Southern Song (capital Zhejiang)

```text
Faction painting: Southern Song. Southern Song scholar officials and an emperor in red robes on a pavilion by Hangzhou's West Lake: arched bridges, willows, pagodas, tea terraces on the hills and boats on the lake.
```

**`chn2.png`** · Shu Han (capital Sichuan)

```text
Faction painting: Shu Han. Liu Bei, ruler of Shu Han, with his strategist and generals in the misty mountains of Sichuan: wooden plank roads on cliffs, bamboo forests, Chengdu's walls in the valley. 3rd century.
```

**`chn3.png`** · Tibetan Empire (capital Tibet)

```text
Faction painting: Tibetan Empire. A Tibetan emperor of the 7th century in fur-trimmed brocade robes and a tall turban, with horsemen, before a fortress palace on a hill above Lhasa: yaks, prayer flags and the Himalaya.
```

**`chn4.png`** · Nanyue (capital Guangdong)

```text
Faction painting: Nanyue. King Zhao Tuo of Nanyue in Han robes, with his court, at his riverside palace at Panyu: subtropical banyan trees, bronze drums, boats on the Pearl River delta. 2nd century BC.
```

**`chn5.png`** · Later Jin (capital Liaoning)

```text
Faction painting: Later Jin. Nurhaci, khan of the Later Jin, in Manchu armour on horseback with banner cavalry in yellow, white, red and blue, before the palace at Mukden: northern pine forests and snow.
```

**`chn6.png`** · Shang (capital Henan)

```text
Faction painting: Shang. A Shang king with priests reading oracle bones beside great bronze ding cauldrons, before a rammed-earth palace at Anyang: chariots, the Yellow River plain. About 1200 BC.
```

**`chn7.png`** · Yuan (capital Beijing)

```text
Faction painting: Yuan. Kublai Khan in Mongol robes enthroned with Mongol and Chinese officials and foreign envoys at Khanbaliq: palace roofs, a white stupa, camel caravans arriving.
```

### United States

**`usa0.png`** · New Netherland (capital New York)

```text
Faction painting: New Netherland. Dutch governor Peter Stuyvesant with burghers and Lenape traders on the waterfront of New Amsterdam in the 1650s: stepped-gable houses, a windmill, a fort, Dutch ships on the Hudson.
```

**`usa1.png`** · Virginia Colony (capital Virginia)

```text
Faction painting: Virginia Colony. English colonists and Powhatan envoys meeting at the palisaded fort of Jamestown in the 1610s: tobacco fields, the James River with three English ships, forest.
```

**`usa2.png`** · Massachusetts Bay (capital Massachusetts)

```text
Faction painting: Massachusetts Bay. Puritan governor John Winthrop with settlers in black and white dress before early Boston in the 1630s: a wooden meeting house, the harbour with fishing ships.
```

**`usa3.png`** · New Spain (capital New Mexico)

```text
Faction painting: New Spain. A Spanish colonial governor with soldiers and friars before the adobe Palace of the Governors in Santa Fe, about 1700: a mission church, Pueblo neighbours, the Sangre de Cristo mountains.
```

**`usa4.png`** · French Louisiana (capital Louisiana)

```text
Faction painting: French Louisiana. French governor Bienville with officers and settlers founding New Orleans in 1718 on the Mississippi: cypress bayous with hanging moss, French ships, the royal white flag.
```

**`usa5.png`** · Alta California (capital California)

```text
Faction painting: Alta California. Californio rancheros on horseback before a Spanish mission with a bell tower near Monterey, about 1830: golden hills, oaks, the Pacific coast.
```

**`usa6.png`** · Republic of Texas (capital Texas)

```text
Faction painting: Republic of Texas. Sam Houston and Texian volunteers in the 1830s under the lone-star flag, on the prairie near the Alamo mission: longhorn cattle and big sky.
```

**`usa7.png`** · Cahokia (capital Illinois)

```text
Faction painting: Cahokia. A Mississippian chief in a feather cloak with his people in the great plaza of Cahokia, about 1100: Monks Mound topped by a timber temple, a palisade, chunkey players, the Mississippi floodplain.
```

### Japan

**`jpn0.png`** · Oda (capital Aichi)

```text
Faction painting: Oda. Oda Nobunaga in armour and a European-style cape, with arquebus troops, before Kiyosu Castle in Owari: banners with the Oda flower crest, rice fields.
```

**`jpn1.png`** · Tokugawa (capital Tokyo)

```text
Faction painting: Tokugawa. Tokugawa Ieyasu with his retainers before Edo Castle: the hollyhock crest on banners, the young town of Edo, canals, and Mount Fuji in the distance.
```

**`jpn2.png`** · Uesugi (capital Niigata)

```text
Faction painting: Uesugi. Uesugi Kenshin in a white monk's hood over his armour, with mounted samurai, before Kasugayama Castle in winter snow: the Sea of Japan beyond.
```

**`jpn3.png`** · Mōri (capital Hiroshima)

```text
Faction painting: Mōri. Mōri Motonari with his three sons and samurai on the shore of the Seto Inland Sea: the vermilion floating torii of Itsukushima, war boats among green islands.
```

**`jpn4.png`** · Shimazu (capital Kagoshima)

```text
Faction painting: Shimazu. A Shimazu lord with samurai and matchlock gunners on the shore of Kagoshima Bay, the volcano Sakurajima smoking across the water: the cross-in-circle crest on banners.
```

**`jpn5.png`** · Date (capital Miyagi)

```text
Faction painting: Date. Date Masamune with his eye patch and crescent-moon helmet, with samurai, above Sendai: Aoba Castle and the pine islands of Matsushima Bay.
```

**`jpn6.png`** · Takeda (capital Yamanashi)

```text
Faction painting: Takeda. Takeda Shingen with his red-plumed helmet and famous cavalry in the mountains of Kai: plain red banners with the Takeda diamond crest, Mount Fuji beyond.
```

**`jpn7.png`** · Chōsokabe (capital Kochi)

```text
Faction painting: Chōsokabe. Chōsokabe Motochika with his farmer-soldiers on the Pacific coast of Shikoku: Kōchi Castle on a hill, terraced fields and surf.
```

### Ireland

**`irl0.png`** · O'Neills (capital Tyrone)

```text
Faction painting: O'Neills. An O'Neill chieftain being inaugurated on the stone chair at Tullaghoge, surrounded by kerns and galloglass warriors in mail: green Ulster hills, a red hand on a white banner.
```

**`irl1.png`** · O'Briens (capital Clare)

```text
Faction painting: O'Briens. An O'Brien king of Thomond with his household at Kincora by the Shannon: the limestone Burren and the Cliffs of Moher beyond.
```

**`irl2.png`** · MacCarthys (capital Cork)

```text
Faction painting: MacCarthys. A MacCarthy lord with his household before the stone tower of Blarney Castle: woods, rivers and Cork harbour beyond.
```

**`irl3.png`** · MacMurroughs (capital Wexford)

```text
Faction painting: MacMurroughs. Art MacMurrough Kavanagh, King of Leinster, galloping on a white horse with his warriors through the Wexford countryside by the River Slaney.
```

**`irl4.png`** · O'Connors (capital Roscommon)

```text
Faction painting: O'Connors. An O'Connor high king of Connacht with his court at the royal mounds of Rathcroghan: herds of cattle, the Shannon and wide midland skies.
```

**`irl5.png`** · Norse Dublin (capital Dublin)

```text
Faction painting: Norse Dublin. Sitric Silkbeard, Norse king of Dublin, on the timber quays of the Liffey about 1000: longships, a timber hall, and the first stone church of Christ Church.
```

**`irl6.png`** · O'Donnells (capital Donegal)

```text
Faction painting: O'Donnells. Red Hugh O'Donnell with his warriors before Donegal Castle on the bay: Errigal mountain and the Atlantic beyond.
```

**`irl7.png`** · Butlers of Ormond (capital Kilkenny)

```text
Faction painting: Butlers of Ormond. The Earl of Ormond in Tudor dress with Anglo-Norman knights before Kilkenny Castle on the River Nore: the medieval town and its cathedral.
```

### United Kingdom

**`gbr0.png`** · Wessex (capital Hampshire)

```text
Faction painting: Wessex. King Alfred the Great with his thegns in the hall at Winchester: a timber Anglo-Saxon hall, burh walls, the Hampshire downs.
```

**`gbr1.png`** · Mercia (capital Staffordshire)

```text
Faction painting: Mercia. King Offa of Mercia with his warriors at Tamworth: gold and garnet treasures like the Staffordshire Hoard, timber palisades, the Midland forest.
```

**`gbr2.png`** · Northumbria (capital Northumberland)

```text
Faction painting: Northumbria. King Oswald of Northumbria with monks of Lindisfarne at Bamburgh fortress on the coast: an illuminated gospel book, the island priory across the sands.
```

**`gbr3.png`** · Alba (capital Perth and Kinross)

```text
Faction painting: Alba. A Scottish king crowned on the Stone of Destiny at Scone, with clan lords: the River Tay, Pictish standing stones, Highland hills.
```

**`gbr4.png`** · Gwynedd (capital Gwynedd)

```text
Faction painting: Gwynedd. Llywelyn the Great, Prince of Gwynedd, with Welsh spearmen in the mountains of Snowdonia: a red dragon banner, a stone castle above the Menai Strait.
```

**`gbr5.png`** · East Anglia (capital Suffolk)

```text
Faction painting: East Anglia. King Rædwald of East Anglia in the gilded Sutton Hoo helmet, with warriors, beside a longship by the River Deben: heathland and fens.
```

**`gbr6.png`** · Dumnonia (capital Devon)

```text
Faction painting: Dumnonia. A post-Roman British king of Dumnonia with warriors and a Celtic saint near the Roman walls of Exeter: Dartmoor granite tors, stone crosses.
```

**`gbr7.png`** · Dál Riata (capital Argyll and Bute)

```text
Faction painting: Dál Riata. A king of Dál Riata at his inauguration on the hillfort of Dunadd: sea lochs, curraghs, the holy isle of Iona in the distance.
```

### Pakistan

**`pak0.png`** · Harappans (capital Larkana)

```text
Faction painting: Harappans. A Harappan priest-king in a trefoil-patterned robe and headband with townspeople at Mohenjo-daro: the Great Bath, brick citadel, bullock carts, the Indus. About 2500 BC.
```

**`pak1.png`** · Gandhara (capital Rawalpindi)

```text
Faction painting: Gandhara. A Gandharan ruler and Buddhist monks at Taxila: stupas and monasteries with Greco-Buddhist sculpture, the Margalla hills.
```

**`pak2.png`** · Kushans (capital Peshawar)

```text
Faction painting: Kushans. Emperor Kanishka in a long belted coat and felt boots, with nobles and monks, before the great stupa of Peshawar: caravans coming down from the Khyber Pass.
```

**`pak3.png`** · Mughals (capital Lahore)

```text
Faction painting: Mughals. A Mughal emperor in jewelled silks with his court in the Lahore Fort: the Badshahi Mosque, Shalimar gardens with fountains and marble pavilions.
```

**`pak4.png`** · Talpurs (capital Hyderabad)

```text
Faction painting: Talpurs. The Talpur Mirs of Sindh in ajrak shawls and tall caps, with retainers, at the Pakka Qila fort in Hyderabad: the Indus with river boats.
```

**`pak5.png`** · Khanate of Kalat (capital Kalat)

```text
Faction painting: Khanate of Kalat. The Khan of Kalat with Baloch tribesmen on camels and horses before the Miri fort on its hill: rugged desert mountains of Balochistan.
```

**`pak6.png`** · Nawabs of Bahawalpur (capital Bahawalpur)

```text
Faction painting: Nawabs of Bahawalpur. A Nawab of Bahawalpur with his court and camel cavalry before the great walls of Derawar Fort in the Cholistan desert, and the white Noor Mahal palace.
```

**`pak7.png`** · Hunza (capital Gilgit)

```text
Faction painting: Hunza. The Mir of Hunza with his people at Baltit Fort above the Hunza valley: apricot orchards in blossom, Rakaposhi and the Karakoram peaks.
```

---

## 5. Council portraits

The council portraits are the advisers (Treasurer, Chancellor and Marshal) the player appoints. One painting gives me both the card and the round avatar, so the face has to be in the middle.

**Preamble (paste once after the master style, in a new chat per group):**

```text
The next images are council portraits for Vassalia, a historical strategy game. Shape: landscape. Composition: head and shoulders down to mid-chest, the face in the exact horizontal CENTRE of the picture, eyes about 40% of the way down from the top, body turned slightly, looking just off-camera. Leave plenty of space on both sides, because I will crop both a 4:3 card and a circle around the face. Background: softly out of focus, showing the person's own time and place as I describe, with one or two personal attributes in the foreground. Same lighting and finish for every portrait so they look like one set. Always an oil painting, never a photograph, even for 20th-century people. No text: books and papers are blank, and there is no name.
```

Each prompt names the person's seat in the game, because it helps the generator pick a pose: a Treasurer with ledgers or coins, a Chancellor with books or scrolls, a Marshal in armour or uniform.


### 5a. Shared advisers (appear in several campaigns)

These 16 people sit on the council in more than one campaign, and one portrait is used in all of them. Their backgrounds are deliberately **campaign-neutral**: an interior of their own era with no recognisable city, so they fit anywhere.

Add this line to the portrait preamble for this group:

```text
For this group only, the background is a dim, warm interior of the person's own era (a study, library, hall or tent) with no recognisable city, landmark or national scenery.
```


**`adam-smith.png`** · Adam Smith. Treasurer in Turkey, Iraq, China, Japan, United Kingdom and Pakistan. *Has concept art already, painted for the Turkey campaign. This makes the neutral final version.*

```text
Portrait: Adam Smith, treasurer. Scottish economist of the 1770s. Powdered grey wig, dark coat, white cravat, thoughtful kindly face. A quill and a stack of plain untitled leather books on a desk beside him; a lamplit Georgian study behind.
```

**`alexander-the-great.png`** · Alexander the Great. Marshal in Turkey and Iraq. *Has concept art already, painted for the Turkey campaign. This makes the neutral final version.*

```text
Portrait: Alexander the Great, marshal. Macedonian king, 4th century BC, in his twenties. Clean-shaven, thick tousled golden-brown hair, intense upward gaze, muscled bronze cuirass with a lion-head boss, purple cloak. A plumed helmet held at his side; a dim campaign tent behind.
```

**`amartya-sen.png`** · Amartya Sen. Treasurer in Iraq, China, Ireland and Pakistan. *Living person: may be refused.*

```text
Portrait: Amartya Sen, treasurer. Indian economist and philosopher, painted as he looked in his sixties around 1998. Silver hair, gentle smile, glasses pushed up, open-necked shirt and jacket. A warm book-lined university study behind.
```

**`aristotle.png`** · Aristotle. Chancellor in Turkey and Iraq.

```text
Portrait: Aristotle, chancellor. Greek philosopher, 4th century BC. Short trimmed beard, receding hair, calm searching expression, cream himation over one shoulder. A scroll in hand; shadowy colonnade of a lyceum behind, no recognisable city.
```

**`confucius.png`** · Confucius. Chancellor in China and Japan.

```text
Portrait: Confucius, chancellor. Chinese sage of the 5th century BC as traditionally depicted: elderly, long white beard, high scholar's cap, layered dark robes with wide sleeves, hands folded. Bamboo-slip scrolls on a low table; a dim lacquered hall behind.
```

**`david-ricardo.png`** · David Ricardo. Treasurer in Turkey, Iraq, Japan, United Kingdom and Pakistan.

```text
Portrait: David Ricardo, treasurer. English economist, about 1815. Slim, clean-shaven, short dark curling hair, high-collared dark coat and white stock, sharp alert eyes. Ledgers and a quill; a candlelit Regency study behind.
```

**`friedrich-hayek.png`** · Friedrich Hayek. Treasurer in Iraq, Ireland, United Kingdom and Pakistan.

```text
Portrait: Friedrich Hayek, treasurer. Austrian-British economist in his sixties, about 1960. Tall, receding grey hair, small moustache, round spectacles, three-piece tweed suit. A quiet panelled study with untitled books behind.
```

**`ibn-khaldun.png`** · Ibn Khaldun. Chancellor and Treasurer in Turkey, Iraq and Pakistan.

```text
Portrait: Ibn Khaldun, chancellor and treasurer. North African historian and statesman of the 14th century. Dark greying beard, white turban and layered Maghrebi robes with a burnous, wise steady gaze. A reed pen and a manuscript; lamplit horseshoe arches behind.
```

**`jean-jacques-rousseau.png`** · Jean-Jacques Rousseau. Chancellor in Iraq and Pakistan.

```text
Portrait: Jean-Jacques Rousseau, chancellor. Genevan philosopher about 1760. Clean-shaven, dark expressive eyes, fur-trimmed Armenian-style cap and robe as in his famous later portraits. A botanist's sprig of flowers in hand; a soft woodland-edge study behind.
```

**`john-maynard-keynes.png`** · John Maynard Keynes. Treasurer in Turkey, Iraq, China, Ireland, United Kingdom and Pakistan.

```text
Portrait: John Maynard Keynes, treasurer. English economist in the 1930s. Tall, neat moustache, swept-back dark hair, three-piece dark suit with a watch chain, amused intelligent eyes. A leather armchair and untitled papers; a softly lit Cambridge-style study behind.
```

**`karl-marx.png`** · Karl Marx. Treasurer in China, Ireland and United Kingdom.

```text
Portrait: Karl Marx, treasurer. German philosopher and economist in the 1870s. Full bushy grey-white beard and swept-back hair, dark Victorian frock coat, intense gaze. Untitled manuscripts and an ink pot; a dim reading room behind.
```

**`milton-friedman.png`** · Milton Friedman. Treasurer in Iraq, China, United States and Ireland.

```text
Portrait: Milton Friedman, treasurer. American economist in his sixties, about 1976. Short, bald on top with grey sides, large glasses, broad animated smile, suit and tie. A lectern and untitled papers; a softly lit lecture hall behind.
```

**`rumi.png`** · Rumi. Chancellor in Turkey and Pakistan.

```text
Portrait: Rumi, chancellor. Persian poet and Sufi mystic of the 13th century. Greying beard, tall honey-coloured felt sikke hat, flowing robes, serene eyes half closed. A reed flute (ney) in his hands; a candlelit hall with a warm glow behind.
```

**`sun-tzu.png`** · Sun Tzu. Chancellor and Marshal in China and Japan.

```text
Portrait: Sun Tzu, chancellor and marshal. Chinese general and strategist of the 5th century BC as traditionally imagined: lean middle-aged man, long black moustache and beard, topknot with a small cap, lacquered lamellar armour over dark robes. Bamboo-slip scroll in hand; a misty war-camp tent behind.
```

**`the-buddha.png`** · The Buddha. Chancellor in China, Japan and Pakistan.

```text
Portrait: The Buddha, chancellor. Siddhartha Gautama, painted respectfully in the Gandharan tradition: serene face, eyes lowered, elongated earlobes, hair in a topknot (ushnisha), soft monastic robe with flowing folds, hand raised in the gesture of reassurance. A faint golden halo and a bodhi-tree shadow behind. Calm and reverent.
```

**`thomas-malthus.png`** · Thomas Malthus. Treasurer in Turkey, Iraq, Japan, Ireland, United Kingdom and Pakistan.

```text
Portrait: Thomas Malthus, treasurer. English clergyman and economist about 1830. Curling grey hair, clean-shaven, black clerical coat with white cravat, gentle serious face. Untitled ledgers of figures; a quiet parsonage study behind.
```

### 5b. Turkey council (20)

**`alp-arslan.png`** · Alp Arslan, Marshal.

```text
Portrait: Alp Arslan, marshal. Seljuk sultan, victor of Manzikert in 1071. Long drooping moustache, fur-trimmed kaftan, pointed helmet wrapped in a turban, bow case at his side. Anatolian steppe and a horse-archer army in haze behind.
```

**`anaxagoras.png`** · Anaxagoras, Chancellor.

```text
Portrait: Anaxagoras, chancellor. Ionian Greek philosopher from Clazomenae, 5th century BC. Elderly, curly white beard, plain himation, gazing at the sky. A small meteorite stone in hand; the sun and moon faintly visible over an Aegean shore.
```

**`anaximander.png`** · Anaximander, Chancellor.

```text
Portrait: Anaximander, chancellor. Greek philosopher of Miletus, 6th century BC. Middle-aged, short beard, chiton and cloak. A bronze sundial gnomon and an early round world map on a tablet with no lettering; Miletus harbour behind.
```

**`belisarius.png`** · Belisarius, Marshal.

```text
Portrait: Belisarius, marshal. Byzantine general of the 6th century. Short dark beard, gilded lamellar armour, crimson cloak, plumed helmet under his arm. Imperial banners and the walls of Constantinople behind.
```

**`dani-rodrik.png`** · Dani Rodrik, Treasurer. *Living person: may be refused.*

```text
Portrait: Dani Rodrik, treasurer. Turkish-born economist of today (born 1957 in Istanbul). Painted as a contemporary professor: dark-rimmed glasses, short greying hair, blazer over open collar. A Bosphorus view at dusk behind.
```

**`daron-acemoglu.png`** · Daron Acemoğlu, Treasurer. *Living person: may be refused.*

```text
Portrait: Daron Acemoğlu, treasurer. Turkish-born economist of today (born 1967 in Istanbul). Painted as a contemporary professor: shaved head, short dark beard, dark jacket. Istanbul domes faint in the background.
```

**`diogenes-of-sinope.png`** · Diogenes of Sinope, Chancellor.

```text
Portrait: Diogenes of Sinope, chancellor. Cynic philosopher, 4th century BC. Wild grey beard, ragged cloak over one shoulder, mischievous fierce eyes, holding an oil lamp in daylight. A large clay storage jar and the Black Sea coast of Sinope behind.
```

**`epictetus.png`** · Epictetus, Chancellor. *Optional: already has concept art.*

```text
Portrait: Epictetus, chancellor. Stoic philosopher of the 1st–2nd century AD, born a slave in Hierapolis in Phrygia. Grey curly hair and full beard, plain wool cloak, lame leg resting, chin on hand in thought. A simple stone bench and the white travertine terraces of Hierapolis faint behind.
```

**`galen.png`** · Galen, Chancellor.

```text
Portrait: Galen, chancellor. Greek physician of Pergamon, 2nd century AD. Neat dark beard, Roman-era toga-like robe, thoughtful. Medical instruments and herbs on a table; the Asclepieion of Pergamon behind.
```

**`hannibal.png`** · Hannibal, Marshal.

```text
Portrait: Hannibal, marshal. Carthaginian general, 3rd–2nd century BC, who ended his life in Anatolia. Strong face, curly dark beard, bronze muscled cuirass, Carthaginian helmet. A war elephant faint in the haze behind.
```

**`hayreddin-barbarossa.png`** · Hayreddin Barbarossa, Marshal.

```text
Portrait: Hayreddin Barbarossa, marshal. Ottoman grand admiral of the 16th century. Full red beard, large white turban, rich fur-trimmed kaftan. Ottoman galleys under sail on a bright Mediterranean behind.
```

**`heraclitus.png`** · Heraclitus, Chancellor.

```text
Portrait: Heraclitus, chancellor. Greek philosopher of Ephesus, about 500 BC. Brooding, dark beard, heavy cloak, staring into a small fire. A flowing river and the temple of Artemis at Ephesus behind.
```

**`kemal-dervis.png`** · Kemal Derviş, Treasurer.

```text
Portrait: Kemal Derviş, treasurer. Turkish economist and minister (1949–2023), painted around 2001. Grey hair, glasses, dark suit and tie, calm expression. Modern Ankara at dusk behind.
```

**`mehmed-cavid-bey.png`** · Mehmed Cavid Bey, Treasurer.

```text
Portrait: Mehmed Cavid Bey, treasurer. Ottoman finance minister of the early 1900s. Neat moustache, red fez, high stiff collar and dark frock coat. The harbour of his native Thessaloniki around 1910 behind.
```

**`mehmed-ii.png`** · Mehmed II, Marshal.

```text
Portrait: Mehmed II, marshal. Ottoman sultan, conqueror of Constantinople in 1453. Hooked nose, trimmed beard, large white turban, rich brocade kaftan, smelling a rose as in his famous portrait. The great cannon and the walls of Constantinople behind.
```

**`mithridates-vi.png`** · Mithridates VI, Marshal.

```text
Portrait: Mithridates VI, marshal. King of Pontus on the Black Sea coast of Anatolia, about 88 BC, in his forties. Strong clean-shaven face, thick wavy dark hair swept back, Hellenistic bronze cuirass, purple cloak, a royal diadem ribbon in his hair. Pontic cavalry and Black Sea cliffs in haze behind.
```

**`osman-pasha.png`** · Osman Pasha, Marshal.

```text
Portrait: Osman Pasha, marshal. Ottoman field marshal, hero of Plevna in 1877. Full beard, red fez, dark military tunic with a medal star. Snowy earthworks and fortifications behind.
```

**`thales-of-miletus.png`** · Thales of Miletus, Chancellor.

```text
Portrait: Thales of Miletus, chancellor. Greek philosopher of the 6th century BC. Elderly, short white beard, chiton and cloak, looking at the stars. A simple geometric diagram drawn in the sand (no letters); Miletus by the sea at dusk behind.
```

**`xenophon.png`** · Xenophon, Treasurer.

```text
Portrait: Xenophon, treasurer. Athenian soldier and writer, 4th century BC, who marched through Anatolia. Short beard, bronze armour, red cloak, a scroll in his belt. The Black Sea glimpsed from mountains behind, soldiers cheering.
```

**`yunus-emre.png`** · Yunus Emre, Chancellor.

```text
Portrait: Yunus Emre, chancellor. Turkish folk poet and Sufi of the 13th–14th century. Weathered gentle face, white beard, simple felt cap and wool cloak. A wooden staff; Anatolian village and poplar trees behind.
```

### 5c. Iraq council (17)

**`abu-ubayd.png`** · Abu Ubayd, Treasurer.

```text
Portrait: Abu Ubayd, treasurer. Abu Ubayd al-Qasim ibn Sallam, 9th-century scholar of law and public finance. Dark beard, white turban, scholar's robes, an account scroll. A Baghdad library courtyard behind.
```

**`abu-yusuf.png`** · Abu Yusuf, Treasurer.

```text
Portrait: Abu Yusuf, treasurer. Chief judge of Abbasid Baghdad in the 8th century, author on taxation. Grey beard, tall black qalansuwa cap of a judge, dark robes. A courtroom arcade and palm trees behind.
```

**`al-farabi.png`** · Al-Farabi, Chancellor.

```text
Portrait: Al-Farabi, chancellor. Philosopher and music theorist of the 10th century. Thin face, long beard, turban, plain robes, holding a lute-like oud. Lamplit study with geometric tiles behind.
```

**`al-ghazali.png`** · Al-Ghazali, Chancellor.

```text
Portrait: Al-Ghazali, chancellor. Persian theologian and mystic of the 11th century. Long greying beard, white turban, sombre dark robes, contemplative eyes. Madrasa arches of Baghdad behind.
```

**`al-kindi.png`** · Al-Kindi, Chancellor.

```text
Portrait: Al-Kindi, chancellor. Arab philosopher of the 9th century at Baghdad's House of Wisdom. Dark beard, turban, rich Abbasid robe, an astrolabe in hand. Shelves of manuscripts and lamps behind.
```

**`gilgamesh.png`** · Gilgamesh, Marshal.

```text
Portrait: Gilgamesh, marshal. Legendary king of Uruk, about 2700 BC, in the style of Mesopotamian art brought to life. Long curled black beard, hair in a bun, bare muscled shoulders, fleece kilt, holding a lion cub. Mud-brick walls of Uruk behind.
```

**`hulagu-khan.png`** · Hulagu Khan, Marshal.

```text
Portrait: Hulagu Khan, marshal. Mongol Ilkhan who took Baghdad in 1258. Broad face, thin moustache, Mongol fur-trimmed hat, silk robe over armour. Mongol horse banners and smoke on the Tigris behind.
```

**`ibn-al-haytham.png`** · Ibn al-Haytham, Chancellor.

```text
Portrait: Ibn al-Haytham, chancellor. Arab scientist of the 11th century, father of optics. Grey beard, turban, robes, holding a glass lens with a beam of light passing through it. A dark room with a pinhole of light behind.
```

**`khalid-ibn-al-walid.png`** · Khalid ibn al-Walid, Marshal.

```text
Portrait: Khalid ibn al-Walid, marshal. Arab commander of the 7th century. Shown in three-quarter view with his face partly in shadow under a mail coif and helmet with a turban wrap, dark beard, mail armour, sword. Desert dunes and cavalry behind.
```

**`hammurabi.png`** · Hammurabi, Treasurer.

```text
Portrait: Hammurabi, treasurer. King of Babylon, about 1750 BC. Dignified older face, long square-cut dark beard in tight rows of curls, rounded brimmed royal cap, fringed wool robe over one shoulder. A blank clay tablet and a set of bronze balance weights before him; ziggurat and date palms of Babylon behind.
```

**`nebuchadnezzar-ii.png`** · Nebuchadnezzar II, Marshal.

```text
Portrait: Nebuchadnezzar II, marshal. King of Babylon, 6th century BC. Long curled beard, tall Babylonian crown, embroidered robes, gold jewellery. The blue Ishtar Gate behind.
```

**`niccolo-machiavelli.png`** · Niccolò Machiavelli, Chancellor.

```text
Portrait: Niccolò Machiavelli, chancellor. Florentine statesman about 1510. Clean-shaven, thin knowing smile, short dark hair, black robe with a high collar. The Florence skyline at dusk behind.
```

**`plato.png`** · Plato, Chancellor.

```text
Portrait: Plato, chancellor. Athenian philosopher, 4th century BC. Broad shoulders, full grey beard, himation, one finger raised. Olive grove of the Academy behind.
```

**`saladin.png`** · Saladin, Marshal.

```text
Portrait: Saladin, marshal. Kurdish sultan of the 12th century, born in Tikrit. Short dark beard, turban over a helmet, mail coat under a green robe, calm noble face. Desert fortress and banners behind.
```

**`sargon-of-akkad.png`** · Sargon of Akkad, Marshal.

```text
Portrait: Sargon of Akkad, marshal. Founder of the Akkadian Empire, about 2300 BC, modelled on the bronze Akkadian head. Long elaborately curled beard, hair in a chignon, bronze helmet. Ziggurat and spear ranks behind.
```

**`the-brethren-of-purity.png`** · The Brethren of Purity, Chancellor.

```text
Portrait: The Brethren of Purity, chancellor. The Ikhwan al-Safa, a 10th-century secret circle of scholars in Basra. A small group of four robed and turbaned scholars seated together around a lamp and an armillary sphere, faces lit by lamplight. Painted as a group, not one person.
```

**`tiglath-pileser-iii.png`** · Tiglath-Pileser III, Marshal.

```text
Portrait: Tiglath-Pileser III, marshal. King of Assyria, 8th century BC. Long square curled beard, Assyrian conical crown with a point, embroidered robes. Stone lamassu and palace reliefs behind.
```

### 5d. China council (20)

**`bai-qi.png`** · Bai Qi, Marshal.

```text
Portrait: Bai Qi, marshal. Qin general of the 3rd century BC. Stern face, black moustache, lacquered black lamellar armour, Qin war cap. Massed ranks of soldiers in haze behind.
```

**`ching-shih.png`** · Ching Shih, Marshal.

```text
Portrait: Ching Shih, marshal. Cantonese pirate queen of the early 1800s. Commanding woman in silk robes and jade earrings, hair in a high bun, sword in hand. A fleet of red-sailed junks on the South China Sea behind.
```

**`genghis-khan.png`** · Genghis Khan, Marshal.

```text
Portrait: Genghis Khan, marshal. Mongol founder of the 13th century, as in the Yuan court portrait. Long white beard, Mongol fur-trimmed cap, plain robe, steady gaze. Steppe and yurts behind.
```

**`guan-zhong.png`** · Guan Zhong, Treasurer.

```text
Portrait: Guan Zhong, treasurer. Chancellor of the state of Qi, 7th century BC. Wise middle-aged man, black beard, tall official's cap, wide-sleeved robe, bronze coins in hand. A market and salt pans behind.
```

**`han-feizi.png`** · Han Feizi, Chancellor.

```text
Portrait: Han Feizi, chancellor. Legalist philosopher of the 3rd century BC. Austere, thin beard, black robes, holding bamboo slips. A cold palace hall behind.
```

**`han-xin.png`** · Han Xin, Marshal.

```text
Portrait: Han Xin, marshal. Han dynasty general of the 3rd century BC. Young confident face, black armour with red cords, sword at hip. River crossing and banners behind.
```

**`laozi.png`** · Laozi, Chancellor.

```text
Portrait: Laozi, chancellor. Daoist sage, as traditionally depicted: very old, long white beard and eyebrows, simple robes, riding or beside a water buffalo. Misty mountain pass behind.
```

**`ma-yinchu.png`** · Ma Yinchu, Treasurer.

```text
Portrait: Ma Yinchu, treasurer. Chinese economist (1882–1982), painted about 1957. Round glasses, short grey hair, Mao-style tunic suit, kindly determined face. Peking University buildings behind.
```

**`mencius.png`** · Mencius, Chancellor.

```text
Portrait: Mencius, chancellor. Confucian philosopher of the 4th century BC. Middle-aged, long dark beard, scholar's cap, layered robes, gentle face. Farm fields and a village school behind.
```

**`mozi.png`** · Mozi, Chancellor.

```text
Portrait: Mozi, chancellor. Philosopher of the 5th century BC, an engineer of defences. Plain rough clothing, sandals, lean practical face, a carpenter's square in hand. City walls and siege machines behind.
```

**`qi-jiguang.png`** · Qi Jiguang, Marshal.

```text
Portrait: Qi Jiguang, marshal. Ming general of the 16th century who fought the wokou pirates. Strong face, moustache, Ming armour with a red cape, helmet with a tassel. Coastal fortifications behind.
```

**`ronald-coase.png`** · Ronald Coase, Treasurer.

```text
Portrait: Ronald Coase, treasurer. British economist (1910–2013), painted in his sixties. Thin face, glasses, grey hair, tweed jacket. A quiet Chicago study behind.
```

**`sang-hongyang.png`** · Sang Hongyang, Treasurer.

```text
Portrait: Sang Hongyang, treasurer. Han dynasty finance minister of the 1st century BC. Merchant's son turned official, neat beard, black official cap, robes, an abacus-like counting board. Salt and iron works behind.
```

**`shang-yang.png`** · Shang Yang, Chancellor.

```text
Portrait: Shang Yang, chancellor. Qin reformer of the 4th century BC. Hard stern face, short beard, black court robes, bamboo law slips. A Qin city gate behind.
```

**`sun-yat-sen.png`** · Sun Yat-sen, Chancellor.

```text
Portrait: Sun Yat-sen, chancellor. Founding father of the Republic of China, about 1912. Neat moustache, short hair, high-collared Zhongshan tunic. A harbour city of the early 1900s behind.
```

**`wang-anshi.png`** · Wang Anshi, Treasurer.

```text
Portrait: Wang Anshi, treasurer. Song dynasty reformer of the 11th century. Thin beard, winged black official's hat, red court robe. Paddy fields and canals behind.
```

**`xiang-yu.png`** · Xiang Yu, Marshal.

```text
Portrait: Xiang Yu, marshal. Hegemon-King of Western Chu, 3rd century BC. Tall and powerful, black beard, ornate armour, halberd. Campfires of a besieged camp behind.
```

**`xunzi.png`** · Xunzi, Chancellor.

```text
Portrait: Xunzi, chancellor. Confucian philosopher of the 3rd century BC. Elderly, grey beard, scholar's cap, robes, teaching pose. A misty academy courtyard behind.
```

**`zhuangzi.png`** · Zhuangzi, Chancellor.

```text
Portrait: Zhuangzi, chancellor. Daoist philosopher of the 4th century BC. Relaxed, faintly amused face, loose robes, a butterfly near his hand. Willow trees and a stream behind.
```

**`zhuge-liang.png`** · Zhuge Liang, Marshal.

```text
Portrait: Zhuge Liang, marshal. Strategist of Shu Han, 3rd century AD. Calm face, long black beard, white crane-feather fan, Daoist cap and pale robes. Mountain fog and a war camp behind.
```

### 5e. United States council (27)

**`anthony-mcauliffe.png`** · Anthony McAuliffe, Marshal.

```text
Portrait: Anthony McAuliffe, marshal. US general at Bastogne in 1944. Middle-aged, steel helmet with general's star, olive field jacket, wry defiant expression. Snowy Ardennes forest behind.
```

**`ben-bernanke.png`** · Ben Bernanke, Treasurer. *Living person: may be refused.*

```text
Portrait: Ben Bernanke, treasurer. American economist and former Fed chair (born 1953), painted around 2008. Bald on top, grey beard, dark suit and tie. A marble government building behind.
```

**`benjamin-franklin.png`** · Benjamin Franklin, Chancellor.

```text
Portrait: Benjamin Franklin, chancellor. American statesman and inventor about 1778. Long thinning grey hair, round spectacles, plain brown coat, fur cap as in Paris. A kite and a lightning-lit sky behind.
```

**`daniel-kahneman.png`** · Daniel Kahneman, Treasurer.

```text
Portrait: Daniel Kahneman, treasurer. Psychologist and economist (1934–2024), painted in his seventies. Bald, glasses, kind wry smile, open shirt and sweater. A sunlit Princeton campus behind.
```

**`dwight-d-eisenhower.png`** · Dwight D. Eisenhower, Marshal.

```text
Portrait: Dwight D. Eisenhower, marshal. US general in 1944. Broad smile, balding, olive Eisenhower jacket with five-star insignia. Invasion ships on the English Channel behind.
```

**`francis-marion.png`** · Francis Marion, Marshal.

```text
Portrait: Francis Marion, marshal. The 'Swamp Fox', Revolutionary War officer in the 1780s. Lean face, leather cap, dark coat, sword. Cypress swamp of South Carolina behind.
```

**`george-s-patton.png`** · George S. Patton, Marshal.

```text
Portrait: George S. Patton, marshal. US general in 1944. Square jaw, polished helmet with stars, ivory-handled revolver, tank battalions behind.
```

**`george-washington.png`** · George Washington, Marshal.

```text
Portrait: George Washington, marshal. General of the Continental Army about 1776. Powdered hair, blue and buff uniform, sword, calm resolute face. Winter camp and the Delaware River behind.
```

**`hannah-arendt.png`** · Hannah Arendt, Chancellor.

```text
Portrait: Hannah Arendt, chancellor. German-American political philosopher in the 1960s. Short dark hair, thoughtful gaze, cigarette held lightly, dark blouse. A New York apartment window behind.
```

**`henry-david-thoreau.png`** · Henry David Thoreau, Chancellor.

```text
Portrait: Henry David Thoreau, chancellor. American writer in the 1850s. Neck beard, plain coat, outdoors man. Walden Pond and a small wooden cabin behind.
```

**`john-kenneth-galbraith.png`** · John Kenneth Galbraith, Treasurer.

```text
Portrait: John Kenneth Galbraith, treasurer. Canadian-American economist in the 1960s. Very tall and lean, grey hair, suit, wry expression. Harvard brick and ivy behind.
```

**`john-nash.png`** · John Nash, Treasurer.

```text
Portrait: John Nash, treasurer. American mathematician (1928–2015), painted in his thirties about 1960. Handsome, dark hair, white shirt and tie. A chalkboard of abstract diagrams with no writing behind.
```

**`john-rawls.png`** · John Rawls, Chancellor.

```text
Portrait: John Rawls, chancellor. American philosopher in the 1970s. Kind, quiet face, glasses, grey hair, jacket and tie. Harvard library behind.
```

**`joseph-stiglitz.png`** · Joseph Stiglitz, Treasurer. *Living person: may be refused.*

```text
Portrait: Joseph Stiglitz, treasurer. American economist of today (born 1943), painted about 2001. Grey beard, glasses, suit. Columbia University steps behind.
```

**`martin-luther-king-jr.png`** · Martin Luther King Jr., Chancellor.

```text
Portrait: Martin Luther King Jr., chancellor. Civil rights leader in 1963. Neat moustache, dark suit and tie, speaking with conviction. The Lincoln Memorial and a crowd behind.
```

**`paul-krugman.png`** · Paul Krugman, Treasurer. *Living person: may be refused.*

```text
Portrait: Paul Krugman, treasurer. American economist of today (born 1953), painted about 2008. Grey beard, receding hair, glasses, open collar. Princeton campus behind.
```

**`paul-samuelson.png`** · Paul Samuelson, Treasurer.

```text
Portrait: Paul Samuelson, treasurer. American economist in the 1960s. Bow tie, glasses, receding hair, grin. MIT dome behind.
```

**`ralph-waldo-emerson.png`** · Ralph Waldo Emerson, Chancellor.

```text
Portrait: Ralph Waldo Emerson, chancellor. American essayist in the 1850s. Long face, side-swept hair, dark coat and stock. New England autumn woods behind.
```

**`simon-kuznets.png`** · Simon Kuznets, Treasurer.

```text
Portrait: Simon Kuznets, treasurer. Russian-American economist in the 1950s. Round glasses, receding hair, suit, thoughtful. Wheat fields and factories behind.
```

**`theodore-roosevelt.png`** · Theodore Roosevelt, Marshal.

```text
Portrait: Theodore Roosevelt, marshal. US president, about 1898 as a Rough Rider. Round spectacles, big moustache, slouch hat, khaki uniform. Western badlands behind.
```

**`thomas-jefferson.png`** · Thomas Jefferson, Chancellor.

```text
Portrait: Thomas Jefferson, chancellor. American founder about 1791. Red hair turning grey, long face, dark coat and white stock. Monticello behind.
```

**`thomas-paine.png`** · Thomas Paine, Chancellor.

```text
Portrait: Thomas Paine, chancellor. Revolutionary writer about 1776. Long nose, powdered hair, plain coat, pamphlets in hand (no visible words). Philadelphia printing press behind.
```

**`thorstein-veblen.png`** · Thorstein Veblen, Treasurer.

```text
Portrait: Thorstein Veblen, treasurer. Norwegian-American economist about 1900. Centre-parted hair, moustache, high collar. A Gilded Age mansion behind.
```

**`ulysses-s-grant.png`** · Ulysses S. Grant, Marshal.

```text
Portrait: Ulysses S. Grant, marshal. Union general in 1864. Short dark beard, slouch hat, plain blue frock coat. Army camp tents behind.
```

**`w-e-b-du-bois.png`** · W. E. B. Du Bois, Chancellor.

```text
Portrait: W. E. B. Du Bois, chancellor. African-American scholar and activist about 1918. Neat goatee and moustache, three-piece suit, piercing gaze. Atlanta University behind.
```

**`william-james.png`** · William James, Chancellor.

```text
Portrait: William James, chancellor. American philosopher and psychologist about 1900. Full beard, soft grey eyes, tweed suit. A New England study behind.
```

**`william-t-sherman.png`** · William T. Sherman, Marshal.

```text
Portrait: William T. Sherman, marshal. Union general in 1864. Short red-brown beard, intense face, rumpled blue coat. Georgia railroad tracks and smoke behind.
```

### 5f. Japan council (22)

**`d-t-suzuki.png`** · D. T. Suzuki, Chancellor.

```text
Portrait: D. T. Suzuki, chancellor. Japanese Zen scholar (1870–1966), painted in his eighties. Bald, enormous white eyebrows, kimono with haori. A Kamakura temple garden behind.
```

**`dogen.png`** · Dōgen, Chancellor.

```text
Portrait: Dōgen, chancellor. Zen master of the 13th century. Shaved head, black monk's robes, seated in meditation. A mountain temple of Eiheiji in snow behind.
```

**`fukuzawa-yukichi.png`** · Fukuzawa Yukichi, Chancellor.

```text
Portrait: Fukuzawa Yukichi, chancellor. Meiji educator about 1880. Short hair, broad face, dark kimono and hakama. Keio school building behind.
```

**`hirofumi-uzawa.png`** · Hirofumi Uzawa, Treasurer.

```text
Portrait: Hirofumi Uzawa, treasurer. Japanese economist (1928–2014), painted about 1980. Long white beard, casual jacket. Green countryside behind.
```

**`joseph-schumpeter.png`** · Joseph Schumpeter, Treasurer.

```text
Portrait: Joseph Schumpeter, treasurer. Austrian economist in the 1930s. Dark slicked-back hair, three-piece suit, sharp aristocratic features. A Viennese study behind.
```

**`kaname-akamatsu.png`** · Kaname Akamatsu, Treasurer.

```text
Portrait: Kaname Akamatsu, treasurer. Japanese economist (1896–1974), painted about 1960. Round glasses, short hair, suit. Factory chimneys and flying geese in the sky behind.
```

**`kato-kiyomasa.png`** · Katō Kiyomasa, Marshal.

```text
Portrait: Katō Kiyomasa, marshal. Samurai general of the 1590s. Black beard, tall eboshi-shaped helmet, armour, spear. Kumamoto castle behind.
```

**`kukai.png`** · Kūkai, Chancellor.

```text
Portrait: Kūkai, chancellor. Buddhist monk of the 9th century, founder of Shingon. Shaved head, saffron-and-brown robes, holding a vajra. Mount Kōya cedar forest behind.
```

**`kusunoki-masashige.png`** · Kusunoki Masashige, Marshal.

```text
Portrait: Kusunoki Masashige, marshal. Loyal samurai of the 14th century. Stern face, full armour, helmet with horns, katana. River battlefield behind.
```

**`matsukata-masayoshi.png`** · Matsukata Masayoshi, Treasurer.

```text
Portrait: Matsukata Masayoshi, treasurer. Meiji finance minister about 1885. Long beard, Western frock coat with decorations. Bank building of Tokyo behind.
```

**`minamoto-no-yoshitsune.png`** · Minamoto no Yoshitsune, Marshal.

```text
Portrait: Minamoto no Yoshitsune, marshal. Young samurai hero of the 12th century. Slender, youthful, ornate armour, sword. Sea battle of Dan-no-ura behind.
```

**`miyamoto-musashi.png`** · Miyamoto Musashi, Chancellor.

```text
Portrait: Miyamoto Musashi, chancellor. Swordsman and philosopher of the 17th century. Wild hair, intense eyes, simple kimono, two swords. Misty pine forest behind.
```

**`murakami-takeyoshi.png`** · Murakami Takeyoshi, Marshal.

```text
Portrait: Murakami Takeyoshi, marshal. Pirate lord of the Seto Inland Sea in the 16th century. Weathered face, armour, sea-chart in hand. Fast war boats among islands behind.
```

**`ninomiya-sontoku.png`** · Ninomiya Sontoku, Treasurer.

```text
Portrait: Ninomiya Sontoku, treasurer. Farmer-philosopher of the early 1800s. Plain farmer's kimono, sandals, carrying firewood on his back and reading a book. Rice fields behind.
```

**`nishida-kitaro.png`** · Nishida Kitarō, Chancellor.

```text
Portrait: Nishida Kitarō, chancellor. Kyoto philosopher (1870–1945). Short grey hair, round glasses, dark kimono. Philosopher's Path with cherry trees behind.
```

**`oda-nobunaga.png`** · Oda Nobunaga, Marshal.

```text
Portrait: Oda Nobunaga, marshal. Warlord of the 16th century. Thin moustache, sharp face, ornate armour with a European-style cloak. Gunners with arquebuses behind.
```

**`prince-shotoku.png`** · Prince Shōtoku, Chancellor.

```text
Portrait: Prince Shōtoku, chancellor. Regent of the 7th century. Long hair tied, court robes, holding a ritual baton. Hōryū-ji pagoda behind.
```

**`shibusawa-eiichi.png`** · Shibusawa Eiichi, Treasurer.

```text
Portrait: Shibusawa Eiichi, treasurer. Meiji industrialist about 1900. Bald, round face, suit. Tokyo railway station behind.
```

**`takahashi-korekiyo.png`** · Takahashi Korekiyo, Treasurer.

```text
Portrait: Takahashi Korekiyo, treasurer. Finance minister in the 1930s. Rounded white beard, frock coat. Tokyo bank behind.
```

**`takeda-shingen.png`** · Takeda Shingen, Marshal.

```text
Portrait: Takeda Shingen, marshal. Warlord of the 16th century. Full beard, red-plumed helmet, armour, war fan. Mount Fuji and cavalry behind.
```

**`togo-heihachiro.png`** · Tōgō Heihachirō, Marshal.

```text
Portrait: Tōgō Heihachirō, marshal. Admiral at Tsushima in 1905. Grey beard, naval dress uniform with medals. Battleships and smoke on a grey sea behind. No flags or ensigns anywhere in the picture.
```

**`toyotomi-hideyoshi.png`** · Toyotomi Hideyoshi, Marshal.

```text
Portrait: Toyotomi Hideyoshi, marshal. Unifier of Japan in the 1590s. Small and wiry, lined clever face, thin moustache and beard, rich court robes and a black lacquered court cap. The gold-trimmed keep of Osaka castle behind.
```

### 5g. Ireland council (22)

**`brian-boru.png`** · Brian Boru, Marshal.

```text
Portrait: Brian Boru, marshal. High King of Ireland, early 11th century. Grey beard, gold torc, cloak with a large brooch. Shannon river and a round tower behind.
```

**`c-s-lewis.png`** · C. S. Lewis, Chancellor.

```text
Portrait: C. S. Lewis, chancellor. Belfast-born writer in the 1950s. Round face, pipe, tweed jacket. Oxford college behind.
```

**`edmund-burke.png`** · Edmund Burke, Chancellor.

```text
Portrait: Edmund Burke, chancellor. Dublin-born statesman in the 1770s. Powdered wig, spectacles, dark coat. Trinity College Dublin behind.
```

**`francis-hutcheson.png`** · Francis Hutcheson, Chancellor.

```text
Portrait: Francis Hutcheson, chancellor. Ulster-born philosopher about 1740. Powdered wig, clerical black coat. A Glasgow lecture hall behind.
```

**`francis-ysidro-edgeworth.png`** · Francis Ysidro Edgeworth, Treasurer.

```text
Portrait: Francis Ysidro Edgeworth, treasurer. Irish economist about 1900. Bald, white moustache, high collar. Oxford courtyard behind.
```

**`george-berkeley.png`** · George Berkeley, Chancellor.

```text
Portrait: George Berkeley, chancellor. Irish philosopher and bishop about 1730. Clean-shaven, wig, bishop's robes. Cloyne cathedral behind.
```

**`george-boole.png`** · George Boole, Chancellor.

```text
Portrait: George Boole, chancellor. Mathematician in Cork, 1850s. Side whiskers, dark coat, thoughtful. Queen's College Cork behind.
```

**`grace-o-malley.png`** · Grace O'Malley, Marshal.

```text
Portrait: Grace O'Malley, marshal. Pirate queen of Connacht in the 16th century. Strong woman with long hair, mantle and brooch, standing on a ship. Atlantic coast and a tower house behind.
```

**`hugh-o-neill.png`** · Hugh O'Neill, Marshal.

```text
Portrait: Hugh O'Neill, marshal. Earl of Tyrone in the 1590s. Dark beard, Elizabethan doublet with ruff, sword. Ulster hills and Gaelic soldiers behind.
```

**`iris-murdoch.png`** · Iris Murdoch, Chancellor.

```text
Portrait: Iris Murdoch, chancellor. Dublin-born novelist and philosopher in the 1960s. Short pageboy hair, intense gaze, wool sweater. Oxford river behind.
```

**`john-scotus-eriugena.png`** · John Scotus Eriugena, Chancellor.

```text
Portrait: John Scotus Eriugena, chancellor. Irish philosopher of the 9th century. Monk's tonsure, plain robe, illuminated book. Carolingian court hall behind.
```

**`john-toland.png`** · John Toland, Chancellor.

```text
Portrait: John Toland, chancellor. Freethinker about 1700. Long wig, coat, books. London coffee house behind.
```

**`ludwig-wittgenstein.png`** · Ludwig Wittgenstein, Chancellor.

```text
Portrait: Ludwig Wittgenstein, chancellor. Philosopher who worked in Ireland in the 1940s. Intense eyes, open-necked shirt. Connemara cottage and sea behind.
```

**`fiach-mchugh-o-byrne.png`** · Fiach McHugh O’Byrne, Marshal.

```text
Portrait: Fiach McHugh O’Byrne, marshal. Irish chieftain of the Wicklow mountains, 1580. Weathered face, long dark moustache and fringe of hair, saffron léine shirt under a heavy wool mantle with a ringed brooch, a long spear. A misty wooded glen and Gaelic kerns in the haze behind.
```

**`owen-roe-o-neill.png`** · Owen Roe O'Neill, Marshal.

```text
Portrait: Owen Roe O'Neill, marshal. Gaelic general of the 1640s. Long hair, beard, cavalier armour, sword. Battlefield of Benburb behind.
```

**`patrick-sarsfield.png`** · Patrick Sarsfield, Marshal.

```text
Portrait: Patrick Sarsfield, marshal. Jacobite general in 1690. Long dark wig, armour breastplate, sword. Siege of Limerick behind.
```

**`red-hugh-o-donnell.png`** · Red Hugh O'Donnell, Marshal.

```text
Portrait: Red Hugh O'Donnell, marshal. Prince of Tyrconnell in the 1590s. Young, red hair, Gaelic mantle, sword. Donegal mountains behind.
```

**`richard-cantillon.png`** · Richard Cantillon, Treasurer.

```text
Portrait: Richard Cantillon, treasurer. Irish-French banker and economist about 1730. Wig, fine coat, ledgers. A Paris bank behind.
```

**`robert-boyle.png`** · Robert Boyle, Chancellor.

```text
Portrait: Robert Boyle, chancellor. Irish-born chemist in the 1660s. Long wig, plain coat, air pump. Laboratory behind.
```

**`strongbow.png`** · Strongbow, Marshal.

```text
Portrait: Strongbow, marshal. Richard de Clare, Norman lord, in 1170. Mail armour, kite shield, Norman helmet. Waterford walls behind.
```

**`t-k-whitaker.png`** · T. K. Whitaker, Treasurer.

```text
Portrait: T. K. Whitaker, treasurer. Irish civil servant and economist (1916–2017), painted about 1960. Glasses, suit. Dublin offices behind.
```

**`william-petty.png`** · William Petty, Treasurer.

```text
Portrait: William Petty, treasurer. Economist and surveyor in the 1660s. Long wig, coat, measuring chain and plain maps. Irish landscape behind.
```

### 5h. United Kingdom council (22)

**`alfred-marshall.png`** · Alfred Marshall, Treasurer.

```text
Portrait: Alfred Marshall, treasurer. Economist about 1890. White moustache, bald, high collar. Cambridge college behind.
```

**`arthur-cecil-pigou.png`** · Arthur Cecil Pigou, Treasurer.

```text
Portrait: Arthur Cecil Pigou, treasurer. Economist in the 1920s. Tall, lean, tweed jacket. Lake District mountains behind.
```

**`bertrand-russell.png`** · Bertrand Russell, Chancellor.

```text
Portrait: Bertrand Russell, chancellor. Philosopher in the 1950s. White hair, sharp features, pipe. Welsh hills behind.
```

**`boudica.png`** · Boudica, Marshal.

```text
Portrait: Boudica, marshal. Queen of the Iceni in 60 AD. Tall woman with long red-gold hair, gold torc, tartan cloak, spear. Chariots behind.
```

**`david-hume.png`** · David Hume, Chancellor.

```text
Portrait: David Hume, chancellor. Scottish philosopher in the 1760s. Large, round, good-humoured face, powdered wig, scarlet coat with gold braid as in his 1766 Allan Ramsay portrait. Edinburgh Old Town behind.
```

**`duke-of-wellington.png`** · Duke of Wellington, Marshal.

```text
Portrait: Duke of Wellington, marshal. Arthur Wellesley in 1815. Hooked nose, dark hair, Field Marshal's uniform. Waterloo battlefield behind.
```

**`edward-i.png`** · Edward I, Marshal.

```text
Portrait: Edward I, marshal. King of England in the 1290s. Tall, grey beard, crown, mail and surcoat with lions. Welsh castle behind.
```

**`francis-bacon.png`** · Francis Bacon, Chancellor.

```text
Portrait: Francis Bacon, chancellor. Philosopher and statesman about 1618. Pointed beard, ruff, tall hat. Gray's Inn gardens behind.
```

**`francis-drake.png`** · Francis Drake, Marshal.

```text
Portrait: Francis Drake, marshal. Sea captain in the 1580s. Red beard, ruff, sword, globe. Golden Hind ship behind.
```

**`horatio-nelson.png`** · Horatio Nelson, Marshal.

```text
Portrait: Horatio Nelson, marshal. Admiral in 1805. Thin face, one arm, naval uniform with stars. HMS Victory behind.
```

**`jeremy-bentham.png`** · Jeremy Bentham, Chancellor.

```text
Portrait: Jeremy Bentham, chancellor. Philosopher about 1820. Long white hair, broad-brimmed hat, walking stick, plain coat. A Georgian London garden behind.
```

**`john-locke.png`** · John Locke, Chancellor.

```text
Portrait: John Locke, chancellor. Philosopher in the 1690s. Long face, long hair, plain coat. Oxford spires behind.
```

**`john-stuart-mill.png`** · John Stuart Mill, Chancellor.

```text
Portrait: John Stuart Mill, chancellor. Philosopher in the 1860s. Bald forehead, side whiskers, dark coat. Parliament behind.
```

**`mary-wollstonecraft.png`** · Mary Wollstonecraft, Chancellor.

```text
Portrait: Mary Wollstonecraft, chancellor. Writer in the 1790s. Auburn hair, white bonnet, high-waisted dress. London study behind.
```

**`oliver-cromwell.png`** · Oliver Cromwell, Marshal.

```text
Portrait: Oliver Cromwell, marshal. Lord Protector in the 1650s. Warts, long hair, breastplate. New Model Army behind.
```

**`owain-glyndwr.png`** · Owain Glyndŵr, Marshal.

```text
Portrait: Owain Glyndŵr, marshal. Prince of Wales about 1400. Forked beard, armour, dragon banner. Snowdonia behind.
```

**`robert-the-bruce.png`** · Robert the Bruce, Marshal.

```text
Portrait: Robert the Bruce, marshal. King of Scots in 1314. Strong face, mail, crowned helmet, battle-axe. Stirling castle behind.
```

**`thomas-hobbes.png`** · Thomas Hobbes, Chancellor.

```text
Portrait: Thomas Hobbes, chancellor. Philosopher in the 1660s. Long white hair, moustache. Stormy English coast behind.
```

**`thomas-more.png`** · Thomas More, Chancellor.

```text
Portrait: Thomas More, chancellor. Statesman in the 1520s. Chain of office, black velvet cap and robe. Tudor London behind.
```

**`walter-bagehot.png`** · Walter Bagehot, Treasurer.

```text
Portrait: Walter Bagehot, treasurer. Editor and economist in the 1860s. Side whiskers, dark coat. Bank of England behind.
```

**`william-beveridge.png`** · William Beveridge, Treasurer.

```text
Portrait: William Beveridge, treasurer. Economist in 1942. White hair, round glasses, suit. Wartime London behind.
```

**`william-of-ockham.png`** · William of Ockham, Chancellor.

```text
Portrait: William of Ockham, chancellor. Franciscan friar of the 14th century. Tonsure, brown habit, razor-sharp eyes. Medieval Oxford behind.
```

### 5i. Pakistan council (18)

**`ahmad-shah-durrani.png`** · Ahmad Shah Durrani, Marshal.

```text
Portrait: Ahmad Shah Durrani, marshal. Founder of the Durrani Empire in the 1750s. Long beard, jewelled turban, robes, sword. Kandahar mountains behind.
```

**`akhtar-hameed-khan.png`** · Akhtar Hameed Khan, Treasurer.

```text
Portrait: Akhtar Hameed Khan, treasurer. Development pioneer (1914–1999), painted about 1980. White beard, cap, plain kurta, warm practical face. The lanes of Orangi Town in Karachi behind.
```

**`al-biruni.png`** · Al-Biruni, Chancellor.

```text
Portrait: Al-Biruni, chancellor. Scholar of the 11th century who studied India. Long beard, turban, robe, astrolabe. Nandana fort and Salt Range behind.
```

**`al-hujwiri.png`** · Al-Hujwiri, Chancellor.

```text
Portrait: Al-Hujwiri, chancellor. Sufi saint of Lahore, 11th century. White beard, simple robes. Data Darbar shrine behind.
```

**`atif-mian.png`** · Atif Mian, Treasurer. *Living person: may be refused.*

```text
Portrait: Atif Mian, treasurer. Pakistani-American economist of today (born 1975). Short dark hair, beard, open collar. Princeton campus behind.
```

**`babur.png`** · Babur, Marshal.

```text
Portrait: Babur, marshal. First Mughal emperor in the 1520s. Moustache and short beard, turban, Central Asian robes, bow. His terraced garden at Kabul behind.
```

**`bulleh-shah.png`** · Bulleh Shah, Chancellor.

```text
Portrait: Bulleh Shah, chancellor. Punjabi Sufi poet of the 18th century. Long hair, beard, simple clothes, dancing pose. Kasur town behind.
```

**`guru-nanak.png`** · Guru Nanak, Chancellor.

```text
Portrait: Guru Nanak, chancellor. Founder of Sikhism, 15th–16th century, depicted respectfully in the Sikh tradition. White beard, turban, robes, prayer beads. Kartarpur fields behind.
```

**`kautilya.png`** · Kautilya, Chancellor.

```text
Portrait: Kautilya, chancellor. Statesman and author of the Arthashastra, 4th century BC. Shaved head with a tuft, white dhoti. Taxila university behind.
```

**`khushal-khan-khattak.png`** · Khushal Khan Khattak, Marshal.

```text
Portrait: Khushal Khan Khattak, marshal. Pashtun warrior-poet of the 17th century. Long beard, turban, sword. Khyber mountains behind.
```

**`mahbub-ul-haq.png`** · Mahbub ul Haq, Treasurer.

```text
Portrait: Mahbub ul Haq, treasurer. Economist (1934–1998), painted about 1990. Glasses, suit. Lahore skyline behind.
```

**`mahmud-of-ghazni.png`** · Mahmud of Ghazni, Marshal.

```text
Portrait: Mahmud of Ghazni, marshal. Sultan of the 11th century. Bearded, jewelled turban, mail, sword. War elephants behind.
```

**`muhammad-bin-qasim.png`** · Muhammad bin Qasim, Marshal.

```text
Portrait: Muhammad bin Qasim, marshal. Umayyad general in Sindh, 8th century. Young, light beard, helmet, mail. Indus river behind.
```

**`muhammad-iqbal.png`** · Muhammad Iqbal, Chancellor.

```text
Portrait: Muhammad Iqbal, chancellor. Poet-philosopher in the 1930s. Moustache, thoughtful, chin resting on his hand, dark sherwani and karakul cap. Lahore and the Badshahi Mosque behind.
```

**`porus.png`** · Porus, Marshal.

```text
Portrait: Porus, marshal. King of the Punjab in 326 BC. Tall, black beard, crown, armour. War elephants behind.
```

**`ranjit-singh.png`** · Ranjit Singh, Marshal.

```text
Portrait: Ranjit Singh, marshal. Maharaja of the Sikh Empire about 1830. Blind in his left eye from smallpox, long white beard, jewelled turban with a plume, simple white robes. Lahore Fort behind.
```

**`sher-shah-suri.png`** · Sher Shah Suri, Marshal.

```text
Portrait: Sher Shah Suri, marshal. Emperor of the 1540s. Beard, turban, robes. Grand Trunk Road behind.
```

**`vasubandhu.png`** · Vasubandhu, Chancellor.

```text
Portrait: Vasubandhu, chancellor. Buddhist philosopher of Gandhara, 4th century. Shaved head, saffron robes. Peshawar monastery behind.
```

### 5j. New advisers from the history research (32)

Added in December 2026 from the research on each country's history. Until these paintings exist, each one shows the drawn emblem like any other adviser without art. All are Treasurers (T) or Chancellors (C).

**`croesus.png`** · Croesus, Treasurer (Turkey).

```text
Portrait: Croesus, treasurer. King of Lydia at Sardis, about 550 BC. Curled dark beard, purple robe with gold borders, a simple gold diadem. Small electrum and gold coins stamped with a lion and a bull in his palm. Sardis acropolis and the river Pactolus behind.
```

**`katip-celebi.png`** · Kâtip Çelebi, Treasurer (Turkey).

```text
Portrait: Kâtip Çelebi, treasurer. Ottoman clerk and scholar of the 1650s. Neat dark beard, white turban, sober scholar's robe. Stacks of bound manuscripts and an open ledger with blank pages; Istanbul rooftops through a window.
```

**`strabo.png`** · Strabo, Chancellor (Turkey).

```text
Portrait: Strabo, chancellor. Greek geographer from Amaseia (Amasya), about AD 20. Middle-aged, short grey beard, himation. A papyrus roll and a traveller's staff; the rock-cut tombs above the river at Amasya behind.
```

**`mimar-sinan.png`** · Mimar Sinan, Chancellor (Turkey).

```text
Portrait: Mimar Sinan, chancellor. Chief Ottoman architect of the 16th century, elderly. White beard, tall white turban, fur-lined kaftan. Compass and a drawing board with blank plans; the domes of the Süleymaniye Mosque rising behind.
```

**`piri-reis.png`** · Piri Reis, Chancellor (Turkey).

```text
Portrait: Piri Reis, chancellor. Ottoman admiral and mapmaker about 1520. Greying beard, turban, naval kaftan. A large map on gazelle-skin parchment with coastlines but no lettering; galleys in the harbour of Gallipoli behind.
```

**`nizam-al-mulk.png`** · Nizam al-Mulk, Treasurer (Iraq).

```text
Portrait: Nizam al-Mulk, treasurer. Seljuk vizier of the 1080s. Long grey beard, large turban, rich Persian robes. A bound book of government and a pen case; a college courtyard in Baghdad behind.
```

**`enheduanna.png`** · Enheduanna, Chancellor (Iraq).

```text
Portrait: Enheduanna, chancellor. High priestess at Ur, about 2250 BC. A woman in a flounced woollen robe and a rolled-brim headdress, hair in a long braid. A clay tablet without readable signs in her hands; the ziggurat of Ur at dusk behind.
```

**`al-khwarizmi.png`** · Al-Khwarizmi, Chancellor (Iraq).

```text
Portrait: Al-Khwarizmi, chancellor. Mathematician of Baghdad’s House of Wisdom, about 830. Dark beard, turban, scholar's robe. An astrolabe and a page of geometric diagrams without writing; shelves of books and lamplight behind.
```

**`al-jahiz.png`** · Al-Jahiz, Chancellor (Iraq).

```text
Portrait: Al-Jahiz, chancellor. Essayist of Basra, about 850. Elderly, wry smile, prominent eyes, simple robe and turban. An open book with drawings of animals and no text; the canals and palms of Basra behind.
```

**`al-jazari.png`** · Al-Jazari, Chancellor (Iraq).

```text
Portrait: Al-Jazari, chancellor. Engineer of the upper Tigris, about 1206. Trimmed beard, turban, craftsman's robe with rolled sleeves. A brass water-clock with small figures beside him; a water wheel on the river behind.
```

**`bi-sheng.png`** · Bi Sheng, Chancellor (China).

```text
Portrait: Bi Sheng, chancellor. Song dynasty craftsman of the 1040s. Plain cotton robe and cap, practical hands. A tray of small baked-clay type blocks with blank faces; a printing workshop with paper drying behind.
```

**`shen-kuo.png`** · Shen Kuo, Chancellor (China).

```text
Portrait: Shen Kuo, chancellor. Song statesman and scientist, about 1080. Thin beard, official's black hat and robe. A magnetic needle floating in a bowl of water; a garden pool and willows behind.
```

**`zheng-he.png`** · Zheng He, Chancellor (China).

```text
Portrait: Zheng He, chancellor. Ming admiral about 1410. Tall and broad, clean-shaven, red official robe with an embroidered badge. A sea chart with no lettering; great nine-masted treasure ships at anchor behind.
```

**`arai-hakuseki.png`** · Arai Hakuseki, Treasurer (Japan).

```text
Portrait: Arai Hakuseki, treasurer. Shogunate adviser about 1715. Shaven pate with topknot, dark kamishimo. Gold koban coins on a lacquer tray; Edo castle walls behind.
```

**`miura-baien.png`** · Miura Baien, Treasurer (Japan).

```text
Portrait: Miura Baien, treasurer. Physician and philosopher of Kyushu, about 1770. Elderly, plain dark kimono. A brush, a blank scroll and a few copper coins; a quiet mountain village behind.
```

**`ogyu-sorai.png`** · Ogyū Sorai, Chancellor (Japan).

```text
Portrait: Ogyū Sorai, chancellor. Confucian scholar of Edo about 1720. Shaven head of a scholar, dark robe. Classical Chinese books stacked beside him, pages blank; a study with sliding paper screens behind.
```

**`ishida-baigan.png`** · Ishida Baigan, Chancellor (Japan).

```text
Portrait: Ishida Baigan, chancellor. Teacher of townspeople in Kyoto, about 1735. Middle-aged, simple merchant's kimono. An abacus and a small lecture desk; a Kyoto merchant street behind.
```

**`hiraga-gennai.png`** · Hiraga Gennai, Chancellor (Japan).

```text
Portrait: Hiraga Gennai, chancellor. Inventor and botanist of Edo, 1770s. Lively face, colourful kimono. A wooden box electrical machine (elekiter) with a crank; pressed plants and Dutch books behind.
```

**`alexander-hamilton.png`** · Alexander Hamilton, Treasurer (United States).

```text
Portrait: Alexander Hamilton, treasurer. First Secretary of the Treasury, 1790. Clean-shaven, powdered hair tied back, dark coat with a white cravat. A ledger of public accounts with blank pages; Federal Hall in New York behind.
```

**`henry-george.png`** · Henry George, Treasurer (United States).

```text
Portrait: Henry George, treasurer. Economist about 1880. Bald crown, full reddish beard, dark frock coat. A book in hand with a blank cover; San Francisco hills and fields behind.
```

**`irving-fisher.png`** · Irving Fisher, Treasurer (United States).

```text
Portrait: Irving Fisher, treasurer. Yale economist about 1910. Trim grey beard, round spectacles, three-piece suit. A desk with an index-card file and a chart of rising and falling lines; Yale's Gothic halls behind.
```

**`elinor-ostrom.png`** · Elinor Ostrom, Chancellor (United States).

```text
Portrait: Elinor Ostrom, chancellor. Political economist, about 2000. A warm-faced older woman with short grey hair and a colourful scarf. A field notebook with blank pages; a mountain meadow, irrigation channel and fishing boats behind.
```

**`john-dewey.png`** · John Dewey, Chancellor (United States).

```text
Portrait: John Dewey, chancellor. Philosopher and educator about 1900. Moustache, round spectacles, tweed suit. A child's wooden workbench with tools; a bright schoolroom in Chicago behind.
```

**`thomas-gresham.png`** · Thomas Gresham, Treasurer (United Kingdom).

```text
Portrait: Thomas Gresham, treasurer. Tudor financier about 1565. Dark beard, black velvet cap, black doublet with a white ruff. A gold grasshopper badge; the arcaded courtyard of the Royal Exchange behind.
```

**`ada-lovelace.png`** · Ada Lovelace, Chancellor (United Kingdom).

```text
Portrait: Ada Lovelace, chancellor. Mathematician in 1843. A young woman with dark hair parted in the middle, a satin evening gown and shawl. Brass gears of Babbage's engine and sheets of notes without readable writing; a London drawing room behind.
```

**`horace-plunkett.png`** · Horace Plunkett, Treasurer (Ireland).

```text
Portrait: Horace Plunkett, treasurer. Founder of Irish farm co-operatives, about 1895. Lean, neat moustache, tweed suit. A milk churn and a co-operative creamery behind, green fields of Limerick beyond.
```

**`maria-edgeworth.png`** · Maria Edgeworth, Chancellor (Ireland).

```text
Portrait: Maria Edgeworth, chancellor. Novelist about 1810. A small woman with curled dark hair, high-waisted Regency dress. A writing desk with blank pages; Edgeworthstown House and its fields behind.
```

**`jonathan-swift.png`** · Jonathan Swift, Chancellor (Ireland).

```text
Portrait: Jonathan Swift, chancellor. Dean of St Patrick's, Dublin, about 1725. Clean-shaven, white wig, black clerical gown and bands. A small pile of copper halfpence and a quill; St Patrick's Cathedral behind.
```

**`panini.png`** · Pāṇini, Chancellor (Pakistan).

```text
Portrait: Pāṇini, chancellor. Grammarian of Gandhara about 400 BC. Lean, long dark hair tied up, plain white cloth. Palm-leaf manuscripts with no readable script; the hills near the Indus behind.
```

**`ahmad-lahori.png`** · Ahmad Lahori, Chancellor (Pakistan).

```text
Portrait: Ahmad Lahori, chancellor. Mughal architect of the 1640s. Grey beard, white turban, fine jama. Architect's compass and plans with no lettering; Lahore's red sandstone and white marble domes behind.
```

**`shah-abdul-latif-bhittai.png`** · Shah Abdul Latif Bhittai, Chancellor (Pakistan).

```text
Portrait: Shah Abdul Latif Bhittai, chancellor. Sindhi Sufi poet about 1740. Long dark beard, simple dark robe and cap. A long-necked tambooro lute; sand dunes and a lake at Bhit Shah behind.
```

**`ganga-ram.png`** · Ganga Ram, Chancellor (Pakistan).

```text
Portrait: Ganga Ram, chancellor. Engineer of Lahore about 1900. Grey moustache, turban, dark coat. Surveyor's level and plans with no lettering; Lahore's red brick buildings and green irrigated fields behind.
```

### 5k. New historical moments (33, optional)

Thirty-three new moment cards were added at the same time. Each uses its campaign's existing event painting until it has its own, so these are optional. If you want them, name each file after the campaign and moment, as `tur-sardis.png`, landscape, no text:

- **Turkey:** `tur-sardis` (Lydian goldsmiths striking the first coins), `tur-royalroad` (a Persian post station with fresh horses), `tur-hagiasophia` (builders raising the great dome).
- **Iraq:** `irq-stele` (Hammurabi’s black law stone in a courtyard), `irq-ishtar` (the blue Ishtar Gate), `irq-nahrawandig` (diggers lengthening the Nahrawan canal), `irq-roundcity` (the round walls of Baghdad from above).
- **China:** `chn-dujiangyan` (the weir splitting the Min River), `chn-suicanal` (crowds digging the Grand Canal), `chn-champa` (farmers planting new rice), `chn-jiaozi` (merchants trading paper notes), `chn-flood1344` (the Yellow River over its dykes), `chn-haijin` (junks idle in a closed harbour).
- **United States:** `usa-erie` (a canal boat on the Erie Canal), `usa-morrill` (a new college on the prairie), `usa-goldenspike` (two locomotives meeting at Promontory Summit), `usa-whitecity` (the 1893 fair lit at night).
- **Japan:** `jpn-seventeen` (Prince Shōtoku's court), `jpn-tenpyo` (a quiet road in a time of sickness), `jpn-daibutsu` (founders casting the Great Buddha), `jpn-tomioka` (the brick silk mill at Tomioka).
- **Ireland:** `irl-sihtric` (a Norse mint in Dublin), `irl-drapier` (shopkeepers refusing copper coins), `irl-corkbutter` (butter casks graded in Cork), `irl-blight` (a family in a blighted potato field), `irl-creameries` (farmers bringing milk to a creamery).
- **United Kingdom:** `gbr-boe` (merchants subscribing to the Bank of England), `gbr-stockton` (Locomotion No. 1 with coal wagons), `gbr-cornlaws` (cheap grain unloaded at a mill town), `gbr-crystal` (the Crystal Palace in Hyde Park).
- **Pakistan:** `pak-mohenjo` (a brick city on the Indus), `pak-kanishka` (caravans at Purushapura), `pak-thatta` (a silted river port).

---

## Where each file goes

You don't need this if you send the images to me. It is here for reference, and it matches [ARTWORK-SPEC.md](../../ARTWORK-SPEC.md).

| You name it | It ends up as |
| --- | --- |
| `irq-title.png` | `assets/campaigns/irq/title-1920.webp` and `title-1024.webp` |
| `irq-victory.png` / `irq-defeat.png` | `assets/campaigns/irq/victory.webp` / `defeat.webp` |
| `irq3.png` | `assets/houses/irq3/scene-1920.webp` and `scene-1024.webp` |
| `ibn-khaldun.png` | `assets/characters/ibn-khaldun/card.webp` (1200×900) and `avatar.webp` (512×512) |

Every folder also gets a `meta.json` with the status, a short description for screen readers, and a credit line saying the image was generated with an image generator from these prompts. After adding files, `node tools/scan-artwork.js` registers them and updates ARTWORK-COVERAGE.md, and `python3 tools/build-standalone.py` refreshes the single-file build.

**Not covered here.** Apart from the new moments in 5k, the event pictures, 18 research pictures and 3 resource icons are optional and still use text or drawn fallbacks. Prompts for those can be added the same way if you want them.
