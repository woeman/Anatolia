// Step 1 of the map view's architecture: each country is its own world, built from its own material.
//   tur  Iznik tiles          irq  glazed brick         chn  red lacquer and roof tiles   jpn  dark timber and paper
//   usa  Art Deco steel       gbr  Gothic limestone     irl  carved granite and bronze    pak  inlaid white marble
// This draws the material tiles in colour (tex), their relief (rel), and the silhouettes of every piece as masks.
// Step 2 (tools/ui-worlds.py) lights them. Usage: node tools/ui-worlds.js <maskDir> [tur,irq,...]
'use strict';
const fs = require('fs'), path = require('path'); const { chromium } = require('playwright');
const OUT = path.resolve(process.argv[2] || 'masks'); fs.mkdirSync(OUT, { recursive: true });
const IDS = (process.argv[3] || 'tur,irq,chn,jpn,usa,gbr,irl,pak').split(','), SS = 4;

const n = v => +v.toFixed(2), W = '#fff';
const F = (d, c = W, a = '') => `<path d="${d}" fill="${c}" ${a}/>`, L = (d, w, c = W, a = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${a}/>`;
const C = (x, y, r, c = W, w = 0) => w ? `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="none" stroke="${c}" stroke-width="${w}"/>` : `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${c}"/>`;
const R = (x, y, w, h, c = W, r = 0) => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${c}" rx="${r}"/>`, G = (t, s) => `<g transform="${t}">${s}</g>`;
const each = (k, f) => Array.from({ length: k }, (_, i) => f(i)).join(''), rot = (x, y, k, f, a0 = 0) => each(k, i => G(`rotate(${n(a0 + i * 360 / k)} ${x} ${y})`, f(i))), mir = (w, s) => s + G(`translate(${w} 0) scale(-1 1)`, s);
const star = (x, y, r, q, k, a0 = -90) => { let d = ''; for (let i = 0; i < k * 2; i++) { const a = (a0 + i * 180 / k) * Math.PI / 180, z = i % 2 ? q : r; d += (i ? 'L' : 'M') + n(x + z * Math.cos(a)) + ' ' + n(y + z * Math.sin(a)); } return d + 'Z'; };
const spi = (x, y, r0, r1, a0, a1, k = 44) => 'M' + Array.from({ length: k + 1 }, (_, i) => { const t = i / k, a = (a0 + (a1 - a0) * t) * Math.PI / 180, r = r0 + (r1 - r0) * t; return n(x + r * Math.cos(a)) + ' ' + n(y + r * Math.sin(a)); }).join('L');
const wrap = (s, w = 128, h = w) => [-1, 0, 1].map(i => [-1, 0, 1].map(j => G(`translate(${i * w} ${j * h})`, s)).join('')).join('');
let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const bloom = (x, y, r, k, c, c2) => rot(x, y, k, () => `<ellipse cx="${x}" cy="${n(y - r * .58)}" rx="${n(r * .33)}" ry="${n(r * .44)}" fill="${c}"/>`) + C(x, y, r * .26, c2);
const tulipC = (x, y, s, r, c, c2) => G(`translate(${x} ${y}) rotate(${r}) scale(${s})`, F('M0-12C-7-7-9 2-4 9H4C9 2 7-7 0-12Z', c) + F('M0-12C-2-5-2 3 0 9C2 3 2-5 0-12Z', c2) + F('M-4 9C-12 4-11-6-9-10C-8-4-6 0-3 4ZM4 9C12 4 11-6 9-10C8-4 6 0 3 4Z', c));

// ---------- materials: [colour tile, relief tile (white is high)], both 128 x 128 and seamless ----------
const TEX = {
  tur() {
    const b = '#1b3f9c', t = '#13909a', r = '#c8351f', sc = (dx, dy) => G(`translate(${dx} ${dy})`, L('M0 64C10 40 26 30 32 32M64 64C54 40 38 30 32 32M32 32C24 20 10 12 0 0M32 32C40 20 54 12 64 0', 2.2, b) + tulipC(32, 27, 1.15, 0, r, '#f3efe4') + F('M32 62C24 54 24 46 32 40C40 46 40 54 32 62Z', b) + C(32, 51, 3, '#f3efe4') + bloom(0, 32, 11, 8, t, '#f0c343') + F('M14 48C8 44 6 38 8 34C12 36 15 41 14 48ZM50 48C56 44 58 38 56 34C52 36 49 41 50 48ZM16 14C20 10 22 5 21 0C17 2 14 8 16 14ZM48 14C44 10 42 5 43 0C47 2 50 8 48 14Z', t));
    return [R(0, 0, 128, 128, '#eceee6') + wrap(sc(0, 0) + sc(64, 0) + sc(0, 64) + sc(64, 64)) + L('M0 0H128M0 64H128M0 0V128M64 0V128M128 0V128M0 128H128', 1.3, '#8d9a9c'), R(0, 0, 128, 128) + L('M0 0H128M0 64H128M0 0V128M64 0V128M128 0V128M0 128H128', 1.8, '#000')];
  },
  irq() {
    let c = R(0, 0, 128, 128, '#0a1c4a'), h = ''; const cols = ['#1746a8', '#1c55c2', '#123a92', '#1f63cf', '#1a4db4', '#17579a'];
    for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) { const X = x * 32 + (y % 2 ? 16 : 0), col = cols[Math.floor(rnd() * 6)]; for (const d of [0, -128]) { c += R(X + d + .8, y * 16 + .8, 30.4, 14.4, col, 1.5); h += R(X + d + 1, y * 16 + 1, 30, 14, '#bbb', 2); } }
    const ro = (x, y) => C(x, y, 12.5, '#0c1f57') + bloom(x, y, 12, 8, '#f3e7c4', '#e8a81f'), rh = (x, y) => C(x, y, 12.5, '#ddd') + bloom(x, y, 12, 8, W, W);
    return [c + wrap(ro(32, 32) + ro(96, 96)), R(0, 0, 128, 128, '#000') + h + wrap(rh(32, 32) + rh(96, 96))];
  },
  chn() {
    const k = '#f0c04a', cl = (x, y, s) => G(`translate(${x} ${y}) scale(${s})`, L(spi(0, 0, 9, 1, 180, 560) + spi(17, 3, 6.5, 1, 200, 540).replace('M', 'M') + 'M-9 0C-18 0-22 8-14 12H26C34 11 31 3 24 3', 2.2, k)), lat = 'M0 0H128V128H0ZM64 0L128 64L64 128L0 64Z';
    return [R(0, 0, 128, 128, '#a5160c') + L(lat, 7, '#7d0f08') + L(lat, 1.6, k) + wrap(cl(58, 60, 1.05) + cl(-6, -4, 1.05)), R(0, 0, 128, 128, '#444') + L(lat, 7, '#999') + L(lat, 2, W) + wrap(cl(58, 60, 1.05).replaceAll(k, W) + cl(-6, -4, 1.05).replaceAll(k, W))];
  },
  jpn() {
    let c = '', h = ''; const cols = ['#3b2718', '#452e1d', '#33210f', '#3f2a1a']; for (let i = 0; i < 4; i++) { c += R(0, i * 32, 128, 32, cols[i]); for (let j = 0; j < 9; j++) { const y = i * 32 + 3 + j * 3.2, a = 1 + rnd() * 1.6; c += L(`M0 ${n(y)}C32 ${n(y - a)} 32 ${n(y - a)} 64 ${n(y)}S96 ${n(y + a)} 128 ${n(y)}`, .5 + rnd() * .9, rnd() > .5 ? '#23150a' : '#5a3d27', 'opacity=".7"'); } h += R(0, i * 32 + 1.2, 128, 29.6, '#ccc', 1); }
    return [c + each(5, i => L(`M0 ${i * 32}H128`, 1.6, '#120a04')), R(0, 0, 128, 128, '#000') + h];
  },
  usa() {
    const st = '#93a4b6', d = '#152c56', g = '#d9a441', fan = (x, y) => G(`translate(${x} ${y})`, each(4, i => L(`M${-32 + i * 8} 0A${32 - i * 8} ${32 - i * 8} 0 0 1 ${32 - i * 8} 0`, i ? 1.6 : 2.6, i % 2 ? st : g)) + each(7, i => { const a = (180 + 22.5 * (i + 1)) * Math.PI / 180; return L(`M${n(9 * Math.cos(a))} ${n(9 * Math.sin(a))}L${n(30 * Math.cos(a))} ${n(30 * Math.sin(a))}`, 1.1, st); }));
    const s = R(0, 0, 128, 128, d) + wrap(each(4, r => each(3, i => fan(i * 64 - 32 + (r % 2 ? 32 : 0), (r + 1) * 32)))); return [s, R(0, 0, 128, 128, '#444') + wrap(each(4, r => each(3, i => fan(i * 64 - 32 + (r % 2 ? 32 : 0), (r + 1) * 32)))).replaceAll(st, '#ddd').replaceAll(g, W)];
  },
  gbr() {
    let c = R(0, 0, 128, 128, '#5f574c'), h = R(0, 0, 128, 128, '#000'); const cols = ['#a79b87', '#9a8e7a', '#b0a591', '#a09581', '#93876f'];
    [[0, 40, 48, 40], [20, 56, 52, 0], [0, 64, 34, 30], [30, 38, 60, 0]].forEach((r, y) => { let x = r[0] ? r[0] - 128 : 0; const ws = r.filter(v => v); for (let i = 0; i < 9; i++) { const w = [40, 48, 40, 52, 34, 42][(i + y) % 3 + (y % 2 ? 3 : 0)]; const col = cols[(i % 3 + y) % 5]; c += R(x + .9, y * 32 + .9, w - 1.8, 30.2, col, 1.4); h += R(x + 1, y * 32 + 1, w - 2, 30, '#aaa', 2); x += w; } });
    return [c, h];
  },
  irl() {
    const k = (w, c) => wrap(L('M0 32C16 0 48 0 64 32S112 64 128 32M0 32C16 64 48 64 64 32S112 0 128 32M0 96C16 64 48 64 64 96S112 128 128 96M0 96C16 128 48 128 64 96S112 64 128 96', w, c)); const sp = c => wrap([[32, 32], [96, 32], [32, 96], [96, 96]].map(([x, y]) => [0, 120, 240].map(a => G(`rotate(${a} ${x} ${y})`, L(spi(x, y - 6.5, 5.6, .8, 90, 520), 2, c))).join('')).join(''));
    return [R(0, 0, 128, 128, '#4d564c') + k(9, '#6f7a68') + k(1.6, '#39423a') + sp('#89937c'), R(0, 0, 128, 128, '#333') + k(9, '#aaa') + k(1.8, '#444') + sp(W)];
  },
  pak() {
    const g = '#1d7a58', r = '#c0392b', b = '#2a5fa8', o = '#e2a33a', fl = (x, y) => G(`translate(${x} ${y})`, L('M0 26C-2 14 2 8 0-4M0 18C-10 16-14 8-15 0M0 18C10 16 14 8 15 0M0 26C-10 26-18 22-22 16M0 26C10 26 18 22 22 16', 1.5, g) + bloom(0, -10, 12, 6, r, o) + bloom(-16, -5, 7, 5, b, o) + bloom(16, -5, 7, 5, b, o) + F('M-22 16C-20 9-15 8-11 9C-13 14-17 17-22 16ZM22 16C20 9 15 8 11 9C13 14 17 17 22 16Z', g)), oc = (x, y) => L(star(x, y, 37, 32, 8, -67.5), 1.6, '#b98f3c');
    return [R(0, 0, 128, 128, '#ece5d8') + wrap(oc(32, 32) + oc(96, 96) + fl(32, 30) + fl(96, 94) + F(star(96, 32, 13, 6, 8), b) + F(star(32, 96, 13, 6, 8), b) + C(96, 32, 4, o) + C(32, 96, 4, o)), R(0, 0, 128, 128, '#bbb') + wrap(oc(32, 32).replaceAll('#b98f3c', '#555') + oc(96, 96).replaceAll('#b98f3c', '#555'))];
  },
};

