// chronicle.js: historical moments with choices, one deck per campaign (the "Historical moments" rule).
// When a 7 is rolled and both "Events on a 7" and "Historical moments" are on, CRISIS_CHANCE of the time
// the house that rolled meets a moment from its country's past instead of the usual random event, and picks
// one of two or three answers, each with a trade-off. Bots choose at once (crisisBot); a human gets a card
// (ui.js renderCrisis) and the turn waits until they answer. With the rule off nothing here runs and no
// random numbers are drawn, so classic games play exactly as before.
// Everything is set before 1900 and kept away from religious wars, modern conflicts and modern figures.
//
// Each moment: id, n (name), y (year), art (which of the campaign's event paintings to reuse until it has
// its own: dis, ban, har or tra), at (province names it prefers, in order), t (text; {p} is the province),
// good (1 marks a welcome moment even though every answer has a price).
// Each answer: t (label), d (one line), fx (effects). Effects, all on the house that rolled:
//   F, M, G   goods (negative is a cost and must be affordable)
//   a         armies: + raised at the province; - lost, from the province first, never emptying one
//   mk        1: a market built at the province (if it has one already, 2 Gold instead)
//   wreck     1: the province's market is wrecked (if it has none, an army there is lost instead)
//   un, sp    the province is unsettled for `un` turns, and `sp` of your neighbouring provinces with it
//   calm      1: unrest ends in every one of your provinces
//   rp        research points, shared between the two trees (Gold instead when research is off)
//   odds      [chance, fx if it goes well, fx if it goes badly]; ok / bad are the two outcome lines
const CRISIS_CHANCE = 0.55;
const CHRONICLE = {
  tur: [
    { id: 'justinian', n: 'The Plague of Justinian', y: '541', art: 'dis', at: ['İstanbul', 'İzmir', 'Antalya'], t: 'Grain ships from Egypt bring a terrible sickness into {p}. The markets empty, and the physicians cannot keep up.',
      o: [{ t: 'Close the harbour', d: 'Pay to turn the ships away. Trade suffers, but the city is spared.', fx: { G: -2 } },
        { t: 'Keep the markets open', d: 'Trade goes on, but fear and sickness spread to the neighbours.', fx: { G: 1, un: 2, sp: 1 } },
        { t: 'Trust the physicians', d: 'A small cost and a fair chance. If they fail, the city falls into disorder.', fx: { G: -1, odds: [0.55, {}, { un: 2 }] }, ok: 'The fever burns out.', bad: 'The fever spreads through the city.' }] },
    { id: 'apocalypse', n: 'The Little Apocalypse', y: '1509', art: 'dis', at: ['İstanbul', 'Kocaeli', 'Tekirdağ', 'Bursa'], t: 'A great earthquake shakes {p} for days. Walls, domes and a hundred mosques crack, and the townspeople camp in the gardens.',
      o: [{ t: 'Rebuild at once', d: 'Thousands of builders work through the winter.', fx: { M: -2, G: -1 } },
        { t: 'Rebuild grander', d: 'An expensive new quarter, with a covered market at its heart.', fx: { M: -3, G: -1, mk: 1 } },
        { t: 'Let the rubble lie', d: 'Save your stores, but trade in the city collapses.', fx: { wreck: 1, un: 1 } }] },
    { id: 'kosedag', n: 'The Mongols at Köse Dağ', y: '1243', art: 'ban', at: ['Sivas', 'Erzincan', 'Erzurum', 'Tokat'], t: 'A Mongol army rides out of the east and breaks the Sultan’s host near {p}. Its envoys now demand tribute.',
      o: [{ t: 'Meet them in the field', d: 'Keep your treasury, at a heavy cost in soldiers.', fx: { a: -2 } },
        { t: 'Pay the tribute', d: 'Gold and horses go east, and the riders leave you in peace.', fx: { G: -3 } },
        { t: 'Withdraw into the hills', d: 'Your armies survive, but the countryside is left to fend for itself.', fx: { un: 2, sp: 2 } }] },
    { id: 'tulip', n: 'The Tulip Era', y: '1718', art: 'tra', at: ['İstanbul', 'Edirne', 'Bursa'], t: 'Peace brings a season of gardens, fountains and a first printing press to {p}. Tulip bulbs sell for the price of a house.',
      o: [{ t: 'Patronise the printers', d: 'Books, maps and translations for your scholars.', fx: { rp: 4 } },
        { t: 'Tax the flower trade', d: 'A fortune in fees from the bulb sellers.', fx: { G: 3 } },
        { t: 'Build a pleasure palace', d: 'A new waterside quarter draws merchants for years.', fx: { M: -1, mk: 1 } }] },
    { id: 'caravanserai', n: 'The Sultan’s Caravanserais', y: '1229', art: 'tra', at: ['Aksaray', 'Konya', 'Kayseri', 'Sivas'], t: 'The great road through {p} is busy with silk and spice. The merchants ask for a fortified inn every day’s ride.',
      o: [{ t: 'Build a caravanserai', d: 'Stone, a fountain and stables. A market grows around it.', fx: { M: -2, mk: 1, G: 1 } },
        { t: 'Guarantee their goods', d: 'Promise to repay any loss on the road. The merchants pay well for it.', fx: { G: 2 } },
        { t: 'Garrison the road', d: 'Soldiers ride with the caravans, fed by the villages.', fx: { F: -1, a: 1 } }] },
    { id: 'bosphorus', n: 'The Bosphorus Freezes', y: '1621', art: 'dis', at: ['İstanbul', 'Kocaeli', 'Sakarya', 'Ankara'], t: 'A winter so cold that people walk across the Bosphorus. The granaries of {p} are running low before spring.',
      o: [{ t: 'Open the granaries', d: 'Feed everyone from your own stores.', fx: { F: -3 } },
        { t: 'Buy grain from abroad', d: 'Ships from Egypt, paid in gold.', fx: { G: -2 } },
        { t: 'Ration the bread', d: 'Hunger breeds anger in the city and the villages around it.', fx: { un: 2, sp: 1 } }] },
    { id: 'sardis', n: 'The First Coins', y: 'c. 550 BC', good: 1, art: 'tra', at: ['Manisa', 'İzmir', 'Uşak'], t: 'Near Sardis, goldsmiths have learned to part gold from silver. King Croesus wants coins of pure metal stamped with a lion and a bull, and {p} must feed the furnaces.',
      o: [{ t: 'Strike the coins', d: 'Fuel and dies for the mint. Merchants everywhere will trust your gold.', fx: { M: -1, G: 4 } },
        { t: 'Hoard the gold', d: 'Keep the bullion safe in the treasury.', fx: { G: 2 } },
        { t: 'Pay soldiers in coin', d: 'Good coin makes good wages for new recruits.', fx: { G: -1, a: 2 } }] },
    { id: 'royalroad', n: 'The Royal Road', y: 'c. 500 BC', good: 1, art: 'tra', at: ['Uşak', 'Kayseri', 'Malatya', 'Manisa'], t: 'Persian engineers lay a road from Sardis to Susa, with a post station and fresh horses every day’s ride. The road runs through {p}.',
      o: [{ t: 'Build the post stations', d: 'Stone inns and stables, and a market grows around them.', fx: { M: -2, mk: 1 } },
        { t: 'Train the couriers', d: 'News and maps travel faster than ever before.', fx: { G: -1, rp: 4 } },
        { t: 'Tax the travellers', d: 'Every caravan pays at the bridge.', fx: { G: 2 } }] },
    { id: 'hagiasophia', n: 'The Great Dome', y: '537', good: 1, art: 'tra', at: ['İstanbul', 'Kocaeli', 'Bursa'], t: 'In Constantinople, ten thousand workers are raising the Hagia Sophia, its dome resting on a ring of forty windows. The builders ask {p} for marble and money.',
      o: [{ t: 'Send the finest marble', d: 'The architects get everything they ask for, and learn a great deal.', fx: { M: -3, rp: 4 } },
        { t: 'Send what you can spare', d: 'A modest gift, and the quarries keep working.', fx: { M: -1, G: 1 } },
        { t: 'Keep the marble at home', d: 'The court remembers who held back.', fx: { un: 1 } }] },
  ],
  irq: [
    { id: 'wisdom', n: 'The House of Wisdom', y: 'c. 830', art: 'tra', at: ['Baghdad', 'Babil', 'Diyala'], t: 'Scholars gather in {p} to translate the learning of Greece, Persia and India into Arabic, and they ask for a patron.',
      o: [{ t: 'Fund the translators', d: 'Paper, lamps and salaries for a generation of learning.', fx: { G: -1, rp: 5 } },
        { t: 'Sell copies of the books', d: 'The copyists’ market is the richest in the city.', fx: { G: 3 } },
        { t: 'Train surveyors', d: 'Put the astronomers to work measuring fields and canals.', fx: { rp: 2, F: 1 } }] },
    { id: 'mongols', n: 'The Mongols at the Gates', y: '1258', art: 'ban', at: ['Baghdad', 'Diyala', 'Saladin'], t: 'A vast Mongol army has crossed the Zagros and now surrounds {p}. Its general demands surrender.',
      o: [{ t: 'Man the walls', d: 'Fight for the city, at a terrible cost in soldiers.', fx: { a: -2 } },
        { t: 'Pay a ransom', d: 'Empty the treasury to send them on their way.', fx: { G: -3, M: -1 } },
        { t: 'Save the libraries', d: 'Carry the scholars and their books to safety. The city falls into chaos.', fx: { rp: 2, un: 2, sp: 1 } }] },
    { id: 'flood1831', n: 'The Great Flood of 1831', y: '1831', art: 'dis', at: ['Baghdad', 'Saladin', 'Wasit'], t: 'The Tigris rises in a single night and pours through the walls of {p}. Sickness follows the water.',
      o: [{ t: 'Raise the dykes', d: 'Every brick and basket you have goes onto the levees.', fx: { M: -3 } },
        { t: 'Move to high ground', d: 'People are saved, but the markets are swept away.', fx: { wreck: 1 } },
        { t: 'Cut a relief channel', d: 'Turn the flood into the old canals. It might work.', fx: { M: -1, odds: [0.5, { F: 2 }, { wreck: 1 }] }, ok: 'The water drains into the fields and leaves rich silt.', bad: 'The channel fails and the flood takes the bazaar.' }] },
    { id: 'nahrawan', n: 'The Nahrawan Canal Silts Up', y: 'c. 1100', art: 'har', at: ['Diyala', 'Wasit', 'Baghdad'], t: 'The great canal that waters the farms east of the Tigris is choking with silt, and the fields of {p} are drying out.',
      o: [{ t: 'Dredge the canal', d: 'Hard, costly work, but the barley returns.', fx: { M: -2, F: 3 } },
        { t: 'Hire nomads to guard it', d: 'At least the sluices won’t be stolen.', fx: { G: -1, a: 1 } },
        { t: 'Let it silt', d: 'The villages empty and the farmers grumble.', fx: { un: 1, sp: 2 } }] },
    { id: 'locusts', n: 'Locusts on the Plain', y: '1865', art: 'dis', at: ['Babil', 'Qadisiyyah', 'Najaf', 'Karbala'], t: 'A cloud of locusts darkens the sky over {p} and strips the barley to the stalk.',
      o: [{ t: 'Open the granaries', d: 'Feed the villages from your stores.', fx: { F: -3 } },
        { t: 'Buy grain on the river', d: 'Boats from Basra, paid in gold.', fx: { G: -2 } },
        { t: 'Let the villages fend for themselves', d: 'Hunger turns to anger.', fx: { un: 2, sp: 1 } }] },
    { id: 'sindbad', n: 'Ships for the Indies', y: 'c. 900', art: 'tra', at: ['Basra', 'Dhi Qar', 'Maysan'], t: 'Captains in {p} are fitting out ships for India and China, and they want a backer for the voyage.',
      o: [{ t: 'Back the voyage', d: 'If the ships come home, you will be rich.', fx: { G: -2, odds: [0.6, { G: 6 }, {}] }, ok: 'The ships return loaded with spices and porcelain.', bad: 'The ships are lost in the monsoon.' },
        { t: 'Tax the harbour', d: 'A safe and steady income.', fx: { G: 2 } },
        { t: 'Build warehouses', d: 'A market of your own on the waterfront.', fx: { M: -1, mk: 1 } }] },
    { id: 'stele', n: 'The Laws of Hammurabi', y: 'c. 1754 BC', good: 1, art: 'tra', at: ['Babil', 'Baghdad', 'Wasit'], t: 'King Hammurabi has his 282 laws carved on a tall black stone: fixed wages, fair prices and an eye for an eye. The judges of {p} ask for a copy.',
      o: [{ t: 'Set up a copy in every town', d: 'Everyone knows the law, and quarrels end.', fx: { M: -1, calm: 1, G: 1 } },
        { t: 'Train scribes to read them', d: 'A school for judges and clerks.', fx: { G: -1, rp: 4 } },
        { t: 'Enforce fair weights', d: 'Merchants pay gladly for honest scales.', fx: { G: 2 } }] },
    { id: 'ishtar', n: 'The Ishtar Gate', y: 'c. 575 BC', good: 1, art: 'tra', at: ['Babil', 'Baghdad', 'Wasit'], t: 'Nebuchadnezzar orders a new gate for Babylon, faced with blue glazed bricks and rows of bulls and dragons. The kilns of {p} will burn for years.',
      o: [{ t: 'Glaze every brick', d: 'Traders crowd through the finest gate in the world.', fx: { M: -2, mk: 1 } },
        { t: 'Pay the glaze makers well', d: 'Their colours and kilns become a craft of their own.', fx: { G: -1, rp: 4 } },
        { t: 'Tax the procession', d: 'Every caravan pays to pass through.', fx: { G: 2 } }] },
    { id: 'nahrawandig', n: 'The Great Nahrawan Canal', y: 'c. 550', good: 1, art: 'har', at: ['Diyala', 'Wasit', 'Baghdad'], t: 'The Sasanian king Khosrow orders the Nahrawan canal lengthened, to carry Tigris water to the farms east of the river through {p}.',
      o: [{ t: 'Dig the full length', d: 'Years of work, but towns and markets grow along the banks.', fx: { M: -3, F: 2, mk: 1 } },
        { t: 'Pay farmers to dig', d: 'Wages now, barley later.', fx: { G: -2, F: 3 } },
        { t: 'Leave it to the villages', d: 'They dig their own small ditches.', fx: { F: 1 } }] },
    { id: 'roundcity', n: 'The Round City', y: '762', good: 1, art: 'tra', at: ['Baghdad', 'Diyala', 'Babil'], t: 'Caliph al-Mansur draws his new capital, Baghdad, as a perfect circle with four gates facing the corners of the empire. Builders gather in {p}.',
      o: [{ t: 'Raise the great walls', d: 'Three rings of brick and a garrison to man them.', fx: { M: -2, a: 2 } },
        { t: 'Lay out the markets', d: 'Covered streets for every trade.', fx: { M: -1, mk: 1 } },
        { t: 'Invite scholars and merchants', d: 'Clever people come to the new city.', fx: { rp: 2 } }] },
  ],
  chn: [
    { id: 'yellow1855', n: 'The Yellow River Changes Course', y: '1855', art: 'dis', at: ['Henan', 'Shandong', 'Jiangsu', 'Anhui'], t: 'The Yellow River breaks its banks near {p} and carves a new path to the sea, drowning whole counties.',
      o: [{ t: 'Rebuild the dykes', d: 'Tens of thousands of labourers and all your stone.', fx: { M: -3, G: -1 } },
        { t: 'Let the river find its way', d: 'Save your stores. Refugees crowd the neighbouring counties.', fx: { un: 2, sp: 2 } },
        { t: 'Turn it back to the old bed', d: 'A bold scheme that might save everything, or nothing.', fx: { M: -1, odds: [0.5, { F: 2 }, { un: 2, sp: 1 }] }, ok: 'The river returns to its old course.', bad: 'The new dykes fail and the flood spreads.' }] },
    { id: 'treasure', n: 'The Treasure Fleets', y: '1405', art: 'tra', at: ['Jiangsu', 'Fujian', 'Zhejiang', 'Guangdong'], t: 'Great ships are being built in the yards of {p} to sail to India, Arabia and Africa. The admirals want another voyage.',
      o: [{ t: 'Send the fleet', d: 'Costly, but it may bring back treasure and knowledge.', fx: { G: -2, rp: 1, odds: [0.65, { G: 5 }, {}] }, ok: 'The fleet returns with giraffes, gems and rich gifts.', bad: 'Storms scatter the fleet. Only the charts come home.' },
        { t: 'Build granaries instead', d: 'Spend the timber on the farms.', fx: { M: -1, F: 3 } },
        { t: 'Lay up the ships', d: 'Sell the timber and keep the silver.', fx: { G: 2 } }] },
    { id: 'jiajing', n: 'The Jiajing Earthquake', y: '1556', art: 'dis', at: ['Shaanxi', 'Shanxi', 'Henan'], t: 'The deadliest earthquake in history shakes {p} in the night. The cave dwellings of the loess hills collapse.',
      o: [{ t: 'Send relief and builders', d: 'Grain and timber from the capital.', fx: { F: -2, M: -1 } },
        { t: 'Remit the taxes', d: 'Let the survivors rebuild on their own.', fx: { G: -2 } },
        { t: 'Leave it to the local officials', d: 'Little help comes. The province is in turmoil.', fx: { un: 2, sp: 1, wreck: 1 } }] },
    { id: 'wall', n: 'Raiders Beyond the Wall', y: '1550', art: 'ban', at: ['Beijing', 'Hebei', 'Shanxi', 'Inner Mongolia', 'Ningxia', 'Gansu'], t: 'Horsemen from the steppe break through the passes near {p} and ride for the farmland.',
      o: [{ t: 'Repair the Wall', d: 'Brick watchtowers along every pass.', fx: { M: -3 } },
        { t: 'Open horse markets', d: 'Trade silk for horses instead of arrows.', fx: { G: -1, a: 2 } },
        { t: 'Hold the passes', d: 'Your soldiers fight them off, and many fall.', fx: { a: -2 } }] },
    { id: 'canal', n: 'The Grand Canal Silts Up', y: '1825', art: 'har', at: ['Jiangsu', 'Shandong', 'Hebei', 'Tianjin'], t: 'The Grand Canal near {p} has silted up, and the rice barges for the north are stuck.',
      o: [{ t: 'Dredge the canal', d: 'An army of diggers clears it by spring.', fx: { M: -2, G: 3 } },
        { t: 'Ship the grain by sea', d: 'Cheaper, if the junks get through.', fx: { G: -1, odds: [0.6, { G: 4 }, { a: -1 }] }, ok: 'The junks arrive safely in the north.', bad: 'Pirates take the grain fleet and its escort.' },
        { t: 'Let the barges wait', d: 'The markets along the canal go quiet.', fx: { wreck: 1 } }] },
    { id: 'exams', n: 'The Imperial Examinations', y: '1370', art: 'har', good: 1, at: ['Jiangsu', 'Beijing', 'Zhejiang'], t: 'Thousands of candidates crowd into the examination halls of {p}, hoping for a post in the government.',
      o: [{ t: 'Hold the examinations', d: 'Fair and costly, and the best minds join your service.', fx: { G: -1, rp: 5 } },
        { t: 'Sell the degrees', d: 'Easy gold, but the scholars are furious.', fx: { G: 3, un: 1 } },
        { t: 'Add a military examination', d: 'Archery, riding and strategy.', fx: { F: -1, a: 1, rp: 1 } }] },
    { id: 'dujiangyan', n: 'The Dujiangyan Weir', y: '256 BC', good: 1, art: 'har', at: ['Sichuan', 'Chongqing'], t: 'The governor Li Bing plans to split the Min River with a man-made island and a channel cut through the mountain, turning its floods into water for the fields of {p}.',
      o: [{ t: 'Cut through the mountain', d: 'Years of fire and cold water against the rock.', fx: { M: -3, F: 4 } },
        { t: 'Build bamboo baskets of stones', d: 'Cheap and easy to mend every winter.', fx: { M: -1, F: 2 } },
        { t: 'Leave the river wild', d: 'The spring floods come as always.', fx: { un: 1, sp: 1 } }] },
    { id: 'suicanal', n: 'Digging the Grand Canal', y: '605', art: 'har', at: ['Henan', 'Jiangsu', 'Anhui', 'Shandong'], t: 'Emperor Yang of Sui orders a canal to join the Yellow River to the Huai and the Yangtze. Every village in {p} must send diggers.',
      o: [{ t: 'Pay the diggers wages', d: 'Slower and costly, but the villages stay content.', fx: { G: -3, mk: 1 } },
        { t: 'Send grain with the diggers', d: 'Fed workers dig faster.', fx: { F: -2, M: -1, mk: 1 } },
        { t: 'Send everyone at once', d: 'Fast, but the fields go untended and anger spreads.', fx: { mk: 1, un: 2, sp: 1 } }] },
    { id: 'champa', n: 'Champa Rice', y: '1012', good: 1, art: 'har', at: ['Jiangsu', 'Jiangxi', 'Zhejiang', 'Fujian', 'Anhui'], t: 'Emperor Zhenzong has seed of a quick-ripening, drought-hardy rice from Champa brought north from Fujian and handed out in {p}.',
      o: [{ t: 'Give the seed away', d: 'Every farm plants it, and harvests grow.', fx: { G: -2, F: 5 } },
        { t: 'Sell the seed', d: 'The richer farms buy it first.', fx: { G: 1, F: 1 } },
        { t: 'Plant the crown lands', d: 'A test field of your own.', fx: { F: 2 } }] },
    { id: 'jiaozi', n: 'The First Paper Money', y: '1023', good: 1, art: 'tra', at: ['Sichuan', 'Chongqing'], t: 'Merchants in {p} are tired of carrying heavy iron coins and trade paper notes instead. The court is asked to issue the notes itself.',
      o: [{ t: 'Issue notes backed by coin', d: 'Keep a reserve of iron cash behind every note.', fx: { G: -1, odds: [0.7, { G: 5 }, { un: 1 }] }, ok: 'The notes are trusted, and trade booms.', bad: 'Too many notes are printed, and prices rise.' },
        { t: 'Leave it to the merchants', d: 'Their guild keeps the notes honest, and pays you for the privilege.', fx: { G: 2 } },
        { t: 'Keep to iron coins', d: 'Heavy, but every smith has work.', fx: { M: 1 } }] },
    { id: 'flood1344', n: 'The Yellow River Bursts Its Dykes', y: '1344', art: 'dis', at: ['Henan', 'Shandong', 'Jiangsu', 'Anhui'], t: 'After weeks of rain the Yellow River breaks through its dykes and floods {p}. The salt works and the canal are under water.',
      o: [{ t: 'Raise new dykes', d: 'Every labourer and basket you have.', fx: { M: -3 } },
        { t: 'Send grain to the villages', d: 'Feed the flooded farms until the water falls.', fx: { F: -2, G: -1 } },
        { t: 'Wait for the water to fall', d: 'Hunger turns to anger.', fx: { un: 2, sp: 1 } }] },
    { id: 'haijin', n: 'The Sea Ban', y: '1371', art: 'tra', at: ['Fujian', 'Zhejiang', 'Guangdong', 'Jiangsu'], t: 'The Hongwu Emperor forbids private trade by sea. The ships of {p} must stay in harbour, and foreign goods may come only as tribute.',
      o: [{ t: 'Enforce the ban', d: 'The ports go quiet, and the sailors grumble.', fx: { un: 2, sp: 1 } },
        { t: 'Look the other way', d: 'Trade carries on quietly, if the inspectors stay away.', fx: { G: 3, odds: [0.5, {}, { un: 2 }] }, ok: 'The inspectors never come.', bad: 'The inspectors come, and the port is in uproar.' },
        { t: 'Make the sailors coast guards', d: 'Pay them to patrol instead of trade.', fx: { G: -1, a: 1 } }] },
  ],
  usa: [
    { id: 'fever1793', n: 'Yellow Fever in Philadelphia', y: '1793', art: 'dis', at: ['Pennsylvania', 'New Jersey', 'Delaware'], t: 'A fever sweeps through the port towns of {p}. The government flees, and the docks fall silent.',
      o: [{ t: 'Quarantine the port', d: 'Pay to hold the ships offshore.', fx: { G: -2 } },
        { t: 'Keep the docks open', d: 'Trade goes on, and so does the fever.', fx: { G: 1, un: 2, sp: 1 } },
        { t: 'Trust the doctors', d: 'Bleeding and purges. It might help.', fx: { G: -1, odds: [0.5, {}, { un: 2 }] }, ok: 'The first frost ends the fever.', bad: 'The fever rages on all autumn.' }] },
    { id: 'chicago', n: 'The Great Chicago Fire', y: '1871', art: 'dis', at: ['Illinois', 'Indiana', 'Wisconsin'], t: 'Fire races through the wooden streets of the largest city in {p} for two days, and a hundred thousand are left homeless.',
      o: [{ t: 'Rebuild in stone and steel', d: 'Costly, but a finer city rises from the ashes.', fx: { M: -3, G: -1, mk: 1 } },
        { t: 'Rebuild in wood', d: 'Quick and cheap.', fx: { M: -2 } },
        { t: 'Let the insurers sort it out', d: 'Trade in the city collapses for a year.', fx: { wreck: 1, un: 1 } }] },
    { id: 'goldrush', n: 'Gold in the Sierra', y: '1848', art: 'tra', good: 1, at: ['California', 'Nevada', 'Oregon'], t: 'Gold has been found in a millrace in {p}. Farmhands, sailors and clerks drop everything and head for the hills.',
      o: [{ t: 'Stake claims', d: 'Send your people to dig. Some strike it rich.', fx: { odds: [0.5, { G: 6 }, { F: -1 }] }, ok: 'The claims pay out in nuggets.', bad: 'The claims are worked out and the fields left unplanted.' },
        { t: 'Sell picks and shovels', d: 'The sure way to profit from a rush.', fx: { M: -1, G: 4 } },
        { t: 'Feed the miners', d: 'Sell flour and beef at gold-rush prices.', fx: { F: -1, G: 3 } }] },
    { id: 'madrid', n: 'The New Madrid Earthquakes', y: '1811', art: 'dis', at: ['Missouri', 'Tennessee', 'Kentucky', 'Arkansas'], t: 'The ground in {p} shakes so hard that the Mississippi runs backwards for a time, and new lakes appear in the forest.',
      o: [{ t: 'Rebuild the landings', d: 'New wharves and warehouses on the river.', fx: { M: -2, G: -1 } },
        { t: 'Grant new land to settlers', d: 'The government offers fresh land elsewhere.', fx: { G: -1, F: -1 } },
        { t: 'Leave the river towns', d: 'The river trade dries up.', fx: { wreck: 1 } }] },
    { id: 'nosummer', n: 'The Year Without a Summer', y: '1816', art: 'dis', at: ['Vermont', 'New Hampshire', 'Maine', 'Massachusetts', 'New York'], t: 'Snow falls in June across {p}, and frost kills the corn in August. Families talk of moving west.',
      o: [{ t: 'Open the granaries', d: 'Feed the farms from your stores.', fx: { F: -3 } },
        { t: 'Buy grain from the south', d: 'Wagons and ships, paid in gold.', fx: { G: -2 } },
        { t: 'Let them go west', d: 'Whole villages pack up, and the rest are restless.', fx: { un: 2, sp: 1 } }] },
    { id: 'panic1837', n: 'The Panic of 1837', y: '1837', art: 'ban', at: ['New York', 'Pennsylvania', 'Massachusetts'], t: 'Banks in {p} stop paying out in gold and silver. Merchants fail, and crowds gather on the street.',
      o: [{ t: 'Back the banks', d: 'Your gold steadies the market.', fx: { G: -3 } },
        { t: 'Let them fail', d: 'The strong survive, but the city is angry.', fx: { un: 2, sp: 1 } },
        { t: 'Print paper money', d: 'Gold today, trouble tomorrow.', fx: { G: 2, un: 2, sp: 2 } }] },
    { id: 'erie', n: 'The Erie Canal Opens', y: '1825', good: 1, art: 'tra', at: ['New York', 'Pennsylvania', 'Ohio', 'Michigan'], t: 'A canal 363 miles long now joins the Hudson River to Lake Erie. Grain and timber can reach the sea for a tenth of the old cost, if {p} can get its goods onto the water.',
      o: [{ t: 'Dig a branch canal', d: 'Wharves and warehouses at your end.', fx: { M: -2, mk: 1 } },
        { t: 'Ship grain east', d: 'Sell the harvest in New York at a fine price.', fx: { F: -2, G: 4 } },
        { t: 'Charge tolls', d: 'A small fee on every barge.', fx: { G: 2 } }] },
    { id: 'morrill', n: 'Land-Grant Colleges', y: '1862', good: 1, art: 'tra', at: ['Iowa', 'Kansas', 'Michigan', 'Illinois', 'Wisconsin', 'Pennsylvania'], t: 'A new law gives each state public land to sell, the money to found a college teaching farming and engineering. {p} can claim its share.',
      o: [{ t: 'Found a farming college', d: 'Better seed, better soil, better harvests.', fx: { G: -1, rp: 3, F: 1 } },
        { t: 'Found an engineering school', d: 'Surveyors, bridge builders and mechanics.', fx: { G: -1, rp: 3, M: 1 } },
        { t: 'Sell the land', d: 'Money in the bank now.', fx: { G: 2 } }] },
    { id: 'goldenspike', n: 'The Golden Spike', y: '1869', good: 1, art: 'tra', at: ['Utah', 'Nevada', 'Wyoming', 'Nebraska', 'California'], t: 'At Promontory Summit in Utah, a last spike joins two railroads into one line across the continent. A journey of months now takes a week, and the line runs through {p}.',
      o: [{ t: 'Build a depot town', d: 'Stores, stockyards and a market by the tracks.', fx: { M: -1, mk: 1 } },
        { t: 'Ship cattle east', d: 'Beef for the cities, gold for you.', fx: { F: -1, G: 3 } },
        { t: 'Sell land beside the line', d: 'Settlers pay well to be near the railroad.', fx: { G: 2 } }] },
    { id: 'whitecity', n: 'The White City', y: '1893', good: 1, art: 'tra', at: ['Illinois', 'Indiana', 'Wisconsin', 'Michigan'], t: 'Chicago holds a world’s fair in a city of white palaces lit by electric light, and some twenty-seven million visits are made. Makers from {p} want to show their wares.',
      o: [{ t: 'Show your machines', d: 'Engineers from every nation trade ideas.', fx: { M: -1, rp: 4 } },
        { t: 'Sell to the visitors', d: 'Crowds with money in their pockets.', fx: { G: 2 } },
        { t: 'Bring home electric light', d: 'A lit market that stays open after dark.', fx: { G: -1, mk: 1 } }] },
  ],
  jpn: [
    { id: 'mongolfleet', n: 'The Mongol Fleets', y: '1281', art: 'ban', at: ['Fukuoka', 'Saga', 'Nagasaki', 'Yamaguchi'], t: 'A huge fleet from the mainland is sighted off {p}, carrying an army bound for the shore.',
      o: [{ t: 'Build a stone wall', d: 'A sea wall along the bay keeps them off the beaches.', fx: { M: -3 } },
        { t: 'Meet them on the beaches', d: 'Your samurai fight them in the surf.', fx: { a: -2 } },
        { t: 'Wait for the storm season', d: 'If a typhoon comes, it will do the fighting.', fx: { odds: [0.5, {}, { a: -2, un: 1 }] }, ok: 'A typhoon wrecks the fleet at anchor.', bad: 'The storm comes too late, and the landing is hard fought.' }] },
    { id: 'meireki', n: 'The Great Fire of Meireki', y: '1657', art: 'dis', at: ['Tokyo', 'Kanagawa', 'Saitama'], t: 'Wind drives a fire through the wooden streets of {p} for three days. The castle keep burns.',
      o: [{ t: 'Rebuild with firebreaks', d: 'Wide avenues and fire-proof storehouses.', fx: { M: -3, G: -1, mk: 1 } },
        { t: 'Rebuild as before', d: 'Quick and cheap.', fx: { M: -2 } },
        { t: 'Spend nothing', d: 'The merchant quarter never recovers.', fx: { wreck: 1, un: 1 } }] },
    { id: 'hoei', n: 'Mount Fuji Erupts', y: '1707', art: 'dis', at: ['Shizuoka', 'Yamanashi', 'Kanagawa'], t: 'Fuji erupts in the Hōei era, and ash lies knee-deep on the fields of {p}.',
      o: [{ t: 'Clear the fields', d: 'Every village digs out its rice paddies.', fx: { F: -2, M: -1 } },
        { t: 'Raise a relief tax', d: 'Every province pays to help the farmers.', fx: { G: -2 } },
        { t: 'Abandon the ash lands', d: 'The farmers wander and grow desperate.', fx: { un: 2, sp: 1 } }] },
    { id: 'tanegashima', n: 'Strangers at Tanegashima', y: '1543', art: 'tra', at: ['Kagoshima', 'Miyazaki', 'Kumamoto', 'Nagasaki'], t: 'A storm-blown ship lands foreign traders near {p}. They carry matchlock guns and goods from distant ports.',
      o: [{ t: 'Buy their guns', d: 'Your smiths will copy them within a year.', fx: { G: -2, a: 2 } },
        { t: 'Trade for silver and silk', d: 'Open a port to their ships.', fx: { G: 3 } },
        { t: 'Learn their sciences', d: 'Maps, clocks and medicine.', fx: { rp: 4 } }] },
    { id: 'tenmei', n: 'The Tenmei Famine', y: '1783', art: 'dis', at: ['Aomori', 'Iwate', 'Akita', 'Miyagi', 'Gunma', 'Nagano'], t: 'Mount Asama erupts and cold summers follow. The rice fails across {p} for a third year.',
      o: [{ t: 'Open the granaries', d: 'Feed the villages from your stores.', fx: { F: -3 } },
        { t: 'Buy rice in Osaka', d: 'The merchants charge a high price.', fx: { G: -2 } },
        { t: 'Keep the stores for the army', d: 'Hungry villages riot.', fx: { un: 2, sp: 1 } }] },
    { id: 'dojima', n: 'The Dōjima Rice Exchange', y: '1730', art: 'har', at: ['Osaka', 'Kyoto', 'Hyogo'], t: 'In {p}, merchants trade in rice that has not been harvested yet, the world’s first futures market.',
      o: [{ t: 'Speculate on rice', d: 'Buy next year’s harvest cheap and hope the price rises.', fx: { G: -1, odds: [0.6, { G: 4 }, {}] }, ok: 'The price soars. You sell at the top.', bad: 'A bumper crop sinks the price.' },
        { t: 'Fill the storehouses', d: 'Buy real rice, not paper.', fx: { F: 3 } },
        { t: 'Tax the brokers', d: 'A small fee on every trade.', fx: { G: 2 } }] },
    { id: 'seventeen', n: 'The Seventeen Articles', y: '604', good: 1, art: 'tra', at: ['Nara', 'Osaka', 'Kyoto'], t: 'Prince Shōtoku sets down seventeen articles on how officials should serve: harmony first, decisions made together, and no favours for bribes. The officials of {p} wait to hear them.',
      o: [{ t: 'Read them in every province', d: 'Messengers carry the articles to every village.', fx: { G: -1, calm: 1 } },
        { t: 'Choose officials by merit', d: 'Twelve ranks, given for ability rather than birth.', fx: { rp: 3 } },
        { t: 'Keep the old clans in office', d: 'The great families pay for the favour.', fx: { G: 2 } }] },
    { id: 'tenpyo', n: 'The Smallpox of 735', y: '735', art: 'dis', at: ['Fukuoka', 'Saga', 'Nara', 'Osaka'], t: 'A sickness arrives by ship in Kyushu and spreads along the roads to {p}. Within two years it has taken perhaps a third of the people.',
      o: [{ t: 'Close the roads', d: 'Trade stops, but the sickness slows.', fx: { G: -2 } },
        { t: 'Lend rice and forgive taxes', d: 'The villages recover in time to plant.', fx: { F: -2, G: -1 } },
        { t: 'Carry on as before', d: 'The fields lie empty and fear spreads.', fx: { un: 2, sp: 2 } }] },
    { id: 'daibutsu', n: 'The Great Buddha of Nara', y: '752', good: 1, art: 'tra', at: ['Nara', 'Osaka', 'Kyoto'], t: 'Emperor Shōmu calls on the whole land to help cast a bronze Buddha fifteen metres tall for the temple of Tōdai-ji at Nara. The founders ask {p} for its share of copper.',
      o: [{ t: 'Send copper and founders', d: 'Smiths and gilders learn the craft of a generation.', fx: { M: -3, rp: 3 } },
        { t: 'Build a market for pilgrims', d: 'Inns and stalls along the road to Nara.', fx: { M: -1, mk: 1 } },
        { t: 'Ask the people to give', d: 'Small gifts from many hands.', fx: { G: 2 } }] },
    { id: 'tomioka', n: 'The Tomioka Silk Mill', y: '1872', good: 1, art: 'tra', at: ['Gunma', 'Nagano', 'Saitama'], t: 'The government opens a great silk mill at Tomioka, with French reeling machines and young women trained to run them. The silk farmers of {p} could supply it.',
      o: [{ t: 'Build a mill of your own', d: 'Copy the machines, and a mill town grows.', fx: { M: -2, mk: 1 } },
        { t: 'Sell cocoons to Tomioka', d: 'A steady buyer at a fair price.', fx: { G: 2 } },
        { t: 'Send workers to learn', d: 'They come home as teachers.', fx: { rp: 3 } }] },
  ],
  irl: [
    { id: 'longships', n: 'Longships off the Coast', y: '795', art: 'ban', at: ['Dublin', 'Wexford', 'Waterford', 'Antrim', 'Down', 'Cork'], t: 'Dragon-prowed ships are sighted off {p}. The raiders are after the monasteries’ silver.',
      o: [{ t: 'Fight them on the shore', d: 'Drive them back into the sea, at a cost.', fx: { a: -2 } },
        { t: 'Pay them off', d: 'Silver sends them away, for now.', fx: { G: -3 } },
        { t: 'Shelter in the round towers', d: 'The people are safe, but the market is looted.', fx: { wreck: 1 } }] },
    { id: 'blackdeath', n: 'The Black Death', y: '1348', art: 'dis', at: ['Dublin', 'Louth', 'Kilkenny', 'Meath'], t: 'The great mortality arrives on a ship at {p} and spreads along the roads into the country.',
      o: [{ t: 'Close the ports', d: 'Pay to turn away every ship.', fx: { G: -2 } },
        { t: 'Keep trading', d: 'Gold comes in, and so does the plague.', fx: { G: 1, un: 2, sp: 1 } },
        { t: 'Flee to the hills', d: 'Leave the towns until it passes. It may work.', fx: { odds: [0.5, {}, { un: 2, sp: 1 }] }, ok: 'The countryside is spared.', bad: 'The plague follows the people into the hills.' }] },
    { id: 'bigwind', n: 'The Night of the Big Wind', y: '1839', art: 'dis', at: ['Galway', 'Mayo', 'Roscommon', 'Westmeath', 'Clare'], t: 'A hurricane tears across {p} in the night, stripping roofs, felling forests and scattering the haystacks.',
      o: [{ t: 'Rebuild the farms', d: 'Thatch, timber and fodder for the winter.', fx: { M: -2, F: -1 } },
        { t: 'Lower the rents', d: 'Let the tenants rebuild on their own.', fx: { G: -2 } },
        { t: 'Leave it', d: 'The fairs are cancelled and people are bitter.', fx: { wreck: 1, un: 1 } }] },
    { id: 'kells', n: 'The Scriptorium at Kells', y: 'c. 800', art: 'har', at: ['Meath', 'Offaly', 'Kildare', 'Westmeath'], t: 'The monks of {p} are making the most beautiful book in the world, and scholars come from across Europe to learn.',
      o: [{ t: 'Endow the school', d: 'Vellum, pigments and bread for the scholars.', fx: { F: -1, rp: 5 } },
        { t: 'Hold a great fair', d: 'Pilgrims and traders fill the roads.', fx: { G: 2, F: 1 } },
        { t: 'Ask for their blessing', d: 'Your soldiers march with new heart.', fx: { a: 1 } }] },
    { id: 'armada', n: 'Armada Wrecks on the Coast', y: '1588', art: 'ban', at: ['Sligo', 'Donegal', 'Clare', 'Kerry', 'Galway', 'Mayo', 'Antrim'], t: 'Storms drive great Spanish galleons onto the rocks near {p}. Cannon, timber and survivors wash ashore.',
      o: [{ t: 'Salvage the wrecks', d: 'Timber, iron and a few chests of coin.', fx: { M: 2, G: 1 } },
        { t: 'Shelter the survivors', d: 'Trained soldiers, grateful and hungry.', fx: { F: -1, a: 1, rp: 1 } },
        { t: 'Sell the guns', d: 'Bronze cannon fetch a high price.', fx: { G: 3 } }] },
    { id: 'greatfrost', n: 'The Great Frost', y: '1740', art: 'dis', at: ['Dublin', 'Cork', 'Limerick', 'Tipperary', 'Kilkenny'], t: 'A bitter frost grips {p} for seven weeks. Rivers freeze, mills stop, and the potatoes rot in the ground.',
      o: [{ t: 'Open the granaries', d: 'Feed the towns from your stores.', fx: { F: -3 } },
        { t: 'Buy grain from abroad', d: 'Ships from the continent, paid in gold.', fx: { G: -2 } },
        { t: 'Ration the bread', d: 'Hunger turns to anger in the towns.', fx: { un: 2, sp: 1 } }] },
    { id: 'sihtric', n: 'The Dublin Penny', y: 'c. 997', good: 1, art: 'tra', at: ['Dublin', 'Wicklow', 'Kildare', 'Meath'], t: 'Sihtric Silkbeard, the Norse king of Dublin, has silver pennies struck in the town, the first coins made in Ireland. The traders of {p} must decide whether to trust them.',
      o: [{ t: 'Open a mint', d: 'Your own pennies, and a market to spend them in.', fx: { M: -1, G: -1, mk: 1 } },
        { t: 'Accept the pennies', d: 'Easier trade with the Dublin merchants.', fx: { G: 2 } },
        { t: 'Keep to cattle and hack-silver', d: 'Wealth is counted in cows, as it always was.', fx: { F: 2 } }] },
    { id: 'drapier', n: 'Wood’s Halfpence', y: '1724', art: 'tra', at: ['Dublin', 'Kildare', 'Meath', 'Wicklow'], t: 'A patent lets William Wood flood Ireland with copper halfpence, and anonymous letters signed by a drapier urge everyone to refuse them. The shops of {p} are watching.',
      o: [{ t: 'Refuse the coin', d: 'Stand together with the shopkeepers.', fx: { odds: [0.65, { G: 2 }, { un: 1 }] }, ok: 'The patent is withdrawn, and good coin returns.', bad: 'Trade stalls while the quarrel lasts.' },
        { t: 'Accept the halfpence', d: 'Business goes on, but no one trusts the coin.', fx: { G: 1, un: 1 } },
        { t: 'Print letters of your own', d: 'Pay printers to calm the town.', fx: { G: -1, calm: 1 } }] },
    { id: 'corkbutter', n: 'The Cork Butter Exchange', y: '1770', good: 1, art: 'tra', at: ['Cork', 'Kerry', 'Limerick', 'Tipperary'], t: 'Cork merchants open a butter exchange where every cask is inspected and graded before it sails abroad. The dairy farmers of {p} could fetch a better price.',
      o: [{ t: 'Send butter to be graded', d: 'First-class casks sell across the sea.', fx: { F: -2, G: 4 } },
        { t: 'Build a butter road', d: 'A good road to market, and a market at the end of it.', fx: { M: -2, mk: 1 } },
        { t: 'Sell at the local fair', d: 'A fair price close to home.', fx: { G: 1 } }] },
    { id: 'blight', n: 'The Potato Blight', y: '1845', art: 'dis', at: ['Mayo', 'Galway', 'Clare', 'Sligo', 'Kerry', 'Cork'], t: 'A blight turns the potato crop black in the fields of {p}, and the families who live on potatoes face a hungry winter.',
      o: [{ t: 'Open the stores', d: 'Feed the hungry from your own granaries.', fx: { F: -3 } },
        { t: 'Pay for relief works', d: 'Wages for building roads and piers, and grain bought to sell cheaply.', fx: { G: -2, M: -1 } },
        { t: 'Leave it to the parishes', d: 'Their help is not enough, and hardship spreads.', fx: { un: 2, sp: 2 } }] },
    { id: 'creameries', n: 'The Co-operative Creameries', y: '1894', good: 1, art: 'har', at: ['Limerick', 'Tipperary', 'Cork', 'Kerry'], t: 'A new society helps the dairy farmers of {p} pool their milk in a co-operative creamery, with a steam separator none of them could buy alone.',
      o: [{ t: 'Join the co-operative', d: 'Shared machines and better butter.', fx: { G: -1, F: 3 } },
        { t: 'Build a creamery', d: 'A creamery and a market around it.', fx: { M: -2, mk: 1 } },
        { t: 'Sell milk as before', d: 'Nothing changes.', fx: { F: 1 } }] },
  ],
  gbr: [
    { id: 'vikingarmy', n: 'The Great Viking Army', y: '865', art: 'ban', at: ['Norfolk', 'Suffolk', 'North Yorkshire', 'Lincolnshire', 'East Riding of Yorkshire'], t: 'A great host of Danes lands near {p} and demands horses and winter quarters.',
      o: [{ t: 'Fight them', d: 'Hold the line, at a cost in men.', fx: { a: -2 } },
        { t: 'Pay the Danegeld', d: 'Silver buys peace, for now.', fx: { G: -3 } },
        { t: 'Give them horses', d: 'They ride on to raid your neighbours, but the shire is shaken.', fx: { F: -1, un: 2 } }] },
    { id: 'blackdeath', n: 'The Black Death', y: '1348', art: 'dis', at: ['Dorset', 'Bristol', 'Greater London', 'Hampshire'], t: 'The great mortality comes ashore at {p} and spreads along the roads and rivers.',
      o: [{ t: 'Close the ports', d: 'Pay to turn away every ship.', fx: { G: -2 } },
        { t: 'Keep trading', d: 'Gold comes in, and so does the plague.', fx: { G: 1, un: 2, sp: 1 } },
        { t: 'Raise wages for the survivors', d: 'Workers are scarce. Paying them keeps the fields worked.', fx: { G: -1, odds: [0.6, { F: 2 }, { un: 1 }] }, ok: 'The harvest is brought in.', bad: 'The labourers still leave for better pay elsewhere.' }] },
    { id: 'fire1666', n: 'The Great Fire of London', y: '1666', art: 'dis', at: ['Greater London', 'Surrey', 'Essex', 'Kent'], t: 'A fire starts in a bakery near {p} and burns for four days. Thirteen thousand houses are lost.',
      o: [{ t: 'Rebuild in brick and stone', d: 'Wider streets, a new exchange and a great domed church.', fx: { M: -3, G: -1, mk: 1 } },
        { t: 'Rebuild as before', d: 'Quick and cheap.', fx: { M: -2 } },
        { t: 'Leave it to the guilds', d: 'Trade in the city is ruined for years.', fx: { wreck: 1, un: 1 } }] },
    { id: 'armada', n: 'The Spanish Armada', y: '1588', art: 'ban', at: ['Kent', 'Cornwall', 'Devon', 'East Sussex', 'Hampshire', 'Dorset'], t: 'A great fleet of galleons is sighted off {p}, sailing to bring an army across the Channel.',
      o: [{ t: 'Send in the fireships', d: 'A gamble on the night tide.', fx: { M: -1, odds: [0.65, { G: 2 }, { a: -1 }] }, ok: 'The fleet scatters and treasure washes ashore.', bad: 'The fireships drift wide and the fleet sails on.' },
        { t: 'Muster the militia', d: 'Train bands and beacons along the coast.', fx: { F: -2, G: -1, a: 1 } },
        { t: 'Trust the weather', d: 'The Channel has saved England before.', fx: { odds: [0.5, {}, { a: -2, un: 1 }] }, ok: 'Storms drive the Armada north.', bad: 'A landing party ravages the coast.' }] },
    { id: 'southsea', n: 'The South Sea Bubble', y: '1720', art: 'tra', at: ['Greater London', 'Bristol', 'Hertfordshire'], t: 'Everyone in {p} is buying shares in the South Sea Company. The price has tripled since spring.',
      o: [{ t: 'Buy shares', d: 'Get in now, get out before the fall. If you can.', fx: { G: -2, odds: [0.4, { G: 7 }, {}] }, ok: 'You sell at the top of the market.', bad: 'The bubble bursts and the shares are worthless.' },
        { t: 'Lend to the buyers', d: 'Charge interest and stay out of the market.', fx: { G: 2 } },
        { t: 'Ban the company', d: 'A wise move, but the investors are furious.', fx: { rp: 2, un: 1 } }] },
    { id: 'frostfair', n: 'The Great Frost Fair', y: '1684', art: 'har', at: ['Greater London', 'Surrey', 'Oxfordshire', 'Berkshire'], t: 'The Thames freezes so thick through {p} that a fair is held on the ice, with ox roasts, printing presses and skittle alleys.',
      o: [{ t: 'Hold the frost fair', d: 'Stall fees galore, but the poor are cold and hungry.', fx: { G: 3, un: 1, sp: 2 } },
        { t: 'Open the granaries', d: 'Feed the city through the cold, and calm the whole realm.', fx: { F: -2, calm: 1 } },
        { t: 'Burn the woods for fuel', d: 'Timber and peat for the city’s fires.', fx: { M: -1, F: -1 } }] },
    { id: 'boe', n: 'The Bank of England', y: '1694', good: 1, art: 'tra', at: ['Greater London', 'Kent', 'Surrey'], t: 'London merchants offer the Crown a loan of £1,200,000 if they may form a bank. Subscribers from {p} are invited to join.',
      o: [{ t: 'Subscribe to the bank', d: 'Lend your gold to the Crown at interest.', fx: { G: -2, odds: [0.8, { G: 5 }, {}] }, ok: 'The bank prospers, and so do its subscribers.', bad: 'The interest is late this year.' },
        { t: 'Open a bank of your own', d: 'A goldsmith’s counting house and a market around it.', fx: { M: -1, mk: 1 } },
        { t: 'Keep your money at home', d: 'Safe in the strongbox.', fx: { G: 1 } }] },
    { id: 'stockton', n: 'The First Steam Railway', y: '1825', good: 1, art: 'tra', at: ['Durham', 'North Yorkshire', 'Tyne and Wear'], t: 'George Stephenson’s Locomotion No. 1 pulls coal wagons and passengers from Shildon to Stockton, on the first public railway worked by steam. {p} wants a line of its own.',
      o: [{ t: 'Lay a line to the pits', d: 'A railway, a yard and a market at the end of it.', fx: { M: -2, G: -1, mk: 1 } },
        { t: 'Ship coal by rail', d: 'Cheaper coal for the ports.', fx: { M: -1, G: 3 } },
        { t: 'Keep the horse wagons', d: 'The old way still pays.', fx: { G: 1 } }] },
    { id: 'cornlaws', n: 'The Corn Laws Repealed', y: '1846', good: 1, art: 'tra', at: ['Greater Manchester', 'Lancashire', 'West Yorkshire', 'Merseyside'], t: 'Parliament ends the duties on foreign grain. Bread will be cheaper in the mill towns of {p}, but the farmers fear for their prices.',
      o: [{ t: 'Import cheap grain', d: 'Bread for the mill workers.', fx: { G: -1, F: 3 } },
        { t: 'Sell cloth to the grain lands', d: 'New customers across the sea.', fx: { M: -1, G: 3 } },
        { t: 'Help farmers turn to dairy', d: 'Milk and cheese for the towns.', fx: { F: 1 } }] },
    { id: 'crystal', n: 'The Great Exhibition', y: '1851', good: 1, art: 'tra', at: ['Greater London', 'Surrey', 'Kent', 'Berkshire'], t: 'Joseph Paxton’s Crystal Palace, a hall of iron and glass in Hyde Park, shows the world’s machines to six million visitors. Makers in {p} are invited to exhibit.',
      o: [{ t: 'Exhibit your machines', d: 'Inventors from every nation compare notes.', fx: { M: -1, rp: 4 } },
        { t: 'Sell to the visitors', d: 'Six million pairs of hands with money in them.', fx: { G: 2 } },
        { t: 'Build a glass hall of your own', d: 'A covered market that copies Paxton.', fx: { M: -2, mk: 1 } }] },
  ],
  pak: [
    { id: 'nadir', n: 'An Army from Persia', y: '1739', art: 'ban', at: ['Peshawar', 'Kohat', 'Lahore', 'Rawalpindi'], t: 'A Persian army marches through the Khyber Pass and down to {p}, demanding tribute on its way to Delhi.',
      o: [{ t: 'Hold the pass', d: 'Fight them in the hills, at a cost.', fx: { a: -2 } },
        { t: 'Pay the tribute', d: 'Gold sends them on their way.', fx: { G: -3 } },
        { t: 'Let them pass', d: 'They take what they need from the villages.', fx: { F: -1, un: 2, sp: 1 } }] },
    { id: 'taxila', n: 'The Scholars of Taxila', y: 'c. 300 BC', art: 'har', at: ['Rawalpindi', 'Islamabad', 'Hazara'], t: 'Students from across Asia come to {p} to learn medicine, grammar, law and astronomy.',
      o: [{ t: 'Endow the schools', d: 'Gold for teachers and lodgings.', fx: { G: -1, rp: 5 } },
        { t: 'Charge the students fees', d: 'The schools pay their own way, and yours.', fx: { G: 3 } },
        { t: 'Recruit the scholars', d: 'Surveyors and physicians for your army.', fx: { rp: 1, a: 1 } }] },
    { id: 'indus1841', n: 'The Great Indus Flood', y: '1841', art: 'dis', at: ['Diamer', 'Gilgit', 'Rawalpindi', 'Peshawar', 'Mardan'], t: 'A landslide near Nanga Parbat dams the Indus. Months later it bursts, and a wall of water roars down towards {p}.',
      o: [{ t: 'Raise the levees', d: 'Every hand and brick to the riverbank.', fx: { M: -3 } },
        { t: 'Move the people to high ground', d: 'Lives are saved, but the bazaar is swept away.', fx: { wreck: 1 } },
        { t: 'Send riders to warn the villages', d: 'If they are quick, most will escape.', fx: { G: -1, odds: [0.6, {}, { un: 2 }] }, ok: 'The riders beat the flood.', bad: 'The water comes faster than the riders.' }] },
    { id: 'gtroad', n: 'Building the Grand Trunk Road', y: '1541', art: 'tra', at: ['Lahore', 'Peshawar', 'Rawalpindi', 'Multan'], t: 'A great road is being paved through {p}, with wells, trees and an inn every few miles.',
      o: [{ t: 'Build a serai', d: 'A walled inn where merchants gather to trade.', fx: { M: -2, mk: 1, G: 1 } },
        { t: 'Start a horse post', d: 'Riders carry news across the empire in days.', fx: { rp: 2 } },
        { t: 'Collect tolls', d: 'A fee from every traveller.', fx: { G: 2 } }] },
    { id: 'shalimar', n: 'The Gardens of Lahore', y: '1641', art: 'har', good: 1, at: ['Lahore', 'Gujranwala', 'Sahiwal'], t: 'The court plans terraced gardens with four hundred fountains at {p}, fed by a new canal.',
      o: [{ t: 'Build the gardens', d: 'Splendid, costly and good for peace.', fx: { M: -2, G: -1, calm: 1, rp: 1 } },
        { t: 'Use the canal for farms', d: 'Water for the wheat fields instead.', fx: { M: -1, F: 3 } },
        { t: 'Spend it on the army', d: 'Horses and cannon instead of fountains.', fx: { G: -1, a: 1 } }] },
    { id: 'locusts', n: 'Locusts from the Thar', y: '1869', art: 'dis', at: ['Bahawalpur', 'Mirpur Khas', 'Hyderabad', 'Multan', 'Sukkur'], t: 'A swarm of locusts blows in from the desert and settles on the fields of {p}.',
      o: [{ t: 'Open the granaries', d: 'Feed the villages from your stores.', fx: { F: -3 } },
        { t: 'Buy grain', d: 'Caravans of wheat, paid in gold.', fx: { G: -2 } },
        { t: 'Leave the villages to it', d: 'Hunger turns to anger.', fx: { un: 2, sp: 1 } }] },
    { id: 'mohenjo', n: 'A City on the Indus', y: 'c. 2500 BC', good: 1, art: 'tra', at: ['Larkana', 'Sahiwal', 'Sukkur'], t: 'A city of baked brick rises on the river near {p}, with straight streets, covered drains and a great public bath. Its merchants weigh goods with cubes of polished stone.',
      o: [{ t: 'Build covered drains', d: 'Clean streets and a healthy town.', fx: { M: -2, calm: 1 } },
        { t: 'Set standard weights', d: 'Honest scales draw traders from far away.', fx: { G: -1, mk: 1 } },
        { t: 'Trade with Mesopotamia', d: 'Beads and cotton sail west by the Gulf.', fx: { G: 2 } }] },
    { id: 'kanishka', n: 'Kanishka’s Capital', y: 'c. 130', good: 1, art: 'tra', at: ['Peshawar', 'Mardan', 'Rawalpindi', 'Islamabad'], t: 'The Kushan emperor Kanishka rules from Purushapura, today’s Peshawar, where caravans meet from China, Persia and Rome. The merchants of {p} ask for his protection.',
      o: [{ t: 'Guard the caravans', d: 'Soldiers on the passes, fed by the villages.', fx: { F: -1, a: 2 } },
        { t: 'Patronise the sculptors', d: 'Gandhara’s workshops blend Greek and Indian art.', fx: { G: -1, rp: 4 } },
        { t: 'Tax the caravans', d: 'Silk and spice pay their way.', fx: { G: 2 } }] },
    { id: 'thatta', n: 'The Indus Leaves Thatta', y: '1700s', art: 'dis', at: ['Hyderabad', 'Karachi', 'Mirpur Khas'], t: 'The Indus is slowly creeping east and silting its old channels. The river port of Thatta is losing its trade, and {p} feels it.',
      o: [{ t: 'Dredge the old channel', d: 'Hard work to keep the boats coming.', fx: { M: -3 } },
        { t: 'Move the market to the new river', d: 'Start again where the water is.', fx: { G: -2, mk: 1 } },
        { t: 'Let trade drift away', d: 'The bazaar empties.', fx: { wreck: 1 } }] },
  ],
};

