// roster.js: display-only swaps of council members, applied to MAPS straight after maps.js loads.
// The rules key every seat by its ability id, never by the person's name, so a swap changes who is shown
// (name, bio, portrait) and nothing about how the game plays. maps.js itself stays the original, untouched.
// Why: Vassalia is a hobby game, and Will asked to leave out 20th-century political and militant figures
// whose memory is still contested, keeping the same seat and ability for each replacement.
const ROSTER_SWAPS = [
  { map: 'tur', list: 'gens', id: 'momentum', was: 'Mustafa Kemal Atatürk', name: 'Mithridates VI', bio: 'King of Pontus who swept the Romans out of Asia Minor in a single campaign in 88 BC.' },
  { map: 'irq', list: 'treas', id: 'smith', was: 'Muhammad Baqir al-Sadr', name: 'Hammurabi', bio: 'c. 1810–1750 BC. King of Babylon whose law code set wages, prices and the interest on loans.', ab: 'The law of prices', sh: 'Hammurabi' },
  { map: 'irl', list: 'gens', id: 'momentum', was: 'Michael Collins', name: 'Fiach McHugh O’Byrne', bio: 'Ambushed and routed an English army in the glen of Glenmalure in 1580.' },
];
for (const s of ROSTER_SWAPS) {
  const row = MAPS[s.map] && MAPS[s.map][s.list] && MAPS[s.map][s.list].find(r => r[0] === s.id && r[1] === s.was);
  if (!row) continue;
  row[1] = s.name; row[2] = s.bio;
  if (s.ab) row[3] = s.ab;
  if (s.sh) row[4] = s.sh;
}

