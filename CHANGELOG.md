# Changelog

## Number tiles stay whole at every zoom (27 December 2026)

### Fixed
- On the 3D board, the army counts, dice numbers and capital arms were cut off by the ground and mountains as you zoomed out. They now sit on top of the board at every zoom.
- `dist/Vassalia.html` has not been rebuilt, so the offline file still has the old behaviour.

## Your council explains itself, and has opinions (25 December 2026)

### Added
- **"Why?"** under the best move in the strategy panel (`js/council-mind.js`): the counsellor in charge explains it in a line of their own and then gives the sums. The treasurer speaks for land and markets, the marshal for armies, the chancellor for research and pacts. A counsellor who would rather do something else says so before you choose.
- **Opinions**, from -10 to 10. Following advice pleases whoever gave it, and going another way costs their good opinion. Each counsellor also dislikes one kind of move. An opinion rises and falls by at most 1 each a turn. It shows on the portraits and in the House page, and changes how they speak to you. Opening "Why?" never counts.
- Opinions are saved with the game. They change no rule. Easy, Watch and online games do not have them.


## A sculpted, painted world (25 December 2026)

### Added
- **`js/look3d.js`**: the light, lens and nature of the 3D board. A sky lights every model; soft contact shade, a gentle glow, a filmic grade and a touch of miniature blur up close give the map depth. It also holds sculpted trees (eight kinds), rocky, snowy and dry mountains, and drifting clouds round the edge of the sea.
- **19 of Will's liked Meshy models** (all CC0 community models), placed where they fit: citadels, keeps, a gatehouse, a market hall, a chapel, windmills, a red barn, tractors, a spice stall, a jade dragon and seven kinds of house.
- **Capitals are real strongholds** with a ring of the country's own houses, and houses in the countryside are models instead of boxes.
- `tools/meshy-bake-textured.py` turns a Meshy file of 60 to 170 MB into a painted model of about 40 to 130 KB.

### Changed
- All 56 country landmarks are repainted in full colour from their original textures.
- Each campaign loads only its own models. A second version of a landmark is used where there is one, so neighbouring towns differ.
- Territory borders glow in the house's colour; the open sea is calmer.
- Low quality leaves out the lens, the clouds and the sky lighting. The painted ground is kept when a board is rebuilt. On Automatic, a laptop that is still slow at the smallest picture size drops the lens by itself.

## Strategy advice through the whole game (25 December 2026)

### Added
- **Strategy panel** (`js/counsel.js`, `css/counsel.css`): the stage of the game and what matters in it, the best move now and why, what comes after it, and what to watch in your rivals. "Show me" picks the place and lights the button to press. It folds to a small tab, starts folded on the flat map, and can be turned off in Settings, Overlays.
- **Historical moments** mark the choice that is worth most.
- **House choice** marks counsellors that tested best for that house, where they made a clear difference.
- **Help** has a new part, "Strategy, stage by stage".
- `tests/counsel-tests.js` plays whole games in a browser using only what the panel says.

### Changed
- **The advice is stronger** (`js/coach.js`), so Hint and "how to win" are too. It now moves armies to weak borders, accepts pacts worth having, spends spare goods on border armies, and guards the borders in the last round.
- `js/winning-councils.js` was tested again with the new advice.
- Easy games keep their own Hint, and online games do not show the panel. No rule of the game changed.

## Spectacular map: living sea, wind and the houses' arms (25 December 2026)

### Added
- **`js/boardfx.js`**: the weather and pageantry of the 3D board. Looks only; no rule reads it.
- **Each capital flies its house's painted arms** on a gilded medallion ringed in the exact colour of that house's borders and army shields, over a matching seal laid round the walls. The player's own has a crown of gold rays. The arms fade when the pointer is near or a province with moves is selected, and never catch clicks, so they cannot hide a neighbour. Opened straight from disk, where a browser will not let a page copy a picture into a texture, the drawn arms stand in.
- **Every region held flies a swallow-tailed house flag** with the house's emblem (one draw call for all of them), and army shields hang on ribbons in the house colours.
- **Gusts of wind** cross the part of the map in view every 7 to 15 seconds: ribbons of air, leaves, petals or sand to suit the country, grass laid over in streaks, trees leaning, flags cracking and the water darkening beneath. Drifting cloud shadows and skeins of birds fill the calm.
- **Waves on every shore**: crests rise on the shelf, break along part of the coast, trail foam, and wash up and down a strip of sand. The sea has new swell, ripples, shallows and a sun path.
- **Sparks in the house's colours** when a region changes hands.

### Changed
- The shore distance is now a true distance on a half-cell grid, so surf follows the coast in curves instead of diamonds.
- Haze starts further off on tall maps, so the United Kingdom's sea is no longer grey.
- Reduced motion turns off gusts, birds, sparks and swaying; Low quality leaves out the air ribbons and birds. Draw calls are within about 1% of before (Turkey 716, United Kingdom 1,101).

## Easier to follow: Market, rivals' strengths, a timed question and "how to win" (25 December 2026)

### Added
- **Market tab** (`js/market.js`): your stores, one-press trades that pay for your next move, the bank, loans, and swaps with other houses that show whether they would accept. Trading left the House panel and swaps left Diplomacy.
- **Strengths in Standings**: a card per house with land, armies, goods a round and research as bars, a mark for where you stand, and how many armies face you.
- **How to win** (`js/guide.js`, `js/coach.js`): an optional part of the 3D tour for all 64 houses. It seats a council on the setup screen and says why, then shows one move at a time on the board with the reason. "Do it" plays the move.
- `tools/council-sim.js` finds each house's council from test games and writes `js/winning-councils.js`. `tests/clarity-tests.js` checks all of the above in a browser.

### Changed
- **The scholar's question is timed** (20 seconds). In time: 1 Gold, and 1 Influence with research on. Without looking the place up: 1 more of your scarcest good. The place asked about hides its name until you answer.
- **Hint** in the full game now uses the same advice as "how to win". Easy games keep their own Hint.
- "Trade, then settle" buttons and "+1 point" labels now show in the full game too.

## A tenser, faster Easy game (25 December 2026)

### Added
- **A crown for the last three rounds.** As the raid rounds begin, a crown worth 3 or 4 points is raised on the land of the house chasing the leader: yours if you are behind, else your closest rival's. Whoever holds that land at the end keeps the points. The Hint, the province card, the rivals and the result screen all know about it (`EASY_RULES.crownTurn`).
- **The race strip.** When your turn comes round, one line says what the rivals did and where that leaves you, while each house's arms slide to its new score (`js/easy-fx.js`).
- Scenes for the crown and for the last round, a pillar of light over the crown's land, and crossed swords over an attack on you or on the crown. All of them are still cards with reduced motion, and none blocks a click.

### Changed
- **Rival turns take about a third of the time** when you play an Easy game: no dice shake, and quick settling and building. Attacks on your land or on the crown keep a real pause. Watch mode keeps its pace.
- Head starts were tuned again so the player is less often in front by half-time. `node tests/easy-balance.js` now also prints who led at half-time and how often the lead changed in the last three rounds; `NOCROWN=1` leaves the crown out.

## Play with friends on one laptop (25 December 2026)

### Added
- **Play with friends** on the main menu: two to four people on one laptop, in any of the eight countries. Each person has a name, a house and a council; the table picks simple or full rules, 8, 12 or 20 rounds, and how many computer rivals play (none is fine).
- **A hand-over screen** between turns covers the board, names the next player and tells them what happened since they last played: land lost, attacks held, goods from the dice, offers waiting and their place in the standings.
- **A podium** at the end, with everyone's names and what each did best.
- The shared game has its own save slot (`vassalia.friends.v1`). The full campaign's and Easy game's saves are not touched. Code: `js/friends.js`, `css/friends.css`; test: `tests/friends-playtest.js`. No rule changed (`js/engine.js` is untouched).

### Fixed
- Starting another game from the menu while the rivals were moving let the old game's loop keep moving pieces in the new one. It now stops.

## New advisers and historical moments from the history research (13 December 2026)