// ---------- silhouettes ----------
// top: the lintel over the board, 160 wide to the repeat: the wall is y 0 to 72 and what hangs below it reaches 108
// ledge: the parapet the panels stand on, 160 wide: the wall is y 40 to 130 and the cresting rises above it to 0
// span: the top left corner of the view, 320 x 230, curving away from the corner
// tab: 54 x 58; end: 230 x 74; each has a body, and gold ornament (o) laid on it
const hang = (k, f) => each(160 / k + 2, i => G(`translate(${(i - 1) * k} 0)`, f(i)));
const SH = {
  tur: {
    top: R(0, 0, 160, 72) + hang(40, () => F('M-20 71H20V72C14 74 7 79 4 88C3 93 1 98 0 104C-1 98-3 93-4 88C-7 79-14 74-20 72Z')), topO: hang(40, () => G('translate(0 84)', F('M0-9C-4-6-5 0-2 4L0 2L2 4C5 0 4-6 0-9Z')) + C(20, 66, 2.4)) + R(0, 60, 160, 1.6),
    ledge: R(0, 40, 160, 92) + hang(40, () => F('M-19 42C-19 32-12 28-10 20C-8 12-4 8 0 0C4 8 8 12 10 20C12 28 19 32 19 42Z')), ledgeO: hang(40, () => G('translate(0 27) scale(1.4)', F('M0-9C-4-6-5 0-2 4L0 2L2 4C5 0 4-6 0-9Z') + L('M-2 4C-6 3-7-2-6-5M2 4C6 3 7-2 6-5', 1.2)) + C(20, 45, 2.6)) + R(0, 50, 160, 1.8),
    span: F('M0 0H320C282 3 262 12 236 14C222 34 178 28 160 52C146 72 112 64 98 90C90 112 58 112 50 142C44 164 14 172 14 196C12 210 4 216 0 230Z'), spanO: L('M236 14C222 34 178 28 160 52C146 72 112 64 98 90C90 112 58 112 50 142C44 164 14 172 14 196', 2.4) + G('translate(70 58) rotate(-45) scale(2.6)', F('M0-9C-4-6-5 0-2 4L0 2L2 4C5 0 4-6 0-9Z') + L('M-2 4C-6 3-7-2-6-5M2 4C6 3 7-2 6-5', 1.2)),
    tab: F('M3 56V22C3 13 14 13 27 2C40 13 51 13 51 22V56Z'), end: F('M4 37C16 30 20 12 34 8H196C210 12 214 30 226 37C214 44 210 62 196 66H34C20 62 16 44 4 37Z') },
  irq: {
    top: R(0, 0, 160, 72) + hang(40, () => F('M-20 71H20V79H13V87H7V95H-7V87H-13V79H-20Z')), topO: hang(40, () => F(star(0, 80, 6, 2.6, 8))) + R(0, 60, 160, 1.6),
    ledge: R(0, 40, 160, 92) + hang(53.3333, () => F('M-24 41V28H-17V19H-10V10H10V19H17V28H24V41Z')), ledgeO: hang(53.3333, () => F(star(0, 27, 8, 3.4, 8)) + C(0, 27, 2)) + R(0, 47, 160, 2.4) + hang(16, () => F('M-7 57L0 51L7 57L0 63Z')),
    span: F('M0 0H320V12H276V28H232V46H188V66H146V88H106V112H70V140H42V172H20V204H8V230H0Z'), spanO: [[44, 44, 24], [100, 34, 11], [34, 104, 11]].map(([x, y, r]) => rot(x, y, 8, () => `<ellipse cx="${x}" cy="${y - r * .6}" rx="${r * .26}" ry="${r * .38}" fill="#fff"/>`) + C(x, y, r * .2) + C(x, y, r * 1.14, W, 1.8)).join('') + L('M276 12V28H232V46H188V66H146V88H106V112H70V140H42V172H20V204H8', 2.4),
    tab: F('M3 56V20H10V12H17V3H37V12H44V20H51V56Z'), end: F('M4 28H14V18H24V8H206V18H216V28H226V46H216V56H206V66H24V56H14V46H4Z') },
  chn: {
    top: R(0, 0, 160, 72) + hang(20, () => F('M-10 71H10V76C7 77 7 80 7 82A7 7 0 0 1-7 82C-7 80-7 77-10 76Z') + F('M10 76L15 92L10 98L5 92Z')), topO: hang(20, () => C(0, 82, 6.4, W, 1.6) + C(0, 82, 2.6)) + R(0, 62, 160, 2.2),
    ledge: R(0, 44, 160, 88) + hang(80, () => R(-7, 6, 14, 40, W, 1.5) + F('M-9 8H9L6 2C6-1-6-1-6 2Z') + R(6, 16, 68, 5) + R(6, 36, 68, 5) + L('M12 28H26V24H34V32H46V24H54V28H68', 3)), ledgeO: hang(80, () => C(0, 17, 4.2) + C(0, 31, 4.2, W, 1.6)) + R(0, 49, 160, 2.4) + hang(16, () => L('M-8 60H4V54H-4V57', 1.6)),
    span: `<mask id="mk"><rect width="320" height="230" fill="#fff"/><path d="M40 230V150A110 110 0 0 1 150 40H320V230Z" fill="#000"/></mask>` + F('M0 0H320V14H150A136 136 0 0 0 14 150V230H0Z') + `<clipPath id="cq"><path d="M12 12H190V34H150C90 34 34 90 34 150V190H12Z"/></clipPath>` + G('', `<g clip-path="url(#cq)">${each(12, i => L(`M${i * 24} 0V230M0 ${i * 24}H320`, 4) + L(`M${i * 24 - 12} 12h12v12`, 3))}</g>`) + L('M190 34H150C90 34 34 90 34 150V190H12M190 34V12', 5),
    spanO: G('translate(50 50) scale(1.5)', L(spi(0, 0, 11, 1, 180, 600) + 'M-11 0C-22 0-24 12-14 14H26C38 13 34 2 25 3', 3) + L(spi(18, 2, 7.5, 1, 190, 560), 3)) + L('M320 13H150A136 136 0 0 0 13 150V230', 2),
    tab: F('M14 3H40C40 9 45 14 51 14V44C45 44 40 49 40 55H14C14 49 9 44 3 44V14C9 14 14 9 14 3Z'), end: F('M20 6H210C210 14 216 20 224 20V54C216 54 210 60 210 68H20C20 60 14 54 6 54V20C14 20 20 14 20 6Z') },
  jpn: {
    top: R(0, 0, 160, 72) + hang(32, () => R(-7, 70, 14, 22) + R(-16, 70, 32, 6)), topO: hang(32, () => R(-7, 86, 14, 6)) + R(0, 63, 160, 1.4),
    ledge: R(0, 46, 160, 86) + R(0, 14, 160, 6, W, 0) + R(0, 30, 160, 4) + hang(80, () => R(-5, 6, 10, 42) + F('M-7 8C-7 0 0 2 0-4C0 2 7 0 7 8Z')) + hang(20, () => R(-1.5, 18, 3, 30)), ledgeO: hang(80, () => R(-6, 11, 12, 4) + R(-6, 27, 12, 4)) + hang(32, () => [14, 9, 4].map(r => L(`M${-r} 62A${r} ${r} 0 0 1 ${r} 62`, 1.6)).join('')) + R(0, 64, 160, 1.4),
    span: F('M0 0H320V9H0Z') + F('M0 0H9V230H0Z') + F('M0 14C30 22 58 44 92 46C126 48 140 30 176 34C206 38 226 52 262 48C226 58 204 46 178 42C146 40 130 56 94 56C82 56 70 52 60 47C70 70 66 92 84 112C96 126 112 124 122 140C104 130 88 134 76 118C60 98 60 74 44 50C30 40 14 32 0 30Z') + L('M176 38C186 50 190 62 206 70M94 52C112 66 130 66 142 82M120 46C126 34 124 26 134 16M78 114C76 132 66 142 68 160M30 32C28 54 18 70 20 96', 3.4),
    spanO: '', tab: R(3, 3, 48, 53, W, 2), end: F('M16 8H214C220 8 224 12 224 18V56C224 62 220 66 214 66H16C10 66 6 62 6 56V18C6 12 10 8 16 8Z') },
  usa: {
    top: R(0, 0, 160, 72) + hang(80, () => each(9, i => { const q = Math.abs(i - 4); return R(-34 + i * 7.6 - .2, 70, 7.2, 34 - q * 7); }) + R(-40, 70, 80, 5)), topO: hang(80, () => F(star(0, 84, 7.5, 3, 5)) + L('M-34 76L-40 72L-46 76', 1.4)) + R(0, 60, 160, 1.4) + R(0, 64, 160, 1.4),
    ledge: R(0, 42, 160, 90) + hang(80, () => each(11, i => { const a = -90 + (i - 5) * 16, r = 40 - Math.abs(i - 5) * 3.2; return G(`translate(0 44) rotate(${a})`, F(`M0-1.6L${r}-3.6V3.6L0 1.6Z`)); }) + C(0, 44, 13)), ledgeO: hang(80, () => F(star(0, 40, 9, 3.7, 5)) + R(-4, 50, 8, 2)) + R(0, 48, 160, 1.6) + R(0, 52, 160, 1.6) + hang(40, () => L('M-20 62L0 56L20 62', 1.6)),
    span: `<clipPath id="us"><rect width="320" height="230"/></clipPath><g clip-path="url(#us)">` + each(15, i => { const a = 90 * i / 14, r = [292, 176, 150, 206, 136, 172, 124, 164, 120, 164, 128, 190, 140, 160, 222][i]; return G(`rotate(${n(a)})`, F(`M28-2L${r}-7.5L${r + 7} 0L${r} 7.5L28 2Z`)); }) + F('M0 0H96A96 96 0 0 1 0 96Z') + R(0, 0, 320, 10) + R(0, 0, 10, 230) + '</g>',
    spanO: F(star(36, 36, 24, 9.6, 5)) + L('M80 0A80 80 0 0 1 0 80M90 0A90 90 0 0 1 0 90', 2.2), tab: F('M11 3H43L51 11V48L43 56H11L3 48V11Z'), end: F('M4 37L18 23V14L28 8H202L212 14V23L226 37L212 51V60L202 66H28L18 60V51Z') },
  gbr: {
    top: R(0, 0, 160, 72) + hang(40, () => F('M-20 70H20C14 74 12 78 11 82C8 80 5 82 4.5 85C3 90 2 96 0 104C-2 96-3 90-4.5 85C-5 82-8 80-11 82C-12 78-14 74-20 70Z')), topO: hang(40, () => C(20, 63, 4.4, W, 1.5) + C(0, 84, 2.4)) + R(0, 55, 160, 1.6),
    ledge: R(0, 44, 160, 88) + hang(80, () => F('M-7 46V22L0-2L7 22V46Z') + each(4, i => C(-6 + (i % 2) * 12, 20 - (i >> 1) * 7, 2.4)) + R(6, 14, 68, 5) + F('M8 46V34C8 24 18 24 22 18C26 24 36 24 38 34V46H34V36C32 30 26 30 22 26C18 30 12 30 12 36V46ZM42 46V34C44 24 54 24 58 18C62 24 72 24 72 34V46H68V36C68 30 62 30 58 26C54 30 48 30 46 36V46Z')), ledgeO: hang(40, () => rot(20, 57, 4, () => C(20, 53, 3.2, W, 1.4))) + R(0, 48, 160, 1.4) + R(0, 66, 160, 1.2),
    span: F('M0 0H320V12C250 12 210 22 170 44C200 40 180 60 158 58C120 70 96 92 78 122C84 142 64 160 56 136C34 160 14 196 12 230H0Z'),
    spanO: [[62, 60, 30], [124, 34, 17], [32, 122, 17], [176, 26, 10], [25, 170, 9]].map(([x, y, r]) => C(x, y, r, W, 3.4) + (r > 12 ? rot(x, y, 4, () => C(x, y - r * .43, r * .36, W, 2.2)) : '')).join('') + L('M320 11C250 12 210 22 170 44M158 58C120 70 96 92 78 122M56 136C34 160 14 196 11 230', 3),
    tab: F('M3 56V26C3 14 16 10 27 2C38 10 51 14 51 26V56Z'), end: F('M4 37L16 31V20C22 18 26 14 28 8H202C204 14 208 18 214 20V31L226 37L214 43V54C208 56 204 60 202 66H28C26 60 22 56 16 54V43Z') },
  irl: {
    top: F('M0 0H160V74C150 78 146 72 138 75C128 80 122 72 112 76C100 80 92 73 80 76C70 79 62 72 50 76C40 79 32 72 22 75C14 79 8 74 0 74Z') + hang(80, () => F('M-20 72H20C14 84 6 88 0 104C-6 88-14 84-20 72Z')), topO: hang(80, () => [0, 120, 240].map(a => G(`rotate(${a} 0 82)`, L(spi(0, 77.5, 4.4, .6, 90, 480), 1.7))).join('')) + R(0, 61, 160, 1.4),
    ledge: F('M0 132V42C10 36 18 44 28 40C40 34 50 42 62 38C74 34 84 42 96 38C108 34 118 42 130 39C142 35 150 44 160 42V132Z') + hang(160, () => F('M20 48L24 6C26 0 38-2 42 4L48 48ZM64 48L66 18C70 12 82 12 86 18L88 48ZM112 48L108 10C112 2 126 0 130 8L134 48Z')), ledgeO: hang(160, () => C(34, 22, 8, W, 2) + R(33, 8, 2.4, 36) + R(24, 21, 20, 2.4) + L(spi(76, 28, 7, .8, 90, 620), 2) + [0, 120, 240].map(a => G(`rotate(${a} 121 24)`, L(spi(121, 19, 5, .6, 90, 480), 1.8))).join('')) + R(0, 53, 160, 1.6),
    span: F('M0 0H320C296 12 270 8 250 16C224 28 206 20 190 30A130 130 0 0 0 30 190C20 204 28 212 14 222L0 230Z') , spanO: C(150, 150, 132, W, 3) + G('translate(60 60)', [0, 120, 240].map(a => G(`rotate(${a})`, L(spi(0, -20, 17, 1.4, 90, 690), 4))).join('')) + L(spi(150, 24, 10, 1, 90, 560), 2.6) + L(spi(24, 150, 10, 1, 0, 470), 2.6),
    tab: F('M27 2C42 2 51 12 51 27V46C51 53 47 56 40 56H14C7 56 3 53 3 46V27C3 12 12 2 27 2Z'), end: F('M4 37C4 20 14 8 34 8C44 8 48 10 54 10H176C182 10 186 8 196 8C216 8 226 20 226 37C226 54 216 66 196 66C186 66 182 64 176 64H54C48 64 44 66 34 66C14 66 4 54 4 37Z') },
  pak: {
    top: R(0, 0, 160, 72) + hang(80, () => F('M-40 70H40C38 76 32 76 30 73C28 80 21 81 18 76C16 85 9 87 6 82C5 92 3 96 0 106C-3 96-5 92-6 82C-9 87-16 85-18 76C-21 81-28 80-30 73C-32 76-38 76-40 70Z')), topO: hang(80, () => F('M0 78C-4 82-4 88 0 93C4 88 4 82 0 78Z')) + R(0, 60, 160, 1.4) + hang(16, () => F(star(8, 66, 3, 1.4, 4))),
    ledge: R(0, 44, 160, 88) + `<mask id="jl"><rect width="160" height="60" fill="#fff"/>${hang(16, () => each(2, j => F(star(8, 25 + j * 12, 5.6, 2.8, 6), '#000')))}</mask>` + `<g mask="url(#jl)">${R(0, 16, 160, 32)}</g>` + hang(80, () => R(-6, 14, 12, 34) + F('M-10 15C-12 8-4 6 0-4C4 6 12 8 10 15Z')), ledgeO: hang(80, () => C(0, 24, 3.4) + F('M0 34L4 39L0 44L-4 39Z')) + R(0, 50, 160, 1.6) + R(0, 14, 160, 1.6),
    span: `<mask id="ps"><rect width="320" height="230" fill="#fff"/>${each(12, i => each(9, j => { const x = 16 + i * 18 + (j % 2) * 9, y = 18 + j * 16; return x + y * 1.15 < 126 && x + y > 40 ? F(star(x, y, 7, 3.4, 6), '#000') : ''; }))}</mask><g mask="url(#ps)">` + F('M0 0H320C316 14 292 18 280 10C276 28 248 32 236 18C228 40 198 44 186 26C178 54 146 60 134 40C130 70 98 82 84 60C84 92 58 104 44 88C48 120 32 134 20 124C26 154 18 172 8 170C12 196 8 214 0 230Z') + '</g>',
    spanO: L('M320 1C316 14 292 18 280 10C276 28 248 32 236 18C228 40 198 44 186 26C178 54 146 60 134 40C130 70 98 82 84 60C84 92 58 104 44 88C48 120 32 134 20 124C26 154 18 172 8 170', 2.4),
    tab: F('M3 56V24C3 18 9 19 11 15C13 8 20 11 22 7C24 5 26 4 27 1C28 4 30 5 32 7C34 11 41 8 43 15C45 19 51 18 51 24V56Z'), end: F('M4 37C10 34 10 28 16 27C14 20 20 16 25 18C26 10 32 8 36 8H194C198 8 204 10 205 18C210 16 216 20 214 27C220 28 220 34 226 37C220 40 220 46 214 47C216 54 210 58 205 56C204 64 198 66 194 66H36C32 66 26 64 25 56C20 58 14 54 16 47C10 46 10 40 4 37Z') },
};
// Japan's corner is a cherry branch: its blossom is drawn in colour
const BLOSSOM = (() => { seed = 11; const at = [[262, 48], [206, 70], [142, 82], [134, 16], [122, 140], [68, 160], [20, 96], [92, 50], [176, 38], [60, 50], [84, 112], [226, 47], [112, 128], [190, 52], [44, 40], [118, 66], [28, 66], [74, 88], [150, 40], [128, 28], [72, 136], [104, 58], [240, 54], [200, 62]];
  return at.map(([x, y], i) => each(i % 3 ? 2 : 3, j => { const X = x + (rnd() - .5) * 20, Y = y + (rnd() - .5) * 18, r = 6.5 + rnd() * 6; return rot(X, Y, 5, () => F(`M${n(X)} ${n(Y)}C${n(X - r * .62)} ${n(Y - r * .5)} ${n(X - r * .5)} ${n(Y - r * 1.02)} ${n(X - r * .1)} ${n(Y - r)}L${n(X)} ${n(Y - r * .84)}L${n(X + r * .1)} ${n(Y - r)}C${n(X + r * .5)} ${n(Y - r * 1.02)} ${n(X + r * .62)} ${n(Y - r * .5)} ${n(X)} ${n(Y)}Z`, ['#f7c6d2', '#f2a9bd', '#fbdde4'][Math.floor(rnd() * 3)]), rnd() * 72) + C(X, Y, r * .17, '#b8405f'); })).join(''); })();

