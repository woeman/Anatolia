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

const svgURL = (w, h, body) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${body}</svg>`)}")`;
// set the campaign's pieces as CSS variables; the stylesheet decides where they show
function applyMotifs(id) {
  const m = MOTIFS[id] || MOTIFS.tur, R = document.documentElement.style;
  const [bw, band] = m.band, [pw, pat] = m.pattern;
  R.setProperty('--m-band', svgURL(bw, 14, band)); R.setProperty('--m-band-w', bw + 'px');
  R.setProperty('--m-pat', svgURL(pw, pw, pat)); R.setProperty('--m-pat-w', pw + 'px');
  R.setProperty('--m-emb', svgURL(64, 64, m.emblem));
  // faint versions for panel backgrounds and watermarks, so they never compete with the text
  R.setProperty('--m-pat-faint', svgURL(pw, pw, `<g opacity=".055">${pat}</g>`));
  R.setProperty('--m-emb-faint', svgURL(64, 64, `<g opacity=".1">${m.emblem}</g>`));
  // the corner is drawn for the top left; the other three are mirror images
  const c = (sx, sy) => svgURL(64, 64, `<g transform="translate(${sx < 0 ? 64 : 0} ${sy < 0 ? 64 : 0}) scale(${sx} ${sy})">${m.corner}</g>`);
  R.setProperty('--m-tl', c(1, 1)); R.setProperty('--m-tr', c(-1, 1)); R.setProperty('--m-bl', c(1, -1)); R.setProperty('--m-br', c(-1, -1));
  document.documentElement.dataset.motif = id;
}
