// data.js: the phone edition's campaigns. Each campaign is 12 regions (seed places on the real map,
// what each yields, and one line of history), 4 houses, a council of advisers who give the turn's tip,
// and where its paintings and music live in the main game. Region facts are condensed from the
// Gemini research doc (Drive > Vassalia > "Vassalia Research - Regions, Houses and Advisers").
// t: what a region yields each turn: gold, grain or inf (influence).
const PHONE_CAMPAIGNS = {
  irq: {
    id: 'irq', name: 'Mesopotamia', land: 'Iraq', goal: 7, turns: 20,
    blurb: 'Twelve lands between the Tigris and the Euphrates. Rule seven of them within twenty turns.',
    cover: 'assets/covers/irq.webp', victory: 'assets/campaigns/irq/victory-1024.webp', defeat: 'assets/campaigns/irq/defeat-1024.webp',
    music: ['audio/music/irq-1.mp3', 'audio/music/irq-3.mp3', 'audio/music/irq-5.mp3'],
    models: 'irq',
    paint: { land: '#c8a466', lush: '#7d934a', high: '#8c8a5e', sea: '#33647d', foreign: '#9d9179', river: '#3f7ea3', dark: '#5a4630' },
    highland: [[100, 22, 30], [122, 46, 22]],
    rivers: [
      [[60, 6], [64, 20], [68, 34], [74, 48], [80, 60], [88, 72], [96, 84], [106, 92], [118, 100], [128, 108], [136, 118], [141, 127], [148, 137], [156, 150], [166, 162]],
      [[2, 60], [16, 66], [30, 72], [44, 80], [58, 86], [72, 92], [84, 100], [94, 110], [106, 118], [118, 124], [130, 127], [141, 127]],
    ],
    regions: [
      { id: 'mosul', n: 'Mosul', sub: 'Jazira', x: 52, y: 46, t: 'gold', fact: 'Mosul’s weavers made cotton so fine that the word muslin comes from the city’s name.' },
      { id: 'nineveh', n: 'Nineveh', sub: 'Assyria', x: 76, y: 24, t: 'inf', fact: 'King Ashurbanipal kept over 30,000 clay tablets here, among them the Epic of Gilgamesh.' },
      { id: 'erbil', n: 'Erbil', sub: 'Adiabene', x: 102, y: 26, t: 'grain', fact: 'Erbil’s citadel mound is one of the oldest places on Earth where people have never stopped living.' },
      { id: 'kirkuk', n: 'Kirkuk', sub: 'Arrapha', x: 104, y: 50, t: 'gold', fact: 'Natural bitumen seeped from the ground here, and it waterproofed boats and brickwork for millennia.' },
      { id: 'akkad', n: 'Akkad', sub: 'Sargon’s land', x: 80, y: 62, t: 'inf', fact: 'Sargon of Akkad built the first empire of many cities, and Akkadian became the region’s language of diplomacy.' },
      { id: 'diyala', n: 'Diyala', sub: 'Eshnunna', x: 116, y: 74, t: 'grain', fact: 'Eshnunna issued a law code before Hammurabi’s that fixed fair prices in silver and barley.' },
      { id: 'anbar', n: 'Anbar', sub: 'Middle Euphrates', x: 40, y: 86, t: 'grain', fact: 'Anbar means storehouse: its great granaries fed the caravans crossing the Syrian steppe.' },
      { id: 'baghdad', n: 'Baghdad', sub: 'The Round City', x: 92, y: 82, t: 'gold', fact: 'Caliph al-Mansur founded the circular City of Peace in 762, and its House of Wisdom drew scholars from everywhere.' },
      { id: 'babylon', n: 'Babylon', sub: 'Central alluvium', x: 96, y: 101, t: 'inf', fact: 'Babylon’s base-60 numbers are why an hour has 60 minutes and a circle 360 degrees.' },
      { id: 'najaf', n: 'Karbala–Najaf', sub: 'Euphrates oasis', x: 72, y: 122, t: 'inf', fact: 'The seminaries of Najaf and Kufa made the region a centre of calligraphy and law for centuries.' },
      { id: 'sumer', n: 'Sumer', sub: 'Southern marshes', x: 122, y: 117, t: 'grain', fact: 'Temple scribes at Uruk invented writing around 3200 BC to count barley rations.' },
      { id: 'basra', n: 'Basra', sub: 'Shatt al-Arab', x: 147, y: 136, t: 'gold', fact: 'Founded in 638, Basra was the great port of the Indian Ocean trade, and Sinbad’s home port.' },
    ],
    houses: [
      { id: 'babylonians', n: 'Babylonians', cap: 'babylon', col: '#d9473a', dk: '#7a1d15', blurb: 'Hammurabi’s house, ruling from Babylon at the heart of the rivers.' },
      { id: 'assyrians', n: 'Assyrians', cap: 'nineveh', col: '#9a5bd6', dk: '#43226a', blurb: 'Lords of Nineveh in the rain-fed north, with roads and libraries.' },
      { id: 'ur', n: 'Sumerians of Ur', cap: 'sumer', col: '#2fb8a8', dk: '#0f4e47', blurb: 'The oldest cities, among the reeds and date palms of the marshes.' },
      { id: 'abbasids', n: 'Abbasids', cap: 'baghdad', col: '#f07f1f', dk: '#6e3305', blurb: 'Builders of Baghdad, where the caravan roads meet the Tigris.' },
    ],
    // garrisons of the regions nobody owns at the start (by region id; the rest get 2)
    garrison: { anbar: 1, najaf: 2, basra: 3, kirkuk: 2, mosul: 2, erbil: 2, akkad: 1, diyala: 2 },
    council: {
      war: [['gilgamesh', 'Gilgamesh', 'King of Uruk'], ['sargon-of-akkad', 'Sargon of Akkad', 'Founder of the first empire'], ['nebuchadnezzar-ii', 'Nebuchadnezzar II', 'Builder of Babylon’s walls'], ['tiglath-pileser-iii', 'Tiglath-Pileser III', 'Assyrian king']],
      gold: [['hammurabi', 'Hammurabi', 'Lawgiver of Babylon'], ['abu-yusuf', 'Abu Yusuf', 'Author of the Book of Land Tax'], ['abu-ubayd', 'Abu Ubayd', 'Author of the Book of Wealth']],
      ideas: [['al-kindi', 'Al-Kindi', 'Philosopher of the Arabs'], ['al-ghazali', 'Al-Ghazali', 'Teacher at the Nizamiyya'], ['the-brethren-of-purity', 'The Brethren of Purity', 'Scholars of Basra']],
    },
  },
};
if (typeof module !== 'undefined') module.exports = PHONE_CAMPAIGNS;
