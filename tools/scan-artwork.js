#!/usr/bin/env node
// scan-artwork.js: the artwork pipeline. Run it after adding, renaming or removing any image in assets/.
//
//   node tools/scan-artwork.js           regenerate js/artwork-registry.js, assets/manifest.json and ARTWORK-COVERAGE.md
//   node tools/scan-artwork.js --check   only report problems; exits 1 if any (use before shipping)
//
// What it does:
//  1. Lists every artwork slot the game has, straight from the game data: every historical character
//     (one stable id per person, shared by every campaign they appear in), every house, every campaign,
//     every event, every research discovery and every resource.
//  2. Looks for files in assets/<folder>/<id>/ (and campaign variants in assets/<folder>/<id>/<campaign>/).
//  3. Marks each slot final, concept, or fallback (the drawn SVG the game already has), and writes the
//     runtime registry the game reads. Nothing is guessed: a file only attaches to the id whose folder it is in,
//     and a folder whose name is not a real id is reported as an error, never matched to someone "close".
// See ARTWORK-SPEC.md for sizes and naming.
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = path.resolve(__dirname, '..'), A = path.join(R, 'assets');
const CHECK = process.argv.includes('--check');

// ---------- load the game data (maps and rules) without a browser ----------
const ctx = { window: {}, document: { addEventListener() { }, querySelector() { return null; } }, localStorage: { getItem() { return null; }, setItem() { } }, console, setTimeout, clearTimeout, atob: s => Buffer.from(s, 'base64').toString('binary'), $: () => null, esc: s => s };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(R, 'js/maps.js'), 'utf8') + '\n' + fs.readFileSync(path.join(R, 'js/roster.js'), 'utf8') + '\n;this.__MAPS = MAPS;', ctx);
const eng = fs.readFileSync(path.join(R, 'js/engine.js'), 'utf8'), cut = eng.indexOf('// ---------- online');
vm.runInContext((cut > 0 ? eng.slice(0, cut) : eng) + '\n;this.__E = { council, slug, TECH, RES, RN };', ctx);
const { council, slug, TECH, RES, RN } = ctx.__E, MAPS = ctx.__MAPS;
const SPEC = require(path.join(R, 'js/artwork-spec.js'));

// ---------- every slot the game can show ----------
const subjects = []; // { kind, id, name, campaigns:[], detail }
const chars = new Map();
for (const m of Object.keys(MAPS)) {
  const C = council(m);
  for (const [seat, list] of [['Treasurer', C.treas], ['Marshal', C.marsh], ['Chancellor', C.ch]]) for (const x of list) {
    const id = slug(x.name); if (!chars.has(id)) chars.set(id, { kind: 'character', id, name: x.name, campaigns: [], seats: [] });
    const c = chars.get(id); if (!c.campaigns.includes(m)) c.campaigns.push(m); c.seats.push(`${m}:${seat}`);
  }
}
subjects.push(...[...chars.values()].sort((a, b) => a.id.localeCompare(b.id)));
for (const m of Object.values(MAPS)) for (const h of m.houses) subjects.push({ kind: 'house', id: h.id, name: h.name, campaigns: [m.id], detail: `${m.name}, capital ${h.cap}` });
for (const m of Object.values(MAPS)) subjects.push({ kind: 'campaign', id: m.id, name: m.name, campaigns: [m.id], detail: m.title });
const EVN = { dis: 'Disaster', ban: 'Raiders', har: 'Harvest', tra: 'Trade boom' };
for (const m of Object.values(MAPS)) for (const k of Object.keys(m.ev || {})) { const v = m.ev[k]; subjects.push({ kind: 'event', id: `${m.id}-${k}`, name: `${EVN[k] || k}: ${Array.isArray(v) ? v[0] : v}`, campaigns: [m.id] }); }
// historical moments (js/chronicle.js) can each have a painting of their own; until then they reuse the event above
{ const ch = fs.readFileSync(path.join(R, 'js/chronicle.js'), 'utf8'), C = vm.runInNewContext(ch.slice(ch.indexOf('const CHRONICLE'), ch.indexOf('// ---------- rules')) + '\n;CHRONICLE', {});
  for (const [m, list] of Object.entries(C)) for (const c of list) subjects.push({ kind: 'event', id: `${m}-${c.id}`, name: `Historical moment: ${c.n} (${c.y})`, campaigns: [m], detail: `until painted, shows the ${EVN[c.art]} picture` }); }
