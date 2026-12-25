// Step 1 of the interface's gilded ornament: draws every nation's frame, band, emblem and textile pattern as flat
// black and white masks. Step 2 (tools/ui-relief.py) turns the masks into lit, embossed gold on enamel.
// Usage: node tools/ui-ornament.js <maskDir> [tur,irq,...]   then   python3 tools/ui-relief.py <maskDir>
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'); const { chromium } = require('playwright');
const OUT = path.resolve(process.argv[2] || 'masks'), ROOT = path.resolve(__dirname, '..'); fs.mkdirSync(OUT, { recursive: true });
const IDS = (process.argv[3] || 'port,tur,irq,chn,jpn,usa,gbr,irl,pak').split(',');
const SS = 4; // mask pixels per CSS pixel

// the bands, emblems and patterns are the ones in js/motifs.js, drawn heavier so that they read as cast metal
const load = w => {
  const src = fs.readFileSync(path.join(ROOT, 'js/motifs.js'), 'utf8').replace(/const motifRules = .*?;\n/, "const motifRules = () => '';\n")
    .replace("stroke-width=\"${w}\" stroke-opacity", `stroke-width="\${w * ${w}}" stroke-opacity`).split('// ---------- skylines')[0] + '\nthis.MOTIFS = MOTIFS;';
  const c = {}; vm.createContext(c); vm.runInContext(src, c); return c.MOTIFS;
};
const solid = s => s.replace(/#d9b86c/g, '#fff').replace(/(stroke|fill)-opacity="[^"]*"/g, '$1-opacity="1"');
const BAND = load(1.55), EMB = load(1.75), PAT = load(1.5);

const n = v => +v.toFixed(2);
const P = (d, w) => w ? `<path d="${d}" fill="none" stroke="#fff" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>` : `<path d="${d}" fill="#fff"/>`;
const C = (x, y, r, w) => w ? `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#fff" stroke-width="${w}"/>` : `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/>`;
const G = (t, s) => `<g transform="${t}">${s}</g>`;
const sym = s => s + G('matrix(0 1 1 0 0 0)', s); // mirrored across the corner's diagonal
const rot = (x, y, k, f) => Array.from({ length: k }, (_, i) => G(`rotate(${n(i * 360 / k)} ${x} ${y})`, f(i))).join('');
// a stroke that swells and thins like a chiselled scroll
const taper = (pts, w) => { const L = [], R = []; pts.forEach(([x, y], i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, h = w(i / (pts.length - 1)) / 2; L.push([x - dy / l * h, y + dx / l * h]); R.unshift([x + dy / l * h, y - dx / l * h]); }); return P('M' + [...L, ...R].map(p => p.map(n).join(' ')).join('L') + 'Z'); };
const bez = (p, k = 26) => { const o = []; for (let i = 0; i <= k; i++) { const t = i / k, u = 1 - t; o.push([0, 1].map(j => u * u * u * p[0][j] + 3 * u * u * t * p[1][j] + 3 * u * t * t * p[2][j] + t * t * t * p[3][j])); } return o; };
const spiral = (x, y, r0, r1, a0, a1, k = 40) => Array.from({ length: k + 1 }, (_, i) => { const t = i / k, a = (a0 + (a1 - a0) * t) * Math.PI / 180, r = r0 + (r1 - r0) * Math.pow(t, .8); return [x + r * Math.cos(a), y + r * Math.sin(a)]; });
const leaf = (x, y, l, w, a, bend = .35) => G(`translate(${x} ${y}) rotate(${a})`, P(`M0 0C${n(l * .2)} ${n(-w)} ${n(l * .7)} ${n(-w * .9 - l * bend * .2)} ${l} ${n(-l * bend * .3)}C${n(l * .75)} ${n(w * .5)} ${n(l * .3)} ${n(w * .7)} 0 0Z`));
const star = (x, y, r, q, k, a0 = -90) => { let d = ''; for (let i = 0; i < k * 2; i++) { const a = (a0 + i * 180 / k) * Math.PI / 180, R = i % 2 ? q : r; d += (i ? 'L' : 'M') + n(x + R * Math.cos(a)) + ' ' + n(y + R * Math.sin(a)); } return P(d + 'Z'); };
const petal = (x, y, r, k, w = .36, a0 = 0) => G(`rotate(${a0} ${x} ${y})`, rot(x, y, k, () => P(`M${x} ${y}C${n(x - r * w)} ${n(y - r * .45)} ${n(x - r * w * .9)} ${n(y - r * .92)} ${x} ${n(y - r)}C${n(x + r * w * .9)} ${n(y - r * .92)} ${n(x + r * w)} ${n(y - r * .45)} ${x} ${y}Z`)));
const tulip = (x, y, s, a) => G(`translate(${x} ${y}) rotate(${a}) scale(${s})`, P('M0-9C-3-6-4-1-2.6 4Q0 6 2.6 4C4-1 3-6 0-9Z') + P('M-3 5C-8 3-9-4-7-9C-6-4-5-1-3 5ZM3 5C8 3 9-4 7-9C6-4 5-1 3 5Z'));
// the shared acanthus arm: an S-scroll running along the frame, ending in a curl, sprouting leaves
const arm = (L, o = {}) => { const h = o.h || 17, r = o.r || 9; return taper([...bez([[2, 5], [L * .25, 1], [L * .42, h * 1.25], [L * .7, h * .55]], 24), ...spiral(L * .74, h * .55 + r * .72, r * .75, 1.2, -100, 330, 34)], t => 1.2 + 4 * Math.sin(Math.PI * Math.min(1, t * 1.15 + .04)) * (1 - t * .45)) + C(n(L * .74), n(h * .55 + r * .72), 2.1)
  + (o.leaf === false ? '' : leaf(L * .2, 5, L * .3, 5, 38) + leaf(L * .42, h * .72, L * .24, 4.5, 62, -.3) + leaf(L * .5, h * .5, L * .3, 4, -14) + leaf(L * .8, 5, L * .24, 3.6, -2)) };

// the filigree that grows out of each corner, drawn from the inner corner of the frame at 0,0 (roughly 84 px each way)
const FIL = {
  port: sym(arm(84)) + leaf(8, 8, 32, 6, 45) + C(31, 31, 3.2) + leaf(14, 10, 20, 4, 20) + leaf(10, 14, 20, 4, 70),
  tur: sym(arm(84, { h: 19 })) + taper(bez([[4, 4], [12, 14], [16, 18], [25, 25]]), t => 4 - 2 * t) + tulip(33, 33, 1.45, 135),
  irq: sym(P('M0 0H70V4H58V9H46V14H34V19H22V24H0Z') + petal(80, 6, 6, 8) + leaf(52, 17, 15, 4, 20) + leaf(40, 22, 14, 4, 28)) + petal(35, 35, 13, 8) + C(35, 35, 15.5, 2),
  chn: sym(P('M3 5H78V20H56V12H64M48 5V26H30V14H40', 3.6)) + P('M22 34C20 24 33 22 35 30C42 22 54 30 47 38C54 46 44 54 38 47C36 56 24 54 26 45C16 46 14 36 22 34Z', 3.4) + C(35, 39, 3.4),
  jpn: sym([71, 45].map(x => [13, 8.6, 4.2].map(r => P(`M${x - r} ${1}A${r} ${r} 0 0 0 ${x + r} 1`, 2.2)).join('')).join('')) + [31, 23, 15].map(r => P(`M${r} 0A${r} ${r} 0 0 1 0 ${r}`, 2.6)).join('') + petal(36, 36, 13, 5, .5, 135),
  usa: Array.from({ length: 9 }, (_, i) => { const a = (i + .5) * 10, r = i % 2 ? 46 : 60; return G(`rotate(${a})`, P(`M20-1.4L${r} ${-n(r * .062)}L${r + 5} 0L${r} ${n(r * .062)}L20 1.4Z`)); }).join('') + P('M17 0A17 17 0 0 1 0 17', 3) + sym(star(76, 7, 7, 2.9, 5)) + star(50, 50, 8, 3.3, 5, 45),
  gbr: sym(P('M4 2V22Q16 24 20 13Q24 24 36 20Q40 12 40 2M40 2Q41 14 54 14Q66 13 67 2', 3) + C(20, 6, 2.2) + leaf(68, 3, 18, 4, 6)) + petal(34, 34, 13, 5, .52, 135) + petal(34, 34, 7, 5, .5, -45) + leaf(20, 20, 9, 4, 45),
  irl: P('M4 4C40-4 62 14 50 27C40 37 26 22 40 13C54 5 72 10 82 4M4 4C-4 40 14 62 27 50C37 40 22 26 13 40C5 54 10 72 4 82', 4.2) + taper(spiral(33, 33, 13, 1, -135, 520), t => 4.4 - 2 * t) + sym(C(66, 16, 2.4)),
  pak: sym(P('M2 62V34Q4 28 10 27Q9 18 18 17Q18 10 27 10Q29 4 36 4H70', 3.4) + P('M11 42Q12 36 18 34Q18 26 26 25', 2.4) + petal(78, 7, 7, 6) + leaf(46, 9, 18, 4.4, 14) + leaf(38, 8, 14, 4, 50)) + petal(37, 37, 12, 8) + C(37, 37, 14.5, 1.8),
};
// the small panel corner, in a 30 px square
const FILS = {
  port: sym(leaf(2, 3, 26, 4.4, 5) + leaf(3, 4, 15, 3.4, 27)) + leaf(3, 3, 15, 4, 45), irq: sym(P('M0 0H26V3H19V6H12V9H0Z')) + petal(13, 13, 6, 8), chn: sym(P('M1 2H26V9H17V6M12 2V12H7', 2.2)), jpn: sym(P('M10 0A7 7 0 0 0 24 0M14 0A3 3 0 0 0 20 0', 1.8)) + petal(11, 11, 7, 5, .5, 135),
  usa: [9, 27, 45, 63, 81].map((a, i) => G(`rotate(${a})`, P(`M5-.8L${i % 2 ? 18 : 25}-1.7V1.7L5 .8Z`))).join(''), gbr: sym(P('M2 1V9Q9 11 11 4Q13 11 21 8Q22 4 25 2', 2)) + petal(13.5, 13.5, 5.6, 5, .5, 135), irl: taper(spiral(12, 12, 8, .6, -135, 400), t => 3 - 1.4 * t) + sym(P('M8 3Q18-1 27 4', 2.4)),
};
FILS.tur = sym(leaf(2, 3, 26, 4.2, 4)) + tulip(11, 11, .72, 135); FILS.pak = sym(P('M1 20Q2 13 7 12Q7 7 12 7Q13 2 20 1H26', 2.2)) + petal(12.5, 12.5, 5, 6);

const PORT = { band: [40, P('M0 10C6 10 8 4 14 4S20 10 14 10.5C10 10.5 10 7 13 7M20 10C26 10 28 4 34 4S40 10 34 10.5C30 10.5 30 7 33 7', 1.9)], emblem: rot(32, 32, 8, i => i % 2 ? P('M32 32L29.4 27 32 15 34.6 27Z') : P('M32 32L27.4 25 32 5 36.6 25Z')) + C(32, 32, 19, 2) + C(32, 32, 4.4) + C(32, 32, 29, 2.2), pattern: [48, rot(24, 24, 4, () => P('M24 24L21.6 19.6 24 10 26.4 19.6Z')) + C(24, 24, 13, 1.2) + C(0, 0, 3) + C(48, 0, 3) + C(0, 48, 3) + C(48, 48, 3)] };

// a woven textile tile: the nation's figure inside an ogee lattice, set brick fashion so that it repeats without a seam
const cloth = id => {
  const W = 120, H = 160, e = id === 'port' ? PORT.emblem : EMB[id].emblem, p = id === 'port' ? PORT.pattern : PAT[id].pattern, motif = (x, y) => G(`translate(${x - 26} ${y - 26}) scale(.81)`, solid(e));
  if (id === 'jpn') { let s = ''; for (let r = -1; r < 9; r++) for (let c = -1; c < 4; c++) { const x = c * 40 + (r % 2 ? 20 : 0), y = r * 20 + 20; s += [18.4, 12.4, 6.4].map(q => P(`M${x - q} ${y}A${q} ${q} 0 0 1 ${x + q} ${y}`, 2)).join(''); } return [W, H, s]; }
  if (id === 'chn' || id === 'irq') { const [pw, pat] = p, k = 40 / pw; let s = ''; for (let x = 0; x < W; x += 40) for (let y = 0; y < H; y += 40) s += G(`translate(${x} ${y}) scale(${k})`, solid(pat)); return [W, H, s]; }
  const og = P(`M0 0C6 34 60 40 60 80S6 126 0 160M120 0C114 34 60 40 60 80S114 126 120 160`, 3) + P(`M0 0C14 30 50 44 60 80C50 116 14 130 0 160M120 0C106 30 70 44 60 80C70 116 106 130 120 160`, 1.2);
  return [W, H, og + C(60, 80, 5) + [[0, 0], [120, 0], [0, 160], [120, 160]].map(q => C(...q, 5)).join('') + [[0, 80], [120, 80], [60, 0], [60, 160]].map(q => motif(...q)).join('')];
};

(async () => {
  const b = await chromium.launch(), page = await b.newPage(), meta = {};
  const ras = async (name, w, h, body) => {
    const u = await page.evaluate(async ([w, h, s, body]) => { const i = new Image(); i.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w * s}" height="${h * s}" viewBox="0 0 ${w} ${h}">${body}</svg>`); await i.decode(); const c = document.createElement('canvas'); c.width = w * s; c.height = h * s; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0); return c.toDataURL(); }, [w, h, SS, body]);
    fs.writeFileSync(`${OUT}/${name}.png`, Buffer.from(u.split(',')[1], 'base64'));
  };
  const quad = (S, s) => s + G(`translate(${S} 0) scale(-1 1)`, s) + G(`translate(0 ${S}) scale(1 -1)`, s) + G(`translate(${S} ${S}) scale(-1 -1)`, s);
  for (const id of IDS) {
    const m = id === 'port' ? PORT : BAND[id], [bw, bd] = m.band, band = solid(bd);
    // the band runs in the channel between the two rims: 16 px deep on the large frame, laid out from the corner outward
    const chan = (c0, len, y, k) => { const per = bw * k; let s = ''; for (let x = c0 - Math.ceil(c0 / per) * per; x < c0 + len + per * 4; x += per) s += G(`translate(${n(x)} ${y}) scale(${k})`, band); return s; };
    const big = { C: 112, T: 26, block: 38 }, k = 16 / 14, per = bw * k, reps = Math.max(1, Math.round(96 / per)); big.P = Math.round(per * reps); const kk = big.P / reps / bw, S = big.C * 2 + big.P;
    const top = `<clipPath id="t"><rect x="${big.block}" y="5" width="${S - big.block * 2}" height="16"/></clipPath><g clip-path="url(#t)">${chan(big.C, big.P, 5, kk)}</g>`;
    await ras(id + '-frame-band', S, S, top + G(`rotate(90 ${S / 2} ${S / 2})`, top) + G(`rotate(180 ${S / 2} ${S / 2})`, top) + G(`rotate(270 ${S / 2} ${S / 2})`, top));
    await ras(id + '-frame-fil', S, S, quad(S, G('translate(26 26)', FIL[id])));
    await ras(id + '-frame-boss', S, S, quad(S, G('translate(3 3)', G('scale(.5)', solid(id === 'port' ? PORT.emblem : EMB[id].emblem)))));
    const sm = { C: 42, T: 10, P: 40 }, s2 = sm.C * 2 + sm.P; await ras(id + '-panel-fil', s2, s2, quad(s2, G('translate(10 10)', FILS[id])));
    await ras(id + '-emblem', 64, 64, solid(id === 'port' ? PORT.emblem : EMB[id].emblem));
    const bk = 1.2, reps2 = Math.max(2, Math.round(120 / (bw * bk))), bl = Math.round(bw * bk * reps2), kb = bl / reps2 / bw; await ras(id + '-band', bl, 26, Array.from({ length: reps2 + 2 }, (_, i) => G(`translate(${n((i - 1) * bw * kb)} ${n(13 - 7 * kb)}) scale(${n(kb * 100) / 100})`, band)).join(''));
    // section divider: a scroll that thins to nothing
    await ras(id + '-rule', 180, 26, G('translate(4 13)', C(4, 0, 3.6) + taper([[8, 0], [60, 0], [172, 0]], t => 3.2 * (1 - t)) + [1, -1].map(q => G(`scale(1 ${q})`, taper([...bez([[8, 0], [22, 1], [26, 11], [42, 8]], 18), ...spiral(42, 4.4, 3.8, .8, 90, -250, 20)], t => 1 + 2.4 * Math.sin(Math.PI * Math.min(1, t + .1))) + leaf(30, 7, 22, 3, 6) + leaf(52, 1, 34, 3.4, 8))).join('')));
    const [cw, ch, cs] = cloth(id); await ras(id + '-cloth', cw, ch, cs);
    meta[id] = { frame: big, panel: sm, band: bl, cloth: [cw, ch] };
  }
  fs.writeFileSync(OUT + '/meta.json', JSON.stringify({ ss: SS, nations: meta }, null, 1)); await b.close(); console.log('masks for', IDS.join(' '));
})();
