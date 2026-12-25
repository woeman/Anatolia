// ---------- map data (swapped by loadMap) ----------
let MAPD, W, H, P, NP, G, REG, REGP, KEYC, FACTIONS, EV, SEA;
const RES = ['F', 'M', 'G'];
const RN = { F: 'Food', M: 'Materials', G: 'Gold' };
function b64(s) { return typeof atob === 'function' ? atob(s) : Buffer.from(s, 'base64').toString('binary'); }
function loadMap(id) {
  MAPD = MAPS[id] || MAPS.tur;
  W = MAPD.W; H = MAPD.H; P = MAPD.p; NP = P.length; REG = MAPD.reg;
  G = new Int16Array(W * H);
  const bin = b64(MAPD.g); let k = 0;
  for (let i = 0; i < bin.length; i += 2) { const v = bin.charCodeAt(i), n = bin.charCodeAt(i + 1), val = v === 255 ? -1 : v; for (let j = 0; j < n; j++) G[k++] = val; }
  REGP = {}; for (const r in REG) REGP[r] = []; P.forEach((p, i) => REGP[p.r].push(i));
  KEYC = MAPD.keys; FACTIONS = MAPD.houses; EV = MAPD.ev; SEA = MAPD.sea;
  const C = council(MAPD.id); TREAS = C.treas; PHIL = C.ch; MARSH = C.marsh;
}
const PI = n => P.findIndex(p => p.n === n);
const isSea = (a, b) => SEA.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
// Treasurer and Chancellor abilities are shared; the people who hold them come from each map
const TABIL = {
  smith: { tx: 'Swap with the bank at 2:1 instead of 3:1, and earn 1 more Gold from each trade pact.' },
  ricardo: { tx: 'Markets pay +2 instead of +1 and cost 1 Gold less.' },
  malthus: { tx: 'Settling costs 1 Food less, but every 7 costs you 2 Food.' },
  keynes: { tx: 'Gain 1 Gold on any roll that pays you nothing.' },
  tax: { tx: '+1 Gold at the start of each turn for every 6 territories you hold.' },
  granary: { tx: 'Raiders never take your stores, and every 7 gives you 1 Food.' },
  interest: { tx: '+1 Gold at the start of each turn, or +2 while you hold 6 or more Gold.' },
  catchup: { tx: 'Gain 1 of your scarcest good at the start of each turn unless you lead the standings.' },
  hayek: { late: 1, tx: '+1 Gold each turn for every 3 markets you hold.' },
  friedman: { late: 1, tx: 'Take loans without Banking, and repay 5 instead of 6.' },
};
const CABIL = {
  hobbes: { tx: 'Conquests settle after 1 turn instead of 3, but your armies cost 1 Food per 10 each turn.' },
  locke: { tx: 'Markets in settled territory pay 1 more, but conquests take 4 turns to settle.' },
  confucius: { tx: 'Your territory never revolts and trade pacts pay you 1 more Gold, but settling costs 1 extra Gold.' },
  machiavelli: { tx: 'Loot 2 Gold from every capture and shrug off broken pacts faster, but conquests take 5 turns to settle.' },
  khaldun: { tx: '+1 to attack and defence while your realm is small; the bond fades as it grows.' },
  concord: { tx: 'Your pacts last 2 rounds longer, and other houses accept your offers more readily.' },
  codifier: { tx: '+1 Influence each turn and conquests settle 1 turn faster, but settling new land costs 1 extra Materials.' },
  virtue: { tx: '+1 Food and +1 Influence at the start of each turn, but −1 to your attack rolls.' },
  mill: { late: 1, tx: '+2 Influence and +1 Innovation each turn.' },
  rousseau: { late: 1, tx: 'Territory you settle starts with 2 armies instead of 1.' },
};
const slug = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const person = AB => ([id, name, bio, ab, sh, w, x]) => ({ id, k: slug(name), name, bio, ab, sh: sh || name, w: !!w, ...(x ? { x: 1 } : {}), ...AB[id] });
// f.treas / f.ch hold the ability (what the code checks); f.tp / f.cp hold which person fills the seat
const PK = { treas: 'tp', ch: 'cp' };
const findP = (list, v) => list.find(x => x.k === v) || list.find(x => x.id === v && !x.late) || list.find(x => x.id === v);
function personOf(f, seat) { if (typeof f === 'number') f = S.f[f]; const list = seat === 'treas' ? TREAS : PHIL; return (f[PK[seat]] && list.find(x => x.k === f[PK[seat]])) || list.find(x => x.id === f[seat]) || list[0]; }
function council(mid) {
  const M = MAPS[mid] || MAPS.tur;
  return { treas: M.treas.map(person(TABIL)), ch: M.phil.map(person(CABIL)), marsh: M.gens.map(([id, name, bio]) => ({ id, name, bio, sh: name, ...ABIL[id] })) };
}
let TREAS = [], PHIL = [];
const ABIL = {
  alex: { ab: 'Blitz', tx: '+1 to every attack roll.' },
  belisarius: { ab: 'Shield wall', tx: '+1 to every defence roll in settled territory.' },
  alp: { ab: 'Levies', tx: 'Raising an army costs no Gold.' },
  mehmed: { ab: 'Siege master', tx: '+2 to attack rolls against capitals and key territory.' },
  pincer: { ab: 'Envelopment', tx: '+1 to attack rolls when two or more of your territories border the target.' },
  momentum: { ab: 'Momentum', tx: 'Armies that capture territory can attack again the same turn.' },
  castle: { ab: 'Stronghold', tx: '+2 to defence rolls in your capitals and key territory.' },
  plunder: { ab: 'Plunder', tx: 'Every capture carries off 3 goods from the loser’s stores.' },
};
let MARSH = [];
// ---------- research trees ----------
const TECH = [
  { id: 'irr', t: 'pro', tier: 1, n: 'Irrigation', tx: '+1 Food at the start of each of your turns.' },
  { id: 'roads', t: 'pro', tier: 1, n: 'Roads', tx: 'Armies stay ready after marching, so they can march again.' },
  { id: 'fort', t: 'pro', tier: 1, n: 'Fortifications', tx: 'Your capitals and key territory defend at +1.' },
  { id: 'port', t: 'pro', tier: 2, req: 'roads', n: 'Ports and trade', tx: '+1 Gold each turn for every 5 territories you hold (at least 1).' },
  { id: 'bank', t: 'pro', tier: 2, req: 'irr', n: 'Banking', tx: 'Take loans: 5 Gold now, repaid 1 Gold a turn for 6 turns. Up to 2 at once.' },
  { id: 'steel', t: 'pro', tier: 2, req: 'fort', n: 'Steel', tx: '+1 to every attack roll.' },
  { id: 'rail', t: 'pro', tier: 3, req: 'port', n: 'Railways', tx: 'Your markets pay 1 more.' },
  { id: 'ins', t: 'pro', tier: 3, req: 'bank', n: 'Insurance', tx: 'Pay a 1 Gold premium each turn; disasters and raiders then take nothing from you. Lloyd’s began in a London coffee house in 1688.' },
  { id: 'ind', t: 'pro', tier: 3, req: 'steel', n: 'Industry', tx: '+1 Materials and +1 Gold at the start of each turn.' },
  { id: 'law', t: 'ide', tier: 1, n: 'Law code', tx: 'Conquests settle 1 turn faster.' },
  { id: 'sch', t: 'ide', tier: 1, n: 'Schools', tx: 'Replace one council member for 3 Gold, once a turn.' },
  { id: 'fest', t: 'ide', tier: 1, n: 'Festivals', tx: '+1 Influence each turn.' },
  { id: 'bur', t: 'ide', tier: 2, req: 'law', n: 'Bureaucracy', tx: 'Unsettled territory still pays when its number rolls.' },
  { id: 'enl', t: 'ide', tier: 2, req: 'sch', n: 'Enlightenment', get tx() { const l = [...TREAS, ...PHIL].filter(x => x.late).map(x => x.sh); return l.length ? `Adds ${l.slice(0, -1).join(', ')} and ${l[l.length - 1]} to your council choices.` : 'Adds new thinkers to your council choices.'; } },
  { id: 'pat', t: 'ide', tier: 2, req: 'fest', n: 'Patronage', tx: '+1 Gold each turn for each settled capital and key territory you hold.' },
  { id: 'con', t: 'ide', tier: 3, req: 'bur', n: 'Constitution', tx: 'Your territory never revolts.' },
  { id: 'uni', t: 'ide', tier: 3, req: 'enl', n: 'Universities', tx: '+2 Innovation each turn.' },
  { id: 'nat', t: 'ide', tier: 3, req: 'pat', n: 'Nationalism', tx: '+1 to every defence roll.' },
];
const TCOST = { 1: 6, 2: 10, 3: 15 };
const hasT = (fi, id) => !!(fi >= 0 && S.f[fi] && S.f[fi].tech && S.f[fi].tech[id]);
const techOK = (fi, t) => !hasT(fi, t.id) && (!t.req || hasT(fi, t.req));
function researchIncome(fi) {
  const f = S.f[fi], mine = ownList(fi).filter(p => !unsettled(p));
  // capped so a sprawling empire cannot research everything
  let IN = 1 + Math.min(4, Math.floor(mine.filter(p => S.pv[p].mk).length / 2)) + mine.filter(isKey).length, IF = 1 + Math.min(4, Math.floor(mine.length / 7)) + Math.floor(mine.filter(isCap).length / 2);
  if (hasT(fi, 'uni')) IN += 2; if (hasT(fi, 'fest')) IF += 1; if (f.ch === 'mill') { IF += 2; IN += 1; } if (f.ch === 'codifier' || f.ch === 'virtue') IF += 1;
  return { IN, IF };
}
function doResearch(fi, id) {
  const f = S.f[fi], t = TECH.find(x => x.id === id); if (!R('research') || !t || !techOK(fi, t)) return false;
  const k = t.t === 'pro' ? 'pin' : 'pif', c = TCOST[t.tier];
  if ((f[k] || 0) < c) return false;
  f[k] -= c; f.tech = f.tech || {}; f.tech[id] = 1;
  log(fi, `§f${fi}§ researched ${t.n}.`); return true;
}
const loanOK = fi => (hasT(fi, 'bank') || S.f[fi].treas === 'friedman') && (S.f[fi].loans || []).length < 2;
function doLoan(fi) {
  if (!loanOK(fi)) return false;
  const f = S.f[fi]; f.loans = f.loans || []; f.loans.push(f.treas === 'friedman' ? 5 : 6); f.res.G += 5;
  log(fi, `§f${fi}§ took a loan of 5 Gold.`); return true;
}
// ---------- diplomacy ----------
const RELN = ['At war', 'Non-aggression pact', 'Trade pact'];
const relOf = (a, b) => (a !== b && S.rel && S.rel[a] && S.rel[a][b]) || 0;
function setRel(a, b, v) { if (!S.rel || !S.rel[a]) S.rel = S.f.map(() => S.f.map(() => 0)); S.rel[a][b] = v; S.rel[b][a] = v; }
const distrusted = fi => (S.f[fi].dis || 0) >= S.round;
const coolKey = (a, b) => Math.min(a, b) + '-' + Math.max(a, b);
const cooling = (a, b) => (S.cool && S.cool[coolKey(a, b)] || 0) >= S.round;
const tradePartners = fi => S.f.map((f, j) => j).filter(j => j !== fi && S.f[j].alive && relOf(fi, j) === 2);
const borders = (a, b) => ownList(a).some(p => P[p].adj.some(q => S.pv[q].o === b));
function borderArms(a, b) {
  let mine = 0, theirs = 0;
  for (const p of ownList(a)) { const nb = P[p].adj.filter(q => S.pv[q].o === b); if (nb.length) { mine += S.pv[p].a; theirs += nb.reduce((x, q) => x + S.pv[q].a, 0); } }
  return [mine, theirs];
}
const hostileAdj = (fi, p) => enemyAdj(fi, p).filter(q => relOf(fi, S.pv[q].o) === 0);
const PACT_LEN = 6;
const pactLen = (a, b) => PACT_LEN + (S.f[a].ch === 'concord' || S.f[b].ch === 'concord' ? 2 : 0);
function signPact(a, b, kind) {
  setRel(a, b, kind === 'trade' ? 2 : 1); S.stats.pacts++; S.since = S.since || {}; S.since[coolKey(a, b)] = S.round;
  log(a, `§f${a}§ and §f${b}§ signed a ${kind === 'trade' ? 'trade pact' : 'non-aggression pact'}.`);
  if ((S.f[a].human || S.f[b].human) && typeof VOICE !== 'undefined' && VOICE.treaty(a, b)) log(a, `A clause added at the signing: “${VOICE.treaty(a, b)}”`);
}
function breakPact(fi, other) {
  if (!relOf(fi, other)) return false;
  setRel(fi, other, 0); S.stats.broken++; noteAttack(other, fi, -1, false);
  const f = S.f[fi]; f.dis = S.round + (f.ch === 'machiavelli' ? 2 : 5);
  S.cool = S.cool || {}; S.cool[coolKey(fi, other)] = S.round + 3;
  S.offers = (S.offers || []).filter(o => !((o.from === fi && o.to === other) || (o.from === other && o.to === fi)));
  log(fi, `§f${fi}§ broke their pact with §f${other}§. Nobody will trust them for a while.`); return true;
}
// a house (usually a bot) judges a pact offered by another
function wantsPact(b, x, kind) {
  if (!S.f[b].alive || !S.f[x].alive) return { ok: false, why: 'they are gone' };
  if (distrusted(x)) return { ok: false, why: 'nobody trusts you since you broke a pact' };
  if (cooling(b, x)) return { ok: false, why: 'it is too soon after the last broken pact' };
  if (cun(b)) { const c = judgePact(b, x); if (c) return c; }
  const lead = leader();
  if (lead === x && scoreOf(x).total > scoreOf(b).total * 1.25) return { ok: false, why: 'you are too far ahead' };
  const [mine, theirs] = borderArms(b, x), fronts = S.f.filter((f, j) => j !== b && j !== x && f.alive && relOf(b, j) === 0 && borders(b, j)).length;
  const share = borders(b, x), warm = S.f[x].ch === 'concord';
  const keen = share ? (theirs >= mine * (warm ? 0.7 : 0.8) || fronts >= 2 || RNG() < (warm ? 0.25 : 0.15)) : RNG() < (warm ? 0.65 : 0.5);
  if (!keen) return { ok: false, why: 'they fancy their chances against you' };
  if (kind === 'trade' && relOf(b, x) === 0 && share && S.f[b].ch !== 'confucius' && !warm && RNG() < 0.5) return { ok: false, why: 'they want a non-aggression pact first' };
  return { ok: true };
}
function propose(fi, to, kind) {
  if (!R('diplo')) return { ok: false, why: 'diplomacy is switched off in this game' };
  if (fi === to || !S.f[to] || !S.f[to].alive || (kind === 'trade' ? relOf(fi, to) >= 2 : relOf(fi, to) >= 1)) return { ok: false, why: 'nothing to change' };
  if (S.f[to].human) {
    S.offers = (S.offers || []).filter(o => !(o.from === fi && o.to === to && o.kind !== 'swap'));
    S.offers.push({ id: S.oid++, from: fi, to, kind, r: S.round }); log(fi, `§f${fi}§ offered §f${to}§ a ${kind === 'trade' ? 'trade pact' : 'non-aggression pact'}.`);
    return { ok: true, pending: true };
  }
  const d = wantsPact(to, fi, kind); if (d.ok) signPact(fi, to, kind); return d;
}
const RV = (fi, r) => 1 + (S.f[fi].res[r] < 2 ? 0.6 : 0) - (S.f[fi].res[r] > 8 ? 0.3 : 0);
function swapOK(a, b, give, get) { return RES.every(r => (S.f[a].res[r] >= (give[r] || 0)) && (S.f[b].res[r] >= (get[r] || 0))); }
function doSwapTrade(a, b, give, get) {
  for (const r of RES) { S.f[a].res[r] += (get[r] || 0) - (give[r] || 0); S.f[b].res[r] += (give[r] || 0) - (get[r] || 0); }
  const fmt = o => RES.filter(r => o[r]).map(r => `${o[r]} ${RN[r]}`).join(' and ');
  log(a, `§f${a}§ traded ${fmt(give)} to §f${b}§ for ${fmt(get)}.`);
}
// would they take this swap? The Market tab asks as you build an offer; offerSwap asks when you send it
function judgeSwap(fi, to, give, get) {
  if (!R('diplo')) return { ok: false, why: 'diplomacy is switched off in this game' };
  if (fi === to || !S.f[to] || !S.f[to].alive || !swapOK(fi, to, give, get)) return { ok: false, why: 'one side cannot cover it' };
  if (distrusted(fi) && !S.f[to].human) return { ok: false, why: 'nobody trusts you since you broke a pact' };
  if (S.f[to].human) return { ok: true, human: true };
  const val = (o, w) => RES.reduce((x, r) => x + (o[r] || 0) * RV(to, r), 0);
  const gain = val(give), loss = val(get), bonus = (relOf(fi, to) === 2 ? 0.9 : 1.15) - (S.f[fi].ch === 'concord' ? 0.15 : 0);
  return gain < loss * bonus ? { ok: false, why: 'they want a better deal' } : { ok: true };
}
function offerSwap(fi, to, give, get) {
  const j = judgeSwap(fi, to, give, get); if (!j.ok) return j;
  if (j.human) { S.offers.push({ id: S.oid++, from: fi, to, kind: 'swap', give, get, r: S.round }); return { ok: true, pending: true }; }
  doSwapTrade(fi, to, give, get); return { ok: true };
}
function answerOffer(fi, id, yes) {
  const o = (S.offers || []).find(x => x.id === id && x.to === fi); if (!o) return { ok: false, why: 'that offer has gone' };
  S.offers = S.offers.filter(x => x !== o);
  if (!yes) { log(fi, `§f${fi}§ turned down §f${o.from}§.`); return { ok: true }; }
  if (o.kind === 'swap') { if (!swapOK(o.from, fi, o.give, o.get)) return { ok: false, why: 'one side can no longer cover it' }; doSwapTrade(o.from, fi, o.give, o.get); return { ok: true }; }
  if (!S.f[o.from].alive) return { ok: false, why: 'they are gone' };
  signPact(o.from, fi, o.kind); return { ok: true };
}
const seatKey = (f, seat) => PK[seat] ? personOf(f, seat).k : f[seat];
const takenBy = (fi, seat, v) => S.f.some((g, j) => j !== fi && g.alive && seatKey(g, seat) === v);
const SEATS3 = { treas: () => TREAS, marsh: () => MARSH, ch: () => PHIL };
function doSwap(fi, seat, id) {
  const f = S.f[fi]; if (!hasT(fi, 'sch') || f.swapped || f.res.G < 3 || !SEATS3[seat]) return false;
  const c = SEATS3[seat]().find(x => (PK[seat] ? x.k : x.id) === id); if (!c || (c.late && !hasT(fi, 'enl')) || seatKey(f, seat) === id || takenBy(fi, seat, id)) return false;
  f.res.G -= 3; f[seat] = c.id; if (PK[seat]) f[PK[seat]] = c.k; f.swapped = 1; log(fi, `§f${fi}§ appointed ${c.name}.`); return true;
}
const khaldunCap = () => Math.max(5, Math.round(NP / 6));
const DIFF = {
  relaxed: { name: 'Relaxed', thr: 0.8, start: 7, bonus: 0 },
  normal: { name: 'Normal', thr: 0.64, start: 4, bonus: 0 },
  ruthless: { name: 'Ruthless', thr: 0.54, start: 2, bonus: 1 },
};