for (const t of TECH) subjects.push({ kind: 'research', id: t.id, name: t.n, campaigns: [], detail: `${t.t === 'pro' ? 'Progress' : 'Ideas'} tier ${t.tier}` });
const RSLUG = { F: 'food', M: 'materials', G: 'gold' };
for (const r of RES) subjects.push({ kind: 'resource', id: RSLUG[r], name: RN[r], campaigns: [] });
const ids = {}; for (const s of subjects) { (ids[s.kind] = ids[s.kind] || new Set()).add(s.id); }

// ---------- look for files ----------
const IMG = /\.(webp|avif|png|jpe?g)$/i, problems = [], warnings = [];
const readMeta = dir => { const f = path.join(dir, 'meta.json'); if (!fs.existsSync(f)) return {}; try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { problems.push(`${path.relative(R, f)}: not valid JSON (${e.message})`); return {}; } };
const rel = f => path.relative(R, f).split(path.sep).join('/');
function slotsIn(dir, kind, where) {
  const out = {}; if (!fs.existsSync(dir)) return out;
  for (const f of fs.readdirSync(dir)) {
    const full = path.join(dir, f); if (fs.statSync(full).isDirectory() || !IMG.test(f)) continue;
    const m = f.match(/^([a-z]+)(?:-(\d+))?\.(\w+)$/i);
    if (!m || !SPEC.kinds[kind].slots[m[1]]) { problems.push(`${where}/${f}: not a known slot name for a ${kind} (expected ${Object.keys(SPEC.kinds[kind].slots).join(', ')})`); continue; }
    const s = out[m[1]] = out[m[1]] || { files: [] }; s.files.push({ src: rel(full), w: m[2] ? +m[2] : 0 });
  }
  for (const [k, s] of Object.entries(out)) {
    s.files.sort((a, b) => a.w - b.w); const big = s.files[s.files.length - 1];
    s.src = big.src; if (s.files.length > 1 && s.files.every(x => x.w)) s.srcset = s.files.map(x => `${x.src} ${x.w}w`).join(', ');
    delete s.files;
  }
  return out;
}
const registry = {};
for (const [kind, K] of Object.entries(SPEC.kinds)) {
  const base = path.join(A, K.folder); if (!fs.existsSync(base)) continue;
  for (const id of fs.readdirSync(base)) {
    const dir = path.join(base, id); if (!fs.statSync(dir).isDirectory()) continue;
    if (!ids[kind] || !ids[kind].has(id)) { problems.push(`assets/${K.folder}/${id}: "${id}" is not a ${kind} id in the game, so nothing will use it. Check the spelling against ARTWORK-COVERAGE.md.`); continue; }
    const e = { status: 'final', ...readMeta(dir), slots: slotsIn(dir, kind, `assets/${K.folder}/${id}`), variants: {} };
    for (const sub of fs.readdirSync(dir)) {
      const sd = path.join(dir, sub); if (!fs.statSync(sd).isDirectory()) continue;
      if (!MAPS[sub]) { problems.push(`assets/${K.folder}/${id}/${sub}: variant folders must be named after a campaign (${Object.keys(MAPS).join(', ')})`); continue; }
      const v = { ...readMeta(sd), slots: slotsIn(sd, kind, `assets/${K.folder}/${id}/${sub}`) };
      if (Object.keys(v.slots).length) e.variants[sub] = v;
    }
    if (!['final', 'concept'].includes(e.status)) problems.push(`assets/${K.folder}/${id}/meta.json: status must be "final" or "concept"`);
    if (!Object.keys(e.slots).length && !Object.keys(e.variants).length) { warnings.push(`assets/${K.folder}/${id}: folder has no images yet`); continue; }
    if (!e.alt) warnings.push(`assets/${K.folder}/${id}: no "alt" text in meta.json (describe the image for screen readers)`);
    for (const r of K.required || []) if (!e.slots[r] && !Object.values(e.variants).some(v => v.slots[r])) warnings.push(`assets/${K.folder}/${id}: missing the "${r}" image; the drawn fallback is used there`);
    registry[`${kind}:${id}`] = e;
  }
}

