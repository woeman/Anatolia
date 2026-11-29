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
  desert:    { a: '#d3b682', b: '#e2c994', trees: { palm: .5, scrub: .3, tamarisk: .2 }, dens: .06, hills: .35, dunes: 1 },
  paddy:     { a: '#7ea24a', b: '#9cb65e', trees: { broad: .7, conifer: .3 }, dens: .28, hills: .25 },
  emerald:   { a: '#5e9545', b: '#83ae57', trees: { broad: .8, conifer: .2 }, dens: .26, hills: .35 },
  temperate: { a: '#6b8f43', b: '#8ea657', trees: { broad: .7, conifer: .3 }, dens: .38, hills: .3 },
  moor:      { a: '#7e8350', b: '#98925f', trees: { conifer: .8, broad: .2 }, dens: .12, hills: .7 },
  alpine:    { a: '#5f7a44', b: '#8a8a5a', trees: { conifer: 1 }, dens: .55, hills: .8 },
  plateau:   { a: '#a39167', b: '#bba878', trees: { conifer: 1 }, dens: .03, hills: .6 },
  subtropic: { a: '#5f8f3c', b: '#86a84e', trees: { broad: .6, palm: .25, conifer: .15 }, dens: .55, hills: .4 },
  // landscapes that only some countries have, given to single provinces below
  marsh:     { a: '#71825a', b: '#8a9566', trees: { reed: .65, palm: .35 }, dens: .34, hills: 0, pools: .42 },   // the Mesopotamian marshes
  bayou:     { a: '#5f7748', b: '#76885a', trees: { broad: .45, reed: .35, cypress: .2 }, dens: .5, hills: 0, pools: .3 },
  alluvial:  { a: '#9b9a62', b: '#b5a872', trees: { palm: .75, broad: .25 }, dens: .1, hills: .05 },               // irrigated river plain, date groves
  indus:     { a: '#8f9a5a', b: '#aaa86c', trees: { broad: .75, palm: .25 }, dens: .1, hills: .05 },               // the canal-fed plains of Punjab and Sindh
  prairie:   { a: '#a9a463', b: '#c0b77a', trees: { broad: 1 }, dens: .03, hills: .15 },
  drylands:  { a: '#a99a76', b: '#bfae88', trees: { scrub: 1 }, dens: .14, hills: .45 },                         // sagebrush and mesquite country
  redrock:   { a: '#b27c58', b: '#c59670', trees: { scrub: .7, cactus: .3 }, dens: .1, hills: .65, mesa: 1 },    // the canyon and mesa Southwest
  tundra:    { a: '#7f8770', b: '#99a08a', trees: { conifer: 1 }, dens: .1, hills: .5 },
  tropical:  { a: '#4f8040', b: '#6c9a4c', trees: { palm: .55, broad: .45 }, dens: .55, hills: .45 },
  pnw:       { a: '#4a6a3c', b: '#62804a', trees: { conifer: .9, broad: .1 }, dens: .85, hills: .5 },             // Pacific Northwest rainforest
  karst:     { a: '#5d8a45', b: '#7a9c55', trees: { broad: .7, conifer: .3 }, dens: .45, hills: .9, karst: 1 },  // the limestone towers of Guangxi and Guizhou
  burren:    { a: '#a3a394', b: '#b6b5a4', trees: { broad: 1 }, dens: .03, hills: .3 },                           // bare limestone pavement in Clare
  bog:       { a: '#7c7a52', b: '#8f8a5e', trees: { broad: .5, conifer: .5 }, dens: .05, hills: .05, pools: .12, peat: 1 },
  loess:     { a: '#b9a06a', b: '#c9b27c', trees: { broad: .6, poplar: .4 }, dens: .06, hills: .6 },             // the yellow loess plateau
  grassland: { a: '#93a05a', b: '#a9b06a', trees: { broad: 1 }, dens: .02, hills: .4 },                           // the Mongolian steppe
  gobi:      { a: '#cfa874', b: '#dcbd88', trees: { saxaul: .45, tamarisk: .35, poplar: .2 }, dens: .22, hills: .45, dunes: 1 },               // Taklamakan and Gobi, with poplar oases
};
// how much the painted land is toned down: sat is the colour kept (1 = as painted), dim the brightness kept
const LAND_TONE = { sat: 0.84, dim: 0.9 };
function muteHex(h, k = 1) {
  const r = parseInt(h.slice(1, 3), 16), g = parseInt(h.slice(3, 5), 16), b = parseInt(h.slice(5, 7), 16), l = 0.3 * r + 0.59 * g + 0.11 * b;
  const s = 1 - (1 - LAND_TONE.sat) * k, d = 1 - (1 - LAND_TONE.dim) * k, f = v => Math.max(0, Math.min(255, Math.round((l + (v - l) * s) * d))).toString(16).padStart(2, '0');
  return '#' + f(r) + f(g) + f(b);
}