// ---------- helpers ----------
let S = null;
const RULES = ['unrest', 'research', 'diplo', 'events', 'cunning', 'crises'];
const R = k => !S || !S.rules || S.rules[k] !== false;
let RNG = Math.random;
const d6 = () => 1 + Math.floor(RNG() * 6);
const pips = n => n === 7 ? 0 : 6 - Math.abs(7 - n);
const pick = a => a[Math.floor(RNG() * a.length)];
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(RNG() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function bfs(a) { const d = new Array(NP).fill(99); d[a] = 0; const q = [a]; while (q.length) { const x = q.shift(); for (const y of P[x].adj) if (d[y] > d[x] + 1) { d[y] = d[x] + 1; q.push(y); } } return d; }
const ownList = fi => { const r = []; for (let i = 0; i < NP; i++) if (S.pv[i].o === fi) r.push(i); return r; };
const adjOwned = (fi, p) => P[p].adj.some(q => S.pv[q].o === fi);
const isCap = p => S.f.some(f => f.cap === p);
const capOf = p => S.f.findIndex(f => f.cap === p);
const isKey = p => KEYC.includes(p);
const has = (fi, c) => RES.every(r => S.f[fi].res[r] >= (c[r] || 0));
const pay = (fi, c) => { for (const r of RES) S.f[fi].res[r] -= (c[r] || 0); };
const unsettled = p => (S.pv[p].un | 0) > 0;
const unrestTurns = fi => !R('unrest') ? 0 : Math.max(1, ({ hobbes: 1, locke: 4, machiavelli: 5 }[S.f[fi].ch] || 3) - (hasT(fi, 'law') ? 1 : 0) - (S.f[fi].ch === 'codifier' ? 1 : 0));
const ready = p => { const v = S.pv[p]; return Math.max(0, Math.min(v.a - 1, v.a - v.sp)); };
const claimCost = fi => ({ F: S.f[fi].treas === 'malthus' ? 1 : 2, M: S.f[fi].ch === 'codifier' ? 2 : 1, G: S.f[fi].ch === 'confucius' ? 1 : 0 });
const recruitCost = fi => ({ F: 1, M: 1, G: S.f[fi].marsh === 'alp' ? 0 : 1 });
const marketCost = fi => ({ M: 2, G: S.f[fi].treas === 'ricardo' ? 1 : 2 });
const tradeRate = fi => S.f[fi].treas === 'smith' || (S.rel && S.rel.length && tradePartners(fi).length) ? 2 : 3;
const enemyAdj = (fi, p) => P[p].adj.filter(q => S.pv[q].o >= 0 && S.pv[q].o !== fi);
const total = fi => RES.reduce((s, r) => s + S.f[fi].res[r], 0);
function log(fi, s) { S.log.unshift({ r: S.round, fi, s }); if (S.log.length > 80) S.log.length = 80; }

// ---------- setup ----------
function newGame(o) {
  loadMap(o.map || 'tur');
  S = { map: MAPD.id, round: 1, maxRounds: o.rounds || 20, diff: o.diff || 'normal', turn: 0, hi: -1, sel: -1, log: [], roll: [0, 0], over: null,
    pv: P.map(() => ({ o: -1, a: 0, sp: 0, mk: 0, num: 0, un: 0 })), f: [], lastGain: null, lastTrib: null, stats: { atk: 0, cap: 0, claim: 0, rev: 0, pacts: 0, broken: 0 }, rel: [], offers: [], cool: {}, since: {}, oid: 1, rules: Object.fromEntries(RULES.map(k => [k, !o.rules || o.rules[k] !== false])) };
  // dice numbers in Catan proportions, repeated to fit the map
  const T18 = [2, 3, 3, 4, 4, 5, 5, 6, 6, 8, 8, 9, 9, 10, 10, 11, 11, 12], bag = [];
  while (bag.length < NP) bag.push(...shuffle(T18.slice()));
  bag.length = NP; shuffle(bag); S.pv.forEach((v, i) => v.num = bag[i]);
  // humans: one local player (o.fid) or several online seats (o.humans); bots fill the rest, spread out
  const hum = o.humans || (o.fid ? [{ fid: o.fid, treas: o.treas, marsh: o.marsh, ch: o.chan, uid: null }] : []);
  const hIdx = hum.map(h => FACTIONS.findIndex(f => f.id === h.fid));
  const others = FACTIONS.map((f, i) => i).filter(i => !hIdx.includes(i));
  const D = FACTIONS.map(f => bfs(PI(f.cap)));
  let best = [], bs = -1;
  const nb = hum.length ? Math.max(0, Math.min(others.length, MAPD.bots + 1 - hum.length)) : (o.bots || MAPD.bots);
  const combos = []; (function rec(st, cur) { if (cur.length === nb) { combos.push(cur.slice()); return; } for (let i = st; i < others.length; i++) { cur.push(others[i]); rec(i + 1, cur); cur.pop(); } })(0, []);
  for (const c of combos) {
    const all = [...hIdx, ...c]; let mn = 99, sm = 0;
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) { const d = D[all[i]][PI(FACTIONS[all[j]].cap)]; mn = Math.min(mn, d); sm += d; }
    const sc = mn * 100 + sm + RNG();
    if (sc > bs) { bs = sc; best = c; }
  }
  const order = [...hIdx, ...best];
  order.forEach((fx, k) => {
    const F = FACTIONS[fx], h = k < hum.length ? hum[k] : null;
    // bots take thinkers nobody else has picked, so one person never serves two houses (unless the list runs out)
    const free = (list, seat) => {
      // people added in roster.js (x) join bots' councils only with historical moments on, so classic rule sets deal as before
      const l = list.filter(x => !x.late && (!x.x || R('crises'))), key = x => PK[seat] ? x.k : x.id;
      const used = new Set([...S.f.map(g => seatKey(g, seat)), ...hum.map(q => { const p = findP(list, q[seat]); return p && key(p); })]);
      const u = l.filter(x => !used.has(key(x))), pool = u.length ? u : l, own = pool.filter(x => !x.w);
      return pick(own.length && RNG() < 0.6 ? own : pool); // bots lean towards the country's own thinkers
    };
    const own = (list, v) => { const p = findP(list, v); return p && !p.late ? p : list.find(x => !x.late); };
    const pT = h ? own(TREAS, h.treas) : free(TREAS, 'treas'), pC = h ? own(PHIL, h.ch) : free(PHIL, 'ch'), ma = h ? (MARSH.some(m => m.id === h.marsh) ? h.marsh : MARSH[0].id) : free(MARSH, 'marsh').id;
    const tr = pT.id, ch = pC.id;
    S.f.push({ fid: F.id, name: F.name, blurb: F.blurb, col: F.col, dk: F.dk, human: !!h, uid: h ? h.uid || null : null, treas: tr, tp: pT.k, marsh: ma, ch, cp: pC.k, res: { F: 2, M: 2, G: 2 },
      alive: true, cap: PI(F.cap), aggr: RNG(), bp: 'done', bc: {}, tech: {}, pin: 0, pif: 0, loans: [], ord: shuffle(TECH.map(t => t.id)) });
  });
  if (hum.length === 1 && !hum[0].uid) S.hi = 0;
  S.rel = S.f.map(() => S.f.map(() => 0));
  S.f.forEach((f, fi) => { const v = S.pv[f.cap]; v.o = fi; v.a = 3; });
  S.f.forEach((f, fi) => {
    const nbrs = shuffle(P[f.cap].adj.filter(q => S.pv[q].o === -1 && !isCap(q) && !isKey(q) && !P[q].adj.some(z => isCap(z) && z !== f.cap)))
      .sort((a, b) => pips(S.pv[b].num) - pips(S.pv[a].num)).slice(0, 2);
    for (const q of nbrs) { S.pv[q].o = fi; S.pv[q].a = 1; }
  });
  log(-1, 'The campaign begins. ' + S.f.map((f, i) => `§f${i}§ hold §p${f.cap}§`).join(', ') + '.');
}