### Added
- **32 new council members** across all eight campaigns, from the research doc "Vassalia Research - Regions, Houses and Advisers" (Gemini Deep Research), with facts checked and a few corrected (Maria Edgeworth was born in 1768, not 1767). Among them Croesus and Mimar Sinan for Turkey, Enheduanna and Al-Khwarizmi for Iraq, Zheng He for China, Alexander Hamilton and Elinor Ostrom for the United States, Ishida Baigan for Japan, Jonathan Swift for Ireland, Ada Lovelace for the United Kingdom and Pāṇini for Pakistan. They sit in `js/roster.js` (`ROSTER_ADDS`), each in an existing Treasurer or Chancellor seat with its ability, so no new rule comes with them. Seven of them (Piri Reis, Shen Kuo, Arai Hakuseki, Hiraga Gennai, Hamilton, Lovelace, Ganga Ram) hold late seats and join through Enlightenment. Nobody already on a map is added twice.
- **33 new historical moments**, 3 to 6 per campaign (Turkey 9, Iraq 10, China 12, United States 10, Japan 10, Ireland 11, United Kingdom 10, Pakistan 9), each with three answers in the existing effects. All are set before 1900. Fifteen research events were left out: twelve are already in the game, Iraq's salt-damaged fields is close to the Nahrawan card, and the Dust Bowl (1935) and Ganga Ram's lift irrigation (1917) fall after 1900.
- Portrait prompts for the 32 people, and optional picture names for the 33 moments, in `docs/art/IMAGE-PROMPTS.md` (5j, 5k). Until painted, they show the drawn emblem and the campaign's event painting.

### Changed
- Bots choose the new people only while **Historical moments** is on (`engine.js` `free()`); a player can pick any of them at setup either way. With the rule off, councils are dealt exactly as before: `node tests/engine-sim.js js` still gives 7c47a663ab2a27939f4a0b41c844e8f39e4e9389.
- Region facts and noble houses from the research were not used: the game's regions and houses are drawn from the map data and have no slot for them.

## A smaller file and a smoother harbour and board (29 November 2026)

