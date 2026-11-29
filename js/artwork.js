// artwork.js: finds the right image for anything the game shows, or says honestly that there is none.
//
// Every subject has a stable id: characters use the slug of their name (the same person in two campaigns is one id
// and shares one portrait), houses use the house id, campaigns the map id, events "<map>-<kind>", research the
// tech id, resources food/materials/gold. Images live in assets/<folder>/<id>/<slot>[-<width>].webp, with optional
// campaign variants in assets/<folder>/<id>/<campaign>/. tools/scan-artwork.js turns those files into ART_REGISTRY.
//
// Rules this file keeps:
//  - Lookups are by exact id only. There is no "nearest match", no seat or ability default, no reuse of another
//    person's picture: a character without a portrait gets their own drawn emblem.
//  - A campaign variant is used in its campaign; everywhere else the subject's main image is used.
//  - Drawn fallbacks are marked data-art="fallback" with a title that says no painting exists yet, so they are
//    never presented as commissioned artwork. A file that fails to load falls back the same way.

const ART_KIND_FOLDER = Object.fromEntries(Object.entries(ART_SPEC.kinds).map(([k, v]) => [k, v.folder]));
const RES_ART = { F: 'food', M: 'materials', G: 'gold' };
const charId = name => slug(String(name || ''));
const artCampaign = () => (typeof MAPD !== 'undefined' && MAPD ? MAPD.id : null);

// one image: { key, kind, id, slot, src, srcset, alt, status, credit, variant } or null
function artFor(kind, id, slot, campaign = artCampaign()) {
  const e = ART_REGISTRY[kind + ':' + id]; if (!e) return null;
  const v = campaign && e.variants && e.variants[campaign], s = (v && v.slots[slot]) || e.slots[slot];
  if (!s) return null;
  const base = v && v.slots[slot] ? { ...e, ...v } : e, meta = { ...base, ...((base.perSlot || {})[slot] || {}) }; // meta.json "perSlot" gives one image its own alt, focus and credit
  return { key: `${kind}:${id}:${slot}${v && v.slots[slot] ? ':' + campaign : ''}`, kind, id, slot, src: s.src, srcset: s.srcset || '', alt: meta.alt || '', status: meta.status || 'final', credit: meta.credit || '', focus: meta.focus || '', variant: v && v.slots[slot] ? campaign : null };
}
// the best image of a person for a round medallion or a card; only ever that person's own images
function portraitFor(name, shape = 'avatar', campaign) {
  const id = charId(name), order = shape === 'avatar' ? ['avatar', 'card', 'full'] : shape === 'card' ? ['card', 'avatar', 'full'] : ['full', 'card', 'avatar'];
  for (const s of order) { const a = artFor('character', id, s, campaign); if (a) return a; }
  return null;
}
const houseScene = (hid, campaign) => artFor('house', hid, 'scene', campaign);
const campaignArt = (mid, slot = 'title') => artFor('campaign', mid, slot, mid);
const eventArt = (mid, kind) => artFor('event', `${mid}-${kind}`, 'image', mid);
const researchArt = tid => artFor('research', tid, 'image');
const resourceArt = r => artFor('resource', RES_ART[r] || r, 'icon');

// compatibility with the phase-2 interface code
const portraitOf = name => portraitFor(name, 'avatar') ? { avatar: portraitFor(name, 'avatar'), card: portraitFor(name, 'card'), name } : null;
const sceneFor = (campaign, house) => house ? houseScene(house, campaign) : campaignArt(campaign, 'title');

