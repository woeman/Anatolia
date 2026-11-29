// motifs.js: each campaign's decorative art for the interface, drawn in code as small SVGs (purely visual).
// Every country gets four pieces in gold line work, inspired by its own decorative tradition:
//   band    a repeating border strip (under the top bar, along panel headers)
//   corner  an ornament for the corners of the big panels
//   pattern a faint all-over tile for panel backgrounds
//   emblem  a medallion (the drawer's watermark, the introduction, the top bar)
// They are original drawings, not copies of any particular object.

const MOTIF_GOLD = '#d9b86c';
const motifPath = (d, w = 1.2, o = 1, extra = '') => `<path d="${d}" fill="none" stroke="${MOTIF_GOLD}" stroke-width="${w}" stroke-opacity="${o}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const motifFill = (d, o = 1, col = MOTIF_GOLD) => `<path d="${d}" fill="${col}" fill-opacity="${o}"/>`;
const motifCircle = (x, y, r, o = 1, fill = false, w = 1.1) => `<circle cx="${x}" cy="${y}" r="${r}" ${fill ? `fill="${MOTIF_GOLD}" fill-opacity="${o}"` : `fill="none" stroke="${MOTIF_GOLD}" stroke-opacity="${o}" stroke-width="${w}"`}/>`;
const motifRot = (cx, cy, n, f) => Array.from({ length: n }, (_, i) => `<g transform="rotate(${(i * 360 / n).toFixed(2)} ${cx} ${cy})">${f(i)}</g>`).join('');
const motifStar = (cx, cy, r1, r2, k, rot = -90) => { let d = ''; for (let i = 0; i < k * 2; i++) { const a = (rot + i * 180 / k) * Math.PI / 180, r = i % 2 ? r2 : r1; d += (i ? 'L' : 'M') + (cx + r * Math.cos(a)).toFixed(2) + ' ' + (cy + r * Math.sin(a)).toFixed(2); } return d + 'Z'; };
// the two thin rules every band sits between
const motifRules = w => motifPath(`M0 0.8 H${w} M0 13.2 H${w}`, 0.8, 0.55);
const tulip = (x, y, s = 1, rot = 0) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">${motifFill('M0 -5 C-2.2 -3 -3.2 -0.5 -2 2 L0 0.8 L2 2 C3.2 -0.5 2.2 -3 0 -5Z', 0.95)}${motifPath('M-2 2 C-4.4 0.6 -4.6 -2.6 -3.4 -4.4 M2 2 C4.4 0.6 4.6 -2.6 3.4 -4.4 M0 2 V6', 0.9)}</g>`;
const rosette = (x, y, r, petals = 8, o = 1) => motifRot(x, y, petals, () => motifFill(`M${x} ${y} C${x - r * 0.38} ${y - r * 0.45} ${x - r * 0.3} ${y - r * 0.9} ${x} ${y - r} C${x + r * 0.3} ${y - r * 0.9} ${x + r * 0.38} ${y - r * 0.45} ${x} ${y}Z`, o)) + motifCircle(x, y, r * 0.22, 1, true);
const spiral = (x, y, r, turns = 2.2, dir = 1) => { let d = ''; const n = 40; for (let i = 0; i <= n; i++) { const t = i / n, a = dir * t * turns * Math.PI * 2, rr = r * t; d += (i ? 'L' : 'M') + (x + rr * Math.cos(a)).toFixed(2) + ' ' + (y + rr * Math.sin(a)).toFixed(2); } return d; };

