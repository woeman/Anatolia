// themes.js: how each campaign looks. Nothing here changes rules.
// Biomes are stylised: they follow each map's regions, its highland flag and each territory's product,
// so the board reads as the right kind of country. They are not survey-accurate land cover.

const BIOMES = {
  lush:      { a: '#6f8d3f', b: '#93a653', trees: { broad: .55, conifer: .3, cypress: .15 }, dens: .42, hills: .3 },
  forest:    { a: '#4f7034', b: '#6f8a42', trees: { conifer: .6, broad: .4 }, dens: .9, hills: .45 },
  olive:     { a: '#97994f', b: '#bba763', trees: { cypress: .35, olive: .45, broad: .2 }, dens: .36, hills: .45 },
  steppe:    { a: '#b5a05c', b: '#cdb877', trees: { broad: .7, conifer: .3 }, dens: .07, hills: .35 },
  highland:  { a: '#8e8752', b: '#a99a66', trees: { conifer: .75, broad: .25 }, dens: .16, hills: .7 },
  arid:      { a: '#c0a066', b: '#d6b97f', trees: { palm: .5, olive: .5 }, dens: .06, hills: .3 },
  desert:    { a: '#d3b682', b: '#e2c994', trees: { palm: 1 }, dens: .02, hills: .2 },
  paddy:     { a: '#7ea24a', b: '#9cb65e', trees: { broad: .7, conifer: .3 }, dens: .28, hills: .25 },
  emerald:   { a: '#5e9545', b: '#83ae57', trees: { broad: .8, conifer: .2 }, dens: .26, hills: .35 },
  temperate: { a: '#6b8f43', b: '#8ea657', trees: { broad: .7, conifer: .3 }, dens: .38, hills: .3 },
  moor:      { a: '#7e8350', b: '#98925f', trees: { conifer: .8, broad: .2 }, dens: .12, hills: .7 },
  alpine:    { a: '#5f7a44', b: '#8a8a5a', trees: { conifer: 1 }, dens: .55, hills: .8 },
  plateau:   { a: '#a39167', b: '#bba878', trees: { conifer: 1 }, dens: .03, hills: .6 },
  subtropic: { a: '#5f8f3c', b: '#86a84e', trees: { broad: .6, palm: .25, conifer: .15 }, dens: .55, hills: .4 },
};

// roof/wall palettes for settlements, and landmark styles for key territories
const BUILD = {
  terracotta: { wall: '#e8d9b8', roof: '#b4532d', roof2: '#9a4426', tower: '#cfc2a4', top: 'cone', stone: '#d4c6a6' },
  slate:      { wall: '#ddd5c4', roof: '#55606b', roof2: '#47505a', tower: '#bdb5a6', top: 'crenel', stone: '#b8b0a0' },
  thatch:     { wall: '#ece2c8', roof: '#b99a5c', roof2: '#a5874e', tower: '#c2b9a5', top: 'crenel', stone: '#bdb39f' },
  mud:        { wall: '#d8bf91', roof: '#c4a677', roof2: '#b0935f', tower: '#cdb486', top: 'flat', stone: '#ccb184', flat: 1 },
  tile:       { wall: '#ece4d2', roof: '#4b5059', roof2: '#3d4249', tower: '#d9cfba', top: 'pagoda', stone: '#c9c0ad' },
  timber:     { wall: '#e9dfca', roof: '#7a5638', roof2: '#674630', tower: '#cbbfa8', top: 'crenel', stone: '#bfb4a0' },
};