// roof/wall palettes for settlements, and landmark styles for key territories
const BUILD = {
  terracotta: { wall: '#e8d9b8', roof: '#b4532d', roof2: '#9a4426', tower: '#cfc2a4', top: 'cone', stone: '#d4c6a6', walls: ['#e8d9b8', '#efe9dc', '#d9c7a4'] },
  slate:      { wall: '#ddd5c4', roof: '#55606b', roof2: '#47505a', tower: '#bdb5a6', top: 'crenel', stone: '#b8b0a0', walls: ['#ddd5c4', '#b46a50', '#d6bf8c'], roofs: ['#55606b', '#47505a', '#9a5a40'] },
  thatch:     { wall: '#ece2c8', roof: '#b99a5c', roof2: '#a5874e', tower: '#c2b9a5', top: 'crenel', stone: '#bdb39f', walls: ['#efe9dc', '#ece2c8'], roofs: ['#b99a5c', '#a5874e', '#55606b'] },
  mud:        { wall: '#d8bf91', roof: '#c4a677', roof2: '#b0935f', tower: '#cdb486', top: 'flat', stone: '#ccb184', flat: 1, walls: ['#d8bf91', '#cfb17f', '#e0cba2'] },
  // Mughal and Punjabi brick, with white domed kiosks on the towers
  brick:      { wall: '#c58c66', roof: '#cfa77d', roof2: '#bb9068', tower: '#b9704f', top: 'chhatri', stone: '#b5714f', flat: 1, walls: ['#c58c66', '#b9785a', '#d8b58c'] },
  // Chinese: grey brick and whitewash under hipped grey tile roofs with upturned ridges, red doors
  tile:       { wall: '#d9d6cf', roof: '#4b5059', roof2: '#3d4249', tower: '#b9b4aa', top: 'pagoda', stone: '#9e9a92', east: 'chn', trim: '#9b3b2b', walls: ['#d9d6cf', '#eeece6', '#a9a69f'] },
  // Japanese: white plaster over dark timber, deep eaves of dark tile
  wa:         { wall: '#ebe5d8', roof: '#3a3f47', roof2: '#2f343b', tower: '#efeae0', top: 'pagoda', stone: '#a59e90', east: 'jpn', trim: '#5a4330', walls: ['#ebe5d8', '#d9cdb8'] },
  timber:     { wall: '#ece9e0', roof: '#5f5d5a', roof2: '#4f4d4a', tower: '#cbbfa8', top: 'crenel', stone: '#bfb4a0', walls: ['#ece9e0', '#e4dccb', '#a85a44'] },
};