// ---------- coverage ----------
const status = s => { const e = registry[`${s.kind}:${s.id}`]; return !e ? 'fallback' : e.status; };
const manifest = subjects.map(s => { const e = registry[`${s.kind}:${s.id}`]; return { key: `${s.kind}:${s.id}`, ...s, status: status(s), slots: e ? Object.keys(e.slots) : [], variants: e ? Object.keys(e.variants) : [], fallback: SPEC.kinds[s.kind].fallback, folder: `assets/${SPEC.kinds[s.kind].folder}/${s.id}/` }; });
const count = {}; for (const m of manifest) { const c = count[m.kind] = count[m.kind] || { total: 0, final: 0, concept: 0, fallback: 0 }; c.total++; c[m.status]++; }
const roster = Object.keys(MAPS).reduce((n, m) => { const C = council(m); return n + C.treas.length + C.marsh.length + C.ch.length; }, 0);

if (!CHECK) {
  fs.writeFileSync(path.join(R, 'js/artwork-registry.js'), `// GENERATED by tools/scan-artwork.js on ${new Date().toISOString().slice(0, 10)}. Do not edit by hand: add files under assets/ and re-run the tool.\n// Only images that exist are listed; everything else uses the game's drawn fallback art.\nconst ART_REGISTRY = ${JSON.stringify(registry, null, 1)};\n`);
  fs.writeFileSync(path.join(A, 'manifest.json'), JSON.stringify({ generated: new Date().toISOString(), note: 'Master artwork manifest, generated by tools/scan-artwork.js from the game data and the files in assets/. status: final (commissioned), concept (concept-pack art in use until final art arrives) or fallback (no image: the drawn SVG is shown, and labelled as such).', counts: { rosterEntries: roster, ...count }, spec: SPEC.kinds, items: manifest }, null, 1));
  const L = [];
  L.push('# Artwork coverage', '', `Generated by \`node tools/scan-artwork.js\` from the game data and the files in \`assets/\`. Re-run it after adding art. Sizes and naming are in ARTWORK-SPEC.md.`, '');
  L.push(`The game has **${count.character.total} unique historical characters** across **${roster} council roster entries** in 8 campaigns (${[...chars.values()].filter(c => c.campaigns.length > 1).length} of them appear in more than one campaign, and share one portrait), plus ${count.house.total} houses, ${count.campaign.total} campaigns, ${count.event.total} events, ${count.research.total} research discoveries and ${count.resource.total} resources.`, '');
  L.push('| Kind | Total | Final | Concept | Fallback (drawn) |', '| --- | --- | --- | --- | --- |');
  for (const [k, c] of Object.entries(count)) L.push(`| ${k} | ${c.total} | ${c.final} | ${c.concept} | ${c.fallback} |`);
  if (problems.length || warnings.length) { L.push('', '## Problems to fix', ''); for (const p of problems) L.push(`- **Error:** ${p}`); for (const w of warnings) L.push(`- ${w}`); }
  for (const kind of Object.keys(SPEC.kinds)) {
    const K = SPEC.kinds[kind]; L.push('', `## ${K.title}`, '', `Folder: \`assets/${K.folder}/<id>/\`. Images: ${Object.entries(K.slots).map(([n, s]) => `\`${n}\` (${s.size})`).join(', ')}.`, '');
    L.push('| id | Name | Campaigns | Status | Images |', '| --- | --- | --- | --- | --- |');
    for (const m of manifest.filter(x => x.kind === kind)) L.push(`| \`${m.id}\` | ${m.name.replace(/\|/g, '/')}${m.detail ? ` <br><small>${m.detail.replace(/\|/g, '/')}</small>` : ''} | ${m.campaigns.join(', ')} | ${m.status} | ${[...m.slots, ...m.variants.map(v => v + ' variant')].join(', ') || '–'} |`);
  }
  fs.writeFileSync(path.join(R, 'ARTWORK-COVERAGE.md'), L.join('\n') + '\n');
}
console.log(`${count.character.total} characters (${roster} roster entries), ${count.house.total} houses, ${count.campaign.total} campaigns, ${count.event.total} events, ${count.research.total} research, ${count.resource.total} resources`);
for (const [k, c] of Object.entries(count)) console.log(`  ${k.padEnd(10)} final ${c.final}, concept ${c.concept}, fallback ${c.fallback}`);
for (const p of problems) console.log('ERROR   ' + p);
for (const w of warnings) console.log('warning ' + w);
if (CHECK && problems.length) process.exit(1);