// ---------- scoring ----------
function scoreOf(fi) {
  const mine = ownList(fi);
  const regions = Object.keys(REGP).filter(r => REGP[r].every(q => S.pv[q].o === fi));
  const prov = mine.length, mk = mine.filter(p => S.pv[p].mk).length;
  const key = mine.filter(isKey).length, cap = mine.filter(isCap).length;
  const tech = TECH.filter(t => hasT(fi, t.id)), trees = ['pro', 'ide'].filter(k => TECH.filter(t => t.t === k).every(t => hasT(fi, t.id))).length;
  const crown = S.crown && S.pv[S.crown.p].o === fi ? S.crown.v : 0; // easy games only: the crown of the last rounds (js/easy-rules.js)
  return { prov, mk, key, cap, regions, tech: tech.length, trees, crown, total: prov + mk + key * 3 + cap * 2 + regions.length * 3 + tech.length + trees * 3 + crown };
}
function ranking() {
  return S.f.map((f, i) => ({ i, s: scoreOf(i) })).sort((a, b) => b.s.total - a.s.total || b.s.prov - a.s.prov);
}

// ---------- turn engine ----------
function produce(t) {
  const gain = S.f.map(() => ({ F: 0, M: 0, G: 0 }));
  for (let i = 0; i < NP; i++) {
    const v = S.pv[i]; if (v.o < 0 || v.num !== t || (v.un > 0 && !hasT(v.o, 'bur'))) continue;
    let n = isKey(i) ? 2 : 1; if (v.mk) n += (S.f[v.o].treas === 'ricardo' ? 2 : 1) + (S.f[v.o].ch === 'locke' ? 1 : 0) + (hasT(v.o, 'rail') ? 1 : 0);
    gain[v.o][P[i].res] += n;
  }
  S.f.forEach((f, fi) => {
    if (!f.alive) return; const g = gain[fi];
    if (g.F + g.M + g.G === 0 && f.treas === 'keynes') g.G += 1;
    for (const r of RES) f.res[r] += g[r];
  });
  return gain;
}
function tribute(fi) {
  const f = S.f[fi], g = { F: 0, M: 0, G: 0 };
  for (const c of S.f.map(x => x.cap)) if (S.pv[c].o === fi && !unsettled(c)) { g.F++; g.M++; g.G++; }
  for (const k of KEYC) if (S.pv[k].o === fi && !unsettled(k)) g.G++;
  const mine = ownList(fi), settled = mine.filter(p => !unsettled(p));
  for (const j of tradePartners(fi)) g.G += 1 + (f.treas === 'smith' ? 1 : 0) + (f.ch === 'confucius' ? 1 : 0);
  if (hasT(fi, 'irr')) g.F++;
  if (hasT(fi, 'port')) g.G += Math.max(1, Math.floor(mine.length / 5));
  if (hasT(fi, 'pat')) g.G += settled.filter(p => isCap(p) || isKey(p)).length;
  if (hasT(fi, 'ind')) { g.M++; g.G++; }
  if (f.treas === 'hayek') g.G += Math.floor(mine.filter(p => S.pv[p].mk).length / 3);
  if (f.treas === 'tax') g.G += Math.floor(mine.length / 6);
  if (f.treas === 'interest') g.G += 1 + (f.res.G >= 6 ? 1 : 0);
  if (f.treas === 'catchup' && leader() !== fi) g[RES.reduce((a, r) => f.res[r] < f.res[a] ? r : a, 'F')]++;
  if (f.ch === 'virtue') g.F++;
  if (f.ch === 'hobbes') { const up = Math.min(f.res.F + g.F, Math.floor(ownList(fi).reduce((a, p) => a + S.pv[p].a, 0) / 10)); g.F -= up; g.up = up; }
  if (!f.human && DIFF[S.diff].bonus) { const low = RES.reduce((a, r) => f.res[r] < f.res[a] ? r : a, 'F'); g[low] += DIFF[S.diff].bonus; }
  for (const r of RES) f.res[r] += g[r];
  // loan repayments, then the insurance premium
  f.loans = (f.loans || []).filter(n => n > 0); g.debt = 0;
  for (let i = 0; i < f.loans.length; i++) {
    const r = f.res.G > 0 ? 'G' : RES.reduce((a, x) => f.res[x] > f.res[a] ? x : a, 'F');
    if (f.res[r] > 0) { f.res[r]--; f.loans[i]--; g.debt++; }
  }
  f.loans = f.loans.filter(n => n > 0);
  f.insured = false;
  if (hasT(fi, 'ins') && f.res.G >= 1) { f.res.G--; f.insured = true; g.prem = 1; }
  if (R('research')) { const ri = researchIncome(fi); f.pin = (f.pin || 0) + ri.IN; f.pif = (f.pif || 0) + ri.IF; g.IN = ri.IN; g.IF = ri.IF; }
  f.swapped = 0;
  return g;
}
function revolts() {
  const out = [];
  if (!R('unrest')) return out;
  for (let p = 0; p < NP; p++) {
    const v = S.pv[p];
    if (v.o < 0 || !(v.un > 0) || v.a > 1 || S.f[v.o].ch === 'confucius' || hasT(v.o, 'con') || RNG() >= (distrusted(v.o) && S.f[v.o].ch !== 'machiavelli' ? 0.75 : 0.5)) continue;
    const was = v.o; v.o = -1; v.a = 0; v.mk = 0; v.un = 0; v.sp = 0; S.stats.rev++;
    log(was, `§p${p}§ rises in revolt and throws off §f${was}§ rule.`); out.push([p, was]);
    afterChange(-1);
  }
  return out;
}
function event(fi) {
  const r = RNG(), U = MAPD.unit;
  S.f.forEach((f, i) => { if (f.alive && f.treas === 'malthus') { const l = Math.min(2, f.res.F); f.res.F -= l; if (l) log(i, `Famine: ${personOf(f, 'treas').sh}’s crowded towns cost §f${i}§ ${l} Food.`); } });
  if (r < 0.3) {
    const p = pick(EV.dis[1]), v = S.pv[p];
    let what = 'but nobody lives there yet';
    if (v.o >= 0 && S.f[v.o].insured) what = 'but insurance covers the damage';
    else if (v.o >= 0) { if (v.mk) { v.mk = 0; what = 'and wrecks its market'; } else if (v.a > 1) { v.a--; what = 'and an army is lost'; } else what = 'but the garrison holds'; }
    log(v.o, `${EV.dis[0]} §p${p}§, ${what}.`); return { type: 'dis', p };
  }
  if (r < 0.6) {
    const hit = [];
    S.f.forEach((f, i) => { if (!f.alive || f.insured || f.treas === 'granary') return; const t = total(i); if (t > 10) { let lose = Math.floor(t / 2); while (lose--) { const big = RES.reduce((a, x) => f.res[x] > f.res[a] ? x : a, 'F'); f.res[big]--; } hit.push(i); } });
    log(-1, hit.length ? `${EV.ban}: ${hit.map(i => `§f${i}§`).join(', ')} lose half their stores (anyone holding more than 10).` : `${EV.ban}, but nobody is holding more than 10 goods.`);
    return { type: 'bandits' };
  }
  // with Grok's cards for this campaign, the top slice of a 7 becomes one of five cards for the house that rolled.
  // They ride with the historical moments switch, so with it off the rules are exactly the original's.
  const cards = fi >= 0 && R('crises') && typeof VOICES !== 'undefined' && VOICES[MAPD.id] && VOICES[MAPD.id].ev;
  if (cards && r >= 0.86) return eventCard(fi, cards[Math.min(cards.length - 1, Math.floor((r - 0.86) / 0.14 * cards.length))]);
  if (r < (cards ? 0.72 : 0.8)) {
    const got = [];
    S.f.forEach((f, i) => { const n = EV.har[1].filter(q => S.pv[q].o === i).length; if (n && f.alive) { f.res.F += n; got.push(`§f${i}§ +${n}`); } });
    log(-1, `${EV.har[0]}: 1 Food per ${U} there${got.length ? ' (' + got.join(', ') + ')' : ''}.`);
    return { type: 'harvest' };
  }
  const got = [];
  S.f.forEach((f, i) => { const n = EV.tra[1].filter(q => S.pv[q].o === i).length; if (n && f.alive) { f.res.G += n; got.push(`§f${i}§ +${n}`); } });
  const L = EV.tra[1].map(q => P[q].n), stops = L.slice(0, -1).join(', ') + ' and ' + L[L.length - 1];
  log(-1, `${EV.tra[0]} ${stops}: 1 Gold per stop held${got.length ? ' (' + got.join(', ') + ')' : ''}.`);
  return { type: 'caravan' };
}
function eventCard(fi, c) {
  const f = S.f[fi], fx = c.fx, own = ownList(fi);
  let what;
  if (fx.G > 0) { f.res.G += fx.G; what = `gain ${fx.G} Gold`; }
  else if (fx.G < 0) { const l = Math.min(f.res.G, -fx.G); f.res.G -= l; what = l ? `lose ${l} Gold` : 'have no Gold to lose'; }
  else if (fx.rp) { if (R('research')) { f.pin = (f.pin || 0) + 1; what = 'gain 1 research'; } else { f.res.G += 1; what = 'gain 1 Gold'; } }
  else if (fx.a > 0) { const p = S.pv[f.cap].o === fi ? f.cap : own[0]; if (p !== undefined) { S.pv[p].a++; what = `raise an army in §p${p}§`; } else what = 'have nowhere to raise an army'; }
  else { const p = own.filter(q => S.pv[q].a > 1).sort((x, y) => S.pv[y].a - S.pv[x].a)[0]; if (p !== undefined) { S.pv[p].a--; what = `lose an army in §p${p}§`; } else what = 'keep every garrison'; }
  log(fi, `${c.n}: ${c.t} §f${fi}§ ${what}.`);
  return { type: 'card', id: c.n };
}
function beginTurn() {
  const fi = S.turn, f = S.f[fi];
  if (S.crisis && typeof crisisSweep === 'function') crisisSweep();
  for (const v of S.pv) if (v.o === fi) { v.sp = 0; if (v.un > 0) v.un--; }
  afterChange(fi); if (S.over) return 0;
  f.bp = 'diplo'; f.bc = {};
  S.offers = (S.offers || []).filter(o => S.round - o.r <= 2 && S.f[o.from].alive && S.f[o.to].alive);
  for (let j = 0; j < S.f.length; j++) if (j !== fi && relOf(fi, j) && S.round - ((S.since || {})[coolKey(fi, j)] || 0) >= pactLen(fi, j)) { setRel(fi, j, 0); keptPact(fi, j); log(fi, `The pact between §f${fi}§ and §f${j}§ has lapsed.`); }
  const d = [d6(), d6()]; S.roll = d; const t = d[0] + d[1];
  let gain, ev = null;
  if (t === 7) {
    gain = S.f.map(() => ({ F: 0, M: 0, G: 0 }));
    S.f.forEach((g, i) => { if (g.alive && g.treas === 'keynes') { g.res.G++; gain[i].G++; } if (g.alive && g.treas === 'granary') { g.res.F += 1; gain[i].F += 1; } });
    if (R('events')) { ev = (typeof crisisRoll === 'function' && crisisRoll(fi)) || event(fi); S.evText = S.log[0].s; } else { S.evText = 'A quiet year: a 7 pays nobody.'; }
    S.revs = revolts();
  } else { gain = produce(t); S.revs = []; }
  const tr = tribute(fi);
  S.lastGain = gain; S.lastTrib = { fi, tr }; S.lastEvent = ev;
  log(fi, `§f${fi}§ rolled ${t}.`);
  return t;
}
function nextTurn() {
  if (S.over) return false;
  for (let g = 0; g < 10; g++) {
    S.turn++;
    if (S.turn >= S.f.length) { S.turn = 0; S.round++; if (S.round > S.maxRounds) { S.round = S.maxRounds; S.over = { type: 'rounds' }; return false; } }
    if (S.f[S.turn].alive) return true;
  }
  return false;
}
function afterChange(fi) {
  S.f.forEach((f, i) => { if (f.alive && !ownList(i).length) { f.alive = false; log(i, `§f${i}§ have been wiped from the map.`); if (f.human && !S.f.some(x => x.human && x.alive)) S.over = { type: 'defeat' }; } });
  if (!S.over) {
    const caps = S.f.map(f => f.cap);
    const alive = S.f.map((f, i) => i).filter(i => S.f[i].alive);
    if (fi >= 0 && caps.every(c => S.pv[c].o === fi && !unsettled(c))) S.over = { type: 'domination', fi };
    else if (alive.length === 1) S.over = { type: 'domination', fi: alive[0] };
  }
}

