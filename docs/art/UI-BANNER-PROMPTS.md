# Vassalia: painted panel banners for the 8 nations

These prompts are for ChatGPT image generation. They make the painted banners at the top of the side panels, so each country's panels show that country's own art instead of a strip cut from its title painting.

Each nation gets five banners, one per panel:

| File name | Where it shows |
| --- | --- |
| `<id>-research.png` | Top of the **Research** panel |
| `<id>-diplomacy.png` | Top of the **Diplomacy** panel |
| `<id>-standings.png` | Top of the **Standings** panel |
| `<id>-chronicle.png` | Above the **Chronicle** (under Standings) |
| `<id>-help.png` | Top of **How to play** |

The ids are `tur` (Turkey), `irq` (Iraq), `chn` (China), `jpn` (Japan), `usa` (United States), `gbr` (United Kingdom), `irl` (Ireland) and `pak` (Pakistan). For example, China's Research banner is `chn-research.png`.

The House panel already shows each house's own painting, so it needs nothing new.

## How to use

1. Start a new ChatGPT chat for each country.
2. Paste **the shared brief** first, then that country's **style note**.
3. Paste one banner prompt at a time. Ask for a redo if text, letters or a modern flag sneaks in.
4. Save each image with the file name above. Zip a country's five as `VASSALIA_<COUNTRY>_BANNERS.zip` (for example `VASSALIA_CHINA_BANNERS.zip`) and drop the zip into the project.

The game crops each image to a wide strip (about 3 wide to 1 high) through its middle, and the panel's title sits over the lower left. That is why the brief keeps the subject in the middle band and the lower left calm.

## The shared brief (paste first in every chat)

```
I am making painted banner images for the side panels of my strategy game Vassalia. Please follow these rules for every image I ask for in this chat:
- Wide landscape image, 1536 x 1024.
- The game crops it to a thin wide strip through the middle, so keep everything important inside the middle horizontal band (roughly the middle 55% of the height). The top and bottom can be simple sky, floor, foliage or shadow.
- The panel title is written over the LOWER LEFT, so keep the lower-left corner calm, darker and uncluttered. Put the focal point centre or right.
- Rich, regal, highly detailed painted style, like a fine historical oil painting crossed with illuminated-manuscript ornament. Warm, dramatic light, deep shadows, crisp detail.
- Slightly dark overall so pale text reads on top of it. No pure white areas.
- NO text, letters, numbers, signatures, captions or writing anywhere (books, scrolls and maps may show only illegible marks or patterns).
- No modern national flags, modern state symbols, or political or religious-political emblems. No real, recognisable people. Any figures are small, anonymous and in period dress.
- No photos, no 3D render look, no frames or borders around the image.
```

---

## Turkey (`tur`)

**Style note**

```
Country: Anatolia in the Seljuk and early Ottoman age. Palette: crimson velvet, burnished gold thread and İznik turquoise, with warm stone and sunset light. Ornament: İznik tile tulips and carnations, Seljuk star patterns, carved stone portals.
```

- **tur-research**: `A scholars' observatory and library in a Seljuk madrasa: brass astrolabes and armillary spheres on carpets, shelves of bound books, a domed ceiling with turquoise star tiles, an open arched window over the city at dusk.`
- **tur-diplomacy**: `Envoys meeting in a grand Ottoman audience hall: two small groups in rich kaftans exchanging gifts of silk and a jewelled casket across a carpet, crimson and gold hangings, turquoise tile walls, golden lamp light.`
- **tur-standings**: `A grand review on a plain below a hilltop fortress: rows of many differently coloured plain banners and horse-tail standards held by small distant riders, tents with gold finials, dramatic sunset sky over Anatolian hills.`
- **tur-chronicle**: `A chronicler's writing desk by a window: an open illuminated manuscript with gold and turquoise margins and illegible script, reed pens, an inkwell, a candle, a tulip in a vase, the domes of the city beyond.`
- **tur-help**: `A carved wooden map table in a vaulted chamber: a hand-painted map of Anatolia with small gilded game pieces and two ivory dice, crimson velvet, a brass lamp, turquoise tiles on the wall behind.`

## Iraq (`irq`)

**Style note**

```
Country: ancient Mesopotamia and Abbasid Baghdad. Palette: deep glazed lapis blue, gold and turquoise, with warm desert sand and lamplight. Ornament: glazed brick lions and rosettes of a great city gate, cuneiform-like patterns (never readable), Abbasid arabesque.
```