const MOTIFS = {
  // Ottoman court art: tulips, the curling saz leaf, the Seljuk eight-pointed star
  tur: {
    band: [40, motifRules(40) + motifPath('M0 7 C6 2 14 2 20 7 S34 12 40 7', 1.1) + tulip(10, 5.4, 0.62) + tulip(30, 8.6, 0.62, 180)],
    corner: motifPath('M4 60 V10 Q4 4 10 4 H60 M9 60 V14 Q9 9 14 9 H60', 1.1, 0.8) + motifPath('M14 40 C14 24 24 14 40 14 C30 18 22 26 18 38 Z', 1.1) + motifPath(spiral(23, 23, 6, 1.6), 1) + tulip(30, 30, 1.1, 135) + motifCircle(44, 9, 1.4, 1, true) + motifCircle(9, 44, 1.4, 1, true),
    pattern: [48, motifPath(motifStar(24, 24, 12, 8.6, 8, -90 + 22.5), 0.9) + motifCircle(24, 24, 3, 1) + motifCircle(0, 0, 2, 1, true) + motifCircle(48, 0, 2, 1, true) + motifCircle(0, 48, 2, 1, true) + motifCircle(48, 48, 2, 1, true)],
    emblem: motifCircle(32, 32, 29, 0.8) + motifCircle(32, 32, 26, 0.45) + tulip(32, 30, 3.1) + motifPath('M32 48 C26 46 20 42 17 34 M32 48 C38 46 44 42 47 34', 1.2),
  },
  // Mesopotamia: glazed rosettes and stepped battlements, as on the old city gates
  irq: {
    band: [28, motifRules(28) + motifPath('M0 12 H4 V9 H8 V6 H11 V3 H17 V6 H20 V9 H24 V12 H28', 1.1) + motifCircle(14, 8, 1.4, 1, true)],
    corner: motifPath('M4 60 V4 H60', 1.1, 0.8) + motifPath('M10 60 V22 H16 V16 H22 V10 H60', 1.1) + rosette(30, 30, 9, 8) + motifCircle(30, 30, 11, 0.7) + motifCircle(46, 18, 1.5, 1, true) + motifCircle(18, 46, 1.5, 1, true),
    pattern: [40, rosette(20, 20, 7, 8, 0.9) + motifPath('M0 0.5 H40 M0 39.5 H40', 0.7, 0.6)],
    emblem: motifCircle(32, 32, 29, 0.8) + motifRot(32, 32, 16, () => motifCircle(32, 6.5, 1.3, 1, true)) + rosette(32, 32, 19, 8) + motifCircle(32, 32, 21, 0.6),
  },
  // China: the continuous key fret and the curling auspicious cloud
  chn: {
    band: [24, motifRules(24) + motifPath('M0 11 H18 V3 H6 V8 H13 V6 M18 11 H24', 1.1)],
    corner: motifPath('M4 60 V4 H60', 1.1, 0.8) + motifPath('M10 60 V10 H34 V22 H22 V16 H28 M10 34 H22 V46 H16 V40', 1.1) + motifPath('M36 40 C36 32 46 32 46 38 C46 42 41 42 41 39 M46 38 C50 30 60 34 56 41 C54 45 48 44 50 40', 1.1),
    pattern: [36, motifPath('M0 0 H36 V36 H0 Z M18 4 L32 18 L18 32 L4 18 Z M18 12 V24 M12 18 H24', 0.8, 0.8)],
    emblem: motifCircle(32, 32, 29, 0.8) + motifPath('M14 38 C12 28 22 24 27 30 C26 20 38 18 40 27 C46 22 54 30 49 37 C52 42 46 47 41 44 L18 44 C12 44 11 39 14 38 Z', 1.4) + motifPath(spiral(27, 34, 4.5, 1.4) + ' ' + spiral(40, 33, 4.5, 1.4, -1), 1.1) + motifPath('M20 50 H44', 1, 0.7),
  },
  // America: Federal stars and beading, the fan of a quilt or a deco sunburst
  usa: {
    band: [30, motifRules(30) + motifFill(motifStar(15, 7, 4.2, 1.8, 5), 0.95) + motifCircle(4, 7, 1.2, 1, true) + motifCircle(26, 7, 1.2, 1, true)],
    corner: motifPath('M4 60 V4 H60 M8 60 V8 H60', 1, 0.8) + Array.from({ length: 7 }, (_, i) => { const a = (i + 0.5) / 7 * Math.PI / 2, r1 = 12, r2 = i % 2 ? 26 : 32; return motifPath(`M${(8 + r1 * Math.cos(a)).toFixed(1)} ${(8 + r1 * Math.sin(a)).toFixed(1)} L${(8 + r2 * Math.cos(a)).toFixed(1)} ${(8 + r2 * Math.sin(a)).toFixed(1)}`, 1.1); }).join('') + motifPath('M44 8 A36 36 0 0 1 8 44', 1, 0.7) + motifFill(motifStar(40, 40, 6, 2.5, 5), 0.95),
    pattern: [44, motifPath('M22 0 L44 22 L22 44 L0 22 Z', 0.8, 0.7) + motifFill(motifStar(22, 22, 3.6, 1.5, 5), 0.8)],
    emblem: motifCircle(32, 32, 29, 0.8) + motifRot(32, 32, 13, () => motifFill(motifStar(32, 8.5, 2.2, 0.9, 5), 0.9)) + motifFill(motifStar(32, 33, 13, 5.2, 5), 0.95) + motifCircle(32, 32, 20, 0.5),
  },
  // Japan: seigaiha waves, the hemp-leaf star and the cherry blossom crest
  jpn: {
    band: [24, motifRules(24) + [0, 12, 24].map(cx => [10, 7, 4].map(r => motifPath(`M${cx - r} 13 A${r} ${r} 0 0 1 ${cx + r} 13`, 0.9)).join('')).join('')],
    corner: motifPath('M4 60 V4 H60', 1.1, 0.8) + motifRot(22, 22, 6, () => motifPath('M22 22 L22 6 M22 22 L28 12', 0.9)) + motifPath(motifStar(22, 22, 16, 16, 3) + motifStar(22, 22, 16, 16, 3, -30), 0.6, 0.6) + [44, 52].map(r => motifPath(`M60 ${r} A${60 - r + 4} ${60 - r + 4} 0 0 0 ${r} 60`, 0.9, 0.7)).join(''),
    pattern: [40, motifRot(20, 20, 6, () => motifPath('M20 20 L20 6 M20 20 L26 10', 0.7, 0.8)) + motifPath(motifStar(20, 20, 14, 14, 3) + motifStar(20, 20, 14, 14, 3, -30), 0.5, 0.5)],
    emblem: motifCircle(32, 32, 29, 0.8) + motifRot(32, 32, 5, () => motifPath('M32 32 C24 26 22 14 28 10 L32 13 L36 10 C42 14 40 26 32 32 Z', 1.3)) + motifRot(32, 32, 5, () => motifPath('M32 26 V20', 1, 0.8)) + motifCircle(32, 32, 3, 1, true),
  },
  // Ireland: spirals and interlaced knotwork
  irl: {
    band: [32, motifRules(32) + motifPath('M0 3.5 C8 3.5 8 10.5 16 10.5 S24 3.5 32 3.5', 1.1) + motifPath('M0 10.5 C8 10.5 8 3.5 13 3.5 M19 3.5 C24 3.5 24 10.5 32 10.5', 1.1) + motifCircle(16, 7, 1.2, 1, true)],
    corner: motifPath('M4 60 V4 H60', 1.1, 0.8) + motifPath(spiral(22, 22, 13, 2.4), 1.2) + motifPath('M40 6 C52 6 54 18 44 20 C36 22 34 12 40 6 M6 40 C6 52 18 54 20 44 C22 36 12 34 6 40', 1.1),
    pattern: [44, motifPath(spiral(22, 22, 8, 1.8), 0.8, 0.8) + motifCircle(0, 0, 1.6, 1, true) + motifCircle(44, 44, 1.6, 1, true)],
    emblem: motifCircle(32, 32, 29, 0.8) + motifRot(32, 32, 3, () => motifPath(spiral(32, 20, 9, 1.6) + ' M32 20 C34 28 33 30 32 32', 1.4)) + motifCircle(32, 32, 24, 0.4),
  },
  // Britain: Gothic arcading, quatrefoils and the double rose
  gbr: {
    band: [24, motifRules(24) + motifPath('M0 13 V8 Q0 3 6 2 Q12 3 12 8 V13 M12 13 V8 Q12 3 18 2 Q24 3 24 8 V13', 1) + motifCircle(6, 7, 1.5, 1) + motifCircle(18, 7, 1.5, 1)],
    corner: motifPath('M4 60 V4 H60 M8 60 V8 H60', 1, 0.8) + [[24, 16], [32, 24], [24, 32], [16, 24]].map(([x, y]) => motifCircle(x, y, 7, 1, false, 1.1)).join('') + motifCircle(24, 24, 2.2, 1, true) + motifPath('M40 12 Q46 4 52 12 Q46 10 46 18 Q46 10 40 12 M12 40 Q4 46 12 52 Q10 46 18 46 Q10 46 12 40', 1),
    pattern: [32, motifPath('M16 0 L32 16 L16 32 L0 16 Z', 0.8, 0.7) + motifCircle(16, 16, 1.8, 0.9, true)],
    emblem: motifCircle(32, 32, 29, 0.8) + motifRot(32, 32, 5, () => motifPath('M32 32 C22 26 22 10 32 9 C42 10 42 26 32 32 Z', 1.3)) + motifRot(32, 32, 5, () => motifPath('M32 32 C27 29 27 21 32 20 C37 21 37 29 32 32 Z', 1, 1, 'transform="rotate(36 32 32)"')) + motifCircle(32, 32, 3.4, 1, true),
  },
  // the Mughal tradition of Pakistan: cusped arches, pierced lattice and flowering vines
  pak: {
    band: [28, motifRules(28) + motifPath('M0 7 C7 1 7 13 14 7 S21 13 28 7', 1) + motifRot(14, 4.5, 5, () => motifCircle(14, 2.9, 1, 1, true)) + motifCircle(14, 4.5, 0.8, 1, true)],
    corner: motifPath('M4 60 V4 H60', 1.1, 0.8) + motifPath('M10 60 V30 Q10 24 14 22 Q14 16 20 14 Q22 10 30 10 H60', 1.2) + motifPath('M16 60 V32 Q16 28 19 26 Q19 22 23 20 Q25 16 32 16 H60', 0.9, 0.7) + rosette(36, 36, 7, 6),
    pattern: [40, motifPath(motifStar(20, 20, 13, 9.4, 8, -90 + 22.5), 0.8) + motifPath('M0 20 H7 M33 20 H40 M20 0 V7 M20 33 V40', 0.8, 0.7)],
    emblem: motifCircle(32, 32, 29, 0.8) + motifPath('M18 52 V30 Q18 24 22 22 Q22 16 27 14 Q29 9 32 8 Q35 9 37 14 Q42 16 42 22 Q46 24 46 30 V52 Z', 1.3) + rosette(32, 34, 9, 6) + motifPath('M24 47 H40', 1, 0.7),
  },
};