// ---------- actions (shared by player and bots) ----------
function doClaim(fi, p) {
  const v = S.pv[p]; if (v.o !== -1 || !adjOwned(fi, p) || !has(fi, claimCost(fi))) return false;
  pay(fi, claimCost(fi)); v.o = fi; v.a = S.f[fi].ch === 'rousseau' ? 2 : 1; v.sp = v.a; S.stats.claim++;
  log(fi, `§f${fi}§ settled §p${p}§ (${P[p].pr}).`); afterChange(fi); return true;
}
function doRecruit(fi, p) {
  const v = S.pv[p]; if (v.o !== fi || !has(fi, recruitCost(fi))) return false;
  pay(fi, recruitCost(fi)); v.a++;
  log(fi, `§f${fi}§ raised an army in §p${p}§.`); return true;
}
function doMarket(fi, p) {
  const v = S.pv[p]; if (v.o !== fi || v.mk || !has(fi, marketCost(fi))) return false;
  pay(fi, marketCost(fi)); v.mk = 1;
  log(fi, `§f${fi}§ built a market in §p${p}§.`); return true;
}
function doMove(fi, a, b, k) {
  const A = S.pv[a], B = S.pv[b]; k = Math.min(k, ready(a));
  if (A.o !== fi || B.o !== fi || !P[a].adj.includes(b) || k < 1) return false;
  A.a -= k; B.a += k; if (!hasT(fi, 'roads')) B.sp += k; return true;
}
function doTrade(fi, give, get) {
  const f = S.f[fi], r = tradeRate(fi); if (give === get || f.res[give] < r) return false;
  f.res[give] -= r; f.res[get]++; return true;
}
function bonuses(fi, to) {
  const d = S.pv[to].o; let ab = 0, db = 0;
  if (S.f[fi].marsh === 'alex') ab++;
  if (S.f[fi].ch === 'virtue') ab--;
  if (S.f[fi].marsh === 'mehmed' && (isCap(to) || isKey(to))) ab += 2;
  if (S.f[fi].marsh === 'pincer') ab += P[to].adj.filter(q => S.pv[q].o === fi).length >= 2 ? 1 : 0;
  if (d >= 0 && S.f[d].marsh === 'castle' && (isCap(to) || isKey(to))) db += 2;
  if (d >= 0 && S.f[d].marsh === 'belisarius' && !unsettled(to)) db++;
  if (P[to].h) db++;
  if (hasT(fi, 'steel')) ab++;
  if (d >= 0 && hasT(d, 'nat')) db++;
  if (d >= 0 && hasT(d, 'fort') && (isCap(to) || isKey(to))) db++;
  if (S.f[fi].ch === 'khaldun' && ownList(fi).length <= khaldunCap()) ab++;
  if (d >= 0 && S.f[d].ch === 'khaldun' && ownList(d).length <= khaldunCap()) db++;
  return [ab, db];
}
function qWin(ab, db) { let c = 0; for (let i = 1; i <= 6; i++) for (let j = 1; j <= 6; j++) if (i + ab > j + db) c++; return c / 36; }
function winProb(a, d, ab, db) {
  const q = qWin(ab, db); let prev = new Array(d + 1).fill(0); // row x=0
  for (let x = 1; x <= a; x++) { const cur = new Array(d + 1); cur[0] = 1; for (let y = 1; y <= d; y++) cur[y] = q * cur[y - 1] + (1 - q) * prev[y]; prev = cur; }
  return a ? prev[d] : 0;
}
function doAttack(fi, a, b) {
  const A = S.pv[a], B = S.pv[b];
  if (A.o !== fi || B.o < 0 || B.o === fi || !P[a].adj.includes(b) || relOf(fi, B.o) > 0) return null;
  const k = ready(a); if (k < 1) return null;
  const def = B.o, [ab, db] = bonuses(fi, b);
  let x = k, y = B.a; const y0 = y;
  while (x > 0 && y > 0) { if (d6() + ab > d6() + db) y--; else x--; }
  A.a -= k; S.stats.atk++; if (y === 0) S.stats.cap++;
  const res = { won: y === 0, lostA: k - x, lostD: y0 - y, def, k, from: a, to: b };
  if (y === 0) {
    B.o = fi; B.a = x; B.sp = S.f[fi].marsh === 'momentum' ? 0 : x; B.un = unrestTurns(fi);
    if (S.f[fi].ch === 'machiavelli') S.f[fi].res.G += 2;
    if (S.f[fi].marsh === 'plunder') { const D = S.f[def].res, me = S.f[fi].res; for (let n = 0; n < 3; n++) { const r = RES.reduce((a, z) => D[z] > D[a] ? z : a, 'F'); if (D[r] > 0) { D[r]--; me[r]++; } } }
    log(fi, `§f${fi}§ stormed §p${b}§ from §p${a}§, taking it from §f${def}§ (${k - x} lost, ${y0} destroyed).`);
    if (capOf(b) === def) log(def, `The capital of §f${def}§ has fallen.`);
  } else {
    B.a = y;
    log(fi, `§f${fi}§ attacked §p${b}§ from §p${a}§ but §f${def}§ held (${k} lost, ${y0 - y} destroyed).`);
  }
  noteAttack(def, fi, b, y === 0);
  afterChange(fi); return res;
}

// ---------- cunning rivals ----------
// With the 'cunning' rule on (the default), computer houses remember who attacked them, trust houses that kept
// their pacts, band together against a house that runs away with the game, watch their borders, and may break
// a pact, though only after warning signs a turn ahead. With it off, the bots are exactly the original ones.
const cun = fi => R('cunning') && !S.f[fi].human && !S.f[fi].classic;
// on Relaxed the rivals stay cunning among themselves but go easy on the player: no ganging up on them and no betrayals
// ('classic' marks the house a balance test plays in the player's place)
const spare = j => S.diff === 'relaxed' && (S.f[j].human || S.f[j].classic);
function grudgeOf(a, b) { const g = S.grudge && S.grudge[a + '>' + b]; return g ? Math.max(0, g.v - 0.8 * (S.round - g.r)) : 0; }
function noteAttack(victim, by, p, took) {
  if (!R('cunning') || victim < 0 || by < 0 || victim === by) return;
  S.grudge = S.grudge || {};
  const v = grudgeOf(victim, by) + (p < 0 ? 2.5 : took ? (capOf(p) === victim ? 5 : 3) : 1.5);
  S.grudge[victim + '>' + by] = { v: Math.min(8, v), r: S.round, p: took || p < 0 ? p : ((S.grudge[victim + '>' + by] || {}).p ?? p) };
}
const trustOf = (a, b) => (S.trust && S.trust[coolKey(a, b)]) || 0;
function keptPact(a, b) { if (!R('cunning')) return; S.trust = S.trust || {}; S.trust[coolKey(a, b)] = trustOf(a, b) + 1; }
// a house so far ahead that the others start working together against it (cached for the turn)
function runaway() {
  const key = S.round * 100 + S.turn; if (S.rw && S.rw.k === key) return S.rw.v;
  let v = -1; const r = ranking().filter(x => S.f[x.i].alive);
  if (r.length >= 3 && S.round >= 5 && !spare(r[0].i)) { const a = r[0].s.total, b = r[1].s.total; if (a >= b * 1.25 && a - b >= 5) v = r[0].i; }
  S.rw = { k: key, v }; return v;
}
function coalition() {
  const L = runaway(), was = S.coal ?? -1; if (L === was) return L;
  if (L >= 0) log(L, `The other houses grow uneasy at the rise of §f${L}§ and begin to stand together.`);
  else if (was >= 0 && S.f[was].alive) log(was, `Fears of §f${was}§ ease, and the other houses go their own ways.`);
  S.coal = L; return L;
}
// the cunning side of judging a pact offer; returns an answer, or null to carry on with the usual judgement
function judgePact(b, x) {
  const g = grudgeOf(b, x), L = runaway();
  const [bm, bt] = borderArms(b, x); if (g >= 3 && bm >= bt * 0.8) { const p = S.grudge[b + '>' + x].p; return { ok: false, why: p >= 0 ? `they have not forgotten what you did at ${P[p].n}` : 'they have not forgotten how you broke your word' }; }
  if (L === x) return { ok: false, why: 'the other houses are standing together against you' };
  if (S.f[x].plot && S.f[x].plot.t === b) return { ok: false, why: 'they have seen your troops massing on their border' };
  if (L >= 0 && L !== b && (borders(b, L) || borders(x, L))) return { ok: true };
  if (trustOf(b, x) && RNG() < 0.5) return { ok: true };
  return null;
}
// armies that could strike a province: the biggest neighbouring stack, plus part of the others; pact partners
// count for little, unless they have been seen massing troops on this border
function threatC(fi, p) {
  let m = 0, sum = 0;
  for (const q of enemyAdj(fi, p)) {
    const o = S.pv[q].o, w = relOf(fi, o) && !(S.f[o].plot && S.f[o].plot.t === fi) ? 0.4 : 1 + Math.min(2, grudgeOf(o, fi)) * 0.1;
    const t = S.pv[q].a * w; sum += t; m = Math.max(m, t);
  }
  return m + (sum - m) * 0.4 - S.pv[p].a;
}
// an ambitious house may plan to break a pact with a weak or leading partner; the troops massing are public
function plot(fi) {
  const f = S.f[fi];
  if (f.plot && (S.round - f.plot.r > 2 || !S.f[f.plot.t].alive || !relOf(fi, f.plot.t))) f.plot = null;
  if (f.plot || distrusted(fi) || (f.betrayals || 0) >= (f.ch === 'machiavelli' ? 2 : 1) || f.aggr < 0.35 || S.round < 4) return;
  const L = runaway();
  for (const j of S.f.map((g, j) => j).filter(j => j !== fi && S.f[j].alive && relOf(fi, j) > 0 && borders(fi, j) && !spare(j))) {
    const [m, t] = borderArms(fi, j);
    if ((m >= Math.max(4, t * 1.5) && RNG() < 0.35 + f.aggr * 0.4) || (j === L && m >= t && RNG() < 0.5)) {
      f.plot = { t: j, r: S.round }; log(fi, `§f${fi}§ are massing troops on the border with §f${j}§.`); return;
    }
  }
}
function botDiploC(fi) {
  if (!R('diplo') || cnt(fi, 'dip') >= 2 || S.round < 2) return null; inc(fi, 'dip');
  const L = coalition(); if (cnt(fi, 'dip') === 1) plot(fi);
  const f = S.f[fi], others = S.f.map((g, j) => j).filter(j => j !== fi && S.f[j].alive && !cooling(fi, j) && !distrusted(j));
  if (distrusted(fi)) return null;
  const ask = (j, kind) => propose(fi, j, kind).ok ? f.cap : null;
  // stand together against a runaway leader: make peace with the other neighbours
  if (L >= 0 && L !== fi) for (const j of shuffle(others.filter(j => j !== L && !relOf(fi, j) && borders(fi, j) && grudgeOf(fi, j) < 2))) { const r = ask(j, 'nap'); if (r !== null) return r; }
  // the most dangerous open border, unless they wronged us or lead the field
  const press = j => { const [m, t] = borderArms(fi, j); return t - m; };
  const fronts = others.filter(j => !relOf(fi, j) && borders(fi, j)).sort((a, b) => press(b) - press(a));
  if (fronts.length && (fronts.length >= 2 || press(fronts[0]) > 0) && RNG() < 0.7) {
    const j = fronts.find(j => j !== L && j !== leader() && grudgeOf(fi, j) < 2 && !(f.plot && f.plot.t === j));
    if (j !== undefined) { const r = ask(j, 'nap'); if (r !== null) return r; }
  }
  // turn a pact that has held into a trade pact
  for (const j of others) if (relOf(fi, j) === 1 && j !== L && !(f.plot && f.plot.t === j) && RNG() < 0.35 + 0.15 * Math.min(2, trustOf(fi, j))) { const r = ask(j, 'trade'); if (r !== null) return r; }
  return null;
}
function botAttackC(fi) {
  if (S.round < DIFF[S.diff].start || cnt(fi, 'atk') >= 6) return null;
  const f = S.f[fi], lead = leader(), L = runaway(), base = DIFF[S.diff].thr - f.aggr * 0.08;
  let best = null, bv = -1e9;
  for (const p of ownList(fi)) {
    const k = ready(p); if (k < 1) continue;
    for (const q of enemyAdj(fi, p)) {
      const o = S.pv[q].o, ally = relOf(fi, o) > 0, betray = ally && f.plot && f.plot.t === o && f.plot.r < S.round;
      if (ally && !betray) continue;
      const g = Math.min(5, grudgeOf(fi, o));
      let thr = base - g * 0.02 - (o === L ? 0.07 : 0); if (betray) thr = Math.max(0.75, thr);
      const [ab, db] = bonuses(fi, q), pr = winProb(k, S.pv[q].a, ab, db);
      if (pr < thr) continue;
      let v = pr * (2 + pips(S.pv[q].num) + (isCap(q) ? 5 : 0) + (isKey(q) ? 4 : 0) + (o === lead ? 2 : 0) + (o === L ? 4 : 0) + g * 0.6) - (1 - pr) * k * 0.5;
      if (L >= 0 && L !== fi && o !== L) v -= 1.5; // while someone runs away with the game, squabbling with the others can wait
      if (v > bv) { bv = v; best = [p, q]; }
    }
  }
  if (!best) return null;
  const o = S.pv[best[1]].o;
  if (relOf(fi, o) > 0) { breakPact(fi, o); f.betrayals = (f.betrayals || 0) + 1; f.plot = null; }
  inc(fi, 'atk'); doAttack(fi, best[0], best[1]); return best[1];
}