- **irq-research**: `The House of Wisdom in Abbasid Baghdad: scholars' tables with brass astrolabes, scrolls and books, tall arched windows, lapis blue and gold arabesque on the walls, lamplight and drifting dust in the air.`
- **irq-diplomacy**: `Envoys arriving at a great glazed-brick city gate of blue and gold with striding lion reliefs: a small procession bringing gifts on horses and camels, palms, warm afternoon light on the river.`
- **irq-standings**: `A vast plain beside the Euphrates with many differently coloured plain banners raised over the tents of gathered city states, a stepped ziggurat on the horizon, chariots in the distance, golden dust in the sunset.`
- **irq-chronicle**: `A scribe's table: clay tablets with illegible wedge marks, a reed stylus, a scroll weighted with a bronze lamp, lapis and gold beads, an arched window over date palms and the Tigris.`
- **irq-help**: `A map of the two rivers painted on a large clay and wood table, with small carved game pieces and two bone dice, lapis blue tiles behind, warm lamplight.`

## China (`chn`)

**Style note**

```
Country: imperial China across the dynasties. Palette: imperial cinnabar red lacquer and gold, with imperial yellow and soft jade, misty blue-green mountains. Ornament: cloud scrolls, dragons and phoenixes in gold, carved lattice screens, glazed roof tiles.
```

- **chn-research**: `An imperial academy hall: an armillary sphere and a bronze water clock, scholars' tables with brushes and scrolls of illegible marks, red lacquer pillars with gold cloud scrolls, misty mountains through a round moon gate.`
- **chn-diplomacy**: `Envoys presenting gifts before a red and gold palace hall: a small procession with silk, porcelain and a white horse on a marble terrace, golden roofs, lanterns, misty peaks behind.`
- **chn-standings**: `A great army camp below the Great Wall at sunset: many rows of differently coloured plain silk banners, tents with gold finials, distant horsemen, layered misty mountains.`
- **chn-chronicle**: `A court historian's desk: a long unrolled scroll with illegible brush marks, an inkstone, brushes in a jade holder, a seal box, a red lacquer screen, plum blossom through the window.`
- **chn-help**: `A red lacquer map table in a palace chamber: a silk map of the land with small carved jade and gold game pieces and two ivory dice, a bronze incense burner, a painted landscape screen behind.`

## Japan (`jpn`)

**Style note**

```
Country: Sengoku-era Japan. Palette: black urushi lacquer, maki-e gold leaf and vermilion, with cherry blossom pink and misty indigo. Ornament: gold leaf folding screens, family crests as simple shapes (no real clan crests), pine and wave patterns.
```

- **jpn-research**: `A castle study room: a scholar's low desk with brushes, star charts and a matchlock being drawn in diagram, shoji screens and a gold leaf folding screen, a garden with a pine and a stone lantern beyond.`
- **jpn-diplomacy**: `Envoys meeting in a castle audience hall: small kneeling figures in formal robes facing each other on tatami, gifts on lacquer trays, a gold leaf screen of pine trees behind, soft evening light.`
- **jpn-standings**: `A battlefield camp on a hillside: many tall plain nobori banners in different colours, a curtained war camp, distant castle on a hill, cherry blossom and morning mist.`
- **jpn-chronicle**: `A scribe's black lacquer writing box open on a low table: brushes, an inkstone, a handscroll with illegible marks and painted clouds, a single cherry branch, paper lantern light.`
- **jpn-help**: `A black lacquer map table: a painted map of the islands with small carved game pieces and two ivory dice, a gold leaf screen with waves behind, a paper lantern glowing.`

## United States (`usa`)

**Style note**

```
Country: early colonial and frontier North America, before modern times. Palette: deep navy, gilt and a warm brick red, with autumn forest colours and river light. Ornament: carved colonial woodwork, brass, engraved maps, Mississippian copper repoussé shapes.
```