// per-campaign theme: region biomes, building style, landmark, interface accent
const THEMES = {
  tur: { biome: { MAR: 'lush', AEG: 'olive', MED: 'olive', CA: 'steppe', BS: 'forest', E: 'highland', SE: 'arid' }, build: 'terracotta', landmark: 'dome', accent: '#7a1f1f', accent2: '#c9a65b', sea: ['#16405f', '#2f7f8f', '#62b3ad'] },
  irq: { biome: { KUR: 'highland', UP: 'steppe', CEN: 'arid', SOU: 'desert' }, build: 'mud', landmark: 'ziggurat', accent: '#1f4f7a', accent2: '#c9a65b', sea: ['#17405a', '#2c7c86', '#5fb0a6'] },
  chn: { biome: { N: 'steppe', NE: 'temperate', E: 'paddy', C: 'lush', S: 'subtropic', SW: 'plateau', NW: 'desert' }, build: 'tile', landmark: 'hall', accent: '#8f2a1d', accent2: '#c9a65b', sea: ['#173d58', '#2b7884', '#5eaaa3'] },
  usa: { biome: { NEN: 'forest', MA: 'temperate', ENC: 'temperate', WNC: 'steppe', SA: 'lush', ESC: 'temperate', WSC: 'arid', MTN: 'highland', PAC: 'olive' }, build: 'timber', landmark: 'capitol', accent: '#23406b', accent2: '#c9a65b', sea: ['#163a5a', '#2a7486', '#5ca8a8'] },
  jpn: { biome: { HKD: 'forest', THK: 'forest', KNT: 'paddy', CHB: 'alpine', KNS: 'paddy', CHG: 'lush', SHK: 'forest', KYU: 'subtropic' }, build: 'wa', landmark: 'pagoda', accent: '#7a1f2a', accent2: '#c9a65b', sea: ['#143a5c', '#28728a', '#58a6ab'] },
  irl: { biome: { ULS: 'emerald', MUN: 'emerald', LEI: 'emerald', CON: 'moor' }, build: 'thatch', landmark: 'spire', accent: '#1f5a3a', accent2: '#c9a65b', sea: ['#1a3a52', '#2c6f80', '#5a9fa0'] },
  gbr: { biome: { NE: 'temperate', NW: 'temperate', YH: 'temperate', EM: 'temperate', WM: 'temperate', EE: 'temperate', LSE: 'temperate', SW: 'emerald', WAL: 'moor', NI: 'emerald', SHI: 'moor', SNE: 'moor', SCE: 'temperate', SWE: 'moor', SSO: 'moor' }, build: 'slate', landmark: 'spire', accent: '#2a3f6e', accent2: '#c9a65b', sea: ['#1a3a52', '#2c6f80', '#5a9fa0'] },
  pak: { biome: { PUN: 'paddy', SIN: 'arid', KPK: 'highland', BAL: 'desert', NOR: 'alpine' }, build: 'brick', landmark: 'mughal', accent: '#1f5a3e', accent2: '#c9a65b', sea: ['#173f5a', '#2c7b86', '#60ada6'] },
};
// the land of single provinces, where it differs from its region (applied after the highland rule, so it wins)
const PROV_LAND = {
  tur: { Edirne: 'temperate', 'Kırklareli': 'temperate', 'Tekirdağ': 'temperate', Afyonkarahisar: 'steppe', 'Uşak': 'steppe', 'Kütahya': 'steppe', Burdur: 'steppe', Isparta: 'lush',
    'Çorum': 'steppe', Amasya: 'lush', Tokat: 'lush', Bayburt: 'highland', 'Gümüşhane': 'highland', 'Şırnak': 'highland', Siirt: 'highland', 'Iğdır': 'arid', Konya: 'steppe', Aksaray: 'steppe' },
  irq: { Nineveh: 'steppe', Kirkuk: 'steppe', Saladin: 'arid', Anbar: 'desert', Muthanna: 'desert', Najaf: 'arid', Karbala: 'alluvial', Diyala: 'alluvial', Baghdad: 'alluvial', Wasit: 'alluvial',
    Babil: 'alluvial', Qadisiyyah: 'alluvial', 'Dhi Qar': 'marsh', Maysan: 'marsh', Basra: 'marsh' },
  chn: { Beijing: 'temperate', Tianjin: 'temperate', Hebei: 'temperate', Shanxi: 'loess', Shaanxi: 'loess', Ningxia: 'loess', 'Inner Mongolia': 'grassland', Gansu: 'gobi', Xinjiang: 'gobi',
    Qinghai: 'plateau', Tibet: 'plateau', Sichuan: 'lush', Chongqing: 'lush', Guizhou: 'karst', Guangxi: 'karst', Yunnan: 'subtropic', Hainan: 'tropical', Shandong: 'temperate', Henan: 'temperate',
    Heilongjiang: 'forest', Jiangxi: 'lush', Fujian: 'subtropic', Taiwan: 'subtropic' },
  usa: { Maine: 'forest', 'New Hampshire': 'forest', Vermont: 'forest', 'West Virginia': 'forest', Michigan: 'forest', Wisconsin: 'forest', Minnesota: 'forest', Pennsylvania: 'temperate',
    Kansas: 'prairie', Nebraska: 'prairie', 'North Dakota': 'prairie', 'South Dakota': 'prairie', Oklahoma: 'prairie', Iowa: 'temperate', Missouri: 'temperate', Texas: 'drylands',
    Louisiana: 'bayou', Florida: 'subtropic', Mississippi: 'lush', Alabama: 'lush', Arkansas: 'lush', Arizona: 'redrock', 'New Mexico': 'redrock', Utah: 'redrock', Nevada: 'drylands',
    Colorado: 'alpine', Wyoming: 'highland', Montana: 'highland', Idaho: 'alpine', California: 'olive', Oregon: 'pnw', Washington: 'pnw', Alaska: 'tundra', Hawaii: 'tropical' },
  jpn: { Hokkaido: 'forest', Okinawa: 'tropical', Tokyo: 'temperate', Kanagawa: 'temperate', Osaka: 'temperate' },
  irl: { Clare: 'burren', Offaly: 'bog', Longford: 'bog', Kildare: 'emerald', Donegal: 'moor', Kerry: 'moor', Wicklow: 'moor', Mayo: 'moor', Galway: 'moor', Roscommon: 'emerald', Leitrim: 'emerald' },
  gbr: { Cumbria: 'moor', Highland: 'moor', 'Argyll and Bute': 'moor', Kent: 'lush', Cornwall: 'emerald', Devon: 'emerald', Lincolnshire: 'temperate', Norfolk: 'temperate', Cambridgeshire: 'temperate' },
  pak: { Bahawalpur: 'desert', 'Dera Ghazi Khan': 'arid', Faisalabad: 'indus', Gujranwala: 'indus', Lahore: 'indus', Multan: 'indus', Sahiwal: 'indus', Sargodha: 'indus', Rawalpindi: 'steppe',
    Karachi: 'arid', Hyderabad: 'indus', Larkana: 'indus', Sukkur: 'indus', 'Shaheed Benazirabad': 'indus', 'Mirpur Khas': 'desert', Peshawar: 'indus', Mardan: 'indus', Bannu: 'arid',
    'Dera Ismail Khan': 'arid', Kohat: 'highland', Hazara: 'forest', Malakand: 'alpine', Quetta: 'plateau', Kalat: 'plateau', Zhob: 'highland', Loralai: 'highland', Nasirabad: 'indus',
    Sibi: 'arid', Makran: 'desert', Rakhshan: 'desert', Islamabad: 'lush', 'Azad Kashmir': 'forest' },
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