// ---------- bots ----------
function tryAfford(fi, cost) {
  if (has(fi, cost)) return true;
  const rate = tradeRate(fi), r = { ...S.f[fi].res }, trades = [];
  for (const need of RES) {
    while (r[need] < (cost[need] || 0)) {
      const donor = RES.filter(x => x !== need).sort((a, b) => (r[b] - (cost[b] || 0)) - (r[a] - (cost[a] || 0)))[0];
      if (r[donor] - (cost[donor] || 0) >= rate) { r[donor] -= rate; r[need]++; trades.push([donor, need]); } else return false;
    }
  }
  for (const [g, t] of trades) doTrade(fi, g, t);
  if (trades.length) log(fi, `§f${fi}§ traded with the bank.`);
  return true;
}
function leader() { const r = ranking().filter(x => S.f[x.i].alive); return r.length ? r[0].i : -1; }
function threatAt(fi, p) { if (cun(fi)) return threatC(fi, p); let m = 0; for (const q of enemyAdj(fi, p)) m = Math.max(m, S.pv[q].a * (relOf(fi, S.pv[q].o) ? 0.4 : 1)); return m - S.pv[p].a; }
function lowIncome(fi) {
  const inc = { F: 0, M: 0, G: 0 };
  for (const p of ownList(fi)) inc[P[p].res] += pips(S.pv[p].num);
  return RES.reduce((a, r) => inc[r] < inc[a] ? r : a, 'F');
}
const NEXT = { diplo: 'research', research: 'defend', defend: 'secure', secure: 'claim', claim: 'recruit', recruit: 'attack', attack: 'move', move: 'market', market: 'done' };
function botStep(fi) {
  const f = S.f[fi];
  for (let g = 0; g < 8; g++) {
    if (f.bp === 'done' || S.over) return null;
    const fn = { diplo: botDiplo, research: botResearch, defend: botDefend, secure: botSecure, claim: botClaim, recruit: botRecruit, attack: botAttack, move: botMove, market: botMarket }[f.bp];
    const did = fn(fi);
    if (did !== null && did !== undefined) { f.bc.n = (f.bc.n || 0) + 1; if (f.bc.n > 45) f.bp = 'done'; return did; }
    f.bp = NEXT[f.bp];
  }
  return null;
}
const cnt = (fi, k) => S.f[fi].bc[k] || 0, inc = (fi, k) => S.f[fi].bc[k] = cnt(fi, k) + 1;
function botDefend(fi) {
  if (cnt(fi, 'def') >= (cun(fi) ? 4 : 3)) return null;
  let best = -1, bt = 0;
  for (const p of ownList(fi)) { const t = threatAt(fi, p) + (isCap(p) || isKey(p) ? 1 : 0); if (t > bt) { bt = t; best = p; } }
  if (best < 0 || bt < 2) return null;
  if (!tryAfford(fi, recruitCost(fi))) return null;
  doRecruit(fi, best); inc(fi, 'def'); return best;
}
function botDiplo(fi) {
  if (cun(fi)) return botDiploC(fi);
  if (!R('diplo') || cnt(fi, 'dip') >= 1 || S.round < 2) return null; inc(fi, 'dip');
  if (RNG() > 0.35) return null;
  const others = S.f.map((f, j) => j).filter(j => j !== fi && S.f[j].alive && !cooling(fi, j) && !distrusted(j));
  // answer a non-aggression pact that has held for a while with a trade pact
  for (const j of shuffle(others.slice())) {
    if (relOf(fi, j) === 1 && !distrusted(fi) && RNG() < 0.5) { const r = propose(fi, j, 'trade'); if (r.ok) return S.f[fi].cap; }
    if (relOf(fi, j) === 0 && borders(fi, j)) {
      const [mine, theirs] = borderArms(fi, j), fronts = others.filter(k => k !== j && relOf(fi, k) === 0 && borders(fi, k)).length;
      if ((theirs > mine * 1.1 || fronts >= 2) && j !== leader() && !distrusted(fi)) { const r = propose(fi, j, 'nap'); if (r.ok) return S.f[fi].cap; }
    }
  }
  return null;
}
function botResearch(fi) {
  const f = S.f[fi], ord = f.ord || TECH.map(t => t.id);
  for (const id of ord) { const t = TECH.find(x => x.id === id); if (t && techOK(fi, t) && doResearch(fi, id)) return f.cap; }
  return null;
}
function botSecure(fi) {
  if (S.f[fi].ch === 'confucius' || cnt(fi, 'sec') >= 6) return null;
  for (const p of ownList(fi)) {
    if (!unsettled(p) || S.pv[p].a > 1) continue;
    const src = P[p].adj.filter(q => S.pv[q].o === fi && ready(q) > 0).sort((a, b) => ready(b) - ready(a))[0];
    inc(fi, 'sec');
    if (src !== undefined) { doMove(fi, src, p, 1); return p; }
    if (tryAfford(fi, recruitCost(fi))) { doRecruit(fi, p); return p; }
  }
  return null;
}
function botClaim(fi) {
  const c = []; for (let p = 0; p < NP; p++) if (S.pv[p].o === -1 && adjOwned(fi, p)) c.push(p);
  if (!c.length) return null;
  const low = lowIncome(fi); let best = -1, bv = -1e9;
  for (const p of c) {
    let v = pips(S.pv[p].num) + (isKey(p) ? 6 : 0) + (P[p].res === low ? 1.5 : 0);
    const rp = REGP[P[p].r], mine = rp.filter(q => S.pv[q].o === fi).length;
    v += mine === rp.length - 1 ? 5 : 2 * mine / rp.length;
    v += 0.6 * P[p].adj.filter(q => S.pv[q].o === fi).length - 0.5 * enemyAdj(fi, p).length + RNG() * 0.8;
    if (v > bv) { bv = v; best = p; }
  }
  if (!tryAfford(fi, claimCost(fi))) { if (loanOK(fi) && !(S.f[fi].loans || []).length && doLoan(fi) && tryAfford(fi, claimCost(fi))) return doClaim(fi, best) ? best : null; return null; }
  return doClaim(fi, best) ? best : null;
}
function botRecruit(fi) {
  if (cnt(fi, 'rec') >= 4 + Math.floor(total(fi) / 8) || S.round < DIFF[S.diff].start - 1) return null;
  const neutral = ownList(fi).some(p => P[p].adj.some(q => S.pv[q].o === -1));
  if (neutral && total(fi) < 9) return null;
  let best = -1, bv = -1e9;
  const C = cun(fi), L = C ? runaway() : -1;
  for (const p of ownList(fi)) {
    const en = hostileAdj(fi, p); if (!en.length) continue;
    let v = -1e9;
    for (const q of en) v = Math.max(v, pips(S.pv[q].num) + (isCap(q) ? 5 : 0) + (isKey(q) ? 4 : 0) - S.pv[q].a * 1.2 + (C ? (S.pv[q].o === L ? 2 : 0) + Math.min(4, grudgeOf(fi, S.pv[q].o)) * 0.5 : 0));
    v += S.pv[p].a * 0.4;
    if (v > bv) { bv = v; best = p; }
  }
  if (best < 0) return null;
  if (!tryAfford(fi, recruitCost(fi))) return null;
  doRecruit(fi, best); inc(fi, 'rec'); return best;
}
function botAttack(fi) {
  if (cun(fi)) return botAttackC(fi);
  if (S.round < DIFF[S.diff].start || cnt(fi, 'atk') >= 6) return null;
  const f = S.f[fi], thr = DIFF[S.diff].thr - f.aggr * 0.08, lead = leader();
  let best = null, bv = -1e9;
  const betray = f.aggr > 0.5 && !distrusted(fi) && RNG() < 0.3;
  for (const p of ownList(fi)) {
    const k = ready(p); if (k < 1) continue;
    for (const q of enemyAdj(fi, p)) {
      const ally = relOf(fi, S.pv[q].o) > 0;
      if (ally && !betray) continue;
      const [ab, db] = bonuses(fi, q), pr = winProb(k, S.pv[q].a, ab, db);
      if (pr < (ally ? Math.max(0.85, thr) : thr)) continue;
      const v = pr * (2 + pips(S.pv[q].num) + (isCap(q) ? 5 : 0) + (isKey(q) ? 4 : 0) + (S.pv[q].o === lead ? 2 : 0) + (S.crown && S.crown.p === q ? 8 : 0)) - (1 - pr) * k * 0.5;
      if (v > bv) { bv = v; best = [p, q]; }
    }
  }
  if (!best) return null;
  if (relOf(fi, S.pv[best[1]].o) > 0) breakPact(fi, S.pv[best[1]].o);
  inc(fi, 'atk'); doAttack(fi, best[0], best[1]); return best[1];
}
function botMove(fi) {
  const mine = ownList(fi), d = new Array(NP).fill(99), q = [];
  for (const p of mine) if (hostileAdj(fi, p).length) { d[p] = 0; q.push(p); }
  if (!q.length) return null;
  while (q.length) { const x = q.shift(); for (const y of P[x].adj) if (S.pv[y].o === fi && d[y] > d[x] + 1) { d[y] = d[x] + 1; q.push(y); } }
  let src = -1, sv = 0;
  for (const p of mine) if (d[p] > 0 && d[p] < 99 && ready(p) > sv) { sv = ready(p); src = p; }
  if (src < 0) return null;
  const tgt = P[src].adj.filter(y => S.pv[y].o === fi && d[y] === d[src] - 1).sort((a, b) => threatAt(fi, b) - threatAt(fi, a))[0];
  if (tgt === undefined) return null;
  doMove(fi, src, tgt, ready(src)); return tgt;
}
function botMarket(fi) {
  if (cnt(fi, 'mk') >= 3) return null;
  const neutral = ownList(fi).some(p => P[p].adj.some(q => S.pv[q].o === -1));
  if (neutral && total(fi) < 9) return null;
  const c = ownList(fi).filter(p => !S.pv[p].mk && threatAt(fi, p) <= 0).sort((a, b) => pips(S.pv[b].num) - pips(S.pv[a].num));
  if (!c.length || total(fi) < 6) return null;
  if (!tryAfford(fi, marketCost(fi))) return null;
  inc(fi, 'mk'); return doMarket(fi, c[0]) ? c[0] : null;
}