- **usa-research**: `A colonial scholar's study: a brass telescope and orrery, engraved maps and books, a writing desk with a quill, tall sash windows over a river harbour with sailing ships at dusk.`
- **usa-diplomacy**: `A council meeting at the edge of a forest clearing: small groups of colonial traders and First Nations leaders exchanging wampum belts and gifts by a fire, autumn trees, a river behind. Respectful, dignified, no caricature.`
- **usa-standings**: `A river valley with many differently coloured plain flags over a fort, a mission, a trading post and a frontier town spread along the bank, tall ships on the water, wide golden sky.`
- **usa-chronicle**: `A colonial writing desk: an open ledger and journal with illegible handwriting, a quill and inkpot, a compass, a candle, a map of the coast, rain on the window.`
- **usa-help**: `A wooden map table in a colonial hall: a hand-drawn map of the continent with small pewter game pieces and two bone dice, a brass lantern, a navy and gilt wall behind.`

## United Kingdom (`gbr`)

**Style note**

```
Country: early medieval Britain (Anglo-Saxon, Welsh, Pictish and Scots kingdoms). Palette: royal purple velvet, gold and ermine white, with misty green hills and grey stone. Ornament: Anglo-Saxon gold and garnet metalwork, interlace, Celtic knots, carved stone crosses (plain, no lettering).
```

- **gbr-research**: `A monastery scriptorium: monks at desks illuminating manuscripts with gold and colour (illegible script), shelves of books, a stone arched window over green hills and the sea.`
- **gbr-diplomacy**: `Kings' envoys meeting in a timber great hall: small figures exchanging a gold and garnet sword and a drinking horn by a central hearth, purple hangings, carved beams, warm firelight.`
- **gbr-standings**: `A gathering of armies on a wide green moor: many differently coloured plain banners above camps, a stone hillfort and standing stones, dramatic clouds breaking with golden light.`
- **gbr-chronicle**: `A chronicler's desk in a stone abbey: an open illuminated book with gold interlace borders and illegible script, quills, a candle, a gold and garnet brooch, rain over the hills outside.`
- **gbr-help**: `An oak map table in a great hall: a painted map of the island with small carved bone game pieces and two dice, a fur throw, a purple and gold tapestry behind, firelight.`

## Ireland (`irl`)

**Style note**

```
Country: medieval Gaelic Ireland. Palette: emerald and deep green, with gold, warm amber and soft sea-grey. Ornament: illuminated Celtic manuscript knotwork, spirals, high crosses (no lettering), round towers.
```

- **irl-research**: `A monastic school by a round tower: scholars with books and a small brass astronomical instrument at a table, illuminated pages with green and gold knotwork (illegible script), windows over green hills.`
- **irl-diplomacy**: `Chieftains' envoys meeting on a hill of assembly: small figures in cloaks exchanging a gold torc and a harp, a ring fort and standing stones, rolling emerald hills, evening light.`
- **irl-standings**: `Many differently coloured plain banners over gathered clans on a green plain by a river, a stone tower house and ring forts, misty mountains and a sea inlet in the distance.`
- **irl-chronicle**: `A scribe's desk in a stone cell: an open book with emerald and gold Celtic knotwork borders and illegible script, quills, a horn inkwell, a candle, a harp in the corner.`
- **irl-help**: `A carved oak map table: a hand-painted map of the island with small game pieces carved from bone and two dice, a gold brooch, green woven cloth, firelight.`

## Pakistan (`pak`)

**Style note**

```
Country: the lands of the Indus across history (Harappan, Gandharan, Kushan, Mughal and the mountain kingdoms). Palette: deep Mughal green, white marble and inlaid gold, with saffron, turquoise and warm terracotta. Ornament: pietra dura flower inlay, carved jali screens, Gandharan stone carving.
```

- **pak-research**: `A Mughal scholars' library: tables with brass astrolabes and celestial globes, illuminated books with illegible script, carved marble jali windows, green and gold flower inlay, lamplight.`
- **pak-diplomacy**: `Envoys in a marble audience hall: small groups in rich robes exchanging gifts of silk, a jewelled dagger and a falcon, green and gold canopies, carved arches, a garden fountain beyond.`
- **pak-standings**: `A great gathering on the plain of the Indus: many differently coloured plain banners over tents and elephants, a marble fort on a hill, the snow peaks of the north on the horizon at sunset.`
- **pak-chronicle**: `A chronicler's low desk on a carpet: an open illuminated book with gold and flower borders and illegible script, a reed pen, an inkwell, a rose, a carved jali window with evening light.`
- **pak-help**: `A carved wooden map table: a painted map of the Indus lands with small ivory game pieces and two dice, a brass lamp, green and gold inlaid marble wall behind.`