### Changed
- **The single file is 71 MB instead of 82 MB.** The landmark models are gzipped inside it (6.1 MB down to 1.8 MB) and unpacked in the page; portrait cards are embedded at 640×480 (they never show above 150 px tall) and painted coats of arms at 256 px (the largest on screen is 84 px). Music and the wide paintings are unchanged.
- **The title harbour draws 386 times a frame instead of 2,043**, with 71% fewer triangles: all the smoke is drawn as one sorted batch, the gulls and the starling flock as instanced meshes, the ground skips triangles hidden under the sea, and the reflection uses a quarter-detail copy of the ground. It is capped at 60 frames a second, which halves the work on 120 Hz screens.
- **The 3D board no longer draws behind the main menu.** It used to draw a full frame with shadows once a second, which made the harbour stutter.
- **The board's shadow map is drawn again only when something that casts a shadow moves** (a tile lifting or popping, or a province being redressed), not every frame. Turkey's board drops from 1,291 to 712 draw calls a frame, the United Kingdom's from 1,829 to 1,095, the United States' from 936 to 524. Shadows are pixel-for-pixel the same.
- **Dynamic resolution with Auto quality:** if the board or the harbour keeps running much slower than 60 frames a second (laptop integrated graphics on a high-density screen), the pixel ratio steps down a quarter at a time, never below 1. It resets when the board is rebuilt, the window moves to another screen or the quality changes. Choosing Low, Medium or High in Settings turns it off.
- Rules are untouched: `node tests/engine-sim.js js` still gives 7c47a663ab2a27939f4a0b41c844e8f39e4e9389. Before and after screenshots of the title and the United Kingdom board differ in under 0.25% of pixels (the reflection's far hill edges): `screenshots/17-speed-before-after.jpg`.
## Overnight playtest polish (29 November 2026)

16 full games (2 per campaign, 20 rounds) through the real interface at 1366 × 768 ran clean. An eyes-on pass of every intro, tour step, drawer and all 48 historical moments found these, now fixed:

### Fixed
- **Guided tour:** the highlight ring is a bright dashed line with a wider glow, so it shows on gold-edged panels; settle and army prices come from the rules (Marshal discounts show); the council step says to click a portrait; the Chronicle hides while the tour runs; the tour waits for your turn and for an opening historical moment to be answered, instead of opening under its card.
- **Map toolbar:** the hidden Fast bots button no longer shows as an empty square.
- **Diplomacy:** house names no longer run under the pact buttons. **Standings:** the Score column fits.
- **Wording:** "every capital on the map once each one has settled"; "The Ottomans of Bursa" but plain "Wessex" or "Oda" (intro and battle banners); a tie on points says how it was broken.
- **Historical moments:** "The choice is yours"; US and Frost Fair texts read right for any state or county; a wrecked market you don't have says why an army is lost instead.

### Added
- `tests/review-shots.js`: captures every screen above per campaign and flags covered tour targets, clipped cards and odd text. `tests/campaign-playtest.js` takes `BOARD=2d` (about 10× faster on a software renderer) and `URL`.

## Soldiers and market folk in each country's dress (29 November 2026)

### Added
- **Soldiers dressed for their country:** spiked helmets in Turkey, headcloths in Iraq, turbans and curved swords in Pakistan, halberds in China, crested helmets and back banners in Japan, tricorns and muskets in the USA, kite shields in England and long axes in Ireland.
- **People at every market:** a stallholder or two and three or four shoppers in local dress, some carrying baskets, sacks or pots.
- Built from a few simple shapes merged into each province's mesh, so draw calls are unchanged and a fully armed late-game board adds only about 4% more triangles.

## A 3D guided tour in every country (29 November 2026)

### Added
- **A short guided tour for new players**, led by an animated 3D philosopher who differs per country: Heraclitus (Turkey), Avicenna (Iraq), Confucius (China), Zhuangzi (Japan), the Buddha (Pakistan), Thomas Hobbes (United Kingdom), George Berkeley (Ireland) and John Locke (United States). Ten steps cover your capital and the territory card, settling, the dice, your goods, armies and battles, the council, the command panels and ending a turn. A gold ring points at each part of the screen. The guide bows, talks, points and cheers.
- The tour opens by itself on the first campaign in each country, after the introduction. "Don't show again" in the tour, or "Guided tour in each new country" in Settings, turns that off. "Take the guided tour" in How to play replays it at any time. Escape or the close button ends it.
- The figures are from Will's AGORA philosopher pack (Meshy-made, rigged and animated). `tools/guide-compress.mjs` keeps only the five clips used, shrinks the texture to 768 px WebP, simplifies and meshopt-compresses the mesh, and the result is gzipped into `assets/guides/<id>.glb.gz` (5 MB each before, 330 to 510 KB after; 3.3 MB for all eight). The single-file build grows from 77.4 MB to 81.9 MB.
- `js/vendor/gltf-meshopt.js` adds three.js r147's GLTFLoader and meshoptimizer's decoder (both MIT), used only by the tour.
- If WebGL or the model is unavailable (for example the multi-file build opened straight from disk), the guide's painted portrait stands in.
- Test: `node tests/guide-tests.js [url]` checks every country (the tour opens once, the model loads with its clips and draws, every step stays on screen, How to play replays it, Escape closes it).
## Historical moments with choices (29 November 2026)

### Added
- **48 historical moments**, six for each campaign and all set before 1900. When a 7 is rolled, there is a 55% chance that the house that rolled meets one of its country's moments instead of the usual disaster, raid, harvest or trade boom. Each moment comes with two or three answers, and every answer has a trade-off: Gold, Materials, Food, armies, markets, research or unrest. Some answers are gambles with the odds shown. There is always an answer you can afford.
- Examples: the Plague of Justinian and the Tulip Era (Turkey), the House of Wisdom (Iraq), the Treasure Fleets (China), the Great Chicago Fire (United States), the Mongol fleets and the Dōjima rice exchange (Japan), the Night of the Big Wind (Ireland), the Great Fire of London and the South Sea Bubble (United Kingdom), and the Grand Trunk Road (Pakistan).
- A painted card asks for your answer, and your turn waits until you choose. Computer rivals face the same moments and answer them according to their own temper and needs. Their choices appear in the chronicle.
- The new **Historical moments** switch on the setup screen is on by default. With it off, or with "Events on a 7" off, games play exactly as before.
- Each moment reuses its campaign's event painting for now. It has its own art slot (`assets/events/<map>-<id>/`), listed in ARTWORK-COVERAGE.md, so it can have its own painting later. Until any event art is installed, the campaign title painting is shown.
- `node tests/crisis-balance.js [games]` compares all-bot games with the moments on and off. 480 games of each, normal bots and 20 rounds: average top score 55.5 off and 54.9 on, spread between first and last 36.7 and 35.5, dominations 17 and 20, revolts 4.5 and 5.3, and about 7 moments per game.

### How it is built
- The moments and their rules are in `js/chronicle.js`. `js/engine.js` gets five small hooks: the new `crises` rule key, the call on a 7, a sweep at the start of each turn, a bot answer when a player is replaced by a bot, and a check on online states.
- `tests/engine-sim.js` runs the classic rule sets with the moments off, and still prints the original fingerprint `7c47a663ab2a27939f4a0b41c844e8f39e4e9389`. It now also plays 32 campaigns with the moments on to check invariants.
## Cunning rivals (29 November 2026)

### Added
- **Smarter computer houses**, on by default as the new "Cunning rivals" rule on the setup screen. Switching it off brings back the original bots exactly (the engine-sim fingerprint is unchanged with it off).
  - **They remember.** A house you attack holds a grudge that fades over a few rounds. While it lasts it won't sign a pact with you (unless you clearly outmatch it on that border) and it is readier to strike back. Breaking a pact earns a grudge too. Pacts that run their full course build trust, which makes the next one easier.
  - **They gang up on a runaway leader.** When one house leads the next by a quarter and at least 5 points, the others make peace with each other, refuse the leader's pacts, and aim their armies at it. The chronicle and a herald say when this starts and ends.
  - **They watch their borders.** Threat counts every hostile stack next to a province, so rivals reinforce where armies are massing and seek a pact on a second front.
  - **Betrayal with a warning.** An ambitious rival may break a pact with a weak or leading partner, at most once a game (twice with Machiavelli), and only after "massing troops on the border" has appeared at least a round earlier. If it is your border, a herald tells you.
  - **Reasons.** Refused offers say why, such as "they have not forgotten what you did at Eskişehir".
  - On **Relaxed**, rivals never gang up on you or betray you.
- `tests/rivals-checks.js` (behaviour checks) and `tests/rivals-sim.js` (balance across all 8 campaigns, classic vs cunning).
## Painted panel banners, ready for art (29 November 2026)
- The Research, Diplomacy, Standings, Chronicle and How to play panels can each show a nation's own painted banner (new campaign slots `research`, `diplomacy`, `standings`, `chronicle` and `help`, 1536×512).
- Until a banner arrives, each panel shows a strip of the campaign's title painting as before. The Chronicle and How to play panels now get that painted header too.
- ChatGPT prompts for all 40 banners are in docs/art/UI-BANNER-PROMPTS.md.

## Richer, less bright 3D board (29 November 2026)

### Changed
- The 3D board's lighting is turned down a little (exposure 1.05 to 0.9, softer sky light), so fields, roofs and seas read deeper and richer instead of washed out.

## Painted coats of arms (29 November 2026)

### Added
- Will's painted coats of arms (made with ChatGPT image generation) for all 64 houses in the eight campaigns. (jpn0 and jpn1 came with a painted-in checkerboard instead of transparency; it was cut away.) They are saved as `assets/houses/<id>/crest-384.webp` and `crest-192.webp`, using the house "crest" slot.
- Wherever a house shield appears (top bar, House panel, introduction, results, setup cards and the house preview), the painted arms now show. The drawn arms from js/heraldry.js remain the fallback if an image fails to load. The 3D army shields stay drawn.
- The prompts used are in docs/art/HOUSE-ARMS-PROMPTS.md.

## Pakistan council portraits (29 November 2026)

### Added
- **16 portraits by Will** of Pakistan's council, made with ChatGPT: Ahmad Shah Durrani, Al-Hujwiri, Atif Mian, Babur, Bulleh Shah, Guru Nanak, Kautilya, Khushal Khan Khattak, Mahbub ul Haq, Mahmud of Ghazni, Muhammad bin Qasim, Muhammad Iqbal, Porus, Ranjit Singh, Sher Shah Suri and Vasubandhu. Every seat on the Pakistan choice screen now has a painting. All eight campaigns are painted except two seats, Tōgō (Japan) and Fiach McHugh O’Byrne (Ireland).

## United Kingdom council portraits (29 November 2026)

### Added
- **20 portraits by Will** of the United Kingdom's council, made with ChatGPT. The treasurers are Pigou, Bagehot, Marshall and Beveridge. The marshals are Boudica, Edward I, Robert the Bruce, Owain Glyndŵr, Drake, Cromwell, Nelson and Wellington. The chancellors are Hobbes, More, Locke, Bentham, Bacon, William of Ockham, Hume and Russell. Every seat on the UK choice screen now has a painting.

## A great sight in every province (29 November 2026)

### Added
- **Every province in all eight campaigns now has its own landmark** (js/sights.js), built by hand from simple shapes, so no Meshy credits were used. There are about 230 different sights. Each one is built well above town size and grows with the province, and it stands in open country clear of every town ring, so armies, camps and markets keep their room. Shore sights face the sea, and a few stand out on the water. Big rural provinces get a second, working sight as well.
  - Iraq: the Ziggurat of Ur, Babylon's blue Ishtar Gate, the spiral minaret of Samarra, the Arch of Ctesiphon, the Erbil citadel, reed mudhif halls in the marshes, Kirkuk's oil fires, the Nineveh lamassu gate, Hatra, the Haditha water wheels and al-Ukhaidir.
  - United States: a New York skyline with the Statue of Liberty, Texas ranches, oil derricks and the Alamo, the Golden Gate and the redwoods, the Grand Canyon, the Gateway Arch, the Space Needle, Chicago towers, Hoover Dam, a Florida launch pad, Mississippi riverboats, Vermont covered bridges, Kansas grain elevators, Devils Tower and Old Faithful, Crater Lake, Mesa Verde and a Taos pueblo with balloons.
  - Britain: Big Ben, Westminster and Tower Bridge on the Thames, Stonehenge, Edinburgh and Stirling on their crags, Hadrian's Wall, the Forth Bridge, Blackpool Tower, the Liver Building, Welsh castles, Cornish engine houses, the white cliffs, Durdle Door, Highland distilleries, the Kelpies and the Falkirk Wheel.
  - Ireland: the Giant's Causeway, Newgrange, the Rock of Cashel, the Cliffs of Moher, Skellig's beehive huts, round towers, high crosses, dolmens, crannogs and the Ha'penny Bridge.
  - China: the Temple of Heaven, the Great Wall and Jiayuguan, the Potala Palace, the Terracotta Army, the Leshan Buddha, Fujian round houses, the Pearl Tower and the Hong Kong skyline, Guilin's karst river, Zhangjiajie's pillars, the Yellow Crane Tower and the Three Pagodas of Dali.
  - Japan: Mount Fuji, the floating torii, Himeji and a castle in each castle town, Nara's Great Buddha hall, Kyoto's Golden Pavilion and torii tunnel, Shirakawa-go farmhouses, Tokyo Tower and the Kintai Bridge.
  - Turkey: Cappadocia's fairy chimneys and balloons, Pamukkale, the Library of Celsus, the Troy horse, Nemrut's stone heads, Göbekli Tepe, Galata Tower, Sumela, the Rize tea slopes, Aspendos and the Maiden's Castle.
  - Pakistan: Mohenjo-daro, Lahore Fort, the Taxila stupa, the Khyber gate, Baltit Fort, K2, Multan's blue-tiled tomb, Derawar Fort, the Makli tombs, Hyderabad's windcatchers and the Faisal Mosque.
- Nothing tied to a modern public figure is shown, and disputed areas get only neutral scenery.

## Ireland council portraits (29 November 2026)

### Added
- **19 portraits by Will** of Ireland's council, made with ChatGPT: Brian Boru, C. S. Lewis, Edmund Burke, Francis Hutcheson, Francis Ysidro Edgeworth, George Berkeley, George Boole, Grace O’Malley, Hugh O’Neill, Iris Murdoch, John Scotus Eriugena, Ludwig Wittgenstein, Owen Roe O’Neill, Patrick Sarsfield, Red Hugh O’Donnell, Richard Cantillon, Strongbow, T. K. Whitaker and William Petty.
- The Michael Collins painting in the batch was not used, because he was swapped for Fiach McHugh O’Byrne. O’Byrne keeps his emblem until his portrait arrives.

## Japan council portraits (29 November 2026)

### Added
- **17 portraits by Will** of Japan's council, made with ChatGPT: Dōgen, Fukuzawa Yukichi, Joseph Schumpeter, Kaname Akamatsu, Katō Kiyomasa, Kūkai, Kusunoki Masashige, Minamoto no Yoshitsune, Miyamoto Musashi, Murakami Takeyoshi, Ninomiya Sontoku, Oda Nobunaga, Prince Shōtoku, Shibusawa Eiichi, Takahashi Korekiyo, Takeda Shingen and Toyotomi Hideyoshi.
- Tōgō Heihachirō's painting was held back because it shows the Rising Sun naval flag, which is offensive to many in Korea and China. He keeps his emblem until a version without it arrives.

## A full day on the title screen in three minutes (29 November 2026)

### Changed
- **The main menu's harbour now runs through a whole day in about three minutes**, instead of drifting slowly between golden hour and dusk:
  - golden hour as the menu opens (about 25 seconds);
  - a red dusk, when the windows, lamps, lanterns and lighthouse beam come on;
  - a starry, moonlit night, with a moon in the sky, moonlight on the water and the city lit up;
  - a red dawn;
  - a bright blue midday, with the sun swinging higher across the sky;
  - a warm afternoon that turns back into golden hour.
- **Changing weather:** the cloud cover now thickens and thins as the day goes on, so no two passes look quite the same.
- Reduced-motion and screenshot modes still hold the golden-hour view.

## Regal coats of arms and a national look for each campaign (29 November 2026)

### Added
- **A coat of arms for every house** (js/heraldry.js), used wherever a house's shield appears: the top bar, the House panel, the introduction, the results screen, the setup cards and the house preview. Each country frames its arms in its own tradition:
  - Turkey: an Ottoman kalkan shield under a tulip finial, with an İznik turquoise border, saz-leaf scrolls and tassels.
  - Iraq: a round shield ringed with Ishtar Gate rosettes, under a winged sun disc, between date palms.
  - China: a cinnabar plaque with cloud corners and a key-fret border, under the flaming pearl, with a knotted tassel.
  - Japan: a lacquered mon roundel in a ring of waves, under golden helmet horns, with cords and blossom.
  - America: a shield with a starred chief, under an eagle and a glory of thirteen stars, in laurel and olive.
  - Britain: a heater shield with an ermine border, under a jewelled crown, in leafy mantling.
  - Ireland: a shield bordered in Celtic interlace, under a golden torc and triskele, in shamrock sprays.
  - Pakistan: a cusped Mughal arch inlaid with flowers, under a domed kiosk, between cypresses.
- Each shield has a beaded, bevelled gold rim set with jewels, a damask-textured field in the house's colour, a second tincture and a heraldic division chosen for that house (chief, pale, bend, chevron, quarterly, saltire, wavy base and so on), scattered small charges, and the house's emblem embossed in gold. The larger versions add a ribbon with the house's name. Small shields drop the fine detail and thicken the emblem so it stays readable.
- **The 3D army shields** on the board are gilded and crowned, with beading, a lattice field and a gold-edged number, in the country's own shield shape.

### Changed
- **Each campaign's interface takes its nation's colours** in place of the shared jade: cinnabar red and imperial gold for China, Ottoman crimson with turquoise for Turkey, lapis and gold for Iraq, black lacquer with vermilion for Japan, navy, gold and red for America, royal purple and ermine for Britain, emerald and gold for Ireland, and Mughal green with ivory for Pakistan. The main menu keeps the neutral jade.
- Panels have double gilt frames with jewelled corners, the top bar has a gold-edged lacquer finish, and buttons, resource pills, portraits and painted headers are edged in the nation's gold. The national ornament band and pattern are stronger.
- Capital labels on the board carry a small gold-rimmed shield.

## United States council portraits (29 November 2026)

### Added
- **24 portraits by Will** of the United States council, made with ChatGPT: the 8 treasurers (Samuelson, Bernanke, Krugman, Veblen, Kuznets, Galbraith, Stiglitz, Nash), the 8 marshals (Washington, Marion, Grant, Sherman, Theodore Roosevelt, Patton, Eisenhower, McAuliffe) and the 8 chancellors (Jefferson, Franklin, Thoreau, William James, Du Bois, Emerson, Martin Luther King Jr., Rawls). Every seat on the United States choice screen now has a painting.

## Carved stonework on the title harbour's towers (29 November 2026)

### Changed
- **The big towers on the main menu are no longer plain.** The bell tower, the cathedral tower, the slim onion-capped towers, the domed tower and the fortress keep now have:
  - a stepped plinth, string courses at every stage, a two-step cornice, and long and short quoin stones up every corner;
  - fine mortar joints with staggered upright joints, so the masonry reads as blocks;
  - pilaster strips with a recessed panel between them, a slit window at each stage, and arched belfry openings with an iron rail;
  - weathering streaks and a damp band near the ground, and ivy trailing up some faces.
  - The bell tower and cathedral tower also have clock faces on all four sides. The cathedral tower, the domed tower and the keep have battlements, and the bell tower and keep fly flags.
- **The cathedral** has buttresses with pinnacles, tall lancet windows and a rose window.
- **The gold-domed hall** has a two-storey arcade, a ring of arched windows round its drum, white moulding bands, and four corner turrets with small gold onion domes.
- **The pagoda** has windows and red railings on every tier, with gold bells at the eaves.
- **The fortress** has battlements and arrow slits on every round tower, parapets on the curtain walls, and a battered base.

## Clear markers and a living Silk Road desert (29 November 2026)

### Fixed
- **Mountains no longer hide the markers.** Peaks, ranges, hills, mesas and karst towers keep clear of every town's token, flag, shield and army ring, their own province's and their neighbours'. On the side nearer the camera they keep farther off, and the taller they are, the farther (`clearOfTown` in js/world3d.js). This fixes Qinghai's hidden "1" shield and similar cases on every board.

### Changed
- **Xinjiang and the other deserts are full of life:** red earth and ochre bands, stronger dune ripples, dune ridges instead of pale lumps, more Tian Shan foothills, pink tamarisk, saxaul and tumbleweed, gazelles, Bactrian camel caravans with packs and a rider, a Silk Road caravanserai, and poplar oases with green fields (two in the big deserts).
- The land keeps a little more of its colour (`LAND_TONE` saturation 0.84, brightness 0.9).

No rules changed: the engine fingerprint is still 7c47a663ab2a27939f4a0b41c844e8f39e4e9389.

## A more detailed harbour on the main menu (29 November 2026)

### Changed
- **Buildings:** every house in the port city now has rows of windows on the faces you see from the harbour, many with white stone frames and painted shutters, plus a front door, flower boxes, iron-railed balconies (some spilling with plants), climbing vines and bougainvillea, chimneys on the pitched roofs and pot gardens on the flat ones. The warehouses have four windows a floor and coloured awnings over their loading doors. Windows, shutters and doors are tinted by the hour, so they stay readable on walls in shade, and a share of them light up at dusk.
- **Greenery:** trees now fill the city's gardens and squares and line some streets: round-crowned trees, cypresses, palms and flowering trees. Flower beds sit at the feet of the palms, and bunting is strung between the quay lamps.
- **Ships:** the hand-built ships now carry standing rigging (stays and shrouds), rails, deck cargo and crew. Tall ships and brigs show rows of gunports, and steamers have portholes, bridge windows and lifeboats.
- The fine detail uses its own random stream, so the layout of the city and fleet is unchanged.

### Performance
- About 255 draw calls per pass, as before. On Medium quality there are about 500,000 triangles, up from 340,000.

## Army camps, country markets and livelier land (29 November 2026)

### Added
- **Army camps that go up as you raise armies:** one tent per army (up to six) behind the garrison, with a campfire and a spear rack. Each country has its own tents: Ottoman pavilions, Mesopotamian reed-and-cloth shelters, Mughal shamiana canopies, East Asian tents (with nobori banners in Japan), American wall tents, and British and Irish bell tents with pennants.
- **Markets in each country's style:** a domed bazaar in Turkey and Iraq, tiled stalls with red lanterns in China and Japan, a market cross with canvas stalls in Britain and Ireland, a general store and covered wagon in America, and bright canopies in Pakistan.
- **Livelier barren land:** low ranges in dry interiors, salt lakes in the big basins, dry riverbeds, ochre and gravel plains, boulder fields and outcrops, flocks of sheep and goats with a shepherd, and green irrigated plots round the oases.
- **Richer colour:** golden grass and green swales across open country, wildflower speckles in the meadows, and autumn and fresh-green broadleaves among the trees.
- **More farming and building:** rice paddies around East Asian towns, pastures in grassland, moor and plateau, up to 7 hamlets per province (was 5), and villages on hilltops.

The ring round each town stays clear for its flag, garrison, camp and market. No rules changed: the engine fingerprint is still 7c47a663ab2a27939f4a0b41c844e8f39e4e9389.

## Portraits for the two new council members (29 November 2026)

### Added
- **Hammurabi** (Iraq treasurer) and **Mithridates VI** (Turkey marshal), painted by Will with ChatGPT. Every seat on the Turkey and Iraq choice screens now has a portrait.

## China council portraits (29 November 2026)

### Added
- **17 portraits by Will** of China's council, made with ChatGPT: Bai Qi, Ching Shih, Genghis Khan, Guan Zhong, Han Feizi, Han Xin, Laozi, Ma Yinchu, Mencius, Mozi, Qi Jiguang, Sang Hongyang, Shang Yang, Wang Anshi, Xiang Yu, Xunzi and Zhuge Liang. With the shared advisers, every seat on the China choice screen now has a painting.
- **The Brethren of Purity**, redone by Will as a group of four scholars around a lamp and an armillary sphere, so every Iraq seat has a painting too.

### Changed
- **Three council members swapped out**, at Will's request, so the hobby game steers clear of 20th-century political and militant figures whose memory is still contested. Each replacement keeps the same seat and ability, so the game plays exactly the same (the rules fingerprint is unchanged):
  - Turkey marshal: Mustafa Kemal Atatürk → **Mithridates VI** of Pontus (Momentum).
  - Iraq treasurer: Muhammad Baqir al-Sadr → **Hammurabi** of Babylon (the invisible-hand ability, renamed The law of prices).
  - Ireland marshal: Michael Collins → **Fiach McHugh O’Byrne**, victor of Glenmalure (Momentum).
- The swaps live in `js/roster.js`, which patches the names and bios right after `js/maps.js` loads, so the original rules data stays untouched. The census, artwork scanner, artwork test and rules harness all load it.
- The portrait preamble in `docs/art/IMAGE-PROMPTS.md` names the game Vassalia and insists on an oil painting, never a photograph.

## Iraq council portraits (29 November 2026)

### Added
- **15 portraits by Will** of Iraq's council, made with ChatGPT: Abu Ubayd, Abu Yusuf, Al-Farabi, Al-Ghazali, Al-Kindi, Gilgamesh, Hulagu Khan, Khalid ibn al-Walid, Muhammad Baqir al-Sadr, Nebuchadnezzar II, Machiavelli, Plato, Saladin, Sargon of Akkad and Tiglath-Pileser III. With the shared advisers, every Iraq seat on the choice screen now has a painting except the Brethren of Purity, whose image came back as a modern photo and was left out.

## The first council portraits (29 November 2026)

### Added
- **25 portraits by Will**, made with ChatGPT. Batch 1 is the 11 advisers who sit on more than one country's council: Amartya Sen, Aristotle, Confucius, David Ricardo, Ibn Khaldun, John Maynard Keynes, Karl Marx, Rumi, Sun Tzu, the Buddha and Thomas Malthus. Batch 2 is 14 of Turkey's council (all but Atatürk). Each gives a 1200×900 card and a 512×512 avatar.
- Each portrait appears in every campaign that person serves, on the choice screen, the introduction and the council.

### Changed
- The single-file build now carries lighter copies of the paintings (wide paintings at 1440 px, portrait cards at 800×600, avatars at 256), so it stays under GitHub's 100 MB file limit when all 184 portraits are in. With 25 portraits in it is 59.3 MB, against 82.5 MB before. The multi-file build keeps the full sizes.
- `tests/artwork-pipeline.js` no longer assumes particular people are still without art.

## The game is now called Vassalia (29 November 2026)

### Changed
- **The whole game is renamed Vassalia**, after vassals fighting each other for control. The browser tab reads "Vassalia · <campaign>", and the header, the no-JavaScript notice, the README and the guides use the new name.
- **The single-file build is now `dist/Vassalia.html`** (`python3 tools/build-standalone.py` writes it there). The old `dist/Anatolia-81-Soundtrack-Edition.html` is now a small page that points to the new file, so old links still lead somewhere.
- The Turkey campaign keeps its title, *Anatolia 81*, because that is the campaign's name in the original rules (`js/maps.js`, never edited).
- Saves and settings keep their `anatolia81.*` storage keys, so games saved before the rename still load.
- History below, the development briefs and the project-file folder names keep the old name, because they record what happened at the time.

## A living harbour on the main menu, and the name Vassalia (29 November 2026)

### Changed
- **The main menu is now a great port of no one country** (`js/title3d.js`), built on the lake valley from before: the same painted sky, day-to-dusk light, reflections and drifting camera.
  - **The city** climbs the hill behind a long stone quay, with hundreds of houses in mixed styles: tiled hips, gables and flat terraces, copper and gold domes, onion-capped towers, a cathedral spire, a five-tier pagoda, a bell tower, a fortress on the crest and three windmills turning on the skyline. A smaller town sits across the bay under blue ranges.
  - **The waterfront** has warehouses, five cranes that swing and hoist their loads, two stone moles, two timber jetties, market stalls with striped awnings, stacks of crates and barrels, palms, bollards, quay lamps, a harbour hall and a foundry chimney.
  - **Boats:** nine ships (tall ships, steamers, a brig, a junk, a schooner and a dhow) sail a shipping lane in from the horizon, past the lighthouse, up the harbour and out again, each leaving a wake. Ten small sailing and rowing boats loop around the harbour, fifteen ships are tied up along the quay and moles, two fishing boats bob near the camera, and far sails drift along the horizon.
  - **Life:** about 300 people walk the quay, the moles and the jetties. 37 gulls glide and flap over the harbour, and a starling flock wheels over the upper town. An airship circles overhead and a hot-air balloon drifts over the hills. Smoke rises from chimneys, the foundry and the steamers' funnels.
  - **At dusk** the windows, quay lamps, ship lanterns, the airship's lights, red and green harbour lights and buoys come on, and the lighthouse beam starts turning.
  - The open sea fills the left of the screen, so the menu stays over calm water and sky.
- **The title screen now reads "Vassalia"**, the game's new name. The rest of the game will be renamed separately.

### Added
- **4 Meshy models for the port**, 120 credits: a three-masted tall ship, a coastal steamer, a lighthouse and a harbour hall with a dome and clock tower. Their prompts are in `tools/meshy-landmarks.json` under `port-*`. They are baked into `assets/models/port-*.glb` and embedded in `js/port-models.js` (`python3 tools/build-port-models.py`), so they also load when the game is opened straight from disk. If they can't be read, hand-built stand-ins take their place.

### Performance
- Each hand-built ship is merged into one mesh, so the port takes about 250 draw calls per pass. On Medium quality it has about 340,000 triangles. Low quality still shows the engraved chart.
- The single-file build is 83.1 MB, up 0.6 MB.

## Each country's own land, buildings and panel skyline (29 November 2026)

### Changed
- **Quieter land colours.** The painted ground on the 3D board keeps about three quarters of its colour and is a little darker (`LAND_TONE` in js/themes.js), and trees and hills are toned to match, so pieces, flags and borders read first.
- **Land by province, not just by region.** `PROV_LAND` in js/themes.js gives single provinces their own landscape: Iraq's western desert, river plain with date groves and southern reed marshes with open water; America's red-rock mesas, sagebrush, prairie, bayou, Pacific rainforest, tundra and tropical Hawaii; China's loess hills, Mongolian grassland, Gobi and Taklamakan sand, Tibetan plateau and the limestone towers of Guangxi and Guizhou; Pakistan's canal-fed Indus plains, Thar and Cholistan deserts and Balochistan plateau; the Burren, the Midlands bogs and the Connemara moors in Ireland; and smaller fixes in Turkey, Japan and Britain. 15 new landscape types; dunes, marsh pools and peat are painted into the ground.
- **Houses that belong to their country.** China's houses are grey brick and whitewash under hipped tile roofs with raised ridge ends and red doors; Japan's are white plaster over dark timber with deep eaves; Pakistan's are Mughal brick with white domed kiosks on their towers. Britain, Ireland, America, Turkey and Iraq mix several wall and roof colours.
- **Landmarks and fallbacks.** China's key provinces show a palace hall (red walls, yellow roofs) instead of a pagoda, and Pakistan's a three-domed Mughal mosque instead of an Ottoman one. China's fallback castle is a city gate tower, not a Japanese keep.
- **Ruins and camps by country.** Greek colonnades now appear in Turkey only; Iraq has mud-brick tells, Pakistan a Gandhara stupa, China a beacon tower, Japan a castle base with stone lanterns, the American Southwest pueblos. Yurts are China's alone; Turkey, Iraq, Pakistan and Tibet have black goat-hair tents. America has no palm oases; Texas and Nevada get cattle ranches with windpumps.

### Added
- Water buffalo in the marshes and Chinese paddies, bison on the prairie, camel strings in the deserts, yaks on the Tibetan plateau, rice terraces on East Asian hills, cherry blossom among Japan's trees, and junks and dhows at sea.
- **A skyline for each empire** (`SKY` in js/motifs.js), drawn faintly along the foot of the side drawer, the inspector and the chronicle: Istanbul's domes, a ziggurat and palms, a pagoda and the Great Wall, Fuji and a torii, a round tower and high cross, a spire and a stone circle, a Mughal mosque under the Karakoram, and a capitol among mesas.

The 56 Meshy models were checked and all suit their countries. No rules changed: the engine fingerprint is still 7c47a663ab2a27939f4a0b41c844e8f39e4e9389.

## Victory and defeat paintings for every campaign (29 November 2026)

### Added
- **16 new paintings by Will**, made with ChatGPT: a victory and a defeat painting for each of the 8 campaigns. The end screen shows the victory painting when your house wins and the defeat painting when it falls, in full colour.
- `meta.json` can now hold a `perSlot` block, so each painting in a folder has its own description, crop point and credit (see ARTWORK-SPEC.md).

## Sculpted towns, villages, farms and mines (29 November 2026)

### Added
- **32 more Meshy models**, 4 for each campaign, so the countryside is sculpted as well as the landmarks:
  - **Turkey:** a white-and-terracotta Ottoman town with a dome and minaret, a stone village with a fountain, a farmstead with haystacks, and a copper mine.
  - **Iraq:** an old Baghdad block with shanasheel balconies, a river village with a reed mudhif and a palm, a farm with a water wheel, and an oil field (Iraq's mines are oil).
  - **Pakistan:** a red-brick Lahore block with a marble dome, a Punjabi village with a well, a farm with a Persian wheel, and a pink salt mine.
  - **China:** a Huizhou town of white walls and dark tiles, a grey-brick village, a thatched farm with a threshing floor, and a timber coal mine.
  - **Japan:** a row of Edo machiya, a village of steep thatched gassho houses, a minka farmhouse, and a silver mine.
  - **United States:** a frontier main street with a water tower, a clapboard hamlet, a Midwest farm with a windpump, and an Old West gold mine.
  - **Ireland:** a terrace of painted Georgian houses, a village with a thatched cottage and pub, a whitewashed farmyard, and a stone mine engine house.
  - **Britain:** a Tudor market town, a Cotswold village with a phone box, a farm with an oast house, and a coal pithead.
- Where they go: the market or industrial quarter of busy provinces is now a sculpted town, the first two villages of each province and its first farmstead are sculpted, and mines use the pit-head model. Around 85 to 300 sculpted pieces per map, against 40 to 120 before.
- `tools/meshy-generate.py` makes models from the prompts in `tools/meshy-landmarks.json` (30 credits each).

### Unchanged
- On the Low quality setting, villages and farms keep their simple primitive buildings, to stay light on older laptops.
- Missing models still fall back to the primitive buildings, and the rules fingerprint is identical.

## A living landscape on the main menu, painted panels, and victory and defeat paintings (29 November 2026)

### Added
- **A living landscape behind the main menu** (`js/title3d.js`), drawn in real time with the same local Three.js the board uses. It shows a lake valley that belongs to no one country:
  - a painted sky whose clouds drift, with a sun that slowly sinks from golden afternoon to a red dusk and rises again, about every three and a half minutes
  - stars that come out at dusk, and lamps that come on in the hill town
  - far snow ranges fading into haze, forested shores, chimney smoke, a sailing boat, a wheeling flock of birds and banks of mist on the water
  - a lake that mirrors all of it, with ripples and a glittering sun path
  - a camera that drifts slowly and leans with the mouse
  The left side, where the menu sits, stays open water and sky. With graphics set to Low, without WebGL, or if the graphics card drops the context, the engraved chart from before is shown instead. With reduced motion the landscape is a still picture.
- **Painted panel headers.** The Research, Diplomacy and Standings pages open with a strip of the campaign's title painting, and each page shows a different part of it. The province card shows its owner's house painting behind the province name, or the campaign painting for unclaimed land. Standings shows each house's painting beside its name, as Diplomacy already did.
- **Victory and defeat paintings.** `docs/art/IMAGE-PROMPTS.md` section 3a has ChatGPT prompts for a victory and a defeat painting for each of the 8 campaigns (`irq-victory.png`, `irq-defeat.png` and so on). The end screen already shows them once installed. A real defeat painting is now shown in full colour instead of the grey tint used for stand-ins.

### Changed
- The 3D board redraws only once a second while the opaque main menu covers it, so the two scenes don't compete for the graphics card.

### Unchanged
- The rules are untouched: the fingerprint across 48 seeded campaigns is identical.

## Ottoman house and Turkey title paintings (29 November 2026)

### Changed
- The Ottomans (house tur0, capital Bursa) now use Will's own painting of the sultan and court above Bursa, replacing the concept art. All 64 houses now have final paintings. The scene is centred on the sultan's face when cropped.
- Turkey's campaign title is now Will's painting of an Anatolian harbour city at sunset, with no people in it, replacing the concept art. All 8 campaign titles are now final.


## Sculpted 3D landmarks made with Meshy (28 November 2026)

### Added
- **24 sculpted landmark models**, 3 for each campaign, generated with Meshy text-to-3D and painted to match the board:
  - **Turkey:** an Ottoman fortress, a domed mosque with a pencil minaret, and a Seljuk caravanserai.
  - **Iraq:** a mud-brick citadel, a turquoise-domed shrine, and a tapering brick minaret.
  - **Pakistan:** a red sandstone Mughal fort, a white three-domed mosque, and a Mughal tomb pavilion.
  - **China:** a walled city gate, a seven-storey pagoda, and a stretch of the Great Wall.
  - **Japan:** a castle keep, a torii gate and shrine hall, and a five-storey pagoda.
  - **United States:** a frontier stockade fort, a white clapboard church, and a red barn and silo.
  - **Ireland:** a Norman tower house, a monastic round tower, and a thatched cottage.
  - **Britain:** a curtain-walled castle, a parish church, and a stone circle.
- The castles and shrines now use these models. Each country's signature piece is new, and so is a second shrine in large provinces. That makes about 40 to 120 sculpted pieces per map.
- `js/models3d.js` is a small GLB reader. `world3d.js` draws every copy of a model in a single instanced draw call, so the copies lift with their province, hide in the political view and pick the province under them.
- `tools/meshy-bake.py` turns a textured Meshy model into a tiny vertex-coloured GLB of about 100 KB, with 16-bit positions and one colour per facet. That gives the flat-shaded look of the rest of the map. The prompts are in `tools/meshy-landmarks.json`.
- `tests/landmarks-shots.js` renders a whole-board view and a close-up of every campaign.

### Unchanged
- If a model is missing or can't load, the old primitive building is drawn instead. For example, the multi-file build opened straight from disk can't fetch the models. The single-file build has every model embedded.
- The rules are untouched: the fingerprint across 48 seeded campaigns is identical.

## Mountains fixed, and more life in the land (28 November 2026)

### Fixed
- **3D mountains:** most mountain faces were wound inside out, so the graphics card skipped them. Only dark slivers showed, over grey patches on the ground. Every face now points outwards. The mountains are also built in three rings (a broad foot, a craggy shoulder and the summit), and only the tall peaks get snow.

### Added
- **More scenery on every province** (`moreLife()` in `js/world3d.js`), in each country's style:
  - **Shrines:** a domed tomb with a minaret in Turkey, Iraq and Pakistan; a brick pagoda in China; a torii gate and hall in Japan; a white steepled church in the United States; and a stone chapel or Irish round tower in Ireland and Britain.
  - **Ruins:** colonnades in the dry south, and stone circles in Britain and Ireland.
  - **Life along the land:** watchtowers, ox carts out on the roads, wells, yurt camps on the steppe and plateau, palm oases in the desert, dry-stone field walls in Britain and Ireland, and grain silos on American farms.
- All countryside buildings are about 15% larger, so they read better from the default view.

## A lived-in countryside, national ornament and a landscape title (28 November 2026)

### Added
- **3D countryside** (`countryside()` in `js/world3d.js`): every province now has scenery chosen from its real product and terrain, in the campaign's own building style.
  - **Castles:** on high ground and in big provinces. They are stone curtain walls with towers and a keep, a castle keep on a stone base in Japan and China, and a timber stockade in the United States.
  - **Settlements:** villages line the roads and hamlets are scattered across the land. Busy towns get a market or workshop quarter with a chimney. Unclaimed provinces now show a village behind their number, or a small walled town for the important ones.
  - **Mines and quarries,** by product: pit heads with winding towers, engine houses and spoil heaps; oil derricks and tanks; salt pans; stone quarries with cut blocks and a crane; and a dam for hydropower.
  - **Farms:** farmsteads with barns, haystacks or rice racks, and windmills where the country builds them (a windpump in America).
  - **Pastures:** fenced paddocks with sheep or cattle, and a shepherd's house.
  - **Woods and coast:** lumber camps with log piles in timber country, and fishing harbours with a jetty, moored boats and net huts on the coast.
- **Roads:** worn tracks are painted on the ground between neighbouring towns, and they stay off mountains and water.
- **National ornament in the interface** (`js/motifs.js`): each campaign has its own gold line work, drawn in code and inspired by its tradition.
  - The pieces are a border band, panel corners, a faint background pattern and an emblem.
  - The designs: Turkey has tulips, saz scrolls and the Seljuk star. Iraq has glazed rosettes and stepped battlements. China has the key fret and auspicious clouds. The United States has Federal stars and a sunburst fan. Japan has seigaiha waves, the hemp leaf and the cherry blossom. Ireland has spirals, knotwork and the triskele. Britain has Gothic arcading, quatrefoils and the double rose. Pakistan has cusped Mughal arches, jali lattice and flowering vines.
  - Where they appear: under the top bar, on section headings, on panel corners and backgrounds, as the drawer's watermark, on the chronicle, above the map controls and beside the title.
- **Title landscape:** an engraved vignette along the foot of the chart.
  - The scene: two mountain ranges with hatching and snow, drifting mist, a low glowing sun, a hill town with cypresses and flickering lamps, and a headland lighthouse whose beam sweeps the sea. Birds fly over and a ship sails past.
  - Each range is on its own layer, so the pointer parallax gives the scene depth. Everything moves by transform and opacity only, and it all stops under reduced motion.

## Living title page and a finer 3D board (28 November 2026)

### Fixed
- **Campaign banner:** the "Choose your campaign" banner cut off the top of Turkey's painting, including the turbaned man's head. Every campaign title painting now has a `focus` point in its `meta.json`, so the banner crops around the main subject (`fitFocus()` in `js/artwork.js`).

### Changed
- **Main menu:** the jade chart now moves, gently. The compass rose's rings turn slowly in opposite directions, the needle sways, the star breathes, a warm light drifts across the chart, swells roll along its foot, sea mist drifts past, a small gold light sails a dotted course and stars glint on the graticule. The layers also lean a little away from the mouse. Every layer moves by CSS transform and opacity only, so the page stays light, and it all stops under reduced motion.
- **3D board, numbers and shields:** every number token and army shield is now the same small size on screen, whatever the size of the province (`TOK_H` in `js/world3d.js`). Bursa's shield no longer hides Yalova. The number discs on unclaimed land are one size too.
- **3D board, land:** the painted ground has a fine tiling detail of grain, tufts and pebbles at two scales, mixed by world position, with subtle dry and lush patches. Its slope tilts the lighting, so the grain catches the sun (`groundDetail()` in `js/world3d.js`). It is softer in the political view.
- **3D board, sea:** the water is now built from six travelling waves plus fine wind ripples, each fading out before it gets finer than a pixel. It has a sharp sun glint, glitter that twinkles on the ripples, sky reflection at low angles, caustics in the shallows, rare whitecaps when you zoom in, and foam that rolls in towards the shore.

## Title, music and map polish (28 November 2026)

### Changed
- **Main menu:** the background no longer shows Turkey's painting. It is now a quiet jade chart with a faint gold graticule and compass rose, and it looks the same for every campaign. The text names all eight countries, not the last one played.
- **Campaign choice:** the house preview is now 3:2 instead of a short strip. Every house scene (all 64) has a `focus` point in its `meta.json`, which marks where the main figure's face is. The crop centres on that point as far as the painting allows, so faces are no longer cut off. The same focus applies wherever a house scene is cropped: the house panel, the campaign introduction and the result screen. This is handled by `fitFocus()` in `js/artwork.js`.
- **3D board:** the coastal shallows used to stop in a straight line at the edge of the map grid. They now carry on past it and fade into deep water and fog.

### Added
- **Erase saved progress:** a button on the main menu, and an Erase button beside Continue on campaign setup. Both ask for confirmation first. Erasing deletes the saved campaign and the remembered country, and ends a campaign in progress, so the next load starts fresh.
- **Music on the first screen:** the menu music now tries to start as soon as the page opens. If the browser blocks sound until you interact, a note on the menu says so, and the first click, tap or key press anywhere starts the music.

## Campaign and house paintings (28 November 2026)

### Added
- Title paintings for Iraq, China, Ireland, Japan, Pakistan, the United Kingdom and the United States (`assets/campaigns/<map>/`). Turkey keeps its concept painting.
- House scenes for all 64 houses (`assets/houses/<id>/`). Turkey's `tur0` keeps its concept painting.
- Will made them with ChatGPT from `docs/art/IMAGE-PROMPTS.md`. Each is cropped to 16:9 and saved as WebP at 1920 and 1024 px wide, with `status: final`.

### Changed
- The title screen's caption names the campaign whose painting is shown, instead of always saying Turkey.
- The single-file build embeds each painting once, at 1920 px, instead of twice (src and srcset). This keeps `dist/` at about 68 MB, under GitHub's 100 MB file limit.

## Laptop QA fixes (28 November 2026)

### Fixed
- The map controls at the bottom of the board no longer slide under the side drawer, the council portraits or the End turn box on 1280–1440 px laptop screens, or at 125–150% browser zoom. The controls keep their usual place when there is room. When there isn't, they first hide the portrait strip, then the Find box, and finally move up a row (`fitDock()` in `js/ui.js`).
- The blur behind panels now also shows in Safari 17 and older (`-webkit-backdrop-filter`).

### Tests
- `tests/laptop-layout.js` checks layout in Chromium at four laptop sizes and three zoom levels, on 12 screens.
- `tests/webkit-layout.js` runs the same checks in WebKit, Safari's engine.

## Soundtrack Edition (28 November 2026)

The development checkpoint is recorded in `DEVELOPMENT-CHECKPOINT.md`, and the previous build is backed up in project files › `Anatolia-81-backups/`. Rules, maps, saves, artwork and every existing feature are unchanged, and the engine fingerprint still matches the original.

### New
- **The soundtrack** (`js/music.js`): seven original pieces.
  - Menu music plays on the main menu, campaign setup and introduction.
  - Three peace pieces rotate, never repeating the one just played.
  - War music plays when your house fights. It is held for two rounds after the last battle and never restarted by further battles.
  - Victory and defeat pieces play once on the result screen.
  - Every change is a 3-second crossfade, with at most two pieces at once.
  - The music starts on the first click or key press, pauses while the tab is hidden, and skips missing files quietly.
- **Loudness matching:** each piece was measured with ffmpeg's EBU R128 filter and given a gain correction to about −17 LUFS.
- **Settings › Motion and sound:**
  - a soundtrack on/off toggle;
  - a music volume slider, separate from the effects volume (default 0.35);
  - the title of the piece now playing.
  The M key mutes or unmutes the music anywhere. These preferences are saved with the existing settings.
- **Campaign soundtracks:** they can be added later as `MUSIC_SETS.<map id>`. Until then every campaign uses the shared soundtrack.
- **Encoding:** `audio/music/` holds the pieces at 128 kbps stereo MP3 (19 MB, down from 27 MB). The supplied files are kept unchanged in `audio/originals/`.
- **Standalone build:** `tools/build-standalone.py` now embeds the soundtrack, each piece once, and writes `dist/Anatolia-81-Soundtrack-Edition.html`. This replaces `Anatolia-81-enhanced-standalone.html`.
- **Tests:** `tests/music-tests.js` adds 15 soundtrack checks, including offline playback from the standalone.

### Changed
- The Settings "Volume" slider is now labelled "Effects volume".

## Phase III, part 1: artwork architecture (28 November 2026)

A backup of the Phase II build is in project files › `Anatolia-81-backups/`. Rules, maps, saves, AI and online play are unchanged: `js/maps.js` and `js/engine.js` are still byte copies of the original, and the engine fingerprint still matches.

### Verified counts (from the game data, `node tools/census.js`)

8 campaigns, 224 council roster entries, 184 unique historical characters (16 sit on councils in more than one campaign), 64 houses, 32 events (4 kinds per campaign), 18 research discoveries, 3 resources. Three characters have painted portraits (Adam Smith, Alexander the Great, Epictetus), and only the Turkey campaign and the Ottoman house have paintings. This matches the brief's figures.

### New
- Stable ids for every subject: characters by name slug (one id per person across campaigns), houses by house id, campaigns by map id, events as `<map>-<kind>`, research by tech id, resources as food, materials and gold.
- `tools/scan-artwork.js`: finds artwork in `assets/<kind>/<id>/`, validates names against the game data, and writes the runtime registry, the master manifest (`assets/manifest.json`) and `ARTWORK-COVERAGE.md`. Each subject is marked final, concept or fallback. `--check` fails on misspelt folders or file names.
- `js/artwork.js`: the resolver. Lookups are by exact id only, so a character without a portrait always gets their own drawn emblem. Optional campaign variants live in `assets/<kind>/<id>/<campaign>/`.
- Drawn fallbacks are marked `data-art="fallback"` with a tooltip saying no painting exists yet. A file that fails to load falls back the same way and is listed in Settings.
- Settings › Artwork: counts of final, concept and drawn art per kind, and a list of what is still drawn.
- Hooks for art that doesn't exist yet: campaign victory and defeat paintings on the result screen, event pictures, research pictures in the discovery announcement, and painted resource icons. Each is used as soon as a file is dropped in.
- `ARTWORK-SPEC.md`, the artist delivery guide.
- `tests/artwork-pipeline.js`: drops test files into a copy of the build and checks the scanner and resolver.

### Changed
- Portraits are no longer limited to the Turkey campaign. Adam Smith's portrait now also appears in Iraq, China, Japan, the UK and Pakistan, and Alexander's in Iraq. The three concept portraits were painted with an Ottoman Istanbul background; their meta.json notes that a neutral final portrait can replace them, with these kept as the Turkey variant.
- Assets moved from `assets/art` and `assets/portraits` into the per-subject layout. `js/assets.js` is replaced by `js/artwork-spec.js`, `js/artwork-registry.js` and `js/artwork.js`.

### Fixed
- `tests/browser-tests.js` in the Phase II delivery would not run: a comment added in the last minimap fix swallowed the rest of that line, a syntax error. The minimap fix itself had been checked on its own. Fixed, and the whole suite re-run (see TEST-REPORT.md).

## Enhanced edition 1.0 (27 November 2026)

Built from `Anatolia 81 (4).html`, which is kept byte for byte in `original/`.

### Unchanged on purpose
- **Rules and content:**
  - rules, turn order, costs, combat, unrest, events, research, diplomacy, trade and scoring;
  - all 8 campaigns, with their real province geometry and adjacency;
  - houses, councils, bot AI, Scholar mode, the configurable rules, online play and the save format.
- **Code:** `js/maps.js` and `js/engine.js` are the original code, copied verbatim. The regression harness gives the same fingerprint for the original and for this build across 48 bot campaigns.
- **The flat atlas:** the original 2D grid board is still there, restyled. Both boards select the same territory.

### New: the living world (3D board)
- **Ground:** each campaign gets painted ground from its own theme.
  - Biomes follow the regions, for example the Marmara's green, the Aegean's olive groves, the Anatolian steppe, the forested Black Sea, the eastern highlands and the arid south-east.
  - Hillshading, woodland, field patterns, orchards, vineyards, rice paddies, tea terraces, flower fields, beaches and quarries are chosen from each territory's real product.
- **Scenery:**
  - Mountain ranges stand only in the provinces the original marks as highland.
  - Hills, mixed woods, orchards, rocks and grazing sheep fill the land.
  - All of it is procedural, merged into a few meshes per territory, and coloured per vertex.
- **Water:**
  - animated water with depth shading and surf on the coasts;
  - sailing ships on the open sea;
  - sea crossings drawn as dotted arcs.
  - Neighbouring countries are drawn as low, muted land that thins into the sea.
- **Ownership:** a house shows its land with a coloured border ribbon, flags, shields and a light tint, and no longer paints over the terrain. The political view (P) switches to full house colours.
- **Visible state:**
  - **Villages and capitals:** villages grow with the garrison. Capitals are walled, with towers and banners.
  - **Key territories:** each carries the campaign's landmark, for example a domed mosque, a ziggurat, a pagoda, a capitol or a spire.
  - **Markets** appear as bazaar stalls.
  - **Armies:**
    - up to five soldiers stand in each territory;
    - a shield badge shows the exact count;
    - fire and smoke mark unsettled land;
    - dice discs sit on empty territory.
- **Feedback:**
  - each territory that pays out on a roll gets a rising "+n" icon and a ring of light;
  - conquest gets a burst and a bounce;
  - legal moves pulse in green (settle), red (attack) and blue (march);
  - the selected territory lifts and glows gold.
- **Labels:** names are placed by priority (selected, hovered, capitals, key territories, then by size), shown in more detail as you zoom, and never overlap.
- **Rendering:**
  - picking uses the actual meshes;
  - the board rebuilds itself after a lost WebGL context, or falls back to the flat atlas.

### New: interface
- **Layout:** the map fills the screen. Over it sit:
  - a top resource bar showing stores and next turn's tribute (computed with the game's own tribute rule), plus Innovation, Influence and score;
  - a command rail with a drawer for House, Research, Diplomacy, Standings, Scholar, Online and Help;
  - a territory inspector;
  - recent events;
  - a portrait strip for your council;
  - a minimap with the view box (click it to move the view);
  - the map controls;
  - a large End turn control with the dice.
- **Disabled actions:** every disabled action shows why, for example "Need 1 Gold", "Wait for your turn" or "No army is ready here".
- **Screens:**
  - a title screen with the Turkey painting;
  - a restyled campaign setup with art for houses and councillors;
  - a campaign introduction with your council;
  - result screens with art and fanfare.
- **Look:** jade, burgundy, gold and parchment colours, Cinzel titles, Alegreya Sans body text, and gold-cornered panels.
- **Accessibility:**
  - keyboard shortcuts;
  - visible focus and ARIA labels;
  - a reduced-motion setting, which follows the system by default;
  - layouts for laptop, desktop and phone (a bottom sheet for the inspector and a bottom tab bar).

### New: art
- **Paintings:** the title splash and the Ottoman court painting are converted to WebP at 1024 and 1920 wide.
- **Portraits:** Adam Smith, Alexander the Great and Epictetus are cut from the council sheet as round avatars and 4:3 cards, with the painted titles and captions left out.
- **Where art appears:** each portrait appears wherever that person sits on a council in the Turkey campaign. Because the paintings have Ottoman scenery behind the sitters, other campaigns keep the drawn emblems and show no Ottoman imagery.
- **Manifest:** every image is listed in `js/assets.js` and `assets/manifest.json` with its source and a drawn fallback. A missing file is replaced by the fallback, never a broken image.
- **Files:** all assets are local (the fonts are bundled). The six concept PNGs are kept untouched in `concepts/`.

### New: sound
- **Cues:** every sound is synthesised with Web Audio, with no sound files. There are cues for:
  - dice, payouts, settling, building, recruiting and marching;
  - battle, conquest, loss and revolt;
  - research, appointments, trade and pacts;
  - turns, victory, defeat and Scholar answers.
- **Settings:**
  - optional wind and surf ambience;
  - mute and volume;
  - nothing plays before your first click or key press.

### New: settings, build and tests
- **Settings:**
  - quality presets (low, medium and high), chosen automatically from the device;
  - the board type and the view;
  - which names show, the minimap and recent events;
  - motion, sound, fast bots and the introduction.
- **Standalone build:** `tools/build-standalone.py` builds a single-file edition in `dist/`.
- **Tests:**
  - `tests/engine-sim.js` is the engine regression harness;
  - `tests/browser-tests.js` is the Playwright suite.

## Ornate interface (December 2026)

- `css/regalia.css`, loaded last, dresses every screen in the campaign's own regalia: cast gold frames on enamel, brocade, jewelled corners, struck-metal buttons, beaded portrait rings and an emblem medallion at the head of each dialog. There is one set for each of the eight countries and a ninth, sea-green one for the main menu.
- Every dialog and the main menu open in a hall: gilded pillars, silk swags and lanterns, with a carved canopy over the frame that differs by country (tulips, a palace roof, a crown, a rising sun, a dome). In the game, crests stand on the panels, bullion fringe hangs from the top bar and headings sit on enamel plaques.
- `js/flourish.js` adds gold dust, lantern light and glints of the jewels. It is decoration only and is off with reduced motion.
- The map view is a different building in each country: Iznik tiles for Turkey, glazed brick for Iraq, red lacquer for China, dark timber and cherry blossom for Japan, Art Deco steel for the United States, Gothic stone and stained glass for the United Kingdom, carved granite and bronze for Ireland, inlaid marble for Pakistan. `css/worlds.css` places the lintel, the carved corners, the parapet, the tabs, the End turn button and a miniature landmark; `tools/ui-worlds.js`, `tools/ui-worlds.py` and `tools/ui-statues.js` make the pictures. Run `ui-worlds.js` before `ui-relief.py`, which uses the same materials for frames and pillars.
- Large titles are set in a display face for each country (OFL fonts). Small labels, map labels and figures stay in Cinzel.
- The pictures in `assets/ui/` are generated: `node tools/ui-ornament.js <maskDir>` draws the ornament as masks (reusing `js/motifs.js`), then `python3 tools/ui-relief.py <maskDir>` lights them as relief. Change a design or a colour there and run both again.
- Campaign setup shows the painted map covers and the painted house scenes with their arms, in place of the small drawn emblems.
- `tools/build-standalone.py` now inlines pictures used by the stylesheets.