// ---------- online: play every bot turn until a human's turn has begun ----------
function advance(first) {
  for (let g = 0; g < 64; g++) {
    if (!first) { if (!nextTurn()) return; }
    first = false;
    beginTurn();
    if (S.over) return;
    if (S.f[S.turn].human) return;
    while (botStep(S.turn) !== null) { }
    if (S.over) return;
  }
}
function botify(i) {
  const f = S.f[i]; if (!f) return;
  f.human = false; f.uid = null; log(i, `§f${i}§ are now led by a bot.`);
  if (S.crisis && S.crisis.fi === i && typeof crisisBot === 'function') crisisBot(i);
  if (S.turn === i && !S.over) { f.bp = 'defend'; f.bc = {}; while (botStep(i) !== null) { } if (!S.over) advance(false); }
}

// ---------- online multiplayer (shared game store + player names) ----------
let ONLINE = null;            // { gid, ref, base, v, isHost }
let DB = null, USER = null, MYID = null, CANW = null, NAMES = {};
let OPEN = [], MINE = [], LISTMSG = 'Looking for online games…', LOBBY = null, SEATS = [], GUNSUB = null, SUNSUB = null;
let pushing = false, pushAgain = false, lastTurnSeen = '';

(async () => {
  await null;
  const c = window.claude;
  if (c && typeof c.use === 'function') {
    try {
      const [d, u] = await Promise.all([c.use('db'), c.use('user')]);
      DB = d; USER = u;
      if (USER) { MYID = await USER.id(); CANW = await USER.can('data.write'); }
    } catch (e) { DB = null; }
  }
  if (DB && MYID) subscribeLists(); else LISTMSG = '';
  renderOnline();
})();

function refreshNames(ids) {
  if (!USER || !ids.length) return;
  USER.profiles([...new Set(ids)]).then(ps => {
    let ch = false;
    for (const id in ps) { const n = ps[id].name || 'Player'; if (NAMES[id] !== n) { NAMES[id] = n; ch = true; } }
    if (ch) { renderOnline(); if (LOBBY) renderLobby(); if (S) renderAll(); }
  }).catch(() => { });
}
function subscribeLists() {
  const tm = setTimeout(() => { LISTMSG = 'The game server is not answering yet.'; renderOnline(); }, 10000);
  DB.collection('games').where('status', '==', 'lobby').limit(30).onSnapshot(s => {
    clearTimeout(tm); LISTMSG = '';
    OPEN = s.docs.map(d => ({ id: d.id, ...d.data() })).filter(g => MAPS[g.map]).sort((a, b) => (b.created || 0) - (a.created || 0));
    refreshNames(OPEN.map(g => g.host).filter(Boolean)); renderOnline();
  }, () => { clearTimeout(tm); LISTMSG = 'Online games are unavailable right now.'; renderOnline(); });
  DB.collection('games').where('players', 'array-contains', MYID).limit(30).onSnapshot(s => {
    MINE = s.docs.map(d => ({ id: d.id, ...d.data() })).filter(g => g.status === 'play' && MAPS[g.map]).sort((a, b) => (b.updated || 0) - (a.updated || 0));
    refreshNames(MINE.map(g => g.turnUid).filter(Boolean)); renderOnline();
  }, () => { });
}

// ---------- setup-screen section ----------
function renderOnline() {
  const el = $('#online'); if (!el) return;
  if (!DB || !MYID) {
    el.innerHTML = `<p class="mut">Online play works when this page is opened on claude.ai while signed in. To play with friends, invite them to this page by email with edit access; each of them needs a Claude account (a free one is fine).</p>`;
    return;
  }
  if (CANW === false) { el.innerHTML = `<p class="mut">You can open this page but not save moves. Ask its owner to invite you with edit access to play online.</p>`; return; }
  const gm = g => `${esc(MAPS[g.map].name)} · ${g.rounds || 20} rounds`;
  el.innerHTML = `<div class="btns"><button data-act="host">Host an online game</button><span class="mut small">Uses your choices above.</span></div>
  ${MINE.length ? `<h4>Your games</h4>${MINE.map(g => `<div class="row"><span><b>${gm(g)}</b> <span class="mut">${g.turnUid === MYID ? 'your turn' : `waiting for ${esc(NAMES[g.turnUid] || 'another player')}`}</span></span><button class="ghost" data-act="ogo" data-g="${esc(g.id)}">${g.turnUid === MYID ? 'Play' : 'Open'}</button></div>`).join('')}` : ''}
  <h4>Open games</h4>${OPEN.length ? OPEN.map(g => `<div class="row"><span><b>${gm(g)}</b> <span class="mut">hosted by ${g.host === MYID ? 'you' : esc(NAMES[g.host] || 'a player')}</span></span><button class="ghost" data-act="ojoin" data-g="${esc(g.id)}">${g.host === MYID ? 'Open lobby' : 'Join'}</button></div>`).join('') : `<p class="mut small">${esc(LISTMSG || 'No open games right now. Host one and your friends will see it here.')}</p>`}`;
}