(async () => {
  const b = await chromium.launch(), p = await b.newPage({ deviceScaleFactor: SS });
  const ras = async (name, w, h, body, clear) => { await p.setViewportSize({ width: Math.ceil(w), height: Math.ceil(h) }); await p.setContent(`<style>html,body{margin:0;background:${clear ? 'transparent' : '#000'}}svg{display:block}</style><svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`); await p.screenshot({ path: `${OUT}/${name}.png`, clip: { x: 0, y: 0, width: w, height: h }, omitBackground: !!clear }); };
  for (const id of IDS) {
    const [t, r] = TEX[id](), s = SH[id]; await ras(`w-${id}-tex`, 128, 128, t); await ras(`w-${id}-rel`, 128, 128, r);
    await ras(`w-${id}-top`, 160, 110, s.top); await ras(`w-${id}-topO`, 160, 110, s.topO); await ras(`w-${id}-ledge`, 160, 132, G('translate(0 4)', s.ledge)); await ras(`w-${id}-ledgeO`, 160, 132, G('translate(0 4)', s.ledgeO));
    await ras(`w-${id}-span`, 320, 230, s.span); await ras(`w-${id}-spanO`, 320, 230, s.spanO); await ras(`w-${id}-tab`, 54, 58, s.tab); await ras(`w-${id}-end`, 230, 74, s.end);
  }
  await ras('w-jpn-blossom', 320, 230, BLOSSOM, true); await b.close(); console.log('worlds:', IDS.join(' '));
})();
