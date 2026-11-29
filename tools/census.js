// census.js: count the characters, houses and other things that could carry artwork, straight from the game source.
// Usage: node tools/census.js [--json]
const fs = require('fs'), vm = require('vm'), path = require('path');
const R = path.resolve(__dirname, '..');
const ctx = { window: {}, document: { addEventListener() {}, querySelector() { return null; } }, localStorage: { getItem() { return null; }, setItem() {} }, console, setTimeout, clearTimeout, atob: s => Buffer.from(s, 'base64').toString('binary') };
ctx.$ = () => null; ctx.esc = s => s; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(R + '/js/maps.js', 'utf8') + '\n' + fs.readFileSync(R + '/js/roster.js', 'utf8') + '\n;this.__MAPS = MAPS;', ctx);
const eng = fs.readFileSync(R + '/js/engine.js', 'utf8');
const cut = eng.indexOf('// ---------- online'); // rules and data only; no online/DOM code needed here
vm.runInContext((cut > 0 ? eng.slice(0, cut) : eng) + '\n;this.__E = { council, slug, TECH: typeof TECH !== "undefined" ? TECH : [], RES, RN };', ctx);
const { council, slug, TECH, RES, RN } = ctx.__E, MAPS = ctx.__MAPS;
const roster = [], seen = new Map();
for (const id of Object.keys(MAPS)) {
  const C = council(id);
  for (const [seat, list] of [['treasurer', C.treas], ['marshal', C.marsh], ['chancellor', C.ch]]) for (const x of list) {
    roster.push({ campaign: id, seat, name: x.name, ability: x.id, bio: x.bio });
    const k = slug(x.name); if (!seen.has(k)) seen.set(k, { id: k, name: x.name, bios: new Set(), uses: [] });
    const e = seen.get(k); e.bios.add(x.bio); e.uses.push(id + ':' + seat);
  }
}
const houses = Object.values(MAPS).flatMap(m => m.houses.map(h => ({ id: h.id, campaign: m.id, name: h.name, cap: h.cap })));
const events = Object.values(MAPS).flatMap(m => Object.entries(m.ev || {}).map(([k, v]) => ({ campaign: m.id, kind: k, n: Array.isArray(v) ? v.length : 1 })));
const out = { campaigns: Object.keys(MAPS).length, rosterEntries: roster.length, uniqueCharacters: seen.size, sameNameDifferentBio: [...seen.values()].filter(e => e.bios.size > 1).map(e => e.name), multiCampaign: [...seen.values()].filter(e => new Set(e.uses.map(u => u.split(':')[0])).size > 1).length, houses: houses.length, eventKinds: [...new Set(events.map(e => e.kind))], tech: TECH.length, resources: RES.map(r => RN[r]) };
if (process.argv.includes('--json')) { fs.writeFileSync(R + '/tools/census.json', JSON.stringify({ ...out, characters: [...seen.values()].map(e => ({ id: e.id, name: e.name, uses: e.uses })), houses, roster }, null, 1)); }
console.log(JSON.stringify(out, null, 1));