// Council members added from the Dec 2026 research on each country's history (regions, houses and advisers).
// Each row is a full council seat like those in maps.js: [ability id, name, bio, ability name, short name, world].
// The rules still key every seat by its ability, so a new person brings no new rule, only a new face.
// Bots pick these people only while "Historical moments" is on (engine.js free()), so classic rule sets
// deal councils exactly as before; a player may choose any of them at setup either way.
const ROSTER_ADDS = {
  tur: {
    treas: [
      ['smith', 'Croesus', 'Reigned about 560–546 BC. King of Lydia at Sardis, credited with the first coins of pure gold and pure silver.', 'The first coins', 'Croesus', 0],
      ['tax', 'Kâtip Çelebi', '1609–1657. Ottoman clerk and scholar who catalogued some 15,000 books and, in 1653, wrote a short treatise on mending the empire’s finances.', 'Balancing the treasury', 'Kâtip Çelebi', 0],
    ],
    phil: [
      ['codifier', 'Strabo', 'About 64 BC–after AD 21. Geographer born at Amaseia (Amasya) whose seventeen-book Geography described the peoples, goods and roads of the known world.', 'The known world', '', 0],
      ['locke', 'Mimar Sinan', 'About 1490–1588. Chief architect of the Ottoman Empire for nearly fifty years: the Süleymaniye and Selimiye mosques, bridges, aqueducts and covered markets.', 'Master builder', 'Sinan', 0],
      ['mill', 'Piri Reis', 'About 1465–1553. Ottoman admiral whose 1513 world map drew on some twenty older charts, and whose Book of the Sea charted the Mediterranean.', 'The 1513 world map', '', 0],
    ],
  },
  irq: {
    treas: [
      ['tax', 'Nizam al-Mulk', '1018–1092. Seljuk vizier who founded the Nizamiyya college in Baghdad and wrote the Book of Government on revenue and rule.', 'Book of Government', 'Nizam al-Mulk', 0],
    ],
    phil: [
      ['concord', 'Enheduanna', 'About 2285–2250 BC. Daughter of Sargon of Akkad and high priestess at Ur, the first author known by name; her hymns joined Sumerian and Akkadian worship.', 'The first author', '', 0],
      ['codifier', 'Al-Khwarizmi', 'About 780–850. Mathematician of Baghdad’s House of Wisdom whose book on equations gave us the word algebra, and whose name gave us algorithm.', 'Algebra', '', 0],
      ['virtue', 'Al-Jahiz', 'About 776–869. Essayist of Basra whose Book of Animals and Book of Misers watched people and creatures with a sharp, witty eye.', 'The Book of Misers', '', 0],
      ['locke', 'Al-Jazari', 'Active about 1206. Engineer of al-Jazira, the land of the upper Tigris and Euphrates, whose Book of Ingenious Mechanical Devices drew water-raising machines and clocks.', 'Ingenious devices', '', 0],
    ],
  },
  chn: {
    phil: [
      ['codifier', 'Bi Sheng', 'About 990–1051. Craftsman who invented movable type of baked clay in the 1040s.', 'Movable type', '', 0],
      ['mill', 'Shen Kuo', '1031–1095. Song statesman and scientist whose Dream Pool Essays describe the magnetic compass needle and movable type.', 'Dream Pool Essays', '', 0],
      ['concord', 'Zheng He', '1371–1433. Ming admiral who led seven great voyages across the Indian Ocean to Arabia and East Africa between 1405 and 1433.', 'The treasure voyages', '', 0],
    ],
  },
  jpn: {
    treas: [
      ['friedman', 'Arai Hakuseki', '1657–1725. Shogunate adviser who restored the gold and silver in Japan’s coins and limited the bullion paid out at Nagasaki.', 'Sound coin', 'Hakuseki', 0],
      ['interest', 'Miura Baien', '1723–1789. Physician and philosopher whose Kagen (The Origin of Value) studied money and where wealth comes from.', 'The origin of value', 'Baien', 0],
    ],
    phil: [
      ['codifier', 'Ogyū Sorai', '1666–1728. Confucian scholar who argued that good institutions and laws, not private virtue alone, keep a society in order.', 'Ancient Learning', 'Sorai', 0],
      ['virtue', 'Ishida Baigan', '1685–1744. Founder of Shingaku, “heart learning”, which taught townspeople that honest profit, thrift and hard work serve society.', 'Heart learning', 'Baigan', 0],
      ['mill', 'Hiraga Gennai', '1728–1780. Inventor, botanist and student of Dutch learning who built a working electrical machine in Edo.', 'The elekiter', 'Gennai', 0],
    ],
  },
  usa: {
    treas: [
      ['friedman', 'Alexander Hamilton', '1755/57–1804. First Secretary of the Treasury, who funded the new nation’s debts and founded a national bank.', 'Public credit', 'Hamilton', 0],
      ['tax', 'Henry George', '1839–1897. Wrote Progress and Poverty (1879): tax the value of land, not work or buildings.', 'The single tax', '', 0],
      ['interest', 'Irving Fisher', '1867–1947. Yale economist who separated real from nominal interest rates and built modern price indexes.', 'Real interest', 'Fisher', 0],
    ],
    phil: [
      ['concord', 'Elinor Ostrom', '1933–2012. First woman to win the economics Nobel (2009), for showing how communities can share forests, fisheries and water without ruining them.', 'Governing the commons', 'Ostrom', 0],
      ['confucius', 'John Dewey', '1859–1952. Philosopher who founded a laboratory school in Chicago and wrote Democracy and Education (1916): learn by doing.', 'Learning by doing', 'Dewey', 0],
    ],
  },
  gbr: {
    treas: [
      ['ricardo', 'Thomas Gresham', 'About 1519–1579. Royal financier who built London’s Royal Exchange (opened 1571); Gresham’s law, bad money drives out good, bears his name.', 'The Royal Exchange', 'Gresham', 0],
    ],
    phil: [
      ['mill', 'Ada Lovelace', '1815–1852. Mathematician whose 1843 notes on Babbage’s Analytical Engine include the first published program, and foresaw machines that work with more than numbers.', 'The first program', 'Lovelace', 0],
    ],
  },
  irl: {
    treas: [
      ['granary', 'Horace Plunkett', '1854–1932. Founded the Irish Agricultural Organisation Society (1894) and the co-operative creameries that let farmers share machines and credit.', 'Co-operation', 'Plunkett', 0],
    ],
    phil: [
      ['virtue', 'Maria Edgeworth', '1768–1849. Novelist of Castle Rackrent who ran her family’s estate at Edgeworthstown and co-wrote Practical Education (1798).', 'Practical education', '', 0],
      ['machiavelli', 'Jonathan Swift', '1667–1745. Dean of St Patrick’s, Dublin, whose Drapier’s Letters (1724–25) led a boycott that sank a debased copper coinage.', 'The Drapier’s Letters', 'Swift', 0],
    ],
  },
  pak: {
    phil: [
      ['codifier', 'Pāṇini', 'About the 5th or 4th century BC. Grammarian of Gandhara whose Aṣṭādhyāyī set out Sanskrit in about 4,000 short, exact rules.', 'The rules of grammar', 'Pāṇini', 0],
      ['locke', 'Ahmad Lahori', 'Died 1649. Chief architect to Shah Jahan, from Lahore; tradition credits him with the Taj Mahal and the Red Fort of Delhi.', 'Master architect', 'Lahori', 0],
      ['concord', 'Shah Abdul Latif Bhittai', '1689–1752. Sindhi Sufi poet and musician whose Shah Jo Risalo turned folk tales into songs of love and brotherhood.', 'Shah Jo Risalo', 'Bhittai', 0],
      ['rousseau', 'Ganga Ram', '1851–1927. Engineer who designed many of Lahore’s great buildings and turned dry Punjab land green with lift irrigation.', 'Father of modern Lahore', '', 0],
    ],
  },
};
// the seventh column (1) marks a row as one of these additions; a name already on the map is never added twice
for (const m in ROSTER_ADDS) for (const list in ROSTER_ADDS[m]) {
  const M = MAPS[m]; if (!M || !M[list]) continue;
  const have = new Set(['treas', 'phil', 'gens'].flatMap(l => (M[l] || []).map(r => r[1])));
  for (const row of ROSTER_ADDS[m][list]) if (!have.has(row[1])) { M[list].push([...row, 1]); have.add(row[1]); }
}