// ---------- skylines: a light silhouette of each country's land and landmarks along the foot of the panels ----------
// Drawn on a 240 x 48 strip, filled in pale gold; the stylesheet shows them very faintly so text always reads first.
const SKY = (() => {
  const G = 48, f = (d, o = 1) => motifFill(d, o), n = v => v.toFixed(1);
  const hills = (pts, o = 0.45) => f('M0 ' + G + ' ' + pts.map(([x, y]) => `L${x} ${y}`).join(' ') + ` L240 ${G} Z`, o);
  const smooth = (pts, o = 0.45) => { let d = `M0 ${G} L${pts[0][0]} ${pts[0][1]}`; for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; d += ` Q${n((x0 + x1) / 2)} ${n(Math.min(y0, y1) - 3)} ${x1} ${y1}`; } return f(d + ` L240 ${G} Z`, o); };
  const rect = (x, y, w, h) => `M${n(x)} ${n(y)} h${n(w)} v${n(h)} h${n(-w)} Z`;
  const dome = (cx, y, r) => `M${n(cx - r)} ${n(y)} A${n(r)} ${n(r)} 0 0 1 ${n(cx + r)} ${n(y)} Z`;
  const onion = (cx, y, r) => `M${n(cx - r)} ${n(y)} C${n(cx - r * 1.3)} ${n(y - r * 1.1)} ${n(cx - r * 0.2)} ${n(y - r * 1.4)} ${n(cx)} ${n(y - r * 2)} C${n(cx + r * 0.2)} ${n(y - r * 1.4)} ${n(cx + r * 1.3)} ${n(y - r * 1.1)} ${n(cx + r)} ${n(y)} Z`;
  const minaret = (x, h, w = 2.2) => rect(x - w / 2, G - h, w, h) + `M${n(x - w / 2 - 0.4)} ${n(G - h)} L${n(x)} ${n(G - h - w * 3.2)} L${n(x + w / 2 + 0.4)} ${n(G - h)} Z` + rect(x - w * 0.9, G - h * 0.72, w * 1.8, 1);
  const tier = (cx, y, w, h, flare = 3) => `M${n(cx - w / 2 - flare)} ${n(y)} Q${n(cx - w / 2)} ${n(y - 1)} ${n(cx - w * 0.3)} ${n(y - h)} H${n(cx + w * 0.3)} Q${n(cx + w / 2)} ${n(y - 1)} ${n(cx + w / 2 + flare)} ${n(y)} Z`;
  const pagoda = (cx, k, w, step = 7) => { let d = ''; for (let i = 0; i < k; i++) { const y = G - 3 - i * step, ww = w * (1 - i * 0.12); d += rect(cx - ww * 0.32, y - 0.5, ww * 0.64, step * 0.6) + tier(cx, y - step * 0.45, ww, step * 0.5); } return d + rect(cx - 0.5, G - 3 - k * step - 6, 1, 8); };
  const palm = (x, h) => `M${n(x)} ${G} Q${n(x + 2)} ${n(G - h / 2)} ${n(x + 1)} ${n(G - h)} l0.8 0 Q${n(x + 3)} ${n(G - h / 2)} ${n(x + 1.6)} ${G} Z` + [[-9, 3], [-6, -2], [0, -4], [6, -2], [9, 3]].map(([dx, dy]) => `M${n(x + 1)} ${n(G - h)} Q${n(x + 1 + dx * 0.6)} ${n(G - h + dy - 3)} ${n(x + 1 + dx)} ${n(G - h + dy + 2)} Q${n(x + 1 + dx * 0.5)} ${n(G - h + dy - 1)} ${n(x + 1)} ${n(G - h + 0.6)} Z`).join('');
  const cypress = (x, h) => `M${n(x)} ${G} C${n(x - 2.6)} ${n(G - h * 0.5)} ${n(x - 1)} ${n(G - h * 0.9)} ${n(x)} ${n(G - h)} C${n(x + 1)} ${n(G - h * 0.9)} ${n(x + 2.6)} ${n(G - h * 0.5)} ${n(x)} ${G} Z`;
  const pine = (x, h) => `M${n(x)} ${n(G - h)} L${n(x - h * 0.28)} ${n(G - h * 0.35)} H${n(x - 0.6)} V${G} H${n(x + 0.6)} V${n(G - h * 0.35)} H${n(x + h * 0.28)} Z`;
  const house = (x, w, h, roof = 6) => rect(x, G - h, w, h) + `M${n(x - 1)} ${n(G - h)} L${n(x + w / 2)} ${n(G - h - roof)} L${n(x + w + 1)} ${n(G - h)} Z`;
  return {
    // Istanbul's skyline over the Bosphorus hills: a great domed mosque, cypresses and red-roofed houses
    tur: hills([[0, 38], [40, 34], [90, 37], [150, 33], [200, 36], [240, 34]], 0.3) + f(rect(80, 36, 70, 12) + dome(115, 36, 17) + dome(94, 38, 6) + dome(136, 38, 6) + minaret(76, 34) + minaret(154, 34) + minaret(86, 28) + minaret(144, 28) + rect(114.5, 13, 1, 6), 0.8) + f(cypress(30, 20) + cypress(37, 15) + cypress(190, 18) + house(200, 12, 8) + house(214, 10, 6) + house(40, 11, 7), 0.6),
    // Mesopotamia: date palms on the river bank, a ziggurat and a spiral minaret
    irq: f(`M0 ${G} L0 44 H240 V${G} Z`, 0.35) + f(rect(70, 40, 50, 8) + rect(78, 33, 34, 7) + rect(86, 27, 18, 6) + rect(93, 23, 4, 4) + `M150 ${G} L156 18 H160 L166 ${G} Z` + rect(155, 14, 6, 4), 0.75) + f(palm(20, 24) + palm(36, 30) + palm(50, 20) + palm(185, 28) + palm(200, 22) + palm(222, 26), 0.6) + f(rect(120, 41, 18, 7) + rect(170, 40, 12, 8) + dome(176, 40, 4), 0.55),
    // China: limestone peaks, a pagoda, the Great Wall climbing a ridge and a palace roof
    chn: smooth([[0, 30], [14, 14], [26, 30], [36, 20], [48, 34], [70, 26], [100, 36], [160, 26], [200, 32], [220, 18], [240, 30]], 0.3) + f(pagoda(40, 6, 18, 6), 0.75) + f(`M120 ${G} L120 34 L135 30 L150 25 L165 22 L180 26 V${G} Z` + rect(146, 18, 7, 7) + rect(168, 16, 6, 7), 0.6) + f(rect(186, 38, 34, 10) + tier(203, 38, 40, 6, 5) + rect(192, 30, 22, 2) + tier(203, 30, 26, 5, 4), 0.75),
    // Japan: Fuji under snow, a five-storey pagoda, a torii and windswept pines
    jpn: f(`M60 ${G} L112 10 Q120 6 128 10 L190 ${G} Z`, 0.3) + f(`M106 17 L112 10 Q120 6 128 10 L134 17 L128 15 L124 19 L120 15 L116 19 L112 15 Z`, 0.6) + f(pagoda(36, 5, 16, 7.5), 0.8) + f(rect(196, 30, 2.4, 18) + rect(214, 30, 2.4, 18) + `M190 27 Q207 29 224 27 L223 30 H191 Z` + rect(193, 33, 28, 1.6), 0.8) + f(pine(150, 18) + pine(158, 13) + pine(70, 12), 0.55),
    // Ireland: green hills, a monastic round tower, a high cross and a thatched cottage
    irl: smooth([[0, 34], [40, 26], [80, 34], [130, 28], [180, 36], [240, 26]], 0.32) + f(rect(48, 14, 6, 34) + `M47 14 L51 7 L55 14 Z` + rect(62, 30, 14, 18) + `M60 30 L69 24 L78 30 Z`, 0.75) + f(rect(98, 26, 2.4, 22) + rect(93, 31, 12, 2.4), 0.7) + `<circle cx="99.2" cy="32.2" r="4.2" fill="none" stroke="${MOTIF_GOLD}" stroke-opacity=".7" stroke-width="1.4"/>` + f(rect(170, 36, 26, 12) + `M167 37 Q170 28 183 27 Q196 28 199 37 Z` + rect(188, 30, 3, 5), 0.7),
    // Britain: rolling downs, a parish church spire, a castle keep and the trilithons of a stone circle
    gbr: smooth([[0, 36], [50, 30], [110, 36], [160, 31], [240, 35]], 0.3) + f(rect(40, 30, 22, 18) + `M39 30 L51 24 L63 30 Z` + rect(62, 22, 8, 26) + `M61.5 22 L66 6 L70.5 22 Z`, 0.75) + f(rect(120, 22, 26, 26) + [0, 1, 2, 3, 4].map(k => rect(120 + k * 5.6, 19, 3, 3)).join('') + rect(112, 32, 8, 16) + rect(146, 32, 8, 16), 0.7) + f(rect(186, 34, 4, 14) + rect(196, 34, 4, 14) + rect(185, 31.5, 16, 3) + rect(206, 35, 4, 13) + rect(216, 35, 4, 13) + rect(205, 32.5, 16, 3), 0.65),
    // Pakistan: the Karakoram behind, a three-domed Mughal mosque with minarets and a garden
    pak: hills([[0, 34], [20, 16], [34, 28], [52, 10], [70, 30], [100, 36], [240, 36]], 0.28) + f(`M45 16 L52 10 L58 17 L53 15 Z`, 0.5) + f(rect(120, 34, 60, 14) + onion(150, 34, 8) + onion(132, 36, 5) + onion(168, 36, 5) + rect(145, 38, 10, 10) + minaret(114, 40, 3) + minaret(186, 40, 3), 0.8) + f(cypress(90, 14) + cypress(98, 11) + cypress(204, 14) + cypress(212, 11), 0.55),
    // America: desert mesas, a capitol dome, a red barn and silo, and pines
    usa: f(`M0 ${G} V36 H14 L18 26 H46 L50 36 H70 V${G} Z` + `M180 ${G} V34 L184 28 H206 L210 34 H240 V${G} Z`, 0.35) + f(rect(90, 36, 60, 12) + rect(108, 30, 24, 6) + dome(120, 30, 11) + rect(119.5, 12, 1, 8) + [0, 1, 2, 3, 4, 5, 6].map(k => rect(93 + k * 8, 37, 1.4, 11)).join(''), 0.8) + f(rect(160, 36, 14, 12) + `M158 37 L162 31 L167 29 L172 31 L176 37 Z` + rect(177, 26, 6, 22) + dome(180, 26, 3), 0.65) + f(pine(76, 16) + pine(83, 12) + pine(222, 15), 0.55),
  };
})();

