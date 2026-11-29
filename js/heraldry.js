// heraldry.js: the houses' coats of arms, drawn in code as SVG (purely visual; nothing here touches the rules).
// Every country has its own way of framing a house's arms, taken from its own decorative tradition:
//   tur  an Ottoman kalkan shield under a tulip finial, with İznik turquoise and saz-leaf scrolls
//   irq  a round Mesopotamian shield ringed with glazed rosettes, under a winged sun disc, between date palms
//   chn  a lacquer plaque with cloud corners and a key-fret border, under the flaming pearl, with a knotted tassel
//   jpn  a lacquered mon roundel in a ring of waves, under a samurai helmet's golden horns
//   usa  a Federal shield with a starred chief, under an eagle and a glory of stars, in laurel and olive
//   gbr  a heater shield with an ermine bordure, under a jewelled crown, in leafy mantling
//   irl  a shield bordered in Celtic interlace, under a golden torc and triskele, in shamrock sprays
//   pak  a cusped Mughal arch inlaid with flowers, under a domed kiosk, between cypresses
// The field always keeps the house's own colour (it is how players tell houses apart). The second tincture, the
// division of the field and the scattered small charges are chosen per house, from its banners and history.
// They are original drawings, not copies of any real coat of arms.

const HERALD = (() => {
  const n1 = v => +(+v).toFixed(2);
  const CX = 50, CY = 63; // the centre of the shield; every shape fits inside x 20..80, y 26..100
  const GOLD = 'url(#hgGold)', DARK = '#1d1206';
  // ---------- the shield shapes ----------
  const SHAPES = {
    heater: 'M20 26H80V58C80 79 66 92 50 100C34 92 20 79 20 58Z',
    kalkan: 'M50 24C56 31 70 31 80 38V72C80 88 66 99 50 100C34 99 20 88 20 72V38C30 31 44 31 50 24Z',
    round: 'M50 26A37 37 0 1 1 49.99 26Z',
    plaque: 'M31 27H69A9 9 0 0 0 79 37V89A9 9 0 0 0 69 99H31A9 9 0 0 0 21 89V37A9 9 0 0 0 31 27Z',
    mon: 'M50 28A35 35 0 1 1 49.99 28Z',
    arch: 'M22 100V58Q22 51 27.5 49Q28 40.5 35.5 38.5Q38 30.5 45.5 29.5L50 22L54.5 29.5Q62 30.5 64.5 38.5Q72 40.5 72.5 49Q78 51 78 58V100Z',
  };
  // a shape shrunk about the shield's centre: b is the width of the band that is cut away
  const inset = (b, w = 60, h = 74) => `translate(${CX} ${CY}) scale(${n1((w - 2 * b) / w)} ${n1((h - 2 * b) / h)}) translate(${-CX} ${-CY})`;

  // ---------- small drawing helpers ----------
  const star = (cx, cy, R, r, k, rot = -90) => { let d = ''; for (let i = 0; i < k * 2; i++) { const a = (rot + i * 180 / k) * Math.PI / 180, q = i % 2 ? r : R; d += (i ? 'L' : 'M') + n1(cx + q * Math.cos(a)) + ' ' + n1(cy + q * Math.sin(a)); } return d + 'Z'; };
  const leaf = (x, y, len, wid, deg, fill, stroke = DARK, sw = 0.35) => `<path transform="translate(${n1(x)} ${n1(y)}) rotate(${n1(deg)})" d="M0 0C${n1(len * 0.3)} ${n1(-wid)} ${n1(len * 0.75)} ${n1(-wid)} ${n1(len)} 0C${n1(len * 0.75)} ${n1(wid)} ${n1(len * 0.3)} ${n1(wid)} 0 0Z" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
  // leaves along a circular arc, for laurel, olive and shamrock sprays
  const spray = (cx, cy, r, a0, a1, n, len, wid, fill, dir = 1) => {
    let s = `<path d="M${n1(cx + r * Math.cos(a0))} ${n1(cy + r * Math.sin(a0))}A${r} ${r} 0 0 ${a1 > a0 ? 1 : 0} ${n1(cx + r * Math.cos(a1))} ${n1(cy + r * Math.sin(a1))}" fill="none" stroke="#6a4a14" stroke-width="1.1"/>`;
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, a = a0 + (a1 - a0) * t, x = cx + r * Math.cos(a), y = cy + r * Math.sin(a), tang = (a * 180 / Math.PI) + (a1 > a0 ? 90 : -90);
      s += leaf(x, y, len * (1 - t * 0.35), wid, tang - 38 * dir, fill) + leaf(x, y, len * (1 - t * 0.35), wid, tang + 38 * dir, fill);
    }
    return s;
  };
  const jewel = (x, y, r, g = 'hgRuby') => `<circle cx="${x}" cy="${y}" r="${n1(r + 0.9)}" fill="${GOLD}" stroke="${DARK}" stroke-width=".4"/><circle cx="${x}" cy="${y}" r="${r}" fill="url(#${g})"/><circle cx="${n1(x - r * 0.35)}" cy="${n1(y - r * 0.4)}" r="${n1(r * 0.28)}" fill="#fff" fill-opacity=".8"/>`;
  const pearl = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#hgPearl)" stroke="${DARK}" stroke-width=".3"/>`;
  const tassel = (x, y, len, col) => `<path d="M${x} ${y}V${y + len * 0.3}" stroke="${GOLD}" stroke-width="1.2"/><circle cx="${x}" cy="${n1(y + len * 0.34)}" r="2" fill="${GOLD}" stroke="${DARK}" stroke-width=".4"/><path d="M${n1(x - 1.6)} ${n1(y + len * 0.42)}L${n1(x - 3.2)} ${y + len}H${n1(x + 3.2)}L${n1(x + 1.6)} ${n1(y + len * 0.42)}Z" fill="${col}" stroke="${DARK}" stroke-width=".4"/>${[-2, -0.7, 0.7, 2].map(d => `<path d="M${n1(x + d * 0.8)} ${n1(y + len * 0.46)}L${n1(x + d * 1.4)} ${n1(y + len - 0.6)}" stroke="${GOLD}" stroke-width=".35"/>`).join('')}<path d="M${n1(x - 3.4)} ${y + len}H${n1(x + 3.4)}" stroke="${GOLD}" stroke-width="1"/>`;
  // a C-scroll of acanthus or saz leaf, the building block of mantling and arabesque
  const scroll = (x, y, s, flip, fill, line = DARK) => `<g transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})"><path d="M0 0C-8 -2 -14 4 -12 11C-10 17 -2 18 1 13C3 9 -1 5 -4 7C-6 8 -5 11 -3 11" fill="none" stroke="${line}" stroke-width="3.2" stroke-linecap="round"/><path d="M0 0C-8 -2 -14 4 -12 11C-10 17 -2 18 1 13C3 9 -1 5 -4 7C-6 8 -5 11 -3 11" fill="none" stroke="${fill}" stroke-width="2" stroke-linecap="round"/><path d="M-12 11C-18 12 -22 18 -20 24C-16 21 -13 17 -12 11Z" fill="${fill}" stroke="${line}" stroke-width=".5"/><path d="M-1 -1C2 -7 9 -9 14 -6C9 -3 4 -2 -1 -1Z" fill="${fill}" stroke="${line}" stroke-width=".5"/></g>`;

  // ---------- each country's frame: shape, border band, what stands above, beside and below ----------
  const NATION = {
    tur: {
      shape: 'kalkan', band: 'hpTurq', bandCol: '#0f6f73', metal: 'url(#hgGold)', charge: '#f7df8f',
      crown: () => `<path d="M50 26V15" stroke="${GOLD}" stroke-width="2.2"/><circle cx="50" cy="17.5" r="3.4" fill="${GOLD}" stroke="${DARK}" stroke-width=".5"/><path d="M50 2.5C45.5 7 45.2 11.5 50 13.6C54.8 11.5 54.5 7 50 2.5Z" fill="#b3202a" stroke="${DARK}" stroke-width=".5"/><path d="M50 4.5C48.2 7.5 48.3 10.5 50 12M50 13.6C46 12.8 43.5 10 44 6.5C46 8.6 48 10 50 13.6ZM50 13.6C54 12.8 56.5 10 56 6.5C54 8.6 52 10 50 13.6Z" fill="${GOLD}" stroke="${DARK}" stroke-width=".4"/><path d="M50 22C46 22 41 20 38 17C41 15.5 45 17 47.5 20M50 22C54 22 59 20 62 17C59 15.5 55 17 52.5 20" fill="none" stroke="${GOLD}" stroke-width="1.3"/>${jewel(50, 24, 1.5, 'hgTurq')}`,
      sides: col => scroll(20, 38, 0.9, false, GOLD) + scroll(80, 38, 0.9, true, GOLD) + tassel(13, 64, 22, '#b3202a') + tassel(87, 64, 22, '#b3202a') + leaf(19, 82, 11, 3.2, 150, '#0f6f73') + leaf(81, 82, 11, 3.2, 30, '#0f6f73'),
      jewels: [[50, 98.5, 'hgRuby'], [21.5, 72, 'hgTurq'], [78.5, 72, 'hgTurq']],
    },
    irq: {
      shape: 'round', band: 'hpRos', bandCol: '#1b3f8f', metal: 'url(#hgGold)', charge: '#f7df8f',
      crown: () => { let w = ''; for (let k = 0; k < 4; k++) { const y = 15 + k * 2.6, x1 = 44 - k * 1.5, x0 = 18 + k * 4.5; w += `<path d="M${x1} ${y}C${x1 - 8} ${y - 6 + k} ${x0 + 6} ${y - 9 + k * 2} ${x0} ${y - 4 + k * 2.6}C${x0 + 8} ${y + 1} ${x1 - 8} ${y + 3} ${x1} ${y + 2.4}Z" fill="${k % 2 ? '#1b3f8f' : GOLD}" stroke="${DARK}" stroke-width=".45"/>`; } return w + `<g transform="translate(100 0) scale(-1 1)">${w}</g><path d="M46 24L50 32L54 24Z" fill="${GOLD}" stroke="${DARK}" stroke-width=".4"/><circle cx="50" cy="17" r="6.4" fill="${GOLD}" stroke="${DARK}" stroke-width=".6"/><circle cx="50" cy="17" r="4.2" fill="#1b3f8f" stroke="${DARK}" stroke-width=".4"/><path d="${star(50, 17, 3.6, 1.2, 8)}" fill="${GOLD}"/>`; },
      sides: () => { const palm = (x, fl) => `<g transform="translate(${x} 104) scale(${fl ? -1 : 1} 1)"><path d="M0 0C1 -14 0 -30 -2 -44" fill="none" stroke="#7a5520" stroke-width="2.4"/><path d="M0 0C1 -14 0 -30 -2 -44" fill="none" stroke="#3a250a" stroke-width="2.4" stroke-dasharray=".6 2"/>${[-160, -130, -100, -70, -40, -15].map((a, i) => leaf(-2, -44, 15 - i * 0.6, 2.2, a, i % 2 ? '#3f7a34' : '#2e6328')).join('')}<circle cx="-1" cy="-40" r="1.6" fill="#c98a2a"/><circle cx="1" cy="-39" r="1.6" fill="#b5761c"/></g>`; return palm(10, false) + palm(90, true); },
      jewels: [[50, 99.5, 'hgLapis'], [13.5, 63, 'hgLapis'], [86.5, 63, 'hgLapis']],
    },
    chn: {
      shape: 'plaque', band: 'hpFret', bandCol: '#9e1b16', metal: 'url(#hgGold)', charge: '#ffe08a',
      crown: () => { const cloud = (x, fl) => `<g transform="translate(${x} 20) scale(${fl ? -1 : 1} 1)"><path d="M0 6C-4 6 -6 2 -3 -1C-1 -3 3 -2 3 1C3 3 0 3 0 1.6M3 1C6 -4 13 -3 13 2C13 5 10 6 8 4.6M0 6H22" fill="none" stroke="${DARK}" stroke-width="3" stroke-linecap="round"/><path d="M0 6C-4 6 -6 2 -3 -1C-1 -3 3 -2 3 1C3 3 0 3 0 1.6M3 1C6 -4 13 -3 13 2C13 5 10 6 8 4.6M0 6H22" fill="none" stroke="${GOLD}" stroke-width="1.8" stroke-linecap="round"/></g>`;
        const flames = Array.from({ length: 9 }, (_, i) => { const a = (-90 + (i - 4) * 26) * Math.PI / 180; return `<path d="M${n1(50 + 5 * Math.cos(a - 0.25))} ${n1(13 + 5 * Math.sin(a - 0.25))}Q${n1(50 + 10 * Math.cos(a + 0.1))} ${n1(13 + 10 * Math.sin(a + 0.1))} ${n1(50 + 11.5 * Math.cos(a - 0.2))} ${n1(13 + 11.5 * Math.sin(a - 0.2))}Q${n1(50 + 8 * Math.cos(a))} ${n1(13 + 8 * Math.sin(a))} ${n1(50 + 5 * Math.cos(a + 0.25))} ${n1(13 + 5 * Math.sin(a + 0.25))}Z" fill="${i % 2 ? '#f08a24' : '#e03a1e'}" stroke="${DARK}" stroke-width=".35"/>`; }).join('');
        return cloud(28, false) + cloud(72, true) + flames + `<circle cx="50" cy="13" r="5.2" fill="url(#hgPearl)" stroke="${DARK}" stroke-width=".5"/><path d="M47.5 13A2.5 2.5 0 0 1 50 10.5A2.5 2.5 0 0 1 50 15.5A2.5 2.5 0 0 0 52.5 13" fill="none" stroke="#b08a3a" stroke-width=".6"/><path d="M38 26H62L58 22H42Z" fill="${GOLD}" stroke="${DARK}" stroke-width=".5"/>`; },
      sides: () => `<path d="M50 99V104" stroke="${GOLD}" stroke-width="1.4"/><path d="M50 104L45 108L50 112L55 108Z" fill="none" stroke="#c4281c" stroke-width="2.2"/><path d="M50 104L45 108L50 112L55 108Z" fill="none" stroke="${GOLD}" stroke-width=".6"/>${tassel(50, 112, 11, '#c4281c')}` + [[13, 46, false], [87, 46, true], [13, 80, false], [87, 80, true]].map(([x, y, fl]) => `<g transform="translate(${x} ${y}) scale(${fl ? -1 : 1} 1)"><path d="M6 0C0 0 -3 -5 0 -8C3 -10 6 -7 4.5 -4.6M6 0C8 -6 15 -5 14 0C13 3 10 3 9.5 1M6 0C2 4 3 9 8 9" fill="none" stroke="${DARK}" stroke-width="2.8" stroke-linecap="round"/><path d="M6 0C0 0 -3 -5 0 -8C3 -10 6 -7 4.5 -4.6M6 0C8 -6 15 -5 14 0C13 3 10 3 9.5 1M6 0C2 4 3 9 8 9" fill="none" stroke="${GOLD}" stroke-width="1.5" stroke-linecap="round"/></g>`).join(''),
      jewels: [[21.5, 30, 'hgJade'], [78.5, 30, 'hgJade'], [21.5, 96, 'hgJade'], [78.5, 96, 'hgJade']],
    },
    jpn: {
      shape: 'mon', band: 'hpWave', bandCol: '#141110', metal: 'url(#hgGold)', charge: '#f6dc8a',
      crown: () => `<path d="M50 30C40 28 30 22 24 4C30 10 36 14 44 18C46 21 48 25 50 30Z" fill="${GOLD}" stroke="${DARK}" stroke-width=".6"/><path d="M50 30C60 28 70 22 76 4C70 10 64 14 56 18C54 21 52 25 50 30Z" fill="${GOLD}" stroke="${DARK}" stroke-width=".6"/><path d="M27 8C32 14 38 18 45 21M73 8C68 14 62 18 55 21" fill="none" stroke="#fff3c4" stroke-width=".5" stroke-opacity=".8"/><circle cx="50" cy="24" r="4.8" fill="#c8241c" stroke="${GOLD}" stroke-width="1.4"/>`,
      sides: () => { const knot = (x, fl) => `<g transform="translate(${x} 0) scale(${fl ? -1 : 1} 1)"><path d="M0 64C-4 60 -8 62 -8 66C-8 70 -3 71 0 68C3 71 8 70 8 66C8 62 4 60 0 64Z" fill="none" stroke="#9a1c1c" stroke-width="2.2"/><path d="M-1 68L-4 86M1 68L4 86" stroke="#9a1c1c" stroke-width="1.8"/>${tassel(0, 84, 14, '#9a1c1c')}</g>`;
        return knot(12, false) + knot(88, true) + [[17, 40, -30], [83, 40, 210]].map(([x, y, a]) => `<g transform="translate(${x} ${y}) rotate(${a})">${[0, 1, 2, 3, 4].map(i => `<path transform="rotate(${i * 72})" d="M0 0C-2 -2 -2 -5 0 -6C2 -5 2 -2 0 0Z" fill="#f4b6c2" stroke="#7a2a3a" stroke-width=".3"/>`).join('')}<circle r="1" fill="${GOLD}"/></g>`).join(''); },
      jewels: [],
    },
    usa: {
      shape: 'heater', band: 'hpStar', bandCol: '#1a2f5e', metal: 'url(#hgGold)', charge: '#f7df8f', chief: '#1a2f5e',
      crown: () => { const stars = Array.from({ length: 13 }, (_, i) => { const a = (-90 + (i - 6) * 13) * Math.PI / 180; return `<path d="${star(50 + 19 * Math.cos(a), 26 + 19 * Math.sin(a) + 4, 1.9, 0.75, 5)}" fill="#fff6dc" stroke="${DARK}" stroke-width=".25"/>`; }).join('');
        const wing = `<path d="M48 18C42 12 34 10 25 3C27 9 26 12 30 16C27 16 25 18 24 21C29 21 32 22 34 22C32 24 31 26 32 28C38 26 44 24 48 22Z" fill="${GOLD}" stroke="${DARK}" stroke-width=".5"/><path d="M45 18C40 15 34 12 29 8M44 20C39 19 34 18 29 18M44 22C40 23 36 24 34 26" fill="none" stroke="#7a5212" stroke-width=".45"/>`;
        return `<path d="M30 30A21 21 0 0 1 70 30" fill="none" stroke="#fff3c4" stroke-opacity=".35" stroke-width="7"/>` + stars + wing + `<g transform="translate(100 0) scale(-1 1)">${wing}</g><path d="M50 13C47.5 13 46.5 16 47 19L46 26L50 28L54 26L53 19C53.5 16 52.5 13 50 13Z" fill="${GOLD}" stroke="${DARK}" stroke-width=".5"/><circle cx="50" cy="14.5" r="2.8" fill="#fff6dc" stroke="${DARK}" stroke-width=".4"/><path d="M52.4 14.5L55 15.4L52.4 16.2Z" fill="#e2a72a"/><circle cx="50.8" cy="14" r=".45" fill="${DARK}"/>`; },
      sides: () => spray(50, 66, 36, Math.PI * 0.95, Math.PI * 0.42, 8, 7.5, 2.2, '#4c7a33', 1) + spray(50, 66, 36, Math.PI * 0.05, Math.PI * 0.58, 8, 7.5, 2.2, '#7c8a4a', -1) + `<circle cx="16" cy="70" r="1.3" fill="#c9302c"/><circle cx="19" cy="80" r="1.3" fill="#c9302c"/><circle cx="83" cy="75" r="1.2" fill="#5a6a2a"/><circle cx="79" cy="86" r="1.2" fill="#5a6a2a"/>`,
      jewels: [[50, 99, 'hgSapph']],
    },
    gbr: {
      shape: 'heater', band: 'hpErm', bandCol: '#f6f1e4', metal: 'url(#hgGold)', charge: '#f7df8f',
      crown: () => { const fleur = x => `<path d="M${x} 9C${x - 2} 11 ${x - 2} 14 ${x} 15.5C${x + 2} 14 ${x + 2} 11 ${x} 9ZM${x} 15.5C${x - 3} 13 ${x - 5} 14 ${x - 4.5} 16.5C${x - 3} 16 ${x - 1.5} 16.5 ${x} 17ZM${x} 15.5C${x + 3} 13 ${x + 5} 14 ${x + 4.5} 16.5C${x + 3} 16 ${x + 1.5} 16.5 ${x} 17Z" fill="${GOLD}" stroke="${DARK}" stroke-width=".4"/>`;
        const cross = (x, y) => `<path d="M${x - 1.2} ${y - 4}H${x + 1.2}V${y - 1.2}H${x + 4}V${y + 1.2}H${x + 1.2}V${y + 4}H${x - 1.2}V${y + 1.2}H${x - 4}V${y - 1.2}H${x - 1.2}Z" fill="${GOLD}" stroke="${DARK}" stroke-width=".4"/>`;
        return `<path d="M33 24C33 12 42 8 50 8C58 8 67 12 67 24Z" fill="#8e1420" stroke="${DARK}" stroke-width=".5"/><path d="M36 22C37 13 44 10 50 10M64 22C63 13 56 10 50 10" fill="none" stroke="${GOLD}" stroke-width="1.6"/><path d="M50 10V22" stroke="${GOLD}" stroke-width="1.4"/>` + [37, 44, 50, 56, 63].map((x, i) => i % 2 ? '' : '').join('') + `${[40.5, 59.5].map(x => `<circle cx="${x}" cy="12.2" r=".9" fill="url(#hgPearl)"/>`).join('')}${pearl(37.5, 16, 0.8)}${pearl(62.5, 16, 0.8)}<path d="M50 2.2V6.6M48 4.2H52" stroke="${GOLD}" stroke-width="1.2"/><circle cx="50" cy="7.8" r="2.3" fill="${GOLD}" stroke="${DARK}" stroke-width=".4"/>` + cross(34, 21) + fleur(42) + cross(50, 20.5) + fleur(58) + cross(66, 21) + `<path d="M30 22H70L69 29H31Z" fill="${GOLD}" stroke="${DARK}" stroke-width=".6"/><path d="M30.5 30H69.5V32.6H30.5Z" fill="url(#hpErmT)" stroke="${DARK}" stroke-width=".4"/>${jewel(38, 25.5, 1.3, 'hgSapph')}${jewel(50, 25.5, 1.6, 'hgRuby')}${jewel(62, 25.5, 1.3, 'hgEmer')}${[34, 44, 56, 66].map(x => pearl(x, 25.5, 0.75)).join('')}`; },
      sides: col => { const m = fl => `<g transform="translate(${fl ? 100 : 0} 0) scale(${fl ? -1 : 1} 1)"><path d="M31 28C20 28 14 34 13 44C12 54 18 56 16 64C14 72 8 74 9 84C10 90 15 92 18 90C14 86 15 80 19 77C17 84 21 88 25 86C22 82 23 76 26 74" fill="${col}" stroke="${DARK}" stroke-width=".6"/><path d="M31 28C24 30 20 35 19 42C18 50 22 54 21 60" fill="none" stroke="#f6f1e4" stroke-width="2.2"/><path d="M31 28C24 30 20 35 19 42C18 50 22 54 21 60" fill="none" stroke="${DARK}" stroke-width=".5" stroke-dasharray=".8 3.2"/>${scroll(16, 47, 0.7, false, col)}${scroll(13, 70, 0.65, false, col)}</g>`; return m(false) + m(true); },
      jewels: [[50, 99, 'hgRuby']],
    },
    irl: {
      shape: 'heater', band: 'hpKnot', bandCol: '#14532f', metal: 'url(#hgGold)', charge: '#f7df8f',
      crown: () => { const tri = (x, y, r) => Array.from({ length: 3 }, (_, i) => `<path transform="rotate(${i * 120} ${x} ${y})" d="M${x} ${y}C${x} ${y - r} ${x + r * 0.9} ${y - r} ${x + r * 0.9} ${y - r * 0.45}C${x + r * 0.9} ${y - r * 0.1} ${x + r * 0.45} ${y - r * 0.05} ${x + r * 0.35} ${y - r * 0.35}" fill="none" stroke="${GOLD}" stroke-width="1.3" stroke-linecap="round"/>`).join('');
        return `<path d="M27 27C30 20 40 17 50 17C60 17 70 20 73 27" fill="none" stroke="${DARK}" stroke-width="5.4" stroke-linecap="round"/><path d="M27 27C30 20 40 17 50 17C60 17 70 20 73 27" fill="none" stroke="${GOLD}" stroke-width="4" stroke-linecap="round"/><path d="M27 27C30 20 40 17 50 17C60 17 70 20 73 27" fill="none" stroke="#7a5212" stroke-width=".5" stroke-dasharray="1.4 1"/><circle cx="27" cy="27.5" r="3.2" fill="${GOLD}" stroke="${DARK}" stroke-width=".5"/><circle cx="73" cy="27.5" r="3.2" fill="${GOLD}" stroke="${DARK}" stroke-width=".5"/><circle cx="50" cy="11" r="6.4" fill="#14532f" stroke="${GOLD}" stroke-width="1"/>` + tri(50, 11.4, 5); },
      sides: () => { const sham = (x, y, s, a) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})">${[0, 120, 240].map(r => `<path transform="rotate(${r})" d="M0 0C-3 -2 -4 -6 -1.5 -7C0 -7.5 0 -6 0 -5.5C0 -6 0 -7.5 1.5 -7C4 -6 3 -2 0 0Z" fill="#3f9a3a" stroke="#123d16" stroke-width=".4"/>`).join('')}<path d="M0 0L1 5" stroke="#123d16" stroke-width=".7"/></g>`;
        return spray(50, 66, 36, Math.PI * 0.95, Math.PI * 0.5, 6, 6, 1.8, '#2f7a30', 1) + spray(50, 66, 36, Math.PI * 0.05, Math.PI * 0.5, 6, 6, 1.8, '#2f7a30', -1) + sham(12, 52, 1.2, -20) + sham(88, 52, 1.2, 20) + sham(18, 88, 1, -40) + sham(82, 88, 1, 40); },
      jewels: [[50, 99, 'hgEmer']],
    },
    pak: {
      shape: 'arch', band: 'hpInlay', bandCol: '#f3ead6', metal: 'url(#hgGold)', charge: '#f7df8f',
      crown: () => `<path d="M40 25V20H60V25Z" fill="#f3ead6" stroke="${DARK}" stroke-width=".5"/><path d="M41.5 20V24.5M45.5 20V24.5M50 20V24.5M54.5 20V24.5M58.5 20V24.5" stroke="${GOLD}" stroke-width=".9"/><path d="M39 20H61L59 18H41Z" fill="${GOLD}" stroke="${DARK}" stroke-width=".4"/><path d="M42 18C42 11 46 8 50 6C54 8 58 11 58 18Z" fill="#f6efe0" stroke="${DARK}" stroke-width=".5"/><path d="M46 17C46 12 48 9.5 50 8M54 17C54 12 52 9.5 50 8" fill="none" stroke="#c9b99a" stroke-width=".5"/><path d="M50 6V1.5" stroke="${GOLD}" stroke-width="1.2"/><circle cx="50" cy="3.6" r="1.3" fill="${GOLD}"/><path d="M49 1.2C49.5 0 50.5 0 51 1.2" stroke="${GOLD}" stroke-width=".8" fill="none"/>` + [[33, 26], [67, 26]].map(([x, y]) => `<path d="M${x - 3} ${y}V${y - 4}H${x + 3}V${y}Z" fill="#f3ead6" stroke="${DARK}" stroke-width=".4"/><path d="M${x - 3.5} ${y - 4}C${x - 3.5} ${y - 7} ${x} ${y - 9} ${x} ${y - 9}C${x} ${y - 9} ${x + 3.5} ${y - 7} ${x + 3.5} ${y - 4}Z" fill="${GOLD}" stroke="${DARK}" stroke-width=".4"/>`).join(''),
      sides: () => { const cyp = (x, fl) => `<g transform="translate(${x} 0)"><path d="M0 104V96" stroke="#5a3a14" stroke-width="1.4"/><path d="M0 40C-5 56 -6 76 -5 96H5C6 76 5 56 0 40Z" fill="#245c34" stroke="#0e2a14" stroke-width=".6"/><path d="M0 46C-2 60 -3 78 -2 94" fill="none" stroke="#3e8a4e" stroke-width=".6"/></g>`;
        const flower = (x, y, c) => `<g transform="translate(${x} ${y})">${[0, 72, 144, 216, 288].map(r => `<path transform="rotate(${r})" d="M0 0C-1.4 -1.4 -1.4 -3.6 0 -4.4C1.4 -3.6 1.4 -1.4 0 0Z" fill="${c}" stroke="${DARK}" stroke-width=".25"/>`).join('')}<circle r=".8" fill="${GOLD}"/></g>`;
        return cyp(11, false) + cyp(89, true) + flower(17, 50, '#c8243a') + flower(83, 50, '#c8243a') + flower(15, 68, '#e7a020') + flower(85, 68, '#e7a020') + flower(18, 84, '#c8243a') + flower(82, 84, '#c8243a'); },
      jewels: [[50, 31.5, 'hgEmer'], [22.5, 60, 'hgRuby'], [77.5, 60, 'hgRuby']],
    },
  };

  // ---------- each house's arms: a second tincture, a division of the field and scattered small charges ----------
  // (division names are the heraldic ones; 'wavy' is a wavy base of water, 'ring' an inner ring on a mon)
  const H = {
    // Turkey
    Ottomans: ['#0f6f73', 'chief', 'star8'], Byzantines: ['#8e1420', 'quarterly', 'roundel'], 'Seljuks of Rûm': ['#1f3f86', 'gyronny', ''], Trebizond: ['#6a1d2a', 'pale', 'star8'],
    Artuqids: ['#9a4a1c', 'chevron', ''], 'Aydınids': ['#164a6b', 'wavy', ''], Hittites: ['#6e3a18', 'bend', 'roundel'], Urartu: ['#5a2a14', 'fess', 'lozenge'],
    // Iraq
    Babylonians: ['#1b3f8f', 'orle', 'star8'], Assyrians: ['#2f3e66', 'paly', ''], 'Sumerians of Ur': ['#1b3f8f', 'chevron', 'star8'], Abbasids: ['#161616', 'chief', 'lozenge'],
    Adiabene: ['#8a5a1f', 'base', ''], Characene: ['#164a6b', 'wavy', ''], Uruk: ['#5a3a1a', 'quarterly', 'roundel'], Babans: ['#7a2a1a', 'pily', ''],
    // China
    Qin: ['#141414', 'chief', 'cloud'], 'Southern Song': ['#1d6a5e', 'bend', 'cloud'], 'Shu Han': ['#8e1a1a', 'pale', ''], 'Tibetan Empire': ['#7a1616', 'pily', ''],
    Nanyue: ['#2e6b3a', 'wavy', ''], 'Later Jin': ['#2f3a7a', 'orle', ''], Shang: ['#3b4a3a', 'quarterly', 'lozenge'], Yuan: ['#1d4f8a', 'fess', 'cloud'],
    // America
    'New Netherland': ['#1d3f80', 'fess', ''], 'Virginia Colony': ['#1d3f80', 'quarterly', ''], 'Massachusetts Bay': ['#1d3f80', 'chief', ''], 'New Spain': ['#9a1c1c', 'saltire', ''],
    'French Louisiana': ['#f2ecdc', 'orle', 'fleur'], 'Alta California': ['#6b3a1a', 'base', ''], 'Republic of Texas': ['#1d3f80', 'pale', ''], Cahokia: ['#8a4a1a', 'chevron', 'roundel'],
    // Japan (Japanese mon are not divided: a lacquer ring and a scatter of small motifs instead)
    Oda: ['#141110', 'ring', ''], Tokugawa: ['#141110', 'ring', ''], Uesugi: ['#141110', 'ring', 'cloud'], 'Mōri': ['#141110', 'ring', ''],
    Shimazu: ['#141110', 'ring', ''], Date: ['#141110', 'ring', 'star8'], Takeda: ['#141110', 'ring', ''], 'Chōsokabe': ['#141110', 'ring', ''],
    // Ireland
    'O’Neills': ['#f2ecdc', 'chief', ''], 'O’Briens': ['#8e1a1a', 'pale', ''], MacCarthys: ['#1d3a6b', 'bend', ''], MacMurroughs: ['#14532f', 'quarterly', ''],
    "O’Connors": ['#14532f', 'base', ''], 'Norse Dublin': ['#1d3f6b', 'wavy', ''], 'O’Donnells': ['#7a1f1f', 'saltire', ''], 'Butlers of Ormond': ['#2a2018', 'chief', 'roundel'],
    // Britain
    Wessex: ['#1d3f6b', 'quarterly', ''], Mercia: ['#1d3f80', 'orle', ''], Northumbria: ['#8e1a1a', 'paly', ''], Alba: ['#1d3f80', 'saltire', ''],
    Gwynedd: ['#2e6b3a', 'base', ''], 'East Anglia': ['#1d3f80', 'chevron', ''], Dumnonia: ['#141414', 'orle', ''], 'Dál Riata': ['#1d3f6b', 'wavy', ''],
    // Pakistan
    Harappans: ['#6b3a1a', 'quarterly', 'lozenge'], Gandhara: ['#a36a1a', 'chief', ''], Kushans: ['#7a1f1f', 'pale', 'roundel'], Mughals: ['#1d5a3a', 'orle', 'star8'],
    Talpurs: ['#7a1f1f', 'bend', ''], 'Khanate of Kalat': ['#6b4a1a', 'base', ''], 'Nawabs of Bahawalpur': ['#1d5a3a', 'chevron', 'star8'], Hunza: ['#1d3f6b', 'pily', ''],
  };

  // the division of the field, drawn in the second tincture over the house colour (inside the field's clip)
  const DIV = {
    chief: t => `<rect x="0" y="0" width="100" height="45" fill="${t}"/><path d="M0 45H100" stroke="${GOLD}" stroke-width="1"/>`,
    pale: t => `<rect x="38" y="0" width="24" height="124" fill="${t}"/><path d="M38 0V124M62 0V124" stroke="${GOLD}" stroke-width=".9"/>`,
    fess: t => `<rect x="0" y="52" width="100" height="20" fill="${t}"/><path d="M0 52H100M0 72H100" stroke="${GOLD}" stroke-width=".9"/>`,
    bend: t => `<path d="M8 20L22 6L100 84L86 98Z" fill="${t}" stroke="${GOLD}" stroke-width=".9"/>`,
    chevron: t => `<path d="M0 98L50 52L100 98V80L50 34L0 80Z" fill="${t}" stroke="${GOLD}" stroke-width=".9"/>`,
    quarterly: t => `<path d="M50 0V63H0V0ZM100 63H50V124H100Z" fill="${t}"/><path d="M50 0V124M0 63H100" stroke="${GOLD}" stroke-width=".9"/>`,
    saltire: t => `<path d="M10 14L20 4L90 112L80 122ZM90 14L80 4L10 112L20 122Z" fill="${t}" stroke="${GOLD}" stroke-width=".8"/>`,
    orle: t => `<g transform="${inset(4.5)}"><path d="${SHAPE_NOW}" fill="none" stroke="${t}" stroke-width="5"/></g>`,
    paly: t => [26, 42, 58, 74].map(x => `<rect x="${x}" y="0" width="8" height="124" fill="${t}"/>`).join(''),
    base: t => `<path d="M0 84Q50 74 100 84V124H0Z" fill="${t}" stroke="${GOLD}" stroke-width=".9"/>`,
    wavy: t => `<path d="M0 82${Array.from({ length: 10 }, (_, i) => `q5 ${i % 2 ? 3 : -3} 10 0`).join('')}V124H0Z" fill="${t}" stroke="${GOLD}" stroke-width=".9"/><path d="M0 91${Array.from({ length: 10 }, (_, i) => `q5 ${i % 2 ? 3 : -3} 10 0`).join('')}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width=".8"/>`,
    gyronny: t => [0, 2, 4, 6].map(k => { const a0 = k * Math.PI / 4, a1 = a0 + Math.PI / 4; return `<path d="M${CX} ${CY}L${n1(CX + 90 * Math.cos(a0))} ${n1(CY + 90 * Math.sin(a0))}L${n1(CX + 90 * Math.cos(a1))} ${n1(CY + 90 * Math.sin(a1))}Z" fill="${t}"/>`; }).join(''),
    pily: t => `<path d="M0 104L18 62L32 104L50 54L68 104L82 62L100 104Z" fill="${t}" stroke="${GOLD}" stroke-width=".9"/><path d="M50 54L46 64L50 62L54 64ZM18 62L15 70L18 68L21 70ZM82 62L79 70L82 68L85 70Z" fill="#fff" fill-opacity=".85"/>`,
    ring: t => `<circle cx="${CX}" cy="${CY}" r="26" fill="none" stroke="${t}" stroke-width="3.6"/><circle cx="${CX}" cy="${CY}" r="27.8" fill="none" stroke="${GOLD}" stroke-width=".6"/><circle cx="${CX}" cy="${CY}" r="24.2" fill="none" stroke="${GOLD}" stroke-width=".6"/>`,
  };
  let SHAPE_NOW = SHAPES.heater;
  // the small charges scattered over the field, in gold
  const SEME = {
    star8: (x, y) => `<path d="${star(x, y, 2.2, 1, 8)}"/>`,
    roundel: (x, y) => `<circle cx="${x}" cy="${y}" r="1.6"/>`,
    lozenge: (x, y) => `<path d="M${x} ${y - 2.2}L${x + 1.5} ${y}L${x} ${y + 2.2}L${x - 1.5} ${y}Z"/>`,
    fleur: (x, y) => `<path d="M${x} ${y - 2.6}C${x - 1} ${y - 1.2} ${x - 1} ${y} ${x} ${y + 0.6}C${x + 1} ${y} ${x + 1} ${y - 1.2} ${x} ${y - 2.6}ZM${x} ${y + 0.4}C${x - 1.6} ${y - 1} ${x - 2.8} ${y} ${x - 2} ${y + 1.4}ZM${x} ${y + 0.4}C${x + 1.6} ${y - 1} ${x + 2.8} ${y} ${x + 2} ${y + 1.4}ZM${x - 1.6} ${y + 1}H${x + 1.6}V${y + 1.6}H${x - 1.6}Z"/>`,
    cloud: (x, y) => `<path d="M${x - 2.6} ${y + 0.8}A1.3 1.3 0 0 1 ${x - 1.4} ${y - 0.9}A1.5 1.5 0 0 1 ${x + 1.4} ${y - 0.9}A1.3 1.3 0 0 1 ${x + 2.6} ${y + 0.8}Z"/>`,
  };
  const SEME_AT = [[28, 34], [72, 34], [24, 50], [76, 50], [26, 76], [74, 76], [36, 90], [64, 90], [32, 42], [68, 42]];

  // ---------- the shared defs: gold, jewels, borders and field textures ----------
  let made = false;
  function defs() {
    if (made || typeof document === 'undefined') return; made = true;
    const rg = (id, a, b, c) => `<radialGradient id="${id}" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></radialGradient>`;
    const pat = (id, w, h, body, extra = '') => `<pattern id="${id}" width="${w}" height="${h}" patternUnits="userSpaceOnUse" ${extra}>${body}</pattern>`;
    const sv = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    sv.setAttribute('width', '0'); sv.setAttribute('height', '0'); sv.setAttribute('aria-hidden', 'true'); sv.style.position = 'absolute';
    sv.innerHTML = `<defs>
      <linearGradient id="hgGold" x1="0" y1="0" x2=".35" y2="1"><stop offset="0" stop-color="#fff4c6"/><stop offset=".16" stop-color="#f3d27a"/><stop offset=".38" stop-color="#c08f31"/><stop offset=".52" stop-color="#8d5f18"/><stop offset=".66" stop-color="#e7c364"/><stop offset=".84" stop-color="#fbe8a6"/><stop offset="1" stop-color="#9c6c1f"/></linearGradient>
      <radialGradient id="hgShade" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset=".8" stop-color="#000" stop-opacity=".18"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></radialGradient>
      ${rg('hgRuby', '#ff9a9a', '#c0142a', '#4a0410')}${rg('hgEmer', '#a8f0b8', '#178a45', '#04301a')}${rg('hgSapph', '#a8c8ff', '#1f4fc0', '#081a4a')}${rg('hgLapis', '#9ab8ff', '#1b3f8f', '#06143a')}
      ${rg('hgTurq', '#b8fff4', '#1aa39a', '#04403c')}${rg('hgJade', '#d6ffd8', '#3f9a6a', '#0d3a24')}${rg('hgPearl', '#ffffff', '#efe6d2', '#9c8c6c')}
      ${pat('hpDamask', 14, 14, `<g fill="#fff" fill-opacity=".09"><path d="M7 1C5 4 5 6 7 7C9 6 9 4 7 1ZM7 13C5 10 5 8 7 7C9 8 9 10 7 13ZM1 7C4 5 6 5 7 7C6 9 4 9 1 7ZM13 7C10 5 8 5 7 7C8 9 10 9 13 7Z"/><circle cx="0" cy="0" r="1.1"/><circle cx="14" cy="0" r="1.1"/><circle cx="0" cy="14" r="1.1"/><circle cx="14" cy="14" r="1.1"/></g><path d="M0 7H2M12 7H14M7 0V2M7 12V14" stroke="#000" stroke-opacity=".08" stroke-width=".6"/>`)}
      ${pat('hpKikko', 10, 17.32, `<path d="M0 0L5 0L7.5 4.33L5 8.66L0 8.66L-2.5 4.33ZM10 8.66L15 8.66L17.5 13M5 8.66L7.5 13L5 17.32M7.5 4.33H12.5L15 8.66M7.5 13H12.5L15 8.66" fill="none" stroke="#fff" stroke-opacity=".12" stroke-width=".5"/>`)}
      ${pat('hpTurq', 6, 6, `<rect width="6" height="6" fill="#0f6f73"/><circle cx="3" cy="3" r="1.1" fill="#f3d27a"/><path d="M0 0L1.4 1.4M6 0L4.6 1.4M0 6L1.4 4.6M6 6L4.6 4.6" stroke="#9ef0e6" stroke-width=".5"/>`)}
      ${pat('hpRos', 7, 7, `<rect width="7" height="7" fill="#1b3f8f"/><g transform="translate(3.5 3.5)">${[0, 45, 90, 135, 180, 225, 270, 315].map(r => `<path transform="rotate(${r})" d="M0 0C-.6 -.8 -.5 -2 0 -2.4C.5 -2 .6 -.8 0 0Z" fill="#fff4d6"/>`).join('')}<circle r=".7" fill="#e0a22a"/></g>`)}
      ${pat('hpFret', 6, 6, `<rect width="6" height="6" fill="#9e1b16"/><path d="M0.6 5.4V0.6H5.4V4.2H2.4V2.4H4" fill="none" stroke="#f3d27a" stroke-width=".7"/>`)}
      ${pat('hpWave', 8, 4, `<rect width="8" height="4" fill="#141110"/><path d="M0 4A4 4 0 0 1 8 4M1.4 4A2.6 2.6 0 0 1 6.6 4M2.8 4A1.2 1.2 0 0 1 5.2 4M-4 2A4 4 0 0 1 4 2M4 2A4 4 0 0 1 12 2" fill="none" stroke="#e7c364" stroke-width=".42"/>`)}
      ${pat('hpStar', 7, 7, `<rect width="7" height="7" fill="#1a2f5e"/><path d="${star(3.5, 3.6, 2, 0.8, 5)}" fill="#fff6dc"/>`)}
      ${pat('hpErm', 7, 8, `<rect width="7" height="8" fill="#f6f1e4"/><path d="M3.5 1.4L4.1 3.6L3.5 5.4L2.9 3.6Z M2.2 2.6L3.5 3.4L4.8 2.6" fill="#111" stroke="#111" stroke-width=".25"/><circle cx="3.5" cy="1.6" r=".5" fill="#111"/>`)}
      ${pat('hpErmT', 5, 3, `<rect width="5" height="3" fill="#f6f1e4"/><path d="M2.5 .5L3 2L2.5 2.8L2 2Z" fill="#111"/>`)}
      ${pat('hpKnot', 8, 8, `<rect width="8" height="8" fill="#14532f"/>${[[0, 4], [8, 4], [4, 0], [4, 8]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.4" fill="none" stroke="#062a14" stroke-width="1.9"/><circle cx="${x}" cy="${y}" r="3.4" fill="none" stroke="#f3d27a" stroke-width=".7"/>`).join('')}<circle cx="4" cy="4" r=".9" fill="#f3d27a"/>`)}
      ${pat('hpInlay', 8, 8, `<rect width="8" height="8" fill="#f3ead6"/><g transform="translate(4 4)">${[0, 90, 180, 270].map(r => `<path transform="rotate(${r})" d="M0 0C-.9 -.9 -.9 -2.4 0 -3C.9 -2.4 .9 -.9 0 0Z" fill="${r % 180 ? '#1d6a3a' : '#c8243a'}"/>`).join('')}<circle r=".6" fill="#d9a02a"/></g><path d="M0 0H8M0 8H8" stroke="#c9b99a" stroke-width=".4"/>`)}
      ${Object.entries(SHAPES).map(([k, d]) => `<clipPath id="hc-${k}"><path d="${d}" transform="${inset(6.6)}"/></clipPath>`).join('')}
      <filter id="hfEmb" x="-20%" y="-20%" width="140%" height="140%"><feMorphology in="SourceAlpha" operator="dilate" radius=".75" result="d"/><feFlood flood-color="#1d1206" flood-opacity=".9"/><feComposite in2="d" operator="in" result="o"/><feOffset in="o" dy=".9" result="o2"/><feGaussianBlur in="SourceAlpha" stdDeviation=".55" result="b"/><feSpecularLighting in="b" surfaceScale="1.6" specularConstant="1.1" specularExponent="16" lighting-color="#fff7da" result="s"><feDistantLight azimuth="235" elevation="48"/></feSpecularLighting><feComposite in="s" in2="SourceAlpha" operator="in" result="si"/><feMerge><feMergeNode in="o2"/><feMergeNode in="o"/><feMergeNode in="SourceGraphic"/><feMergeNode in="si"/></feMerge></filter>
      <filter id="hfThick" x="-20%" y="-20%" width="140%" height="140%"><feMorphology in="SourceGraphic" operator="dilate" radius=".9" result="t"/><feMorphology in="t" operator="dilate" radius="1.1" result="d"/><feFlood flood-color="#1d1206" flood-opacity=".9"/><feComposite in2="d" operator="in" result="o"/><feMerge><feMergeNode in="o"/><feMergeNode in="t"/></feMerge></filter>
    </defs>`;
    document.body.prepend(sv);
  }

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const cache = new Map();
  // the whole achievement: size in px is the shield's width; full adds the sprays, sides and the name ribbon
  function crest(f, s = 34, mid = 'tur', o = {}) {
    if (typeof GL !== 'undefined') GL.sprite(); defs();
    const nid = NATION[mid] ? mid : 'tur', N = NATION[nid], full = o.full != null ? o.full : s >= 46, small = s < 36;
    const key = [f.name, f.col, nid, full, small, o.ribbon !== false].join('|');
    let body = cache.get(key);
    if (!body) {
      const d = SHAPES[N.shape]; SHAPE_NOW = d;
      const [t2, div, seme] = H[f.name] || ['#2a2018', 'plain', ''];
      const col = f.col || '#8b8475';
      const band = small ? 3.6 : 5.4;
      const charge = typeof EMBLEM !== 'undefined' && typeof GL !== 'undefined' && f.name ? (GL.has(EMBLEM[f.name]) ? EMBLEM[f.name] : 'star8') : '';
      const cs = N.shape === 'heater' ? 38 : N.shape === 'arch' ? 37 : 40, cy = N.shape === 'heater' ? 59 : N.shape === 'arch' ? 64 : 63;
      let g = '';
      if (full) g += `<g class="hsides">${N.sides(f.dk || col)}</g>`;
      // the frame: a dark outline, the gold rim, the national border band and a thin gold inner fillet
      g += `<path d="${d}" fill="${DARK}" stroke="${DARK}" stroke-width="3.4" stroke-linejoin="round"/><path d="${d}" fill="${GOLD}"/>`;
      g += small ? `<path d="${d}" transform="${inset(1.6)}" fill="none" stroke="#fff6d0" stroke-opacity=".55" stroke-width=".6"/>` : `<path d="${d}" transform="${inset(1.2)}" fill="none" stroke="#fff3c4" stroke-width="1.05" stroke-linecap="round" stroke-dasharray="0.01 2.1"/>`;
      g += `<path d="${d}" transform="${inset(2.4)}" fill="${N.bandCol}" stroke="${DARK}" stroke-width=".6"/>`;
      if (!small) g += `<path d="${d}" transform="${inset(2.4)}" fill="url(#${N.band})"/>`;
      g += `<path d="${d}" transform="${inset(2.4 + band * 0.62)}" fill="${GOLD}" stroke="${DARK}" stroke-width=".5"/>`;
      // the field: house colour, division, semé, damask, shading
      g += `<g clip-path="url(#hc-${N.shape})"><rect width="100" height="124" fill="${col}"/>`;
      if (N.chief) g += `<rect width="100" height="${N.shape === 'heater' ? 41 : 44}" fill="${N.chief}"/>${[30, 40, 50, 60, 70, 35, 45, 55, 65].map((x, i) => `<path d="${star(x, i < 5 ? 33 : 38.5, 1.9, 0.75, 5)}" fill="#fff6dc"/>`).join('')}<path d="M0 41.5H100" stroke="${GOLD}" stroke-width="1.1"/>`;
      if (!small && DIV[div] && !(N.chief && div === 'chief')) g += `<g opacity="${div === 'orle' ? 1 : 0.96}">${DIV[div](t2)}</g>`;
      if (!small && seme && SEME[seme]) g += `<g fill="${GOLD}" fill-opacity=".85" stroke="${DARK}" stroke-width=".25">${SEME_AT.map(([x, y]) => SEME[seme](x, y)).join('')}</g>`;
      if (!small) g += `<rect width="100" height="124" fill="url(#${nid === 'jpn' ? 'hpKikko' : 'hpDamask'})"/>`;
      g += `<rect width="100" height="124" fill="url(#hgShade)"/></g>`;
      g += `<path d="${d}" transform="${inset(6.6)}" fill="none" stroke="${DARK}" stroke-width=".7"/>`;
      // the charge, embossed in gold
      if (charge) g += `<use href="#gl-${charge}" x="${CX - cs / 2}" y="${cy - cs / 2}" width="${cs}" height="${cs}" style="color:${N.charge}" filter="url(#${small ? 'hfThick' : 'hfEmb'})"/>`;
      // the jewels set in the rim, then the crown or finial above
      if (!small) g += N.jewels.map(([x, y, gg]) => jewel(x, y, 1.5, gg)).join('');
      g += `<g class="hcrown">${N.crown()}</g>`;
      // the name ribbon
      if (full && o.ribbon !== false && f.name) {
        const nm = esc(f.name.length > 20 ? f.name.replace(/^(Nawabs|Khanate|Sumerians|Butlers|Seljuks) of /, '') : f.name);
        g += `<path d="M14 106L22 104L20 110L22 116L12 114L16 110Z" fill="${f.dk || '#4a1010'}" stroke="${DARK}" stroke-width=".5"/><path d="M86 106L78 104L80 110L78 116L88 114L84 110Z" fill="${f.dk || '#4a1010'}" stroke="${DARK}" stroke-width=".5"/>
          <path d="M20 103Q50 97 80 103L80 115Q50 109 20 115Z" fill="#f4e6c4" stroke="${DARK}" stroke-width=".6"/><path d="M21 104.4Q50 98.4 79 104.4M21 113.6Q50 107.6 79 113.6" fill="none" stroke="#b89448" stroke-width=".5"/>
          <path id="hr-${esc(key).replace(/[^\w]/g, '')}" d="M23 111.4Q50 105.4 77 111.4" fill="none"/>
          <text font-family="Cinzel, serif" font-weight="700" font-size="6.2" fill="#3a1c08" letter-spacing=".3" text-anchor="middle"><textPath href="#hr-${esc(key).replace(/[^\w]/g, '')}" startOffset="50%" ${nm.length > 9 ? `textLength="${Math.min(52, nm.length * 4.6)}" lengthAdjust="spacingAndGlyphs"` : ''}>${nm.toUpperCase()}</textPath></text>`;
      }
      body = g; cache.set(key, body);
    }
    const vb = full ? '0 0 100 124' : small ? '13 0 74 104' : '9 0 82 106';
    const [, , vw, vh] = vb.split(' ').map(Number), w = Math.round(s * vw / 64), h = Math.round(w * vh / vw);
    // a painted coat of arms (assets/houses/<id>/crest-*.webp, made by Will) wins wherever one exists; the drawn arms stay as its fallback
    const hid = f.fid || f.id, art = !o.drawn && hid && typeof artFor === 'function' ? artFor('house', hid, 'crest', mid) : null;
    if (o.box) { // inside another SVG (the setup house cards)
      const [bx, by, bw, bh] = o.box;
      return art ? `<image href="${art.src}" x="${bx}" y="${by}" width="${bw}" height="${bh}" preserveAspectRatio="xMidYMid meet"/>` : `<svg class="crest crest-${nid}" viewBox="${vb}" x="${bx}" y="${by}" width="${bw}" height="${bh}" aria-hidden="true">${body}</svg>`;
    }
    const svg = `<svg class="crest crest-${nid}${full ? ' full' : ''}" viewBox="${vb}" width="${w}" height="${h}" aria-hidden="true">${body}</svg>`;
    if (!art || typeof artImg !== 'function') return svg;
    const pw = Math.round(s * (small ? 1.3 : 1.45));
    return `<span class="crest painted" style="width:${pw}px;height:${pw}px">${artImg(art, { cls: 'crestimg', fallback: svg, alt: false })}</span>`;
  }
  return { crest, NATION, H, defs };
})();