// ---------- lobby ----------
const seatOf = uid => SEATS.find(s => s.uid === uid);
function freeHouse(map, want) {
  const taken = new Set(SEATS.filter(s => s.uid !== MYID).map(s => s.fid));
  const hs = MAPS[map].houses;
  return (hs.find(h => h.id === want && !taken.has(h.id)) || hs.find(h => !taken.has(h.id)) || hs[0]).id;
}
async function hostGame() {
  try {
    const ref = DB.collection('games').doc();
    await ref.set({ status: 'lobby', map: opt.map, rounds: opt.rounds, diff: opt.diff, rules: { ...opt.rules }, host: MYID, created: Date.now(), players: [MYID] });
    await ref.collection('seats').doc(MYID).set({ fid: opt.fid, treas: opt.treas, marsh: opt.marsh, ch: opt.chan, t: Date.now() });
    watchGame(ref.id);
  } catch (e) { toast(writeErr(e)); }
}
function writeErr(e) { return e && e.code === 'quota_exceeded' ? 'The game store is full. Delete old games to make room.' : e && e.code === 'invalid_argument' ? 'You do not have permission to save moves on this page.' : 'Could not reach the game server. Try again in a moment.'; }
function watchGame(gid) {
  stopWatching();
  const ref = DB.doc('games/' + gid);
  LOBBY = { gid, ref, g: null, mine: false };
  GUNSUB = ref.onSnapshot(snap => {
    if (!snap.exists) { if (LOBBY && LOBBY.gid === gid) { toast('That game no longer exists.'); closeLobby(); } return; }
    const g = snap.data();
    if (g.status === 'lobby') { LOBBY.g = g; $('#lobby').hidden = false; renderLobby(); return; }
    if (!ONLINE) enterGame(gid, ref, g); else applyRemote(g);
  }, () => toast('Lost contact with the game server.'));
  SUNSUB = ref.collection('seats').onSnapshot(s => {
    SEATS = s.docs.map(d => ({ uid: d.id, ...d.data() })).sort((a, b) => (a.t || 0) - (b.t || 0));
    refreshNames(SEATS.map(x => x.uid));
    if (LOBBY && LOBBY.g && LOBBY.g.status === 'lobby') { ensureSeat(); renderLobby(); }
  }, () => { });
}
function stopWatching() { if (GUNSUB) GUNSUB(); if (SUNSUB) SUNSUB(); GUNSUB = SUNSUB = null; SEATS = []; }
let seatWriting = false;
async function ensureSeat() {
  if (!LOBBY || !LOBBY.g || seatOf(MYID) || seatWriting || SEATS.length >= MAPS[LOBBY.g.map].houses.length) return;
  seatWriting = true;
  const map = LOBBY.g.map, okM = MAPS[map].gens.some(g => g[0] === opt.marsh) ? opt.marsh : 'alex';
  try { await LOBBY.ref.collection('seats').doc(MYID).set({ fid: freeHouse(map, map === opt.map ? opt.fid : ''), treas: opt.treas, marsh: okM, ch: opt.chan, t: Date.now() }); }
  catch (e) { toast(writeErr(e)); }
  seatWriting = false;
}
async function setSeat(patch) {
  const me = seatOf(MYID); if (!me || !LOBBY) return;
  const body = { fid: me.fid, treas: me.treas, marsh: me.marsh, ch: me.ch, t: me.t, ...patch };
  try { await LOBBY.ref.collection('seats').doc(MYID).set(body); } catch (e) { toast(writeErr(e)); }
}
function renderLobby() {
  const box = $('#lobby .box'); if (!LOBBY || !LOBBY.g || !box) return;
  const g = LOBBY.g, M = MAPS[g.map], host = g.host === MYID, me = seatOf(MYID);
  const CO = council(g.map), gens = CO.marsh, TR = CO.treas, CH = CO.ch;
  const opts = (list, v) => { const base = list.filter(x => !x.late), cur = (findP(base, v) || base[0]).k; return base.map(x => `<option value="${x.k}" ${x.k === cur ? 'selected' : ''}>${esc(x.name)}</option>`).join(''); };
  const house = id => M.houses.find(h => h.id === id) || M.houses[0];
  const taken = {}; SEATS.forEach(s => { if (!taken[s.fid]) taken[s.fid] = s.uid; });
  const total = Math.max(SEATS.length, M.bots + 1);
  box.innerHTML = `<h2>${esc(M.name)} online game</h2>
  <p class="mut">Hosted by ${host ? 'you' : esc(NAMES[g.host] || 'a player')} · ${g.rules && RULES.some(k => g.rules[k] === false) ? 'switched off: ' + RULES.filter(k => g.rules[k] === false).map(k => ({ unrest: 'unrest', research: 'research', diplo: 'diplomacy', events: 'events', cunning: 'cunning rivals', crises: 'historical moments' }[k])).join(', ') + ' · ' : ''}${g.rounds || 20} rounds · ${esc(DIFF[g.diff] ? DIFF[g.diff].name : 'Normal')} bots · ${total} houses, ${Math.max(0, total - SEATS.length)} of them bots</p>
  <h3>Players</h3>${SEATS.map(s => { const h = house(s.fid); return `<div class="row"><span><span class="fn"><i style="background:${h.col}"></i>${esc(h.name)}</span> <span class="mut">${s.uid === MYID ? 'you' : esc(NAMES[s.uid] || 'a player')}${s.uid === g.host ? ' · host' : ''}</span></span><span class="mut small">${esc((findP(TR, s.treas) || TR[0]).sh)}, ${esc((gens.find(x => x.id === s.marsh) || gens[0]).name)}, ${esc((findP(CH, s.ch) || CH[0]).sh)}</span></div>`; }).join('') || '<p class="mut">Joining…</p>'}
  ${me ? `<h3>Your house</h3><div class="opts">${M.houses.map(h => `<button class="opt" data-act="lhouse" data-id="${h.id}" aria-pressed="${me.fid === h.id}" ${taken[h.id] && taken[h.id] !== MYID ? 'disabled' : ''}><b><i class="sw" style="background:${h.col}"></i>${esc(h.name)}</b><span class="mut">Capital ${esc(h.cap)}</span></button>`).join('')}</div>
  <h3>Your council</h3><div class="seg">
    <label>Treasurer <select data-seat="treas">${opts(TR, me.treas)}</select></label>
    <label>Marshal <select data-seat="marsh">${gens.map(x => `<option value="${x.id}" ${me.marsh === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
    <label>Chancellor <select data-seat="ch">${opts(CH, me.ch)}</select></label></div>` : SEATS.length >= M.houses.length ? '<p class="mut">This game is full.</p>' : ''}
  <div class="go">${host ? `<button data-act="lstart" ${SEATS.length ? '' : 'disabled'}>Start game</button><button class="ghost" data-act="lcancel">Cancel game</button>` : `<span class="mut">Waiting for the host to start.</span><button class="ghost" data-act="lleave">Leave</button>`}<button class="ghost" data-act="lback">Back to menu</button></div>`;
}
function closeLobby() { stopWatching(); LOBBY = null; $('#lobby').hidden = true; renderOnline(); }
async function startGame() {
  if (!LOBBY || !LOBBY.g || LOBBY.g.host !== MYID) return;
  const g = LOBBY.g;
  try {
    const snap = await LOBBY.ref.collection('seats').get();
    const seats = snap.docs.map(d => ({ uid: d.id, ...d.data() })).sort((a, b) => (a.t || 0) - (b.t || 0));
    setMap(g.map);
    const used = new Set(), humans = [];
    for (const s of seats.slice(0, FACTIONS.length)) {
      let fid = FACTIONS.some(h => h.id === s.fid) && !used.has(s.fid) ? s.fid : FACTIONS.find(h => !used.has(h.id)).id;
      used.add(fid);
      humans.push({ fid, uid: s.uid, treas: s.treas, marsh: MARSH.some(m => m.id === s.marsh) ? s.marsh : MARSH[0].id, ch: s.ch });
    }
    newGame({ map: g.map, humans, rounds: g.rounds || 20, diff: DIFF[g.diff] ? g.diff : 'normal', rules: g.rules || {} });
    advance(true);
    const base = { map: g.map, rounds: g.rounds || 20, diff: g.diff, rules: g.rules || {}, host: g.host, created: g.created || Date.now(), players: humans.map(h => h.uid) };
    await LOBBY.ref.set({ ...base, status: S.over ? 'over' : 'play', state: pack(S), v: 1, turnUid: S.f[S.turn].uid || null, updated: Date.now() });
  } catch (e) { toast(writeErr(e)); }
}

// ---------- in the game ----------
function pack(st) { const c = JSON.parse(JSON.stringify(st)); delete c.hi; delete c.sel; return c; }
function unpack(raw) {
  const o = JSON.parse(JSON.stringify(raw || {}));
  if (!MAPS[o.map]) throw new Error('bad map');
  if (!MAPD || MAPD.id !== o.map) setMap(o.map);
  if (!Array.isArray(o.pv) || o.pv.length !== NP || !Array.isArray(o.f) || o.f.length < 2 || o.f.length > FACTIONS.length) throw new Error('bad state');
  const num = (x, lo, hi, d) => Number.isFinite(+x) ? Math.min(hi, Math.max(lo, Math.round(+x))) : d;
  o.f.forEach(f => {
    const h = FACTIONS.find(x => x.id === f.fid) || FACTIONS[0];
    Object.assign(f, { fid: h.id, name: h.name, col: h.col, dk: h.dk, blurb: h.blurb, cap: PI(h.cap) });
    f.res = { F: num(f.res && f.res.F, 0, 999, 0), M: num(f.res && f.res.M, 0, 999, 0), G: num(f.res && f.res.G, 0, 999, 0) };
    f.human = !!f.human; f.uid = typeof f.uid === 'string' ? f.uid : null; f.alive = !!f.alive;
    if (!TREAS.some(t => t.id === f.treas)) f.treas = TREAS[0].id; if (!MARSH.some(m => m.id === f.marsh)) f.marsh = MARSH[0].id; if (!PHIL.some(c => c.id === f.ch)) f.ch = PHIL[0].id;
    if (!TREAS.some(t => t.k === f.tp && t.id === f.treas)) f.tp = TREAS.find(t => t.id === f.treas).k; if (!PHIL.some(c => c.k === f.cp && c.id === f.ch)) f.cp = PHIL.find(c => c.id === f.ch).k;
    f.bc = {}; f.bp = 'done'; f.aggr = num(f.aggr * 100, 0, 100, 50) / 100;
    const tk = {}; if (f.tech && typeof f.tech === 'object') for (const t of TECH) if (f.tech[t.id]) tk[t.id] = 1; f.tech = tk;
    f.pin = num(f.pin, 0, 9999, 0); f.pif = num(f.pif, 0, 9999, 0); f.loans = Array.isArray(f.loans) ? f.loans.slice(0, 2).map(n => num(n, 0, 6, 0)).filter(n => n > 0) : [];
    f.insured = !!f.insured; f.swapped = f.swapped ? 1 : 0; f.ord = TECH.map(t => t.id);
  });
  o.pv.forEach(v => { v.o = num(v.o, -1, o.f.length - 1, -1); v.a = num(v.a, 0, 999, 0); v.sp = num(v.sp, 0, 999, 0); v.mk = v.mk ? 1 : 0; v.num = num(v.num, 2, 12, 2); v.un = num(v.un, 0, 9, 0); });
  o.turn = num(o.turn, 0, o.f.length - 1, 0); o.round = num(o.round, 1, 99, 1); o.maxRounds = num(o.maxRounds, 1, 99, 20);
  o.log = Array.isArray(o.log) ? o.log.filter(l => l && typeof l.s === 'string').slice(0, 80) : [];
  o.stats = o.stats || { atk: 0, cap: 0, claim: 0, rev: 0 };
  o.roll = Array.isArray(o.roll) ? o.roll.map(d => num(d, 0, 6, 0)).slice(0, 2) : [0, 0];
  if (!DIFF[o.diff]) o.diff = 'normal';
  o.rules = Object.fromEntries(RULES.map(k => [k, !o.rules || o.rules[k] !== false]));
  const n = o.f.length;
  o.rel = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => i === j ? 0 : num(o.rel && o.rel[i] && o.rel[i][j], 0, 2, 0)));
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) o.rel[i][j] = o.rel[j][i] = Math.max(o.rel[i][j], o.rel[j][i]);
  const rec = x => { const r = {}; if (x && typeof x === 'object') for (const k of Object.keys(x).slice(0, 60)) if (/^\d+-\d+$/.test(k)) r[k] = num(x[k], 0, 99, 0); return r; };
  o.cool = rec(o.cool); o.since = rec(o.since); o.oid = num(o.oid, 1, 1e6, 1);
  const goodsOK = g => { const r = {}; if (g && typeof g === 'object') for (const k of RES) if (g[k]) r[k] = num(g[k], 0, 6, 0); return r; };
  o.offers = Array.isArray(o.offers) ? o.offers.slice(0, 20).map(x => ({ id: num(x.id, 1, 1e6, 1), from: num(x.from, 0, n - 1, 0), to: num(x.to, 0, n - 1, 0), kind: ['nap', 'trade', 'swap'].includes(x.kind) ? x.kind : 'nap', give: goodsOK(x.give), get: goodsOK(x.get), r: num(x.r, 1, 99, 1) })).filter(x => x.from !== x.to) : [];
  o.f.forEach(f => { f.dis = num(f.dis, 0, 99, 0); });
  o.crisis = typeof crisisClean === 'function' ? crisisClean(o.crisis, n) : null;
  o.cdeck = Array.isArray(o.cdeck) ? o.cdeck.slice(0, 40).map(String).filter(id => typeof crisisById === 'function' && crisisById(id)) : [];
  return o;
}
function enterGame(gid, ref, g) {
  try {
    setMap(g.map);
    S = unpack(g.state); S.hi = S.f.findIndex(f => f.uid === MYID); S.sel = -1;
  } catch (e) { toast('This game could not be loaded.'); return; }
  ONLINE = { gid, ref, v: g.v || 1, isHost: g.host === MYID, base: { map: g.map, rounds: g.rounds, diff: g.diff, rules: g.rules || {}, host: g.host, created: g.created, players: Array.isArray(g.players) ? g.players : [] } };
  LOBBY = null; busy = false;
  $('#setup').hidden = true; $('#lobby').hidden = true; $('#over').hidden = true;
  refreshNames(S.f.map(f => f.uid).filter(Boolean));
  resize(); if (S.hi >= 0) centreOn(S.f[S.hi].cap); renderAll(); turnNotice();
  if (S.over) finish();
}
function applyRemote(g) {
  if (!ONLINE || !(g.v > ONLINE.v)) return;
  let st; try { st = unpack(g.state); } catch (e) { return; }
  const sel = S ? S.sel : -1;
  S = st; S.hi = S.f.findIndex(f => f.uid === MYID); S.sel = sel; ONLINE.v = g.v;
  flash = { t: S.roll[0] + S.roll[1], until: Date.now() + 1600 };
  renderAll(); turnNotice();
  if (S.over) finish();
}
function turnNotice() {
  if (!S || S.over) return;
  const key = `${S.round}:${S.turn}`;
  if (S.turn === S.hi && key !== lastTurnSeen) { lastTurnSeen = key; rollToast(S.turn, S.roll[0] + S.roll[1]); }
}
function onlineChanged() { ONLINE.v++; push(); }
async function push() {
  if (!ONLINE) return;
  if (pushing) { pushAgain = true; return; }
  pushing = true;
  try { await ONLINE.ref.set({ ...ONLINE.base, status: S.over ? 'over' : 'play', state: pack(S), v: ONLINE.v, turnUid: (S.f[S.turn] && S.f[S.turn].uid) || null, updated: Date.now() }); }
  catch (e) { toast(writeErr(e)); }
  pushing = false;
  if (pushAgain) { pushAgain = false; push(); }
}
function onlineEndTurn() {
  if (!myTurn()) return;
  S.sel = -1; advance(false); onlineChanged(); renderAll();
  if (S.over) return finish();
  const f = S.f[S.turn];
  toast(f.uid ? `Turn passed to ${NAMES[f.uid] || 'the next player'}. The bots have moved.` : 'The bots have moved.');
}
function leaveOnline() { if (!ONLINE && !LOBBY) return; stopWatching(); ONLINE = null; LOBBY = null; $('#lobby').hidden = true; renderOnline(); }
function renderOnlinePanel() {
  const el = $('#onlinePanel'); if (!el) return;
  if (!ONLINE || !S) { el.hidden = true; el.innerHTML = ''; return; }
  el.hidden = false;
  const hum = S.f.map((f, i) => [f, i]).filter(([f]) => f.human && f.uid);
  el.innerHTML = `<h2>Online game</h2>
  <p class="mut small">${S.turn === S.hi ? 'It is your turn.' : S.f[S.turn].uid ? `Waiting for ${esc(NAMES[S.f[S.turn].uid] || 'another player')}.` : 'The bots are moving.'} Moves save as you make them; others see them live, or when they next open this page.</p>
  ${hum.map(([f, i]) => `<div class="row"><span>${fn(i)}</span>${ONLINE.isHost && i !== S.hi && f.alive && !S.over ? `<button class="ghost" data-act="obot" data-i="${i}">Hand to a bot</button>` : ''}</div>`).join('')}
  <div class="btns"><button class="ghost" data-act="oleave">Back to menu</button></div>`;
}

document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act;
  if (a === 'host') hostGame();
  else if (a === 'ojoin' || a === 'ogo') { if (DB) watchGame(b.dataset.g); }
  else if (a === 'lhouse') setSeat({ fid: b.dataset.id });
  else if (a === 'lstart') startGame();
  else if (a === 'lcancel') { const r = LOBBY && LOBBY.ref; closeLobby(); if (r) r.delete().catch(() => { }); }
  else if (a === 'lleave') { const r = LOBBY && LOBBY.ref; closeLobby(); if (r) r.collection('seats').doc(MYID).delete().catch(() => { }); }
  else if (a === 'lback') closeLobby();
  else if (a === 'oleave') { leaveOnline(); renderSetup(); $('#setup').hidden = false; }
  else if (a === 'obot') { const i = +b.dataset.i; if (ONLINE && ONLINE.isHost && S.f[i]) { botify(i); onlineChanged(); renderAll(); if (S.over) finish(); } }
});
document.addEventListener('change', e => {
  const s = e.target.closest('[data-seat]'); if (!s) return;
  setSeat({ [s.dataset.seat]: s.value });
});

// ---------- scholar mode: questions, spaced repetition, knowledge map ----------
const SKEY = 'anatolia81.scholar';
let SCH = {};                 // { mapId: { territoryIndex: [box, right, wrong] } }
let scholarOn = true, showKnow = false, quiz = null, quizP = -1, quizTimer = 0, quizEnd = null, quizKey = '';
try { SCH = JSON.parse(localStorage.getItem(SKEY) || '{}') || {}; } catch (e) { SCH = {}; }
try { const v = localStorage.getItem('anatolia81.scholarOn'); if (v !== null) scholarOn = v === '1'; } catch (e) { }
function schSave() { try { localStorage.setItem(SKEY, JSON.stringify(SCH)); } catch (e) { } }
const schRec = p => { const m = SCH[MAPD.id] = SCH[MAPD.id] || {}; return m[p] = m[p] || [0, 0, 0]; };
const schBox = p => ((SCH[MAPD.id] || {})[p] || [0])[0];
function schStats() {
  let known = 0, review = 0, seen = 0;
  for (let p = 0; p < NP; p++) { const b = schBox(p); if (b) seen++; if (b >= 3) known++; if (b === 1) review++; }
  return { known, review, seen };
}
// pick a territory: favour ones you got wrong or have not met, and half the time ones near your own land
function schPick(near) {
  const W = [4, 6, 4, 2, 1, 0.5];
  let pool = [...Array(NP).keys()];
  if (near && S && S.hi >= 0 && RNG() < 0.5) {
    const mine = new Set(ownList(S.hi)), close = pool.filter(p => mine.has(p) || P[p].adj.some(q => mine.has(q)));
    if (close.length >= 4) pool = close;
  }
  let tot = 0; const w = pool.map(p => (tot += W[schBox(p)], tot));
  const r = RNG() * tot; return pool[w.findIndex(x => x >= r)];
}
const shuf = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function others(p, n, ok) {
  const near = shuf(P[p].adj.filter(q => ok(q))), rest = shuf([...Array(NP).keys()].filter(q => q !== p && ok(q) && !near.includes(q)));
  return [...near.slice(0, 2), ...rest].slice(0, n);
}
const U = () => MAPD.unit, ALTN = { irl: 'Irish name', jpn: 'Japanese name', chn: 'Chinese name', irq: 'Arabic name', pak: 'Urdu name' };
function makeQuestion(near) {
  const p = schPick(near), st = P[p], kinds = [['loc', 3], ['prod', 2]];
  const prods = new Set(P.map(x => x.pr));
  if (Object.keys(REG).length >= 4) kinds.push(['reg', 1]);
  if (P.filter(x => x.pr === st.pr).length === 1) kinds.push(['rprod', 1]);
  if (st.c && ['tur', 'usa', 'chn'].includes(MAPD.id)) kinds.push(['code', 2]);
  if (st.a && ALTN[MAPD.id]) kinds.push(['alt', 2]);
  let tot = kinds.reduce((a, k) => a + k[1], 0), r = Math.random() * tot, kind = 'loc';
  for (const [k, w] of kinds) { if ((r -= w) < 0) { kind = k; break; } }
  const nameOpts = () => shuf([p, ...others(p, 3, q => true)]).map(q => ({ t: P[q].n, ok: q === p }));
  const codeLbl = { tur: 'licence plate code', usa: 'postal code', chn: 'licence plate character' }[MAPD.id];
  switch (kind) {
    case 'loc': return { p, hl: true, q: `Which ${U()} is flashing on the map?`, opts: nameOpts(), why: `That is ${st.n}.` };
    case 'prod': { const wrong = shuf([...prods].filter(x => x !== st.pr)).slice(0, 3); return { p, q: `What does ${st.n} produce?`, opts: shuf([st.pr, ...wrong]).map(t => ({ t, ok: t === st.pr })), why: `${st.n} produces ${st.pr}.` }; }
    case 'reg': { const rs = shuf(Object.keys(REG).filter(k => k !== st.r)).slice(0, 3); return { p, q: `Which region is ${st.n} in?`, opts: shuf([st.r, ...rs]).map(k => ({ t: REG[k], ok: k === st.r })), why: `${st.n} is in ${REG[st.r]}.` }; }
    case 'rprod': return { p, q: `Which ${U()} produces ${st.pr}?`, opts: nameOpts(), why: `${st.n} produces ${st.pr}.` };
    case 'code': return Math.random() < 0.5
      ? { p, q: `Which ${U()} has the ${codeLbl} ${st.c}?`, opts: nameOpts(), why: `${st.c} is ${st.n}.` }
      : { p, q: `What is ${st.n}'s ${codeLbl}?`, opts: shuf([p, ...others(p, 3, q => !!P[q].c)]).map(q => ({ t: P[q].c, ok: q === p })), why: `${st.n} is ${st.c}.` };
    case 'alt': return Math.random() < 0.5
      ? { p, q: `Which ${U()} is ${st.a.split(' · ')[0]} in ${ALTN[MAPD.id].replace(' name', '')}?`, opts: nameOpts(), why: `${st.a} is ${st.n}.` }
      : { p, q: `What is the ${ALTN[MAPD.id]} of ${st.n}?`, opts: shuf([p, ...others(p, 3, q => !!P[q].a)]).map(q => ({ t: P[q].a.split(' · ')[0], ok: q === p })), why: `${st.n} is ${st.a}.` };
  }
}
function showQuiz(practice) {
  if (!S || !NP) return;
  clearTimeout(quizTimer);
  const q = makeQuestion(!practice); if (!q) return;
  quiz = { ...q, practice, done: false, t0: Date.now(), late: false, looked: false }; quizP = q.hl ? q.p : -1;
  if (quizP >= 0 && zoom > 1) centreOn(quizP);
  renderQuiz(); quizNames(); paint();
  clearInterval(quizTick); if (!practice) quizTick = setInterval(quizClock, 200);
}
// the end-of-turn question is timed: a right answer pays only inside QUIZ_SECS, and pays more if you did not look the
// place up while the question was open (the Find box, or the flashing land's own card). Practice has no clock and no pay.
const QUIZ_SECS = 20;
let quizTick = 0;
const quizLeft = () => quiz ? Math.max(0, QUIZ_SECS - (Date.now() - quiz.t0) / 1000) : 0;
const quizOpen = () => !!(quiz && !quiz.done);
// names on the board would give the answer away, so the place asked about hides its name until you answer
const quizHides = p => quizOpen() && quiz.p === p;
function quizNames() { if (typeof LBL !== 'undefined') LBL.refresh(); }
function quizLooked() { if (quizOpen() && !quiz.practice && !quiz.looked) { quiz.looked = true; renderQuiz(); } }
const quizLow = () => { const r = S.f[S.hi].res; return RES.reduce((a, x) => r[x] < r[a] ? x : a, 'F'); };
function quizClock() {
  if (!quizOpen() || quiz.practice) { clearInterval(quizTick); return; }
  const left = quizLeft(), el = $('#quiz .qclock');
  if (!left) { clearInterval(quizTick); quiz.late = true; renderQuiz(); return; }
  if (el) { el.style.setProperty('--left', (left / QUIZ_SECS).toFixed(3)); el.classList.toggle('hurry', left <= 5); el.querySelector('b').textContent = Math.ceil(left); }
}
function renderQuiz() {
  const el = $('#quiz'); if (!el) return;
  if (!quiz) { el.hidden = true; el.innerHTML = ''; return; }
  const reward = !quiz.practice && myTurn(), left = quizLeft();
  const pay = quiz.late ? '<span class="qpay lost">Time is up. No bonus, but you can still learn it.</span>'
    : `<span class="qpay">${icon('G', 16)} +1${R('research') ? ` ${icon('IF', 16)} +1` : ''} in time</span><span class="qpay extra${quiz.looked ? ' lost' : ''}">${reward ? icon(quizLow(), 16) : ''} +1 ${quiz.looked ? 'lost: you looked it up' : 'without looking it up'}</span>`;
  el.hidden = false; el.classList.toggle('left', quizP >= 0 && P[quizP].lx > W / 2);
  el.innerHTML = `<div class="qhead"><b>${quiz.practice ? 'Practice' : quizEnd ? 'One question before your turn ends' : 'Scholar’s question'}</b>${quiz.done || quiz.practice || quiz.late ? '' : `<span class="qclock${left <= 5 ? ' hurry' : ''}" role="timer" aria-label="Seconds left" style="--left:${(left / QUIZ_SECS).toFixed(3)}"><b>${Math.ceil(left)}</b></span>`}</div>
  ${quiz.done || !reward ? '' : `<div class="qpays">${pay}</div>`}
  <p class="qq">${esc(quiz.q)}</p>
  ${quiz.done ? `<p class="qres ${quiz.right ? 'good' : 'bad'}">${quiz.right ? 'Right!' : 'Not quite.'} ${esc(quiz.why)}${quiz.won ? ` <b class="qwon">${quiz.won}</b>` : quiz.right && quiz.late ? ' <span class="mut">Too late for the bonus.</span>' : ''}</p>
    <div class="btns">${quizEnd ? '<button data-act="qclose">End turn</button>' : `<button data-act="qmore">${quiz.practice ? 'Another' : 'Practise more'}</button><button class="ghost" data-act="qclose">Close</button>`}</div>`
    : `<div class="qopts">${quiz.opts.map((o, i) => `<button class="ghost" data-act="qans" data-i="${i}">${esc(o.t)}</button>`).join('')}</div>
    <div class="btns"><button class="ghost" data-act="qclose">${quizEnd ? 'Skip and end turn' : 'Skip'}</button></div>`}`;
}
function answerQuiz(i) {
  if (!quiz || quiz.done) return;
  const right = !!(quiz.opts[i] && quiz.opts[i].ok), rec = schRec(quiz.p);
  rec[0] = right ? Math.min(5, Math.max(1, rec[0]) + 1) : 1; rec[right ? 1 : 2]++;
  schSave();
  if (!quizLeft() && !quiz.practice) quiz.late = true;
  clearInterval(quizTick);
  quiz.done = true; quiz.right = right; quizP = quiz.p; quizNames();
  if (right && !quiz.practice && !quiz.late && myTurn()) act(() => {
    const f = S.f[S.hi], got = ['+1 Gold'], low = quizLow();
    f.res.G += 1; if (R('research')) { f.pif = (f.pif || 0) + 1; got.push('+1 Influence'); }
    if (!quiz.looked) { f.res[low] += 1; if (low === 'G') got[0] = '+2 Gold'; else got.splice(1, 0, `+1 ${RN[low]}`); }
    quiz.won = got.join(', '); log(S.hi, `§f${S.hi}§ answered the scholar’s question${quiz.looked ? '' : ' without looking it up'}.`);
  });
  renderQuiz(); renderScholar(); paint();
  if (!quiz.practice) quizTimer = setTimeout(() => { if (quiz && quiz.done && !quiz.practice) closeQuiz(true); }, 4500);
}
// closeQuiz(true) also finishes the End turn the question was holding; any other close just puts the question away
function closeQuiz(run) { clearTimeout(quizTimer); clearInterval(quizTick); const was = quiz; const go = run ? quizEnd : null; quizEnd = null; quiz = null; quizP = -1; renderQuiz(); if (was) quizNames(); paint(); if (go) go(); }
const tutorOn = () => typeof GUIDE !== 'undefined' && GUIDE.active();
// the scholar's question comes when you press End turn, once a turn, so it never interrupts your moves.
// It returns true when it has put a question up: the turn then ends when you answer or skip it.
function quizBeforeEnd(go) {
  if (quiz && quizEnd) { closeQuiz(true); return true; } // End turn again while the question is up: skip it
  if (quiz) closeQuiz();
  if (!scholarOn || !S || S.hi < 0 || !myTurn() || tutorOn()) return false;
  const key = `${S.round}.${S.turn}`; if (quizKey === key) return false;
  quizKey = key; quizEnd = go; showQuiz(false);
  if (!quiz) { quizEnd = null; return false; }
  return true;
}
function renderScholar() {
  const el = $('#scholarPanel'); if (!el) return;
  if (!S || !scholarOn) { el.hidden = true; return; }
  const st = schStats();
  el.hidden = false;
  el.innerHTML = `<h2>Scholar</h2>
  <p class="small">You know <b>${st.known}</b> of ${NP} ${MAPD.units}${st.review ? ` · <b>${st.review}</b> to review` : ''}${st.seen < NP ? ` · ${NP - st.seen} not met yet` : ''}.</p>
  <div class="btns"><button class="ghost" data-act="qpractice">Practice a question</button><button class="ghost" data-act="qknow" aria-pressed="${showKnow}">Knowledge map</button></div>
  ${showKnow ? `<div class="legend klegend"><span><i style="background:#e2473a"></i>Missed</span><span><i style="background:#f0a03a"></i>Learning</span><span><i style="background:#c8d45a"></i>Known</span><span><i style="background:#4fbf6a"></i>Mastered</span><span><i style="background:#8a8fa8"></i>Not met</span></div>` : ''}`;
}
const KCOL = ['#8a8fa8', '#e2473a', '#f0a03a', '#c8d45a', '#4fbf6a', '#4fbf6a'];
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act;
  if (a === 'qans') answerQuiz(+b.dataset.i);
  else if (a === 'qclose') closeQuiz(true);
  else if (a === 'qmore' || a === 'qpractice') showQuiz(true);
  else if (a === 'qknow') { showKnow = !showKnow; renderScholar(); paint(); }
  else if (a === 'rscholar') { scholarOn = !scholarOn; try { localStorage.setItem('anatolia81.scholarOn', scholarOn ? '1' : '0'); } catch (err) { } if (!scholarOn) closeQuiz(); renderSetup(); renderScholar(); }
});