// per-campaign theme: region biomes, building style, landmark, interface accent
const THEMES = {
  tur: { biome: { MAR: 'lush', AEG: 'olive', MED: 'olive', CA: 'steppe', BS: 'forest', E: 'highland', SE: 'arid' }, build: 'terracotta', landmark: 'dome', accent: '#7a1f1f', accent2: '#c9a65b', sea: ['#16405f', '#2f7f8f', '#62b3ad'] },
  irq: { biome: { KUR: 'highland', UP: 'steppe', CEN: 'arid', SOU: 'desert' }, build: 'mud', landmark: 'ziggurat', accent: '#1f4f7a', accent2: '#c9a65b', sea: ['#17405a', '#2c7c86', '#5fb0a6'] },
  chn: { biome: { N: 'steppe', NE: 'temperate', E: 'paddy', C: 'lush', S: 'subtropic', SW: 'plateau', NW: 'desert' }, build: 'tile', landmark: 'pagoda', accent: '#8f2a1d', accent2: '#c9a65b', sea: ['#173d58', '#2b7884', '#5eaaa3'] },
  usa: { biome: { NEN: 'forest', MA: 'temperate', ENC: 'temperate', WNC: 'steppe', SA: 'lush', ESC: 'temperate', WSC: 'arid', MTN: 'highland', PAC: 'olive' }, build: 'timber', landmark: 'capitol', accent: '#23406b', accent2: '#c9a65b', sea: ['#163a5a', '#2a7486', '#5ca8a8'] },
  jpn: { biome: { HKD: 'forest', THK: 'forest', KNT: 'paddy', CHB: 'alpine', KNS: 'paddy', CHG: 'lush', SHK: 'forest', KYU: 'subtropic' }, build: 'tile', landmark: 'pagoda', accent: '#7a1f2a', accent2: '#c9a65b', sea: ['#143a5c', '#28728a', '#58a6ab'] },
  irl: { biome: { ULS: 'emerald', MUN: 'emerald', LEI: 'emerald', CON: 'moor' }, build: 'thatch', landmark: 'spire', accent: '#1f5a3a', accent2: '#c9a65b', sea: ['#1a3a52', '#2c6f80', '#5a9fa0'] },
  gbr: { biome: { NE: 'temperate', NW: 'temperate', YH: 'temperate', EM: 'temperate', WM: 'temperate', EE: 'temperate', LSE: 'temperate', SW: 'emerald', WAL: 'moor', NI: 'emerald', SHI: 'moor', SNE: 'moor', SCE: 'temperate', SWE: 'moor', SSO: 'moor' }, build: 'slate', landmark: 'spire', accent: '#2a3f6e', accent2: '#c9a65b', sea: ['#1a3a52', '#2c6f80', '#5a9fa0'] },
  pak: { biome: { PUN: 'paddy', SIN: 'arid', KPK: 'highland', BAL: 'desert', NOR: 'alpine' }, build: 'mud', landmark: 'dome', accent: '#1f5a3e', accent2: '#c9a65b', sea: ['#173f5a', '#2c7b86', '#60ada6'] },
};
const themeOf = id => THEMES[id] || THEMES.tur;

// what a territory's real product suggests for its scenery (purely visual)
const PROD_FX = [
  ['paddy', /rice|tatami/i],
  ['tea', /\btea\b|oolong/i],
  ['flowers', /rose|flower|indigo|bonsai/i],
  ['vine', /grape|wine|sultana|vineyard/i],
  ['palm', /date|coconut|pineapple|mango/i],
  ['orchard', /apple|fig|olive|hazelnut|apricot|pistachio|lemon|orange|peach|cherr|pear|plum|mandarin|pomegranate|kinnow|goji|raspberr|cider|strawberr|nut\b|ume/i],
  ['fields', /wheat|barley|corn|maize|cotton|sunflower|potato|tobacco|soybean|sugar|peanut|chickpea|watermelon|pepper|chile|garlic|hops|beet|mushroom|crops/i],
  ['pasture', /livestock|dairy|cheese|wool|cattle|sheep|beef|butter|angora|past[iı]rma|milk|lamb|cream|bacon|racehorse|poultry|turkeys|yak|honey|tweed|cashmere|venison/i],
  ['forest', /timber|forestry|pine|peat|maple|shiitake|paper/i],
  ['quarry', /marble|copper|chrom|coal|iron|gold|silver|salt|meerschaum|limestone|granite|quarr|slate|\btin\b|lead|nickel|uranium|phosphate|potash|rare earth|emerald|gem|sapphire|stone|graphite|fuller|cement|brick|oil|gas|steel|hydropower/i],
  ['urban', /trade|tourism|textile|finance|port|shipbuild|tech|\bcars?\b|car making|electronic|insurance|charter|biotech|pharma|music|film|science|service|casino|semiconductor|jewel|ceramic|porcelain|carpet|cloth|silk|linen|lace|shirt|pottery|glass|crystal|knives|ironware|sauce|biscuit|whisky|brew|sake|baijiu|bourbon|udon|miso|natto|shoes|furniture|ink|denim|thread|explosive|tyre|refin|dockyard|resort|mill|knitwear|bangles|sports|medicine|eyeglass|frames|small goods|dye/i],
  ['fish', /fish|anchov|oyster|shrimp|lobster|crab|kipper|salmon|seaweed|pearl|bonito|puffer/i],
];
function prodFx(pr) { const s = new Set(); for (const [k, re] of PROD_FX) if (re.test(pr)) s.add(k); return s; }