// ---------- rules ----------
const crisisDeck = () => CHRONICLE[S.map] || [];
const crisisById = id => crisisDeck().find(c => c.id === id);
function crisisTarget(fi, c) {
  const mine = ownList(fi);
  for (const n of c.at || []) { const p = mine.find(q => P[q].n === n); if (p !== undefined) return p; }
  return mine.includes(S.f[fi].cap) ? S.f[fi].cap : mine.slice().sort((a, b) => S.pv[b].a - S.pv[a].a || a - b)[0];
}
const crisisCanPay = (fi, fx) => RES.every(r => !(fx[r] < 0) || S.f[fi].res[r] >= -fx[r]);
// called from beginTurn() on a 7; returns the event record, or null to fall back to the usual event
function crisisRoll(fi) {
  if (!R('crises') || !crisisDeck().length || RNG() >= CRISIS_CHANCE) return null;
  if (!Array.isArray(S.cdeck) || !S.cdeck.length) S.cdeck = shuffle(crisisDeck().map(c => c.id));
  const c = crisisById(S.cdeck.shift()), p = crisisTarget(fi, c);
  if (!c || p === undefined) return null;
  S.crisis = { fi, id: c.id, p };
  log(fi, `${c.n}: §f${fi}§ must decide what to do in §p${p}§.`);
  if (!S.f[fi].human) crisisBot(fi);
  return { type: 'crisis', id: c.id, p };
}
function crisisApply(fi, fx, p, out) {
  const f = S.f[fi], v = S.pv[p], nm = P[p].n;
  for (const r of RES) if (fx[r]) { f.res[r] = Math.max(0, f.res[r] + fx[r]); out.push(`${fx[r] > 0 ? '+' : '−'}${Math.abs(fx[r])} ${RN[r]}`); }
  if (fx.rp) {
    if (R('research')) { f.pin = (f.pin || 0) + Math.ceil(fx.rp / 2); f.pif = (f.pif || 0) + Math.floor(fx.rp / 2); out.push(`+${fx.rp} research`); }
    else { f.res.G += fx.rp; out.push(`+${fx.rp} Gold`); }
  }
  if (fx.mk) { if (v.o === fi && !v.mk) { v.mk = 1; out.push(`a market in ${nm}`); } else { f.res.G += 2; out.push('+2 Gold'); } }
  let lose = fx.a < 0 ? -fx.a : 0;
  if (fx.wreck) { if (v.mk) { v.mk = 0; out.push(`the market in ${nm} is wrecked`); } else lose++; }
  if (fx.a > 0 && v.o === fi) { v.a += fx.a; out.push(`+${fx.a} arm${fx.a > 1 ? 'ies' : 'y'} in ${nm}`); }
  if (lose) {
    let n = 0; const order = [p, ...ownList(fi).filter(q => q !== p).sort((a, b) => S.pv[b].a - S.pv[a].a || a - b)];
    for (const q of order) while (n < lose && S.pv[q].a > 1) { S.pv[q].a--; S.pv[q].sp = Math.min(S.pv[q].sp, S.pv[q].a); n++; }
    if (n) out.push(`−${n} arm${n > 1 ? 'ies' : 'y'}`);
  }
  if (fx.un) {
    const hit = [p, ...P[p].adj.filter(q => S.pv[q].o === fi).slice(0, fx.sp || 0)];
    for (const q of hit) S.pv[q].un = Math.max(S.pv[q].un | 0, fx.un);
    out.push(hit.length > 1 ? `${nm} and ${hit.length - 1} neighbour${hit.length > 2 ? 's' : ''} unsettled for ${fx.un} turn${fx.un > 1 ? 's' : ''}` : `${nm} unsettled for ${fx.un} turn${fx.un > 1 ? 's' : ''}`);
  }
  if (fx.calm) { let n = 0; for (const q of ownList(fi)) if (S.pv[q].un > 0) { S.pv[q].un = 0; n++; } out.push(n ? 'unrest ends everywhere' : 'the realm is at peace'); }
}
// answer the waiting moment with option k; returns false when it can't be chosen
function crisisChoose(fi, k) {
  const q = S.crisis; if (!q || q.fi !== fi) return false;
  const c = crisisById(q.id), o = c && c.o[k];
  if (!o || !crisisCanPay(fi, o.fx)) { if (!c) S.crisis = null; return false; }
  const out = [], { odds, ...fx } = o.fx;
  crisisApply(fi, fx, q.p, out);
  let luck = '';
  if (odds) { const win = RNG() < odds[0]; crisisApply(fi, win ? odds[1] : odds[2], q.p, out); luck = ' ' + (win ? o.ok || 'It worked.' : o.bad || 'It went badly.'); }
  S.crisis = null; S.lastCrisis = { fi, id: c.id, k, p: q.p, out: out.slice(), luck: luck.trim(), r: S.round };
  log(fi, `${c.n}: §f${fi}§ chose to ${o.t[0].toLowerCase() + o.t.slice(1)}.${luck}${out.length ? ' (' + out.join(', ') + ')' : ''}`);
  afterChange(fi);
  return true;
}
// what an answer is worth to a house, roughly in goods (used by bots, and to order nothing else)
function crisisWorth(fi, fx, p) {
  const f = S.f[fi], v = S.pv[p]; let w = 0;
  // each house has its own temper: aggressive ones prize armies, the rest prize research and markets,
  // and every house values most the good it is shortest of
  const ag = f.aggr == null ? 0.5 : f.aggr, low = RES.reduce((a, r) => f.res[r] < f.res[a] ? r : a, 'F');
  for (const r of RES) if (fx[r]) w += fx[r] * (r === 'G' ? 1.15 : 1) * (fx[r] < 0 && f.res[r] + fx[r] < 1 ? 1.4 : 1) * (fx[r] > 0 && r === low ? 1.3 : 1);
  if (fx.rp) w += fx.rp * (R('research') ? 0.6 + 0.5 * (1 - ag) : 1.15);
  if (fx.a) w += fx.a * (fx.a < 0 ? 2.6 : 1.4 + 1.6 * ag);
  if (fx.mk) w += v.mk ? 2.3 : 3.4 + 1.6 * (1 - ag);
  if (fx.wreck) w -= v.mk ? 4 : 2.6;
  if (fx.un) w -= fx.un * (1 + (fx.sp || 0)) * (isCap(p) || isKey(p) ? 1.6 : 1.1);
  if (fx.calm) w += ownList(fi).filter(q => S.pv[q].un > 0).length * 1.5;
  if (fx.odds) w += fx.odds[0] * crisisWorth(fi, fx.odds[1], p) + (1 - fx.odds[0]) * crisisWorth(fi, fx.odds[2], p);
  return w;
}
function crisisBot(fi) {
  const q = S.crisis; if (!q || q.fi !== fi) return;
  const c = crisisById(q.id); if (!c) { S.crisis = null; return; }
  const ok = c.o.map((o, k) => k).filter(k => crisisCanPay(fi, c.o[k].fx));
  const best = ok.sort((a, b) => crisisWorth(fi, c.o[b].fx, q.p) - crisisWorth(fi, c.o[a].fx, q.p) || a - b)[0];
  if (best === undefined || !crisisChoose(fi, best)) S.crisis = null;
}
// a moment still waiting when a turn begins (a player left, a save from mid-turn): settle it as a bot would
function crisisSweep() { if (S.crisis) { if (!S.f[S.crisis.fi] || !S.f[S.crisis.fi].alive) S.crisis = null; else crisisBot(S.crisis.fi); } }
// online states are checked before they are trusted
function crisisClean(q, n) {
  if (!q || typeof q !== 'object') return null;
  const fi = Math.round(+q.fi), p = Math.round(+q.p);
  if (!(fi >= 0 && fi < n) || !(p >= 0 && p < NP) || !crisisById(String(q.id))) return null;
  return { fi, id: String(q.id), p };
}
// a good moment has at least one answer that costs nothing; the rest are troubles
const crisisHarm = fx => RES.some(r => fx[r] < 0) || fx.a < 0 || !!fx.wreck || !!fx.un || !!(fx.odds && crisisHarm(fx.odds[2]));
const crisisGood = c => !!c.good || c.o.some(o => !crisisHarm(o.fx));
const crisisPending = fi => !!(S && S.crisis && S.crisis.fi === fi);
// short labels for an answer's effects, for the card: [{ t, bad }]
function crisisFxText(fi, fx, p) {
  const out = [], nm = P[p].n, v = S.pv[p];
  for (const r of RES) if (fx[r]) out.push({ t: `${fx[r] > 0 ? '+' : '−'}${Math.abs(fx[r])} ${RN[r]}`, bad: fx[r] < 0 });
  if (fx.rp) out.push({ t: R('research') ? `+${fx.rp} research` : `+${fx.rp} Gold`, bad: false });
  if (fx.a > 0) out.push({ t: `+${fx.a} arm${fx.a > 1 ? 'ies' : 'y'} in ${nm}`, bad: false });
  if (fx.a < 0) out.push({ t: `lose ${-fx.a} arm${fx.a < -1 ? 'ies' : 'y'}`, bad: true });
  if (fx.mk) out.push({ t: v.mk ? '+2 Gold (a market already stands)' : `a market in ${nm}`, bad: false });
  if (fx.wreck) out.push({ t: v.mk ? `the market in ${nm} is wrecked` : `no market in ${nm} to lose, so lose an army`, bad: true });
  if (fx.un) { const n = Math.min(fx.sp || 0, P[p].adj.filter(q => S.pv[q].o === fi).length); out.push({ t: `${nm}${n ? ` and ${n} neighbour${n > 1 ? 's' : ''}` : ''} unsettled for ${fx.un} turn${fx.un > 1 ? 's' : ''}`, bad: true }); }
  if (fx.calm) out.push({ t: 'unrest ends everywhere', bad: false });
  if (fx.odds) {
    const ok = crisisFxText(fi, fx.odds[1], p).map(x => x.t).join(', ') || 'no harm done', bad = crisisFxText(fi, fx.odds[2], p).map(x => x.t).join(', ') || 'nothing lost';
    out.push({ t: `${Math.round(fx.odds[0] * 100)}% chance: ${ok}; otherwise ${bad}`, bad: false, odds: true });
  }
  return out;
}