const svgURL = (w, h, body) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${body}</svg>`)}")`;
// set the campaign's pieces as CSS variables; the stylesheet decides where they show
function applyMotifs(id) {
  const m = MOTIFS[id] || MOTIFS.tur, R = document.documentElement.style;
  const [bw, band] = m.band, [pw, pat] = m.pattern;
  R.setProperty('--m-band', svgURL(bw, 14, band)); R.setProperty('--m-band-w', bw + 'px');
  R.setProperty('--m-pat', svgURL(pw, pw, pat)); R.setProperty('--m-pat-w', pw + 'px');
  R.setProperty('--m-emb', svgURL(64, 64, m.emblem));
  // faint versions for panel backgrounds and watermarks, so they never compete with the text
  R.setProperty("--m-pat-faint", svgURL(pw, pw, `<g opacity=".075">${pat}</g>`));
  R.setProperty('--m-emb-faint', svgURL(64, 64, `<g opacity=".1">${m.emblem}</g>`));
  // the corner is drawn for the top left; the other three are mirror images
  const c = (sx, sy) => svgURL(64, 64, `<g transform="translate(${sx < 0 ? 64 : 0} ${sy < 0 ? 64 : 0}) scale(${sx} ${sy})">${m.corner}</g>`);
  R.setProperty('--m-tl', c(1, 1)); R.setProperty('--m-tr', c(-1, 1)); R.setProperty('--m-bl', c(1, -1)); R.setProperty('--m-br', c(-1, -1));
  // the country's skyline, for the foot of the panels
  if (SKY[id]) R.setProperty('--m-sky', svgURL(240, 48, `<g opacity=".2">${SKY[id]}</g>`)); else R.removeProperty('--m-sky');
  document.documentElement.dataset.motif = id;
}