// <img> for a resolved image; on error it is replaced by the fallback markup
const ARTFAIL = {}, ART_FAILED = new Set();
let artSeq = 0;
function artImg(a, { cls = '', size = '', fallback = '', eager = false, alt = true } = {}) {
  if (a && a.avatar && !a.src) a = (size === 'card' ? a.card : a.avatar) || a.avatar; // a portraitOf() result
  if (!a || ART_FAILED.has(a.src)) return fallback;
  const id = 'af' + (++artSeq); ARTFAIL[id] = { fallback, src: a.src, key: a.key };
  const ss = a.srcset ? ` srcset="${a.srcset}" sizes="${cls === 'scene' ? '100vw' : '50vw'}"` : '';
  return `<img class="${cls}" src="${a.src}"${ss} alt="${alt ? esc(a.alt || '') : ''}" ${eager ? '' : 'loading="lazy"'} decoding="async"${a.focus ? ` data-focus="${esc(a.focus)}" style="object-position:${esc(a.focus)}"` : ''} data-art="${a.status}" data-art-key="${esc(a.key)}" data-af="${id}" onerror="artFail(this)">`;
}
function artFail(img) {
  const f = ARTFAIL[img.dataset.af]; if (!f) { img.remove(); return; }
  if (!ART_FAILED.has(f.src)) console.warn(`Artwork file missing or unreadable: ${f.src} (${f.key}); using the drawn fallback.`);
  ART_FAILED.add(f.src);
  const t = document.createElement('template'); t.innerHTML = f.fallback || '';
  img.replaceWith(t.content.cloneNode(true));
}
// A painting with a focus point ("x% y%": where the main figure's face is, from meta.json) is cropped so that point
// sits as near the middle of its frame as the painting allows, whatever the frame's shape. Without JS layout yet,
// the inline object-position above already keeps the point inside the frame.
function fitFocus(img) {
  const f = (img.dataset.focus || '').match(/([\d.]+)%\s+([\d.]+)%/); if (!f || !img.naturalWidth || !img.clientWidth || !img.clientHeight) return;
  const ri = img.naturalWidth / img.naturalHeight, rb = img.clientWidth / img.clientHeight;
  const axis = (p, vis) => { if (vis >= 0.999) return 50; const t = Math.max(0, Math.min(1 - vis, p - vis / 2)); return t / (1 - vis) * 100; };
  const x = rb < ri ? axis(f[1] / 100, rb / ri) : 50, y = rb > ri ? axis(f[2] / 100, ri / rb) : 50;
  img.style.objectPosition = `${x.toFixed(1)}% ${y.toFixed(1)}%`;
}
const FOCUS_RO = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(es => { for (const e of es) fitFocus(e.target); }) : null;
function watchFocus(root = document) {
  for (const img of root.querySelectorAll('img[data-focus]')) {
    if (img.__focus) continue; img.__focus = true;
    if (img.complete) fitFocus(img); else img.addEventListener('load', () => fitFocus(img), { once: true });
    if (FOCUS_RO) FOCUS_RO.observe(img);
  }
}
if (typeof MutationObserver !== 'undefined') new MutationObserver(() => watchFocus()).observe(document.documentElement, { childList: true, subtree: true });

// wrap drawn art so it is never mistaken for a painting
const FBN = { character: 'emblem', house: 'banner', campaign: 'scene' };
function fallbackArt(html, kind, name) {
  const what = FBN[kind] || 'illustration';
  return `<span class="art-fb" data-art="fallback" title="${esc(`Drawn ${what}${name ? ' for ' + name : ''}: no painting has been made yet`)}">${html}</span>`;
}

// coverage, computed in the browser from the same game data the scanner uses (for Settings › Artwork)
function artCoverage() {
  const rows = [], chars = new Map();
  for (const m of Object.keys(MAPS)) { const C = council(m); for (const x of [...C.treas, ...C.marsh, ...C.ch]) { const id = charId(x.name); if (!chars.has(id)) chars.set(id, { kind: 'character', id, name: x.name, n: 0 }); chars.get(id).n++; } }
  rows.push(...chars.values());
  for (const m of Object.values(MAPS)) { for (const h of m.houses) rows.push({ kind: 'house', id: h.id, name: h.name }); rows.push({ kind: 'campaign', id: m.id, name: m.name }); for (const k of Object.keys(m.ev || {})) rows.push({ kind: 'event', id: `${m.id}-${k}`, name: `${m.name}: ${k}` }); }
  for (const t of TECH) rows.push({ kind: 'research', id: t.id, name: t.n });
  for (const r of RES) rows.push({ kind: 'resource', id: RES_ART[r], name: RN[r] });
  for (const r of rows) { const e = ART_REGISTRY[r.kind + ':' + r.id]; r.status = e ? e.status || 'final' : 'fallback'; r.broken = e ? [...Object.values(e.slots), ...Object.values(e.variants || {}).flatMap(v => Object.values(v.slots))].some(s => ART_FAILED.has(s.src)) : false; }
  const by = {}; for (const r of rows) { const b = by[r.kind] = by[r.kind] || { total: 0, final: 0, concept: 0, fallback: 0, broken: 0, missing: [] }; b.total++; b[r.status]++; if (r.broken) b.broken++; if (r.status === 'fallback') b.missing.push(r.name); }
  const roster = Object.keys(MAPS).reduce((n, m) => { const C = council(m); return n + C.treas.length + C.marsh.length + C.ch.length; }, 0);
  return { by, roster, rows };
}
