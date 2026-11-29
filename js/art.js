// ---------- country artwork for the setup screen (all drawn in SVG) ----------
function mapArt(id, sx = '') {
  const p = id + sx, glow = `<filter id="${p}g" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
  const sky = (...st) => `<linearGradient id="${p}s" x1="0" y1="0" x2="0" y2="1">${st.map((c, i) => `<stop offset="${i / (st.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
  const stars = (n, seed, h = 45, c = '#fff') => Array.from({ length: n }, (_, i) => { const r = Math.sin(i * 12.9898 + seed) * 43758.5453, x = (r - Math.floor(r)) * 240, r2 = Math.sin(i * 78.233 + seed) * 43758.5453, y = (r2 - Math.floor(r2)) * h; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${i % 5 ? 0.45 : 0.8}" fill="${c}" opacity="${i % 3 ? 0.5 : 0.85}"/>`; }).join('');
  const wrap = (defs, body) => `<svg viewBox="0 0 240 100" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg"><defs>${glow}${defs}</defs>${body}</svg>`;
  const A = {
    tur: () => wrap(sky('#030d12', '#08303a', '#0d5560') + `<linearGradient id="${p}m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#123a44"/><stop offset="1" stop-color="#051419"/></linearGradient>
      <g id="${p}t"><path d="M10 99v-6" stroke="#3fd6cf" stroke-width=".8"/><path d="M10 93c-3-1-4.2-4-3.2-6.4c1 1.2 2 2 3.2 2s2.2-.8 3.2-2c1 2.4-.2 5.4-3.2 6.4z" fill="#ef5040"/><circle cx="20" cy="93" r="1" fill="#3fd6cf"/></g>`,
      `<rect width="240" height="100" fill="url(#${p}s)"/>${stars(26, 3)}
      <circle cx="198" cy="22" r="8.5" fill="#f4efe2" filter="url(#${p}g)"/><circle cx="201.6" cy="20.4" r="7.4" fill="#05161c"/>
      <g fill="url(#${p}m)" stroke="#43d9d2" stroke-width=".7" filter="url(#${p}g)">
        <path d="M58 74V31h4v43zM57 31l3-11 3 11zM158 74V31h4v43zM157 31l3-11 3 11zM73 74V42h3v32zM72.5 42l2-8 2 8zM144 74V42h3v32zM143.5 42l2-8 2 8z"/>
        <path d="M68 74V60h84v14z"/><path d="M76 60a8 8 0 0 1 16 0zM128 60a8 8 0 0 1 16 0z"/><path d="M84 60a26 26 0 0 1 52 0z"/>
        <path d="M110 34v-6" fill="none"/><circle cx="110" cy="26.5" r="1.4" fill="#43d9d2"/>
      </g>
      <g fill="#43d9d2" opacity=".55"><rect x="86" y="64" width="2" height="6"/><rect x="100" y="64" width="2" height="6"/><rect x="118" y="64" width="2" height="6"/><rect x="132" y="64" width="2" height="6"/></g>
      <rect y="74" width="240" height="13" fill="#04141a"/><path d="M14 78h40M86 80h64M168 78h56M36 83h30M116 84h44M190 84h26" stroke="#2fb8b8" stroke-opacity=".5" stroke-width=".8"/>
      <rect y="87" width="240" height="13" fill="#1a3e9a"/><path d="M0 87h240" stroke="#43d9d2" stroke-width=".8"/>${Array.from({ length: 12 }, (_, i) => `<use href="#${p}t" x="${i * 20}"/>`).join('')}`),
    irq: () => wrap(sky('#0d0803', '#3a2810', '#7a5420') + `<linearGradient id="${p}z" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a3f1a"/><stop offset="1" stop-color="#241808"/></linearGradient>
      <g id="${p}r"><circle r="3.6" fill="none" stroke="#e8b84e" stroke-width=".7"/><circle r="1.6" fill="#e8b84e"/></g>
      <g id="${p}p" fill="none" stroke="#0e0a04" stroke-width="1.8" stroke-linecap="round"><path d="M0 0q2-12-1-24"/><path d="M-1-24q-8-2-12 4M-1-24q-6-6-12-5M-1-24q4-7 11-6M-1-24q8-1 11 6M-1-24q1-6 6-9"/></g>`,
      `<rect width="240" height="100" fill="url(#${p}s)"/>${stars(14, 7, 30)}
      <circle cx="58" cy="44" r="15" fill="#f3c46a" opacity=".92" filter="url(#${p}g)"/>
      <g fill="url(#${p}z)" stroke="#e8b84e" stroke-width=".7" filter="url(#${p}g)"><path d="M88 74h84l-9-13H97z"/><path d="M103 61h54l-7-10h-40z"/><path d="M116 51h28l-4-8h-20z"/><path d="M124 43h12v-6h-12z"/></g>
      <path d="M126 74h8l-2-31h-4z" fill="#8a6428" opacity=".8"/>
      <use href="#${p}p" x="30" y="76"/><use href="#${p}p" x="44" y="77" transform="scale(1)"/><use href="#${p}p" x="206" y="76"/>
      <rect y="74" width="240" height="12" fill="#0a1426"/><path d="M0 79q30-4 60 0t60 0M120 82q30 4 60 0t60 0" fill="none" stroke="#4a86d8" stroke-opacity=".7" stroke-width=".9"/>
      <rect y="86" width="240" height="14" fill="#1d4ba6"/><path d="M0 86h240M0 99.4h240" stroke="#e8b84e" stroke-width=".7"/>${Array.from({ length: 11 }, (_, i) => `<use href="#${p}r" x="${11 + i * 22}" y="93"/>`).join('')}`),
    chn: () => wrap(sky('#0d0303', '#3a0d0b', '#64201a') + `<linearGradient id="${p}a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a1714"/><stop offset="1" stop-color="#1a0907"/></linearGradient>`,
      `<rect width="240" height="100" fill="url(#${p}s)"/>
      <circle cx="182" cy="34" r="15" fill="#e8432f" filter="url(#${p}g)"/>
      <path d="M0 62q30-26 55-8t50-14 55 10 40-12 40 8V100H0z" fill="#3a1916" opacity=".7"/>
      <path d="M0 72q25-14 50-4t52-12 48 10 44-10 46 8V100H0z" fill="url(#${p}a)"/>
      <path d="M2 70q24-13 48-3t52-12 48 10 44-10 46 8" fill="none" stroke="#c7944c" stroke-width="2.2"/>
      <path d="M2 68q24-13 48-3t52-12 48 10 44-10 46 8" fill="none" stroke="#c7944c" stroke-width="1.3" stroke-dasharray="1.6 1.6"/>
      <g fill="#c7944c"><rect x="48" y="61" width="5" height="6"/><rect x="100" y="50" width="5" height="6"/><rect x="190" y="54" width="5" height="6"/></g>
      <path d="M0 84q40-8 80-2t80-2 80 2V100H0z" fill="#120605"/>
      <g fill="#140706" stroke="#f0c24b" stroke-width=".7" filter="url(#${p}g)">
        <path d="M33 86V40h14v46z"/><path d="M24 76q16-5 32 0l-2 3H26z"/><path d="M26 66q14-5 28 0l-2 3H28z"/><path d="M28 56q12-5 24 0l-2 3H30z"/><path d="M30 47q10-4 20 0l-2 3H32z"/><path d="M40 43v-9"/>
      </g>
      <g fill="none" stroke="#f0c24b" stroke-width=".9" opacity=".85"><path d="M78 22q5-6 10 0t10 0q2-5-3-6"/><path d="M120 14q4-5 8 0t8 0"/><path d="M206 60q4-5 8 0t8 0"/></g>`),
    usa: () => wrap(sky('#0f0826', '#3d1b56', '#b2405e', '#f08a4b') + `<linearGradient id="${p}u" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd36a"/><stop offset="1" stop-color="#ff5f7a"/></linearGradient><clipPath id="${p}c"><circle cx="120" cy="64" r="24"/></clipPath>`,
      `<rect width="240" height="100" fill="url(#${p}s)"/>${stars(30, 11, 34)}
      <g clip-path="url(#${p}c)" filter="url(#${p}g)"><rect x="90" y="38" width="60" height="40" fill="url(#${p}u)"/>${[56, 61, 65.5, 69.5, 73].map((y, i) => `<rect x="90" y="${y}" width="60" height="${1 + i * 0.6}" fill="#7a2a5e"/>`).join('')}</g>
      <path d="M0 72V58h10v-8h18v8h6v14zM40 72V62l4-8h12l4 8v10zM176 72V54h8v-7h16v7h6v18zM214 72V60h6v-6h14v6h6v12z" fill="#1c0d28"/>
      <rect y="72" width="240" height="28" fill="#120820"/>
      <g stroke="#ff5fa0" stroke-opacity=".55" stroke-width=".6">${[-200, -140, -90, -50, -20, 0, 20, 50, 90, 140, 200].map(x => `<line x1="120" y1="72" x2="${120 + x * 1.4}" y2="100"/>`).join('')}${[74, 77, 81, 86, 93].map(y => `<line x1="0" y1="${y}" x2="240" y2="${y}"/>`).join('')}</g>
      <path d="M110 100l9-28h2l9 28z" fill="#0a0414"/><path d="M120 74v4M120 81v5M120 89v7" stroke="#ffd36a" stroke-width="1"/>`),
    jpn: () => wrap(sky('#05071a', '#141b46', '#25306a') + `<linearGradient id="${p}f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2e3a78"/><stop offset="1" stop-color="#101536"/></linearGradient>`,
      `<rect width="240" height="100" fill="url(#${p}s)"/>${stars(22, 5, 30)}
      <circle cx="150" cy="40" r="21" fill="#e5383b" filter="url(#${p}g)"/>
      <path d="M62 84L118 30l58 54z" fill="url(#${p}f)"/><path d="M106 41.5L118 30l12 11.5-4.5 3-3.5-4-3.8 5-4-5-3.6 4z" fill="#f4f1ea"/>
      <g fill="#e5383b" filter="url(#${p}g)"><path d="M18 40q20 3 40 0l-1 4q-19 2-38 0z"/><rect x="21" y="47" width="34" height="2.6"/><rect x="25" y="43" width="3.4" height="42"/><rect x="48.6" y="43" width="3.4" height="42"/><rect x="36.2" y="44" width="3" height="4"/></g>
      ${[84, 90, 96, 102].map((y, r) => Array.from({ length: 17 }, (_, i) => { const x = i * 16 + (r % 2 ? 8 : 0); return `<path d="M${x - 8} ${y}a8 8 0 0 1 16 0z" fill="#141c4a" stroke="#7fa2ff" stroke-width=".55"/><path d="M${x - 5.2} ${y}a5.2 5.2 0 0 1 10.4 0M${x - 2.6} ${y}a2.6 2.6 0 0 1 5.2 0" fill="none" stroke="#7fa2ff" stroke-width=".55"/>`; }).join('')).join('')}`),
    irl: () => wrap(sky('#020b07', '#082416', '#0f3d24') + `<linearGradient id="${p}h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a8a52"/><stop offset="1" stop-color="#0d3a20"/></linearGradient>
      <g id="${p}k" fill="none" stroke="#e7c35c" stroke-width="1.3" stroke-linecap="round"><path d="M0 0c0-6 6-9 9-5s0 9-4 7-2-6 1-5"/></g>`,
      `<rect width="240" height="100" fill="url(#${p}s)"/>${stars(18, 9, 30)}
      <path d="M0 22q60-14 120 0t120-4" fill="none" stroke="#3fe08a" stroke-opacity=".18" stroke-width="10" filter="url(#${p}g)"/>
      <g transform="translate(52 28)" filter="url(#${p}g)"><use href="#${p}k"/><use href="#${p}k" transform="rotate(120)"/><use href="#${p}k" transform="rotate(240)"/></g>
      <path d="M0 64q40-18 80-6t70-8 90 10V100H0z" fill="#1a5a34" opacity=".75"/>
      <path d="M0 74q30-12 70-4t60-6 50 6V100H0z" fill="url(#${p}h)"/>
      <path d="M8 84q30-6 60-2M30 90q40-6 80-1M70 78q30-4 60-1" fill="none" stroke="#0a2a17" stroke-width=".8" stroke-dasharray="2 1.2"/>
      <path d="M104 66V48l2.6-6 2.6 6v18z" fill="#0f2a1a" stroke="#e7c35c" stroke-width=".6"/>
      <path d="M180 100V62l6-4 10 2 8-6 10 4 26-2v44z" fill="#061409" stroke="#2a8a52" stroke-width=".6"/>
      <path d="M186 64v34M196 61v36M206 57v40M218 60v38" stroke="#0f2a1a" stroke-width=".7"/>
      <path d="M150 100q10-6 30-4V100z" fill="#05140c"/><path d="M150 92h28M156 96h24" stroke="#6ad3a0" stroke-opacity=".5" stroke-width=".7"/>`),
    gbr: () => wrap(sky('#04050d', '#101433', '#232a5a') + `<radialGradient id="${p}d" cx=".5" cy="1" r=".6"><stop offset="0" stop-color="#ffcf7a" stop-opacity=".9"/><stop offset=".4" stop-color="#ff8a5a" stop-opacity=".35"/><stop offset="1" stop-color="#ff8a5a" stop-opacity="0"/></radialGradient>
      <linearGradient id="${p}n" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a5070"/><stop offset="1" stop-color="#22263a"/></linearGradient>`,
      `<rect width="240" height="100" fill="url(#${p}s)"/>${stars(34, 13, 50)}
      <circle cx="200" cy="20" r="8" fill="#eef0ff" filter="url(#${p}g)"/><circle cx="203.5" cy="18" r="7" fill="#0a0d22"/>
      <ellipse cx="120" cy="74" rx="90" ry="34" fill="url(#${p}d)"/>
      <rect y="72" width="240" height="28" fill="#0a0f0b"/><path d="M0 80q60-4 120 0t120 0M0 88q60-3 120 0t120 0" stroke="#c9d2ff" stroke-opacity=".12" stroke-width="3" fill="none"/>
      <g fill="url(#${p}n)" stroke="#a7b4ee" stroke-width=".55" filter="url(#${p}g)">
        ${[[58, 1], [84, 1.12], [110, 1.25], [138, 1.12], [164, 1]].map(([x, s]) => `<rect x="${x}" y="${74 - 20 * s}" width="${5 * s}" height="${20 * s}"/><rect x="${x + 9 * s}" y="${74 - 20 * s}" width="${5 * s}" height="${20 * s}"/><rect x="${x - 1}" y="${74 - 23.5 * s}" width="${16 * s}" height="${3.6 * s}"/>`).join('')}
        <rect x="40" y="66" width="5" height="8"/><path d="M186 74l3-9 4 1-1 8z"/><rect x="196" y="70" width="12" height="4"/>
      </g>`),
    pak: () => wrap(sky('#020d08', '#0a3424', '#13623f') + `<linearGradient id="${p}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6a2620"/><stop offset="1" stop-color="#2a0e0b"/></linearGradient>`,
      `<rect width="240" height="100" fill="url(#${p}s)"/>${stars(20, 17, 34)}
      <circle cx="30" cy="22" r="7" fill="#f4f4ee" filter="url(#${p}g)"/><circle cx="33" cy="20.4" r="6" fill="#041a10"/><path d="M38.5 15.5l.9 2.4 2.5.1-2 1.5.7 2.5-2.1-1.4-2.1 1.4.7-2.5-2-1.5 2.5-.1z" fill="#f4f4ee"/>
      <path d="M120 64l22-38 20 22 18-16 30 32H86l16-14z" fill="#1d4a3a"/><path d="M135 38l7-12 6 7-3 3-3-3-3 6zM176 36l4-4 6 6-4 1z" fill="#e8f2ee"/>
      <g fill="url(#${p}b)" stroke="#e8c35a" stroke-width=".6" filter="url(#${p}g)">
        <path d="M52 86V40h5v46zM51 40l3.5-8 3.5 8zM183 86V40h5v46zM182 40l3.5-8 3.5 8z"/>
        <path d="M60 86V62h120v24z"/><path d="M98 62V56h44v6z"/>
      </g>
      <g fill="#f2efe8" stroke="#e8c35a" stroke-width=".6"><path d="M104 56c0-10 8-14 16-20 8 6 16 10 16 20z"/><path d="M80 62c0-7 5-10 10-14 5 4 10 7 10 14z"/><path d="M140 62c0-7 5-10 10-14 5 4 10 7 10 14z"/></g>
      <path d="M120 36v-6M90 48v-4M150 48v-4" stroke="#e8c35a" stroke-width=".8"/>
      <g fill="#e8c35a" opacity=".6">${[70, 84, 98, 112, 126, 140, 154, 168].map(x => `<path d="M${x} 82v-9a3 3 0 0 1 6 0v9z"/>`).join('')}</g>
      <rect y="86" width="240" height="14" fill="#13060a"/>
      ${Array.from({ length: 20 }, (_, i) => `<path d="M${i * 12} 100l6-11 6 11z" fill="${['#ff5fa0', '#ffd23f', '#2ec4b6', '#ff8a3d'][i % 4]}"/><circle cx="${i * 12 + 6}" cy="88" r="1.2" fill="${['#2ec4b6', '#ff5fa0', '#ffd23f', '#ffffff'][i % 4]}"/>`).join('')}`),
  };
  return (A[id] || A.tur)();
}

// ---------- council and house artwork: a shared sprite of line-art emblems, then one card composition per seat ----------
const GL = (() => {
  const F = 'fill="currentColor" fill-opacity=".2"', D = 'fill="currentColor" stroke="none"', T = 'stroke-width="1.2"';
  const n1 = v => +v.toFixed(1);
  const poly = pts => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${n1(x)} ${n1(y)}`).join('') + 'z';
  const star = (cx, cy, R, r, n, rot = -Math.PI / 2) => poly(Array.from({ length: n * 2 }, (_, i) => { const a = rot + i * Math.PI / n, q = i % 2 ? r : R; return [cx + q * Math.cos(a), cy + q * Math.sin(a)]; }));
  const gear = (cx, cy, R, r, n) => poly(Array.from({ length: n * 4 }, (_, i) => { const a = (i - 0.5) * Math.PI * 2 / (n * 4), q = (i >> 1) % 2 ? r : R; return [cx + q * Math.cos(a), cy + q * Math.sin(a)]; }));
  const rays = (cx, cy, r1, r2, n, off = 0) => Array.from({ length: n }, (_, i) => { const a = off + i * Math.PI * 2 / n; return `M${n1(cx + r1 * Math.cos(a))} ${n1(cy + r1 * Math.sin(a))}L${n1(cx + r2 * Math.cos(a))} ${n1(cy + r2 * Math.sin(a))}`; }).join('');
  const wheat = (rot) => `<g transform="rotate(${rot} 24 44)"><path d="M24 44V9"/>${[12, 18, 24, 30].map(y => `<ellipse cx="20.6" cy="${y + 2}" rx="3.6" ry="1.7" transform="rotate(-38 20.6 ${y + 2})" ${F}/><ellipse cx="27.4" cy="${y + 2}" rx="3.6" ry="1.7" transform="rotate(38 27.4 ${y + 2})" ${F}/>`).join('')}<ellipse cx="24" cy="8" rx="1.7" ry="3.4" ${F}/></g>`;
  const bird = (x, y, s) => `<path d="M${x - 4 * s} ${y - 1.2 * s}q${2 * s} ${-1.4 * s} ${4 * s} ${1.2 * s}q${2 * s} ${-2.6 * s} ${4 * s} ${-1.2 * s}"/>`;
  const leaf3 = (r) => [0, 120, 240].map(a => `<path transform="rotate(${a} 24 24)" d="M24 23c-1-4-6-6-8-3s0 7 8 9c8-2 10-6 8-9s-7-1-8 3z" ${r}/>`).join('');
  const G = {
    // economists
    hand: `<path d="M18 44v-9l-6-7a2.5 2.5 0 0 1 3.6-3.4L19 28V12a2.5 2.5 0 0 1 5 0v11V9a2.5 2.5 0 0 1 5 0v14V11a2.5 2.5 0 0 1 5 0v13V15a2.5 2.5 0 0 1 5 0v17c0 7-4 12-9 12z" stroke-dasharray="3 2.2" ${F}/><circle cx="30" cy="4" r="1.3" ${D}/><circle cx="40" cy="8" r="1" ${D}/><circle cx="14" cy="6" r="1" ${D}/>`,
    wine: `<path d="M14 5h20c0 11-4 18-10 18S14 16 14 5z" ${F}/><path d="M15.5 11h17"/><path d="M24 23v14M16 42c2-4 14-4 16 0z"/><path d="M38 30h7v13h-7z M38 34h7M38 38h7" ${T}/>`,
    people: `<circle cx="10" cy="14" r="3.6"/><path d="M3 34c0-7 3-12 7-12s7 5 7 12"/><circle cx="24" cy="11" r="4"/><path d="M16 33c0-8 3.5-13 8-13s8 5 8 13" ${F}/><circle cx="38" cy="14" r="3.6"/><path d="M31 34c0-7 3-12 7-12s7 5 7 12"/><circle cx="17" cy="32" r="2.5"/><path d="M12 45c0-5 2-8 5-8s5 3 5 8"/><circle cx="31" cy="32" r="2.5"/><path d="M26 45c0-5 2-8 5-8s5 3 5 8"/>`,
    spade: `<path d="M19 5h10M24 5v19"/><path d="M16 24h16v7c0 6-4 11-8 13-4-2-8-7-8-13z" ${F}/><path d="M4 45h12M32 45h12" ${T}/><path d="M38 16l4-4M41 20l5-1M36 12l1-5" ${T}/>`,
    gear: `<path d="${gear(24, 24, 18, 14, 10)}" ${F}/><circle cx="24" cy="24" r="8"/><circle cx="24" cy="24" r="3" ${D}/>`,
    book: `<path d="M24 13c-5-3.5-12-3.5-17-1v26c5-2.5 12-2.5 17 1 5-3.5 12-3.5 17-1V12c-5-2.5-12-2.5-17 1z" ${F}/><path d="M24 13v26"/><path d="M11 18h8M11 23h8M11 28h6M29 18h8M29 23h8M29 28h6" ${T}/>`,
    scroll: `<rect x="12" y="9" width="24" height="30" ${F}/><path d="M8 8h32M8 40h32" stroke-width="3.4"/><path d="M17 16h14M17 21h14M17 26h10M17 31h12" ${T}/><path d="M24 40v5" ${T}/>`,
    scales: `<path d="M24 7v33M15 42h18M9 13h30"/><circle cx="24" cy="6" r="1.8" ${D}/><path d="M9 13l-5 12M9 13l5 12M39 13l-5 12M39 13l5 12" ${T}/><path d="M3 25a6 3 0 0 0 12 0zM33 25a6 3 0 0 0 12 0z" ${F}/>`,
    wheat: wheat(-18) + wheat(0) + wheat(18) + `<path d="M17 36h14" stroke-width="2.4"/>`,
    bowl: `<path d="M7 24h34c0 9-7.5 15-17 15S7 33 7 24z" ${F}/><path d="M17 39l-2 4h18l-2-4"/><path d="M11 24c2-6 24-6 26 0"/><path d="M18 17c-2-3 2-5 0-8M24 16c-2-3 2-5 0-8M30 17c-2-3 2-5 0-8" ${T}/>`,
    coins: [[16, 5], [33, 3]].map(([cx, n]) => Array.from({ length: n }, (_, k) => { const y = 42 - k * 5; return `<path d="M${cx - 10} ${y - 4}v4a10 3.4 0 0 0 20 0v-4" ${F}/><ellipse cx="${cx}" cy="${y - 4}" rx="10" ry="3.4"/>`; }).join('')).join('') + `<circle cx="38" cy="10" r="5"/><path d="M38 7.5v5" ${T}/>`,
    bank: `<path d="M5 17L24 7l19 10z" ${F}/><path d="M7 17h34M9 37h30M8 41h32M6 45h36"/><path d="M12 21v13M20 21v13M28 21v13M36 21v13"/><circle cx="24" cy="13" r="1.6" ${D}/>`,
    curve: `<path d="M7 5v36h36"/><path d="M10 38C17 6 30 6 40 36" ${F}/><circle cx="25" cy="14" r="2" ${D}/><path d="M25 16v25" stroke-dasharray="2 2" ${T}/>`,
    geese: bird(24, 12, 1.4) + bird(16, 19, 1.2) + bird(32, 19, 1.2) + bird(9, 26, 1) + bird(39, 26, 1) + bird(4, 33, .8) + bird(44, 33, .8) + `<path d="M6 44q18-10 36-26" stroke-dasharray="2 3" ${T}/>`,
    sd: `<path d="M7 5v36h36"/><path d="M11 36L40 10M11 10l29 26" stroke-width="2.2"/><circle cx="25.5" cy="23" r="2.4" ${D}/><path d="M7 23h18M25.5 23v18" stroke-dasharray="2 2" ${T}/>`,
    bolt: `<path d="M27 3L10 27h11l-4 18 20-26H26z" ${F}/>`,
    smoke: `<path d="M6 42V27l9 5v-5l9 5v-5l9 5V14h6v28z" ${F}/><path d="M3 42h42"/><path d="M35 10c-3-2-1-6 2-5 1-3 6-3 7 0 3 0 3 4 0 5" ${T}/><path d="M28 6c-2-1-1-4 1-3 1-2 4-2 4 0" ${T}/>`,
    box: `<rect x="7" y="7" width="34" height="34" ${F}/><path d="M11 20q3 13 18 17M11 12q5 20 26 25M37 28q-3-13-18-17M37 36q-5-20-26-25" ${T}/><path d="M7 41L41 7" stroke-dasharray="2 2"/>`,
    ship: `<path d="M5 32h38l-6 9H12z" ${F}/><path d="M24 5v27"/><path d="M25 7c9 4 12 12 12 22H25z" ${F}/><path d="M23 10c-7 4-10 10-10 19h10z"/><path d="M24 5l6 2-6 2"/><path d="M3 45q3-2 6 0t6 0 6 0 6 0 6 0 6 0 6 0" ${T}/>`,
    map: `<path d="M5 12l12-4 14 4 12-4v28l-12 4-14-4-12 4z" ${F}/><path d="M17 8v28M31 12v28"/><path d="M10 31c4-6 8 0 12-6s8-4 10-10" stroke-dasharray="2 2" ${T}/><path d="M34 12l4 4m0-4l-4 4"/>`,
    bridge: `<path d="M3 29q21-16 42 0v4q-21-14-42 0z" ${F}/><path d="M12 42c2-12 22-12 24 0"/><path d="M8 33v11M40 33v11M3 44h42"/><path d="M16 47h6M27 47h6" ${T}/>`,
    house: `<path d="M8 22L24 9l16 13v19H8z" ${F}/><path d="M4 25L24 8l20 17"/><path d="M20 41V30h8v11"/><rect x="12" y="26" width="5" height="5" ${T}/><rect x="31" y="26" width="5" height="5" ${T}/><path d="M33 14V7h4v10"/>`,
    globe: `<circle cx="24" cy="24" r="17" ${F}/><ellipse cx="24" cy="24" rx="7" ry="17"/><path d="M7 24h34M10 15h28M10 33h28" ${T}/>`,
    triangle: `<path d="M24 7L41 37H7z" ${F}/><circle cx="24" cy="7" r="3.4" ${D}/><circle cx="41" cy="37" r="3.4" ${D}/><circle cx="7" cy="37" r="3.4" ${D}/><circle cx="24" cy="27" r="1.6" ${D}/>`,
    dice: `<g transform="rotate(-14 15 22)"><rect x="5" y="12" width="20" height="20" rx="3.5" ${F}/>${[[10, 17], [15, 22], [20, 27]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.7" ${D}/>`).join('')}</g><g transform="rotate(16 33 30)"><rect x="24" y="21" width="18" height="18" rx="3.2"/>${[[29, 26], [37, 26], [29, 34], [37, 34]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.6" ${D}/>`).join('')}</g>`,
    matrix: `<rect x="7" y="7" width="34" height="34" ${F}/><path d="M24 7v34M7 24h34"/><circle cx="15.5" cy="15.5" r="5"/>${[[13, 15.5], [18, 15.5], [30, 15.5], [35, 15.5], [13, 32.5], [18, 32.5], [30, 32.5], [35, 32.5]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.3" ${D}/>`).join('')}`,
    feather: `<path d="M10 45C16 31 24 19 36 8"/><ellipse cx="33" cy="13" rx="8" ry="5.5" transform="rotate(-45 33 13)" ${F}/><ellipse cx="33" cy="13" rx="4" ry="2.8" transform="rotate(-45 33 13)"/><circle cx="33" cy="13" r="1.4" ${D}/>${[0.2, 0.32, 0.44, 0.56, 0.68].map(t => { const x = 10 + 26 * t, y = 45 - 37 * t; return `<path d="M${n1(x)} ${n1(y)}l${n1(-6 + t * 2)} ${n1(-3 + t)}M${n1(x)} ${n1(y)}l${n1(5 - t * 2)} ${n1(4 - t)}" ${T}/>`; }).join('')}`,
    diamond: `<path d="M9 17l7-9h16l7 9-15 23z" ${F}/><path d="M9 17h30M16 8l4 9 4-9 4 9 4-9M20 17l4 23 4-23" ${T}/>`,
    bars: `<path d="M5 42h38"/><rect x="8" y="36" width="6" height="6" ${F}/><rect x="16" y="32" width="6" height="10" ${F}/><rect x="24" y="27" width="6" height="15" ${F}/><rect x="32" y="8" width="6" height="34" ${F}/>`,
    lighthouse: `<path d="M19 42l2.5-24h5L29 42z" ${F}/><path d="M18 18h12M20.6 26h6.8M20 34h8"/><rect x="20" y="11" width="8" height="7"/><path d="M19 11l5-5 5 5M10 42h28"/><path d="M28 13l15-5v11zM20 13L5 8v11z" fill="currentColor" fill-opacity=".12" stroke-width="1"/>`,
    ingot: `<path d="M5 25c5 1 8-5 10-5h18c2 0 5 6 10 5-2 9-10 14-19 14S7 34 5 25z" ${F}/><path d="M17 21c0-7 14-7 14 0"/><path d="M12 30q12 5 24 0" ${T}/>`,
    sprout: `<path d="M24 41V22"/><path d="M24 28c-9 1-14-4-14-12 9-1 14 4 14 12z" ${F}/><path d="M24 23c0-8 5-13 13-13 0 8-5 13-13 13z" ${F}/><path d="M9 41h30M14 45h20" ${T}/>`,
    abacus: `<rect x="5" y="7" width="38" height="34" rx="2" ${F}/><path d="M5 17h38"/>${[11, 18, 24, 30, 37].map((x, i) => `<path d="M${x} 7v34" ${T}/><ellipse cx="${x}" cy="${i % 2 ? 11 : 13}" rx="2.8" ry="1.8" ${D}/>${Array.from({ length: 2 + (i % 3) }, (_, k) => `<ellipse cx="${x}" cy="${37 - k * 4 - (i === 2 ? 6 : 0)}" rx="2.8" ry="1.8" ${D}/>`).join('')}`).join('')}`,
    road: `<path d="M5 45L20 9M43 45L28 9"/><path d="M24 43v-5M24 33v-4M24 25v-3M24 18v-2" stroke-width="2.2"/><path d="M8 9h32" ${T}/><circle cx="24" cy="5" r="2.4" ${D}/>`,
    helicopter: `<path d="M12 22h14c6 0 10 4 10 8s-4 6-10 6H18c-4 0-6-3-6-7z" ${F}/><path d="M28 25c3 0 5 2 5 4h-5z" ${T}/><path d="M12 28H3M3 24v8M6 12h34M23 12v10M16 40h18M19 36v4M30 36v4"/><g ${T}><rect x="4" y="38" width="7" height="4" transform="rotate(-20 7 40)"/><rect x="38" y="40" width="7" height="4" transform="rotate(16 41 42)"/><rect x="40" y="27" width="6" height="4" transform="rotate(-30 43 29)"/></g>`,
    cycle: `<path d="M39 20a16 16 0 0 0-27-7" stroke-width="2.2"/><path d="M9 28a16 16 0 0 0 27 7" stroke-width="2.2"/><path d="M11 6v7h7M37 42v-7h-7" stroke-width="2.2"/><path d="M28 20a6 6 0 1 0 0 8 4.6 4.6 0 1 1 0-8z" ${F}/>`,
    owl: `<path d="M14 15c0-4 4-8 10-8s10 4 10 8v12c0 9-5 15-10 15s-10-6-10-15z" ${F}/><path d="M14 15l-3-7 7 3M34 15l3-7-7 3"/><circle cx="19.5" cy="19" r="4.4"/><circle cx="28.5" cy="19" r="4.4"/><circle cx="19.5" cy="19" r="1.6" ${D}/><circle cx="28.5" cy="19" r="1.6" ${D}/><path d="M24 22l-1.6 3h3.2z" ${D}/><path d="M18 42v3M30 42v3"/><path d="M35 36c4 0 8-3 9-7" ${T}/><ellipse cx="41" cy="32" rx="2.4" ry="1.2" transform="rotate(-40 41 32)" ${D}/><ellipse cx="38" cy="35.5" rx="2.4" ry="1.2" transform="rotate(-20 38 35.5)" ${D}/>`,
    up: `<path d="M5 38l11-11 8 6 17-19" stroke-width="2.2"/><path d="M32 14h9v9" stroke-width="2.2"/><path d="M5 44h38" ${T}/>`,
    chest: `<path d="M7 23h34v18H7z" ${F}/><path d="M7 23c0-8 5-11 17-11s17 3 17 11M7 29h34"/><rect x="21" y="26" width="6" height="7" rx="1"/><path d="M14 13v28M34 13v28" ${T}/><circle cx="12" cy="8" r="2" ${D}/><circle cx="36" cy="6" r="1.6" ${D}/><circle cx="24" cy="5" r="1.3" ${D}/>`,
    banknote: `<rect x="4" y="12" width="40" height="24" rx="2" ${F}/><rect x="8" y="16" width="32" height="16" rx="1" ${T}/><circle cx="16" cy="24" r="5"/><path d="M26 21h10M26 25h10M26 29h6" ${T}/>`,
    coin: `<circle cx="24" cy="24" r="17" ${F}/><circle cx="24" cy="24" r="13" ${T}/><rect x="20" y="20" width="8" height="8"/><path d="M24 12v4M24 32v4M12 24h4M32 24h4" stroke-width="2.4"/>`,
    daruma: `<path d="M24 6c10 0 16 8 16 19s-7 17-16 17S8 36 8 25 14 6 24 6z" ${F}/><path d="M16 16c2-3 14-3 16 0 1 4 1 9-2 11-3 2-9 2-12 0-3-2-3-7-2-11z"/><circle cx="20" cy="19" r="2.2" ${D}/><circle cx="28" cy="19" r="2.2"/><path d="M19 24q5 3 10 0M20 35h8M18 14l4 1M30 14l-4 1" ${T}/>`,
    bundle: `${[14, 18, 22, 26, 30, 34].map((x, i) => `<path d="M${x} ${5 + (i % 2) * 2}v24"/>`).join('')}<path d="M11 13h26M11 23h26" stroke-width="2.4"/><path d="M8 37c5-2.5 11-2.5 16 0 5-2.5 11-2.5 16 0v7c-5-2.5-11-2.5-16 0-5-2.5-11-2.5-16 0z" ${F}/><path d="M24 37v7"/>`,
    anchor: `<circle cx="24" cy="8" r="3.6"/><path d="M24 11.6V43M15 18h18"/><path d="M8 30c1 8 8 13 16 13s15-5 16-13"/><path d="M4 34l4-5 4 4M44 34l-4-5-4 4"/>`,
    umbrella: `<path d="M5 24C6 13 14 7 24 7s18 6 19 17c-3-3-7-3-9.5 0-2.5-3-7-3-9.5 0-2.5-3-7-3-9.5 0C12 21 8 21 5 24z" ${F}/><path d="M24 7V4M24 24v15a4 4 0 0 1-8 0"/><path d="M7 31v3M41 31v3M11 37v3M37 37v3" ${T}/>`,
    ladder: `<path d="M15 4l-4 40M33 4l4 40"/><path d="M14.4 10h19.2M13.6 18h20.8M12.8 26h22.4M12 34h24M11.2 42h25.6"/>`,
    brick: `<rect x="5" y="10" width="38" height="32" ${F}/><path d="M5 18h38M5 26h38M5 34h38M15 10v8M29 10v8M10 18v8M22 18v8M36 18v8M15 26v8M29 26v8M10 34v8M22 34v8M36 34v8" ${T}/><path d="M33 4l8 6-4 2" stroke-width="2"/>`,
    // philosophers
    crown: `<path d="M8 34L5 14l10 9 9-14 9 14 10-9-3 20z" ${F}/><path d="M8 39h32"/><circle cx="5" cy="13" r="2" ${D}/><circle cx="24" cy="8" r="2" ${D}/><circle cx="43" cy="13" r="2" ${D}/><circle cx="16" cy="31" r="1.4" ${D}/><circle cx="24" cy="30" r="1.8" ${D}/><circle cx="32" cy="31" r="1.4" ${D}/>`,
    slate: `<rect x="6" y="8" width="36" height="28" rx="3"/><rect x="10" y="12" width="28" height="20" rx="1" ${F}/><path d="M33 44l9-8" stroke-width="3"/>`,
    key: `<circle cx="14" cy="24" r="8" ${F}/><circle cx="14" cy="24" r="3"/><path d="M22 24h21M37 24v6M42 24v5"/>`,
    balls: `<circle cx="17" cy="29" r="8" ${F}/><circle cx="35" cy="27" r="7.4"/><circle cx="35" cy="27" r="2.6" ${D}/><path d="M2 25h5M3 29h4M2 33h5" ${T}/><path d="M26 16l4-3m0 0l-1 4" ${T}/><path d="M4 44l9-8" stroke-width="2.4"/>`,
    dove: `<path d="M5 31c8 0 12-4 16-10 3-5 8-7 12-6l4-3-1 5c2 3 1 7-2 10l9 2-10 3c-6 6-16 8-28-1z" ${F}/><path d="M18 23c2-8 8-13 16-15-2 6-6 11-12 14"/><circle cx="35.5" cy="14.5" r="1.1" ${D}/><path d="M40 15c3 1 5 4 6 7" ${T}/><ellipse cx="44" cy="17" rx="2.2" ry="1.1" transform="rotate(30 44 17)" ${D}/><ellipse cx="45" cy="22" rx="2.2" ry="1.1" transform="rotate(70 45 22)" ${D}/>`,
    panopticon: `<ellipse cx="24" cy="38" rx="19" ry="5.5"/><ellipse cx="24" cy="20" rx="19" ry="5.5" ${T}/><path d="M5 20v18M43 20v18M11 25v17M17 25.6v17.4M31 25.6v17.4M37 25v17" ${T}/><path d="M20 38V12h8v26" ${F}/><path d="M18 12h12M20 12l4-5 4 5"/><circle cx="24" cy="16" r="1.4" ${D}/>`,
    torch: `<path d="M18 22h12l-3 21h-6z" ${F}/><path d="M17 22h14"/><path d="M24 3c5 5 8 8 6 13-1 3-4 5-6 5s-5-2-6-5c-1-4 2-6 4-6 0 2 1 3 2 3 0-4-2-6 0-10z" fill="currentColor" fill-opacity=".35"/>`,
    quill: `<path d="M41 4C27 7 17 19 13 35l4-2c4-12 12-22 24-29z" ${F}/><path d="M13 35l-4 8M41 4C34 17 26 26 17 33"/><path d="M28 40h12v5H28z M30 40v-3h8v3" ${T}/>`,
    island: `<path d="M9 37q15-12 30 0" ${F}/><path d="M22 33q2-9 0-17"/><path d="M22 16q-7-2-11 3M22 16q-5-5-10-4M22 16q6-4 11-2M22 16q6 0 9 5"/><circle cx="38" cy="10" r="4"/><path d="M3 42h10M17 42h14M35 42h10M8 46h10M26 46h12" ${T}/>`,
    razor: `<path d="M5 22h27l6 6H10a5 5 0 0 1-5-5z" ${F}/><path d="M32 22l9-9a2.2 2.2 0 0 1 3.4 2.6L38 28"/><circle cx="34" cy="24.5" r="1.2" ${D}/><path d="M6 36h8M18 36h8M30 36h8" stroke-dasharray="1 0" ${T}/><circle cx="42" cy="38" r="3" stroke-dasharray="2 2"/>`,
    bell: `<path d="M14 34c0-14 2-24 10-24s10 10 10 24l4 4H10z" ${F}/><path d="M20 10V6h8v4"/><circle cx="24" cy="41.5" r="2.5"/><path d="M26 17l-2 6 2 4-1 6" ${T}/>`,
    cabin: `<path d="M8 24L24 10l16 14v17H8z" ${F}/><path d="M5 26L24 9l19 17"/><path d="M8 30h32M8 35h32" ${T}/><rect x="20" y="30" width="8" height="11"/><path d="M32 14V7h4v10"/><path d="M34 5c-1-2 1-3 0-4" ${T}/><path d="M2 45h44" ${T}/>`,
    waves: `<path d="M4 16q5-6 10 0t10 0 10 0 10 0"/><path d="M4 25q5-6 10 0t10 0 10 0 10 0" stroke-width="2.2"/><path d="M4 34q5-6 10 0t10 0 10 0 10 0"/><path d="M8 42q4-3 8 0t8 0 8 0 8 0" ${T}/>`,
    tree: `<path d="M24 30c-9 0-16-4-16-11 0-5 4-8 8-8 1-4 5-6 8-6s7 2 8 6c4 0 8 3 8 8 0 7-7 11-16 11z" ${F}/><path d="M24 30v13M24 36l-5-4M24 34l5-4M16 44h16"/>`,
    mic: `<rect x="17" y="4" width="14" height="22" rx="7" ${F}/><path d="M17 11h14M17 16h14M17 21h14" ${T}/><path d="M11 18v2a13 13 0 0 0 26 0v-2M24 33v8M16 44h16"/>`,
    veil: `<path d="M6 6h36"/><path d="M9 6c0 14-1 26-4 37h11c2-11 4-24 4-37z" ${F}/><path d="M39 6c0 14 1 26 4 37H32c-2-11-4-24-4-37z" ${F}/><path d="M13 9c0 12-1 22-3 32M35 9c0 12 1 22 3 32" ${T}/><circle cx="24" cy="24" r="3"/><path d="M19 36c1-5 9-5 10 0" ${T}/>`,
    hourglass: `<path d="M11 5h26M11 43h26"/><path d="M13 5c0 10 10 13 10 19S13 33 13 43h22c0-10-10-13-10-19s10-9 10-19" ${F}/><path d="M17 40c2-4 12-4 14 0zM24 26v10" ${T}/><path d="M18 11h12" ${T}/>`,
    kite: `<path d="M24 3l12 14-12 16-12-16z" ${F}/><path d="M24 3v30M12 17h24" ${T}/><path d="M24 33c-4 4 2 6-2 10"/><circle cx="21" cy="45" r="1.6"/><path d="M40 3l-3 5h3l-3 5" ${T}/>`,
    eye: `<path d="M4 24c5-8 12-12 20-12s15 4 20 12c-5 8-12 12-20 12S9 32 4 24z" ${F}/><circle cx="24" cy="24" r="7"/><circle cx="24" cy="24" r="2.6" ${D}/><path d="${rays(24, 24, 15, 20, 8, Math.PI / 8)}" ${T}/>`,
    door: `<rect x="10" y="4" width="28" height="40" rx="1"/><path d="M24 4v40"/><path d="M24 6l11 4v28l-11 4z" ${F}/><circle cx="21" cy="25" r="1.2" ${D}/><path d="M6 44h36" ${T}/><path d="M16 16v1M14 22v1M18 30v1" stroke-width="2"/>`,
    stars: `<path d="M8 36L16 23l10 4 7-15 8 7M26 27l10 9" ${T}/>${[[8, 36, 2], [16, 23, 1.8], [26, 27, 2.2], [41, 19, 1.8], [36, 36, 1.8]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" ${D}/>`).join('')}<path d="${star(33, 12, 6, 2.4, 4)}" ${F}/>`,
    heart: `<path d="M24 41C10 31 6 24 6 17a9 9 0 0 1 18-3 9 9 0 0 1 18 3c0 7-4 14-18 24z" ${F}/><path d="M24 34c-6-4-10-8-10-13" ${T}/>`,
    sun: `<circle cx="24" cy="24" r="8.5" ${F}/><path d="${rays(24, 24, 12, 19, 12)}"/><path d="${rays(24, 24, 12, 15, 12, Math.PI / 12)}" ${T}/>`,
    gate: `<path d="M13 10h11a14 14 0 0 1 0 28H13z" ${F}/><path d="M4 17h9M4 31h9M38 24h7"/><circle cx="4" cy="17" r="1.6" ${D}/><circle cx="4" cy="31" r="1.6" ${D}/><circle cx="45" cy="24" r="1.6" ${D}/>`,
    leaf: `<path d="M7 41C7 21 21 8 42 6c-2 20-14 35-35 35z" ${F}/><path d="M7 41L33 15M17 31h-6M17 31v-6M25 23h-6M25 23v-7M31 17h-5M31 17v-5" ${T}/>`,
    flask: `<path d="M20 5h8M21 5v13c-8 3-13 9-13 15a16 12 0 0 0 32 0c0-6-5-12-13-15V5" ${F}/><path d="M10 31h28" ${T}/><circle cx="20" cy="37" r="2"/><circle cx="28" cy="35" r="1.4"/><circle cx="25" cy="26" r="1.2"/>`,
    chain: `<rect x="3" y="18" width="17" height="12" rx="6" ${F}/><path d="M16 24h16" stroke-width="3.4"/><rect x="28" y="18" width="17" height="12" rx="6" ${F}/>`,
    flame: `<path d="M24 45c-8 0-13-6-13-13 0-8 7-12 8-20 4 3 6 7 6 11 2-2 3-5 3-8 5 4 9 10 9 17 0 7-5 13-13 13z" ${F}/><path d="M24 45c-4 0-6-3-6-6 0-4 4-6 5-10 3 3 7 6 7 10 0 3-2 6-6 6z"/>`,
    column: `<path d="M9 8h30"/><path d="M12 8c-3 0-4 4-1 5h26c3-1 2-5-1-5"/><circle cx="11" cy="11" r="2.6"/><circle cx="37" cy="11" r="2.6"/><path d="M15 14h18v26H15z" ${F}/><path d="M19.5 14v26M24 14v26M28.5 14v26" ${T}/><path d="M12 40h24M9 44h30"/>`,
    dervish: `<path d="M22 3h4l1 7h-6z" ${F}/><circle cx="24" cy="13" r="3"/><path d="M24 18l10-7M24 19l-10 5"/><path d="M24 17c-3 4-4 10-15 26h30C28 27 27 21 24 17z" ${F}/><path d="M13 38q11-4 22 0M16 31q8-3 16 0" ${T}/>`,
    staff: `<path d="M24 3v42" stroke-width="2.6"/><path d="M31 8c-4-3-9 0-6 3 3 3 6 4 3 7s-7 3-6 6 6 4 4 7-5 4-4 7"/><circle cx="31.5" cy="7.5" r="2" ${D}/>`,
    lantern: `<path d="M20 8h8l2 4H18zM24 3v5"/><path d="M17 14h14l-2 22H19z" ${F}/><path d="M24 31c-2 0-3-2-3-3.5 0-2 2-3 3-6 1 3 3 4 3 6 0 1.5-1 3.5-3 3.5z" ${D}/><path d="M18 38h12v4H18z"/><path d="M8 26h3M37 26h3M10 16l2 2M38 16l-2 2" ${T}/>`,
    lamp: `<path d="M9 31c0-5 7-8 15-8s15 3 15 8-7 7-15 7S9 36 9 31z" ${F}/><path d="M37 29l7-4-3 6M9 29c-5 0-5 6 0 6M20 23c0-4 8-4 8 0M17 41h14"/><path d="M44 21c-2 0-3-2-3-3.5 0-2 2-3 3-6 1 3 3 4 3 6 0 1.5-1 3.5-3 3.5z" ${D}/><path d="M38 10l1 3M44 6v3M48 10l-1 3" ${T}/>`,
    oud: `<g transform="rotate(-30 24 24)"><path d="M24 18c9 0 14 7 14 15s-6 12-14 12-14-4-14-12 5-15 14-15z" ${F}/><path d="M24 18V3M24 3l-4-1" stroke-width="2.2"/><circle cx="24" cy="31" r="3.4"/><path d="M22 6v34M26 6v34" ${T}/><path d="M19 40h10"/></g>`,
    astrolabe: `<circle cx="24" cy="27" r="16" ${F}/><circle cx="24" cy="27" r="12" ${T}/><circle cx="24" cy="7" r="3"/><path d="M12 27h24M24 15v24"/><circle cx="24" cy="24" r="7" ${T}/><path d="M13 38L35 16" stroke-width="2.4"/>`,
    star8: `<rect x="11" y="11" width="26" height="26" ${F}/><rect x="11" y="11" width="26" height="26" transform="rotate(45 24 24)"/><circle cx="24" cy="24" r="6"/><circle cx="24" cy="24" r="2" ${D}/>`,
    cave: `<path d="M3 44c2-18 10-32 21-32s19 14 21 32" ${F}/><path d="M3 44h42"/><path d="M33 41c-2 0-3-2-3-3 0-2 2-3 3-5 1 2 3 3 3 5 0 1-1 3-3 3z" ${D}/><path d="M12 36c0-3 1-4 2-4s2 1 2 4M18 36c0-3 1-4 2-4s2 1 2 4" ${T}/><circle cx="14" cy="30.5" r="1.3" ${D}/><circle cx="20" cy="30.5" r="1.3" ${D}/><path d="M24 4v4M16 6l2 3M32 6l-2 3" ${T}/>`,
    fox: `<path d="M7 7l9 11h16l9-11-2 17c-2 8-8 14-15 17-7-3-13-9-15-17z" ${F}/><path d="M10 10l5 7M38 10l-5 7" ${T}/><path d="M16 25l5 1.5M32 25l-5 1.5"/><circle cx="24" cy="36" r="1.8" ${D}/><path d="M12 27l6 6M36 27l-6 6" ${T}/>`,
    bamboo: `<path d="M18 45V3M30 45V7" stroke-width="3"/><path d="M15 14h6M15 25h6M15 36h6M27 17h6M27 28h6M27 39h6"/><path d="M30 19c4-1 9-4 11-9-6 0-10 4-11 9zM18 30c-4-1-9-4-11-9 6 0 10 4 11 9zM30 30c5 0 9 2 12 6-6 1-10-2-12-6z" ${F}/>`,
    square: `<path d="M9 6v33h33v-6H15V6z" ${F}/><path d="M9 12h3M9 18h3M9 24h3M9 30h3M21 39v-3M27 39v-3M33 39v-3"  ${T}/><path d="M22 26L42 6" stroke-dasharray="2 2"/>`,
    seal: `<circle cx="24" cy="9" r="4.6"/><path d="M19 13h10v4H19z"/><rect x="12" y="17" width="24" height="11" ${F}/><rect x="14" y="32" width="20" height="13" ${T}/><path d="M18 35h5M18 38h5M18 41h5M27 35v7M25 38h5" ${T}/>`,
    ox: `<path d="M16 16c-6 0-10-4-11-9 4 2 7 3 11 3M32 16c6 0 10-4 11-9-4 2-7 3-11 3"/><path d="M15 14h18c0 8-1 16-3 22-1 4-4 6-6 6s-5-2-6-6c-2-6-3-14-3-22z" ${F}/><path d="M15 18l-6 2 6 2M33 18l6 2-6 2"/><circle cx="19.5" cy="22" r="1.3" ${D}/><circle cx="28.5" cy="22" r="1.3" ${D}/><circle cx="21" cy="37" r="1.2" ${D}/><circle cx="27" cy="37" r="1.2" ${D}/>`,
    shield: `<path d="M24 4l17 5v13c0 10-7 17-17 22C14 39 7 32 7 22V9z" ${F}/><path d="M24 9l12 3.5V22c0 7-5 12-12 16-7-4-12-9-12-16v-9.5z" ${T}/>`,
    lotus: `<path d="M24 39c-5-6-5-17 0-27 5 10 5 21 0 27z" ${F}/><path d="M24 39c-8-2-13-10-12-20 7 4 11 11 12 20zM24 39c8-2 13-10 12-20-7 4-11 11-12 20z"/><path d="M23 40c-9 1-15-4-18-11 7-1 13 3 18 11zM25 40c9 1 15-4 18-11-7-1-13 3-18 11z" ${F}/><path d="M8 44h32" ${T}/>`,
    butterfly: `<path d="M24 22C20 12 10 6 6 10s0 14 10 14c-8 2-10 10-6 13s10-2 14-11z" ${F}/><path d="M24 22c4-10 14-16 18-12s0 14-10 14c8 2 10 10 6 13s-10-2-14-11z" ${F}/><path d="M24 14v24" stroke-width="2.4"/><path d="M24 14l-4-7M24 14l4-7" ${T}/>`,
    enso: `<path d="M35 9a16 16 0 1 0 6 10" stroke-width="4.2"/><path d="M41 19a16 16 0 0 0-1-4" stroke-width="2"/>`,
    pens: `<path d="M9 43L35 11M39 43L13 11" stroke-width="2"/><path d="M35 11l5-6-1 8zM13 11L8 5l1 8z" ${D}/><path d="M9 43l-2 2M39 43l2 2" stroke-width="3"/>`,
    swords2: `<path d="M6 42Q22 28 42 6" stroke-width="2.2"/><path d="M8 7Q22 18 36 38" stroke-width="2"/><ellipse cx="13" cy="36" rx="3.6" ry="1.8" transform="rotate(-42 13 36)" ${F}/><ellipse cx="13" cy="12" rx="3" ry="1.6" transform="rotate(38 13 12)" ${F}/><path d="M6 42l5-4M8 7l4 3" stroke-width="3.6"/>`,
    banner: `<path d="M13 3v42"/><path d="M13 6h22v30H13z" ${F}/><path d="M13 6h22" stroke-width="2.4"/><path d="M19 12h10M24 12v6M19 18h10M19 24h10M22 24v8M26 24v8M19 32h10" ${T}/>`,
    mountain: `<path d="M3 41l14-23 7 9 7-13 14 27z" ${F}/><path d="M13 24.5l4-6.5 4 6-2-1-2 2-2-2zM27 20l4-6 4 7-2-1-2 2-2-2z" ${T}/><path d="M2 45h44" ${T}/>`,
    path: `<path d="M14 45c2-10 16-10 16-20s-10-10-8-21"/><path d="M26 45c2-8 14-10 14-20S32 12 32 4"/><path d="M20 38h6M25 28h5M27 18h5M25 10h5" ${T}/>${[[6, 10], [9, 20], [5, 30], [44, 34], [41, 12]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.2" ${F}/>`).join('')}`,
    garden: `<path d="M20 26c0-5 4-8 9-8s8 4 7 8-4 6-8 6-8-2-8-6z" ${F}/><ellipse cx="28" cy="25.5" rx="12" ry="8.5" ${T}/><ellipse cx="28" cy="25.5" rx="17" ry="12.5" ${T}/><path d="M2 41h44M2 45h44M2 7h16M2 11h12" ${T}/><circle cx="9" cy="28" r="3" ${F}/>`,
    falcon: `<path d="M6 31c8-2 14-6 20-12 4-4 8-6 12-6l5 2-5 2c0 6-4 12-12 16-6 3-14 2-20-2z" ${F}/><path d="M20 23c2-9 8-15 17-19-1 7-5 13-11 17"/><path d="M6 31l-4 5 8-2"/><circle cx="38" cy="15" r="1.1" ${D}/><path d="M43 15l-2 3" ${T}/>`,
    river: `<path d="M8 4c10 6-6 14 6 22s0 14 8 18"/><path d="M19 4c10 6-6 14 6 22s0 14 8 18" stroke-width="2.4"/><path d="M30 4c10 6-6 14 6 22s0 14 8 18"/><circle cx="40" cy="9" r="3.4" ${F}/>`,
    mirror: `<ellipse cx="24" cy="18" rx="12" ry="14" ${F}/><ellipse cx="24" cy="18" rx="9" ry="11" ${T}/><path d="M24 32v12M19 45h10M18 12l4-4" />`,
    flute: `<path d="M5 37L39 6M8 41L42 10"/><path d="M5 37l3 4M39 6l3 4"/>${[0.3, 0.42, 0.54, 0.66, 0.78].map(t => `<circle cx="${n1(6.5 + 34 * t)}" cy="${n1(39 - 31 * t)}" r="1.4" ${D}/>`).join('')}<path d="M10 12q3-4 6 0M14 6q2-3 4 0" ${T}/>`,
    // marshals
    helmG: `<path d="M8 10c6-6 26-6 32 0l-3 4c-6-4-20-4-26 0z" fill="currentColor" fill-opacity=".45"/><path d="M10 25c0-9 6-14 14-14s14 5 14 14v16l-6 4V31h-4v13h-8V31h-4v14l-6-4z" ${F}/><path d="M24 11v20" ${T}/>`,
    shieldR: `<circle cx="24" cy="24" r="18" ${F}/><circle cx="24" cy="24" r="12.5" ${T}/><circle cx="24" cy="24" r="4" ${D}/><path d="${rays(24, 24, 14.5, 16.5, 12)}" stroke-width="2.2"/>`,
    bow: `<path d="M16 4c14 6 14 34 0 40"/><path d="M16 4L9 24l7 20" ${T}/><path d="M9 24h35M40 20l4 4-4 4M9 21l-3 3 3 3M12 21l-3 3 3 3"/>`,
    cannon: `<path d="M8 23l28-8 3 9-28 8z" ${F}/><path d="M36 15l3 9" stroke-width="2.6"/><circle cx="18" cy="34" r="7"/><path d="${rays(18, 34, 1.8, 7, 6)}" ${T}/><path d="M6 30l14 6M3 42h42" ${T}/><circle cx="35" cy="40" r="2.6" ${F}/><circle cx="40.4" cy="40" r="2.6" ${F}/><circle cx="37.7" cy="35.6" r="2.6" ${F}/>`,
    elephant: `<path d="M6 26c0-8 7-13 16-13 6 0 10 2 13 6 4 0 7 3 7 8 0 4 0 9 2 13l-4 1c-2-3-2-7-3-10-1 1-2 2-3 2v10h-5V33h-9v10h-5V33c-6 0-9-3-9-7z" ${F}/><path d="M30 16c-4 0-6 4-5 10 2 2 6 2 8 0"/><circle cx="37" cy="22" r="1.1" ${D}/><path d="M40 29c-2 3-1 5 2 6"/><path d="M14 14h12v-5H14z" ${T}/>`,
    chevrons: `<path d="M5 11l10 13-10 13M18 11l10 13-10 13M31 11l10 13-10 13" stroke-width="3.2"/>`,
    fortress: `<path d="M4 43V22h4v-4h4v4h4v-4h4v4h8v-4h4v4h4v-4h4v4h4v21z" ${F}/><path d="M7 22V10h3V7h2v3h2V7h2v3h3v12M29 22V10h3V7h2v3h2V7h2v3h3v12" ${T}/><path d="M19 43v-8a5 5 0 0 1 10 0v8"/>`,
    spear: `<path d="M8 43L37 9"/><path d="M36 6l8-4-3 8-4 3z" ${F}/><path d="M33 13l-5 1M34 15l-3 4" ${T}/><circle cx="12" cy="36" r="6" ${T}/>`,
    gateArch: `<path d="M6 43V10h4V6h4v4h4V6h4v4h4V6h4v4h4V6h4v4h4v33z" ${F}/><path d="M16 43V27a8 8 0 0 1 16 0v16"/>${[10, 16, 24, 32, 38].map(x => `<circle cx="${x}" cy="16" r="1.6" ${T}/>`).join('')}<path d="M8 22h5M35 22h5M8 30h5M35 30h5" ${T}/>`,
    chariot: `<circle cx="18" cy="34" r="9"/><path d="${rays(18, 34, 2, 9, 6)}" ${T}/><path d="M13 21h17l-3 12H15z" ${F}/><path d="M29 30h15"/><circle cx="23" cy="10" r="3"/><path d="M23 13v8M27 21L35 5"/>`,
    scimitar: `<path d="M11 39c8-2 21-11 29-31 2 9-6 27-25 34z" ${F}/><path d="M8 36l7 7M5 42l3 3 3-3"/>`,
    sword: `<path d="M24 3l3 4v25h-6V7z" ${F}/><path d="M14 32h20M24 32v8"/><circle cx="24" cy="42.5" r="2.4"/>`,
    horse: `<path d="M14 45c0-10 2-16 6-22-4-2-6-6-4-10l4 2c4-6 10-8 16-6l2-3 2 5c2 3 4 8 4 12l-4 2-3-3-7 3c-2 4-2 10 2 20z" ${F}/><path d="M22 10c-3 3-5 6-6 10M19 13c-2 2-4 5-4 8" ${T}/><circle cx="33" cy="13" r="1.2" ${D}/>`,
    flag: `<path d="M11 3v42"/><path d="M11 6c8-3 14 3 23 0v17c-9 3-15-3-23 0z" ${F}/><path d="M38 14v31M38 16c3-1 5 1 8 0v8c-3 1-5-1-8 0" ${T}/>`,
    pincer: `<circle cx="27" cy="24" r="5" ${F}/><circle cx="27" cy="24" r="1.8" ${D}/><path d="M4 9c14-5 28 1 33 10M4 39c14 5 28-1 33-10" stroke-width="2.2"/><path d="M32 18l5 1 1-5M32 30l5-1 1 5" stroke-width="2.2"/><path d="M4 24h14" stroke-dasharray="2 2"/>`,
    cauldron: `<path d="M8 18h32c0 12-6 18-16 18S8 30 8 18z" ${F}/><path d="M12 18v-6h5v6M31 18v-6h5v6M14 33l-3 10M34 33l3 10M24 36v8"/><path d="M22 20l3 5-2 4 2 4" ${T}/>`,
    fan: `<path d="M24 34L8 14c4-6 12-9 16-9s12 3 16 9z" ${F}/><path d="M24 34L12 10M24 34L18 7M24 34V5M24 34L30 7M24 34L36 10" ${T}/><path d="M24 34v10" stroke-width="2.6"/><path d="M24 44l-3 3M24 44l3 3" ${T}/>`,
    longship: `<path d="M5 30c6 8 32 8 38 0" ${F}/><path d="M43 30c2-6 0-11-4-12l-1 3M5 30c-2-5 0-10 4-11"/><path d="M24 33V7"/><path d="M14 10h20v14H14z" ${F}/><path d="M19 10v14M24 10v14M29 10v14" ${T}/>${[12, 18, 24, 30, 36].map(x => `<circle cx="${x}" cy="32" r="2" ${D}/>`).join('')}<path d="M3 44q3-2 6 0t6 0 6 0 6 0 6 0 6 0 6 0" ${T}/>`,
    junk: `<path d="M4 32h40l-5 8H10z" ${F}/><path d="M18 32V6M32 32V10"/><path d="M18 8c-7 2-10 8-10 22h10z" ${F}/><path d="M32 12c6 2 9 7 9 18h-9z" ${F}/><path d="M9 14h9M8 20h10M8 26h10M33 17h7M33 23h8" ${T}/><path d="M3 45q3-2 6 0t6 0 6 0 6 0 6 0 6 0 6 0" ${T}/>`,
    tricorne: `<path d="M4 29c6-2 8-10 20-10s14 8 20 10c-6 4-14 6-20 6S10 33 4 29z" ${F}/><path d="M14 21c2-6 6-8 10-8s8 2 10 8"/><circle cx="24" cy="25" r="2.4" ${D}/>`,
    rail: `<rect x="20" y="3" width="8" height="42" rx="2" ${F}/><path d="M3 31c8 0 12-2 14-6 2-4 12-4 14 0s6 6 14 6" stroke-width="3.2"/><path d="M7 35v-6M41 35v-6M13 34v-5M35 34v-5" ${T}/>`,
    tank: `<path d="M6 30h36l-3 5H9z" ${F}/><rect x="5" y="34" width="38" height="9" rx="4.5"/>${[11, 18, 24, 30, 37].map(x => `<circle cx="${x}" cy="38.5" r="2" ${T}/>`).join('')}<path d="M14 30v-6c0-3 3-5 6-5h8c3 0 5 2 5 5v6M33 24h12"/><path d="${star(23, 25, 2.6, 1, 5)}" ${D}/>`,
    stars5: `<circle cx="24" cy="24" r="19" ${T}/>${[0, 1, 2, 3, 4].map(i => { const a = -Math.PI / 2 + i * Math.PI * 2 / 5; return `<path d="${star(24 + 11 * Math.cos(a), 24 + 11 * Math.sin(a), 5, 2, 5)}" ${F}/>`; }).join('')}`,
    parachute: `<path d="M5 20C5 10 14 4 24 4s19 6 19 16c-3-2-6-2-9.5 0-3-2-6.5-2-9.5 0-3-2-6.5-2-9.5 0-3-2-6.5-2-9.5 0z" ${F}/><path d="M5 20l17 16M14.5 20l8 16M24 20v16M33.5 20l-8 16M43 20L26 36" ${T}/><circle cx="24" cy="38" r="2.2"/><path d="M24 40v5M21 42h6"/>`,
    kikusui: `${Array.from({ length: 9 }, (_, i) => { const a = Math.PI + i * Math.PI / 8; return `<ellipse cx="${n1(24 + 12 * Math.cos(a))}" cy="${n1(27 + 12 * Math.sin(a))}" rx="5" ry="2.2" transform="rotate(${n1(a * 180 / Math.PI)} ${n1(24 + 12 * Math.cos(a))} ${n1(27 + 12 * Math.sin(a))})" ${F}/>`; }).join('')}<path d="M18 27a6 6 0 0 1 12 0z" ${D}/><path d="M4 31q5-4 10 0t10 0 10 0 10 0M4 38q5-4 10 0t10 0 10 0 10 0M8 45q4-3 8 0t8 0 8 0 8 0"/>`,
    musket: `<path d="M4 34L44 14" stroke-width="2.4"/><path d="M4 34l-1 7 10-4 4-6z" ${F}/><path d="M17 30c1 4 3 5 6 4" ${T}/><circle cx="44" cy="9" r="2.4" ${T}/><circle cx="39" cy="6" r="1.8" ${T}/><circle cx="46" cy="4" r="1.4" ${T}/>`,
    kabuto: `<path d="M24 16l-11-12M24 16l11-12" stroke-width="2.2"/><circle cx="24" cy="16" r="2.6" ${D}/><path d="M10 29c0-9 6-14 14-14s14 5 14 14z" ${F}/><path d="M6 31c6 6 30 6 36 0l2 6c-8 6-32 6-40 0z"/><path d="M38 25c4 4 6 10 5 18M41 23c4 5 6 12 5 20" ${T}/>`,
    gourd: `<path d="M24 7c3 0 4 3 3 6 5 2 8 6 8 12 0 9-5 14-11 14S13 34 13 25c0-6 3-10 8-12-1-3 0-6 3-6z" ${F}/><path d="M20 15h8M24 7V3"/><path d="M24 39v6M18 45h12"/>`,
    jcastle: `<path d="M8 45l3-8h26l3 8z" ${F}/><rect x="12" y="29" width="24" height="8"/><path d="M5 29q10-1 19-6 9 5 19 6"/><rect x="16" y="19" width="16" height="5"/><path d="M10 19q8-1 14-5 6 4 14 5"/><rect x="19" y="10" width="10" height="5"/><path d="M14 10q6-1 10-5 4 4 10 5"/><path d="M22 32v5M26 32v5" ${T}/>`,
    ironclad: `<path d="M3 33h42l-5 8H8z" ${F}/><path d="M12 33v-6h20v6M18 27v-6h8v6M27 27v-9h4v9M32 30h10M12 30H5M21 21V8"/><path d="M29 15c0-3 3-3 2-6" ${T}/><path d="M21 9l6 2-6 2" ${T}/>`,
    harp: `<path d="M12 44L15 8" stroke-width="3"/><path d="M15 8c8-3 16 1 22 10"/><path d="M37 18c-5 8-7 17-5 26" stroke-width="2.2"/><path d="M10 45h24"/>${[0, 1, 2, 3, 4, 5].map(i => { const y = 12 + i * 5.6; return `<path d="M${n1(14.6 - i * 0.4)} ${n1(y)}L${n1(20 + i * 2.6)} ${n1(9 + i * 1.6 + (i > 3 ? 1 : 0))}" ${T}/>`; }).join('')}`,
    pike: `<path d="M24 6v39M8 44L36 8"/><path d="M24 1l3 7h-6zM38 5l2 6-5-3z" ${D}/><path d="M20 12h8M31 13l5 4" ${T}/>`,
    bicycle: `<circle cx="11" cy="33" r="8.5"/><circle cx="37" cy="33" r="8.5"/><path d="M11 33l8-14h13l5 14M19 19l7 14H11M26 33l6-14M17 16h6M32 19l-1-5h5"/><circle cx="26" cy="33" r="1.6" ${D}/>`,
    spider: `<path d="M3 3l24 24M3 3l30 8M3 3l8 30M3 3l26 18M3 3l18 26" ${T}/><path d="M12 6a8 8 0 0 1-6 6M22 8a16 16 0 0 1-14 14M32 10a26 26 0 0 1-22 22" ${T}/><path d="M33 4v21"/><ellipse cx="33" cy="30" rx="4" ry="5" ${F}/><path d="M29 28l-6-3M29 31l-7 1M29 34l-5 4M37 28l6-3M37 31l7 1M37 34l5 4"/>`,
    lion: `<path d="${star(24, 24, 20, 15, 14)}" ${F}/><path d="M16 20c2-5 14-5 16 0 2 6 0 13-8 16-8-3-10-10-8-16z"/><circle cx="20" cy="22" r="1.3" ${D}/><circle cx="28" cy="22" r="1.3" ${D}/><path d="M22 28h4l-2 2z" ${D}/><path d="M24 30v2M21 33q3 2 6 0" ${T}/>`,
    boot: `<path d="M16 4h12v28c0 2 2 4 6 5l8 2c2 1 2 6 0 6H14c-1-3-2-7-2-11V8z" ${F}/><path d="M15 10h14M14 45v-3" ${T}/>`,
    telescope: `<path d="M5 35l31-17 3 6-31 17z" ${F}/><path d="M16 29l3 6M27 23l3 6"/><ellipse cx="38" cy="20.5" rx="2.2" ry="3.6" transform="rotate(-30 38 20.5)"/><path d="M5 35l-2 1.4 1.6 3 2-1" stroke-width="2.4"/><path d="M38 6l2 4M44 10l-4 2M42 4l-1 3" ${T}/>`,
    helmR: `<path d="M12 25c0-9 5-15 12-15s12 6 12 15z" ${F}/><path d="M7 25h30l5 4"/><path d="M12 25l-4 12 4 1M15 27l-3 12 4 1M18 28l-2 12 4 1" ${T}/><path d="M31 25v13M35 25v12M31 38h4" ${T}/><path d="M24 10V6"/>`,
    compass: `<circle cx="24" cy="24" r="14" ${T}/><path d="${star(24, 24, 20, 4.4, 4)}" ${F}/><path d="${star(24, 24, 11, 3, 4, -Math.PI / 4)}"/><circle cx="24" cy="24" r="1.8" ${D}/>`,
    catapult: `<path d="M8 43l12-23 12 23M4 43h40"/><path d="M6 23l31-13" stroke-width="2.4"/><rect x="2" y="23" width="8" height="8" ${F}/><circle cx="40" cy="8" r="3.4" ${F}/><circle cx="20" cy="20" r="1.8" ${D}/>`,
    // emblems for houses
    tulip: `<path d="M24 30c-7 0-10-6-10-13 0-4 1-7 2-9 2 3 5 4 8 2 3 2 6 1 8-2 1 2 2 5 2 9 0 7-3 13-10 13z" ${F}/><path d="M24 30c-2-6-2-14 0-20 2 6 2 14 0 20M24 30v15"/><path d="M24 41c-6-2-9-6-10-11 5 1 8 5 10 11zM24 39c5-1 8-4 9-9-5 1-8 4-9 9z" ${F}/>`,
    eagle2: `<path d="M24 18c-5-7-13-9-20-7 2 5 5 9 9 11-3 0-5 2-6 4 4 1 8 0 11-2 0 5 2 9 6 11 4-2 6-6 6-11 3 2 7 3 11 2-1-2-3-4-6-4 4-2 7-6 9-11-7-2-15 0-20 7z" ${F}/><path d="M21 17c-2-3-5-4-7-3l3 2M27 17c2-3 5-4 7-3l-3 2"/><path d="M14 9l2-3 2 3M30 9l2-3 2 3" ${T}/><path d="M20 35l4 9 4-9M20 31l-4 6M28 31l4 6"/>`,
    eagle: `<path d="M24 18c-5-7-13-9-20-7 2 5 5 9 9 11-3 0-5 2-6 4 4 1 8 0 11-2 0 5 2 9 6 11 4-2 6-6 6-11 3 2 7 3 11 2-1-2-3-4-6-4 4-2 7-6 9-11-7-2-15 0-20 7z" ${F}/><circle cx="24" cy="13" r="3.6"/><path d="M27 13l3 1-3 1.4"/><path d="M20 35l4 9 4-9M20 31l-4 6M28 31l4 6"/>`,
    sundisk: `<circle cx="24" cy="20" r="13" ${F}/><path d="M13 14h22M11 20h26M13 26h22M18 9v22M24 7v26M30 9v22" ${T}/><path d="M7 26a17 17 0 0 1 34 0"/>${[200, 230, 270, 310, 340].map(d => { const a = d * Math.PI / 180; return `<circle cx="${n1(24 + 19 * Math.cos(a))}" cy="${n1(26 + 19 * Math.sin(a))}" r="1.8" ${D}/>`; }).join('')}<path d="M24 33v10M17 45h14"/>`,
    bullW: `<path d="M7 31c0-4 3-6 8-6h15c4 0 6 2 6 6v4h-3v8h-3v-8H14v8h-3v-8c-3 0-4-2-4-4z" ${F}/><path d="M14 25C13 15 21 6 34 5c-2 6-6 10-10 12 4 0 6 2 6 5"/><path d="M19 12l6 3M17 17l8 2" ${T}/><path d="M36 28c1-5 3-8 6-8l1 9-3 6" ${F}/><path d="M40 20v-4h4v4M41 30v5M43 29v5" ${T}/>`,
    ziggurat: `<path d="M4 43h40l-4-8H8zM10 35h28l-3-8H13zM15 27h18l-2-7H17zM19 20h10v-5H19z" ${F}/><path d="M24 43V15" stroke-dasharray="1.6 1.6"/>`,
    roundcity: `<circle cx="24" cy="24" r="18" ${F}/><circle cx="24" cy="24" r="12"/><circle cx="24" cy="24" r="4" ${D}/><path d="M24 6v12M24 30v12M6 24h12M30 24h12" ${T}/>${[[24, 6], [24, 42], [6, 24], [42, 24]].map(([x, y]) => `<rect x="${x - 2.4}" y="${y - 2.4}" width="4.8" height="4.8" ${D}/>`).join('')}`,
    cuneiform: `<rect x="9" y="5" width="30" height="38" rx="5" ${F}/>${[11, 17, 23, 29, 35].map((y, r) => Array.from({ length: 3 + (r % 2) }, (_, i) => { const x = 14 + i * 6 + (r % 2 ? -1 : 1); return `<path d="M${x} ${y}l3.4 1.5-3.4 1.5z${i % 2 ? `M${x + 1.6} ${y + 3}v2.5` : ''}" ${D}/>`; }).join('')).join('')}`,
    mound: `<path d="M3 43l8-14h26l8 14z" ${F}/><path d="M14 29l4-8h12l4 8"/><path d="M20 21v-6h8v6M19 15l5-4 5 4"/><path d="${rays(40, 9, 4, 7, 8)}" ${T}/><circle cx="40" cy="9" r="2.4"/>`,
    wall: `<path d="M2 44c8-10 14-14 22-8s12 0 22-16" ${T}/><path d="M2 39c8-10 14-14 22-8s12 0 22-16"/><path d="M2 35c8-10 14-14 22-8s12 0 22-16" stroke-width="2.8" stroke-dasharray="2.2 2.2"/><path d="M18 30v-10h10v10" ${F}/><path d="M16 20h14M18 20l5-4 5 4"/><circle cx="38" cy="9" r="3.6" ${F}/>`,
    peach: `<path d="M24 14c-8-4-18 2-16 12s10 16 16 16 14-6 16-16-8-16-16-12z" ${F}/><path d="M24 14c-3 8-2 18 0 28" ${T}/><path d="M24 14c0-4 3-8 8-9-1 5-4 8-8 9zM24 14c-2-3-6-4-9-3 2 3 5 4 9 3z"/>`,
    drum: `<ellipse cx="24" cy="13" rx="18" ry="5.5" ${F}/><path d="M6 13v6c0 6 4 10 5 19M42 13v6c0 6-4 10-5 19"/><path d="M11 38a13 4 0 0 0 26 0"/><path d="${star(24, 13, 5, 1.6, 8)}" ${D} transform="matrix(1 0 0 .32 0 8.8)"/><path d="M8 20h32" ${T}/>`,
    bone: `<path d="M11 5c6-2 14-2 18 2 6 6 12 16 12 28 0 4-4 7-8 7H15c-4 0-7-3-7-7V9c0-2 1-3 3-4z" ${F}/><path d="M18 13l2 4-3 3 3 4M29 19l-2 4 3 3" ${T}/><path d="M13 30h4M14 34h3M23 30v5M29 32h4M30 36v3" stroke-width="1.6"/>`,
    yurt: `<path d="M6 41V28c0-8 8-14 18-14s18 6 18 14v13z" ${F}/><path d="M24 14v-4M6 28h36"/><path d="M10 28l6 13M16 28l6 13M32 28l-6 13M38 28l-6 13" ${T}/><path d="M20 41v-8h8v8"/><path d="M24 8c-1-2 1-3 0-5" ${T}/>`,
    windmill: `<path d="M18 45l3-24h6l3 24z" ${F}/><path d="M19 21l5-5 5 5"/><path d="M24 16L8 3M24 16L40 3M24 16L8 29M24 16L40 29" stroke-width="1.6"/><path d="M9 4l6-1 4 5-6 2zM39 4l-6-1-4 5 6 2zM9 28l6 1 4-5-6-2zM39 28l-6 1-4-5 6-2z" ${F}/><path d="M22 45v-6h4v6" ${T}/>`,
    pine: `<path d="M24 3l10 12h-5l8 10h-6l9 11H8l9-11h-6l8-10h-5z" ${F}/><path d="M24 36v9"/>`,
    fleur: `<path d="M24 3c-5 6-6 12-3 20h6c3-8 2-14-3-20z" ${F}/><path d="M21 24c-4-6-10-8-14-4-3 4 1 8 4 6M27 24c4-6 10-8 14-4 3 4-1 8-4 6"/><path d="M14 26h20" stroke-width="2.6"/><path d="M21 28c-2 6-6 8-8 12M27 28c2 6 6 8 8 12M24 28v15"/>`,
    bear: `<path d="M4 32c0-8 6-13 14-13h12c3-3 6-5 9-4 2 0 4 2 5 4l-1 3 2 2-3 2c-1 4-3 6-5 7v10h-4v-8H18v8h-4v-9c-3-1-6-3-8-1z" ${F}/><circle cx="38" cy="19" r="1.2" ${D}/><path d="M35 15l1-3 2 3" ${T}/><path d="M2 45h44" ${T}/>`,
    star: `<path d="${star(24, 25, 20, 8, 5)}" ${F}/><circle cx="24" cy="25" r="3" ${D}/>`,
    mokko: `<path d="${Array.from({ length: 5 }, (_, i) => { const a0 = -Math.PI / 2 + (i - 0.5) * Math.PI * 2 / 5, a1 = a0 + Math.PI * 2 / 5; return `${i ? 'L' : 'M'}${n1(24 + 13 * Math.cos(a0))} ${n1(24 + 13 * Math.sin(a0))}A9.5 9.5 0 0 1 ${n1(24 + 13 * Math.cos(a1))} ${n1(24 + 13 * Math.sin(a1))}`; }).join('')}z" ${F}/><path d="${Array.from({ length: 5 }, (_, i) => { const a0 = -Math.PI / 2 + (i - 0.5) * Math.PI * 2 / 5, a1 = a0 + Math.PI * 2 / 5; return `${i ? 'L' : 'M'}${n1(24 + 7 * Math.cos(a0))} ${n1(24 + 7 * Math.sin(a0))}A5 5 0 0 1 ${n1(24 + 7 * Math.cos(a1))} ${n1(24 + 7 * Math.sin(a1))}`; }).join('')}z" ${T}/><path d="${star(24, 24, 4.4, 1.8, 5)}" ${D}/>`,
    aoi: `<circle cx="24" cy="24" r="20"/>${[0, 120, 240].map(a => `<g transform="rotate(${a} 24 24)"><path d="M24 23c-3-3-9-4-10-9-1-4 3-7 6-5 2 1 3 3 4 5 1-2 2-4 4-5 3-2 7 1 6 5-1 5-7 6-10 9z" ${F}/><path d="M24 23v-12" ${T}/></g>`).join('')}<circle cx="24" cy="24" r="2" ${D}/>`,
    mori: `<rect x="7" y="7" width="34" height="6" rx="1" ${D}/><circle cx="24" cy="23" r="6" ${D}/><circle cx="15" cy="36" r="6" ${D}/><circle cx="33" cy="36" r="6" ${D}/>`,
    marujuji: `<circle cx="24" cy="24" r="18" stroke-width="3.4"/><path d="M24 6v36M6 24h36" stroke-width="3.4"/>`,
    crescent: `<path d="M5 18c2 14 14 23 27 19 6-2 10-6 12-12-4 6-10 8-16 7C17 31 9 26 5 18z" ${F}/><circle cx="34" cy="12" r="1.6" ${D}/><circle cx="40" cy="18" r="1" ${D}/>`,
    hishi: [[24, 14], [14, 24], [34, 24], [24, 34]].map(([x, y]) => `<path d="M${x} ${y - 7}l9.5 7-9.5 7-9.5-7z" ${D}/>`).join(''),
    clover: `<g transform="translate(24 22) scale(1.75) translate(-24 -24)">${leaf3(F)}</g><circle cx="24" cy="22" r="2.2" ${D}/><path d="M24 30v15"/>`,
    stag: `<path d="M20 22h8l-1 14-3 5-3-5z" ${F}/><path d="M20 22c-4-4-7-10-5-17M17 14l-6-3M16 9l-5-2M28 22c4-4 7-10 5-17M31 14l6-3M32 9l5-2"/><path d="M20 23l-5-1 4 4M28 23l5-1-4 4" ${T}/><circle cx="22" cy="28" r="1" ${D}/><circle cx="26" cy="28" r="1" ${D}/>`,
    cross: `<circle cx="24" cy="18" r="8"/><path d="M24 4v40M13 18h22" stroke-width="3.4"/><path d="M19 44h10"/>`,
    cup: `<path d="M14 18h20c0 9-4 14-10 14s-10-5-10-14z" ${F}/><path d="M13 18c0-5 5-8 11-8s11 3 11 8"/><circle cx="24" cy="7.5" r="2"/><path d="M24 32v6M17 43c2-3 12-3 14 0z"/>`,
    aestel: `<path d="M24 4c8 8 12 16 12 24a12 12 0 0 1-24 0c0-8 4-16 12-24z" ${F}/><path d="M24 12c5 5 7 10 7 16a7 7 0 0 1-14 0c0-6 2-11 7-16z" ${T}/><circle cx="24" cy="25" r="2" ${D}/><path d="M21 32h6M20 40l4 6 4-6"/>`,
    saltire: `<rect x="6" y="6" width="36" height="36" rx="4" ${F}/><path d="M11 11l26 26M37 11L11 37" stroke-width="4.4"/>`,
    stripes: `<path d="M9 4v41"/><rect x="9" y="6" width="32" height="24"/>${[0, 2, 4, 6].map(i => `<rect x="${9 + i * 4}" y="6" width="4" height="24" ${D}/>`).join('')}`,
    thistle: `<path d="M16 22c0-6 4-10 8-10s8 4 8 10c0 5-4 8-8 8s-8-3-8-8z" ${F}/><path d="M18 18l12 8M18 26l12-8" ${T}/><path d="M17 13l-3-7M21 11l-1-7M24 11V3M27 11l1-7M31 13l3-7M24 30v15"/><path d="M24 39c-6-1-10-4-12-8l3 1v-3l3 2 1-3 2 3M24 37c6-1 10-4 12-8l-3 1v-3l-3 2-1-3-2 3" ${T}/>`,
    dragon: `<path d="M18 22L13 6l10 8 4-8 3 13z" ${F}/><path d="M4 41c8-6 12 2 18-6s10-14 16-12 5 6 3 8" stroke-width="2.6"/><path d="M38 16l7-2-3 4 3 2h-7" ${T}/><circle cx="39" cy="17" r="1" ${D}/><path d="M4 41l-1 4 4-2"/>`,
    helmSH: `<path d="M10 26c0-11 6-18 14-18s14 7 14 18v10l-4 6H14l-4-6z" ${F}/><path d="M24 8v15M14 22c3-3 7-3 9 0M25 22c2-3 6-3 9 0M24 22v8M18 32c3 2 9 2 12 0"/><path d="M16 36v6M32 36v6M20 38v5M28 38v5" ${T}/>`,
    bezants: [[12, 10], [20, 10], [28, 10], [36, 10], [16, 18], [24, 18], [32, 18], [20, 26], [28, 26], [24, 34]].map(([x, y]) => `<circle cx="${x}" cy="${y + 2}" r="3.4" ${F}/>`).join('') + `<path d="M5 4h38v18c0 12-8 19-19 24C13 41 5 34 5 22z" ${T}/>`,
    boar: `<path d="M5 31c0-8 6-12 14-12h8c6 0 10 3 12 6l5 2-2 3h-4c0 4-2 6-4 7v6h-3v-5H15v5h-3v-6c-4-1-7-3-7-6z" ${F}/><path d="M13 19l2-3 2 3 2-3 2 3 2-3 2 3 2-3 2 3" ${T}/><path d="M40 30c1 2 0 4-2 4" ${T}/><circle cx="35" cy="24" r="1.1" ${D}/>`,
    sealIVC: `<rect x="6" y="6" width="36" height="36" rx="3" ${F}/><path d="M12 33c0-5 4-7 9-7h8c3 0 4-3 6-5l2 4-3 2v5c0 2-1 3-2 3M15 33v6M20 33v6M28 33v6M32 33v6"/><path d="M35 21l6-6" ${T}/><path d="M11 12v5M15 11l3 6M21 12h4M22 15h2M29 11v6M33 11l3 6" stroke-width="1.6"/>`,
    stupa: `<path d="M10 34c0-10 6-16 14-16s14 6 14 16z" ${F}/><path d="M6 34h36v4H6zM3 38h42v6H3z"/><path d="M20 18v-4h8v4M24 14V3M20 12h8M21 9h6M22 6h4"/>`,
    dome: `<path d="M24 6c2 4 10 8 10 16H14c0-8 8-12 10-16z" ${F}/><path d="M24 6V2M12 22h24v4H12zM8 26h32v17H8z"/><path d="M14 43v-6a3 3 0 0 1 6 0v6M28 43v-6a3 3 0 0 1 6 0v6M5 43V24M43 43V24" ${T}/>`,
    camel: `<path d="M5 24c3-12 16-14 22-4l2 2c2-5 5-8 8-8l5-2 1 4-4 2c0 6-1 11-5 14v11h-3V33l-4 1H15v9h-3V33c-4-1-7-4-7-9z" ${F}/><circle cx="40" cy="16" r="1" ${D}/><path d="M5 24l-2 6" ${T}/><path d="M2 45h44" ${T}/>`,
  };
  let made = false;
  return {
    has: k => k in G,
    keys: () => Object.keys(G),
    sprite() {
      if (made || typeof document === 'undefined') return; made = true;
      const sv = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      sv.setAttribute('width', '0'); sv.setAttribute('height', '0'); sv.setAttribute('aria-hidden', 'true'); sv.style.position = 'absolute';
      sv.innerHTML = `<defs><filter id="a81gw" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="1.1" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
        ${Object.entries(SEATART).map(([k, s]) => `<linearGradient id="a81bg-${k}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${s.bg[0]}"/><stop offset="1" stop-color="${s.bg[1]}"/></linearGradient><radialGradient id="a81rg-${k}" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${s.c}" stop-opacity=".26"/><stop offset="1" stop-color="${s.c}" stop-opacity="0"/></radialGradient>`).join('')}</defs>
        ${Object.entries(G).map(([k, v]) => `<symbol id="gl-${k}" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${v}</symbol>`).join('')}`;
      document.body.prepend(sv);
    },
  };
})();
const SEATART = {
  treas: { c: '#f3c15c', h: [34, 48], bg: ['#1c1405', '#060504'] },
  ch: { c: '#a993ff', h: [238, 276], bg: ['#120d26', '#050409'] },
  marsh: { c: '#ff6b5e', h: [0, 18], bg: ['#200907', '#060303'] },
};
// which emblem belongs to whom (by name, shared across maps)
const EMBLEM = {
  'Adam Smith': 'hand', 'David Ricardo': 'wine', 'Thomas Malthus': 'people', 'John Maynard Keynes': 'spade', 'Karl Marx': 'gear', 'Ibn Khaldun': 'cycle',
  'Amartya Sen': 'bowl', 'Friedrich Hayek': 'road', 'Milton Friedman': 'helicopter', 'Joseph Schumpeter': 'bolt', 'Arthur Cecil Pigou': 'smoke', 'Walter Bagehot': 'anchor',
  'Alfred Marshall': 'sd', 'William Beveridge': 'umbrella', 'Paul Samuelson': 'book', 'Ben Bernanke': 'bank', 'Paul Krugman': 'globe', 'Thorstein Veblen': 'feather',
  'Simon Kuznets': 'curve', 'John Kenneth Galbraith': 'diamond', 'Joseph Stiglitz': 'bars', 'John Nash': 'matrix', 'Daniel Kahneman': 'dice', 'Richard Cantillon': 'coins',
  'Francis Ysidro Edgeworth': 'box', 'William Petty': 'map', 'T. K. Whitaker': 'bridge', 'Mehmed Cavid Bey': 'book', 'Xenophon': 'owl', 'Kemal Derviş': 'up',
  'Daron Acemoğlu': 'bank', 'Dani Rodrik': 'triangle', 'Hammurabi': 'book', 'Abu Yusuf': 'scroll', 'Abu Ubayd': 'chest', 'Guan Zhong': 'abacus',
  'Sang Hongyang': 'ingot', 'Wang Anshi': 'sprout', 'Ma Yinchu': 'people', 'Ronald Coase': 'lighthouse', 'Shibusawa Eiichi': 'banknote', 'Takahashi Korekiyo': 'daruma',
  'Ninomiya Sontoku': 'bundle', 'Kaname Akamatsu': 'geese', 'Hirofumi Uzawa': 'curve', 'Matsukata Masayoshi': 'coin', 'Mahbub ul Haq': 'ladder', 'Atif Mian': 'house',
  'Akhtar Hameed Khan': 'brick',
  'Thomas Hobbes': 'crown', 'Thomas More': 'island', 'John Locke': 'slate', 'Jeremy Bentham': 'panopticon', 'Francis Bacon': 'key', 'William of Ockham': 'razor',
  'David Hume': 'balls', 'Bertrand Russell': 'dove', 'John Stuart Mill': 'torch', 'Mary Wollstonecraft': 'quill', 'Thomas Jefferson': 'quill', 'Benjamin Franklin': 'kite',
  'Henry David Thoreau': 'cabin', 'William James': 'waves', 'W. E. B. Du Bois': 'veil', 'Ralph Waldo Emerson': 'tree', 'Martin Luther King Jr.': 'mic', 'John Rawls': 'scales',
  'Hannah Arendt': 'hourglass', 'Thomas Paine': 'scroll', 'Edmund Burke': 'column', 'George Berkeley': 'eye', 'George Boole': 'gate', 'C. S. Lewis': 'door',
  'Iris Murdoch': 'sun', 'John Scotus Eriugena': 'stars', 'Ludwig Wittgenstein': 'ladder', 'Francis Hutcheson': 'heart', 'John Toland': 'leaf', 'Robert Boyle': 'flask',
  'Aristotle': 'column', 'Anaxagoras': 'sun', 'Rumi': 'dervish', 'Thales of Miletus': 'waves', 'Diogenes of Sinope': 'lantern', 'Epictetus': 'chain', 'Galen': 'staff',
  'Heraclitus': 'flame', 'Anaximander': 'map', 'Yunus Emre': 'heart', 'Al-Ghazali': 'lamp', 'Plato': 'cave', 'Al-Farabi': 'oud', 'Niccolò Machiavelli': 'fox',
  'Al-Kindi': 'astrolabe', 'The Brethren of Purity': 'star8', 'Ibn al-Haytham': 'eye', 'Jean-Jacques Rousseau': 'chain', 'Confucius': 'bamboo', 'Shang Yang': 'seal',
  'Laozi': 'ox', 'Xunzi': 'square', 'The Buddha': 'lotus', 'Han Feizi': 'scales', 'Mencius': 'waves', 'Mozi': 'shield', 'Zhuangzi': 'butterfly', 'Sun Yat-sen': 'sun',
  'Prince Shōtoku': 'scroll', 'Dōgen': 'enso', 'Sun Tzu': 'banner', 'Fukuzawa Yukichi': 'pens', 'Miyamoto Musashi': 'swords2', 'Kūkai': 'mountain', 'Nishida Kitarō': 'path',
  'D. T. Suzuki': 'garden', 'Muhammad Iqbal': 'falcon', 'Al-Hujwiri': 'veil', 'Kautilya': 'scroll', 'Guru Nanak': 'river', 'Vasubandhu': 'mirror', 'Bulleh Shah': 'flute',
  'Al-Biruni': 'globe',
  'Alexander the Great': 'helmG', 'Hannibal': 'elephant', 'Belisarius': 'shieldR', 'Alp Arslan': 'bow', 'Mehmed II': 'cannon', 'Hayreddin Barbarossa': 'anchor',
  'Osman Pasha': 'fortress', 'Mithridates VI': 'chevrons', 'Gilgamesh': 'fortress', 'Sargon of Akkad': 'spear', 'Tiglath-Pileser III': 'chariot',
  'Nebuchadnezzar II': 'gateArch', 'Khalid ibn al-Walid': 'sword', 'Saladin': 'scimitar', 'Hulagu Khan': 'horse', 'Bai Qi': 'pincer', 'Xiang Yu': 'cauldron',
  'Han Xin': 'flag', 'Zhuge Liang': 'fan', 'Genghis Khan': 'horse', 'Qi Jiguang': 'spear', 'Ching Shih': 'junk', 'George Washington': 'tricorne', 'Francis Marion': 'fox',
  'Ulysses S. Grant': 'cannon', 'William T. Sherman': 'rail', 'Theodore Roosevelt': 'horse', 'George S. Patton': 'tank', 'Dwight D. Eisenhower': 'stars5',
  'Anthony McAuliffe': 'parachute', 'Minamoto no Yoshitsune': 'horse', 'Kusunoki Masashige': 'kikusui', 'Murakami Takeyoshi': 'ship', 'Oda Nobunaga': 'musket',
  'Takeda Shingen': 'kabuto', 'Toyotomi Hideyoshi': 'gourd', 'Katō Kiyomasa': 'jcastle', 'Tōgō Heihachirō': 'ironclad', 'Brian Boru': 'harp', 'Strongbow': 'bow',
  'Grace O’Malley': 'ship', 'Hugh O’Neill': 'sword', 'Red Hugh O’Donnell': 'pincer', 'Owen Roe O’Neill': 'pike', 'Patrick Sarsfield': 'fortress', 'Fiach McHugh O’Byrne': 'spear',
  'Boudica': 'chariot', 'Edward I': 'fortress', 'Robert the Bruce': 'spider', 'Owain Glyndŵr': 'lion', 'Francis Drake': 'compass', 'Oliver Cromwell': 'helmR',
  'Horatio Nelson': 'telescope', 'Duke of Wellington': 'boot', 'Porus': 'elephant', 'Muhammad bin Qasim': 'catapult', 'Mahmud of Ghazni': 'chest', 'Babur': 'pincer',
  'Sher Shah Suri': 'fortress', 'Khushal Khan Khattak': 'sword', 'Ahmad Shah Durrani': 'horse', 'Ranjit Singh': 'diamond',
  // houses
  'Ottomans': 'tulip', 'Byzantines': 'eagle2', 'Seljuks of Rûm': 'star8', 'Trebizond': 'eagle', 'Artuqids': 'bridge', 'Aydınids': 'ship', 'Hittites': 'sundisk', 'Urartu': 'lion',
  'Babylonians': 'lion', 'Assyrians': 'bullW', 'Sumerians of Ur': 'ziggurat', 'Abbasids': 'roundcity', 'Adiabene': 'mound', 'Characene': 'ship', 'Uruk': 'cuneiform', 'Babans': 'mountain',
  'Qin': 'wall', 'Southern Song': 'compass', 'Shu Han': 'peach', 'Tibetan Empire': 'mountain', 'Nanyue': 'drum', 'Later Jin': 'bow', 'Shang': 'bone', 'Yuan': 'yurt',
  'New Netherland': 'windmill', 'Virginia Colony': 'leaf', 'Massachusetts Bay': 'pine', 'New Spain': 'bell', 'French Louisiana': 'fleur', 'Alta California': 'bear', 'Republic of Texas': 'star', 'Cahokia': 'mound',
  'Oda': 'mokko', 'Tokugawa': 'aoi', 'Uesugi': 'dragon', 'Mōri': 'mori', 'Shimazu': 'marujuji', 'Date': 'crescent', 'Takeda': 'hishi', 'Chōsokabe': 'clover',
  'O’Neills': 'hand', 'O’Briens': 'lion', 'MacCarthys': 'stag', 'MacMurroughs': 'crown', 'O’Connors': 'tree', 'Norse Dublin': 'longship', 'O’Donnells': 'cross', 'Butlers of Ormond': 'cup',
  'Wessex': 'aestel', 'Mercia': 'saltire', 'Northumbria': 'stripes', 'Alba': 'thistle', 'Gwynedd': 'dragon', 'East Anglia': 'helmSH', 'Dumnonia': 'bezants', 'Dál Riata': 'boar',
  'Harappans': 'sealIVC', 'Gandhara': 'stupa', 'Kushans': 'coin', 'Mughals': 'feather', 'Talpurs': 'scimitar', 'Khanate of Kalat': 'camel', 'Nawabs of Bahawalpur': 'dome', 'Hunza': 'mountain',
};
const emblemOf = name => GL.has(EMBLEM[name]) ? EMBLEM[name] : 'star8';
const artHash = s => { let h = 2166136261; for (const ch of s) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const artRng = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// the first date in a bio: "1723–1790", "334 BC", "500s", "AD 60"
function bioDate(bio) {
  const ad = /AD (\d{1,4})/.exec(bio); if (ad) return 'AD ' + ad[1];
  const m = /(\d{2,4})(s)?(?:–(\d{2,4}))?(\s?BC)?(?![\d,-]|-part| times)/.exec(bio.replace(/(\d),(\d)/g, '$1$2'));
  return m ? m[1] + (m[2] || '') + (m[3] ? '–' + m[3] : '') + (m[4] ? ' BC' : '') : '';
}
// card art for a council member: seat is 'treas' | 'ch' | 'marsh'
function seatArt(seat, x) {
  GL.sprite();
  const S0 = SEATART[seat], h = artHash(x.name), R = artRng(h), hue = S0.h[0] + (h % 1000) / 1000 * (S0.h[1] - S0.h[0]);
  const c = `hsl(${hue.toFixed(0)} 88% ${seat === 'ch' ? 76 : 66}%)`, date = bioDate(x.bio || '');
  let pat = '';
  if (seat === 'treas') {
    pat = Array.from({ length: 8 }, (_, i) => `<path d="M0 ${4 + i * 9}h240" stroke="${c}" stroke-opacity=".06"/>`).join('');
    let y = 50 + R() * 10; const pts = Array.from({ length: 13 }, (_, i) => { y = Math.max(10, Math.min(64, y + (R() - 0.55) * 14)); return `${i * 20},${y.toFixed(1)}`; });
    pat += `<polyline points="${pts.join(' ')}" fill="none" stroke="${c}" stroke-opacity=".22" stroke-width=".8"/>` + pts.filter((_, i) => i % 3 === 1).map(p => { const [px, py] = p.split(','); return `<rect x="${px - 1.5}" y="${py - 5}" width="3" height="10" fill="${c}" fill-opacity=".14"/>`; }).join('');
  } else if (seat === 'ch') {
    const st = Array.from({ length: 9 }, () => [R() * 240, 6 + R() * 60]);
    pat = st.slice(0, -1).map(([a, b], i) => i % 3 === 2 ? '' : `<path d="M${a.toFixed(1)} ${b.toFixed(1)}L${st[i + 1][0].toFixed(1)} ${st[i + 1][1].toFixed(1)}" stroke="${c}" stroke-opacity=".16" stroke-width=".6"/>`).join('') + st.map(([a, b], i) => `<circle cx="${a.toFixed(1)}" cy="${b.toFixed(1)}" r="${i % 4 ? 0.7 : 1.3}" fill="${c}" fill-opacity="${i % 4 ? .45 : .8}"/>`).join('')
      + Array.from({ length: 24 }, () => `<circle cx="${(R() * 240).toFixed(1)}" cy="${(R() * 72).toFixed(1)}" r=".4" fill="#fff" fill-opacity=".35"/>`).join('');
  } else {
    const ox = 40 + R() * 160, oy = 20 + R() * 40;
    pat = [16, 28, 40, 54, 70, 88].map((r, i) => `<ellipse cx="${ox.toFixed(1)}" cy="${oy.toFixed(1)}" rx="${r * 1.5}" ry="${r}" transform="rotate(${(R() * 30 - 15).toFixed(0)} ${ox.toFixed(1)} ${oy.toFixed(1)})" fill="none" stroke="${c}" stroke-opacity="${(0.13 - i * 0.015).toFixed(3)}" stroke-width=".7"/>`).join('')
      + `<path d="M14 14h8M18 10v8M218 56h8M222 52v8" stroke="${c}" stroke-opacity=".3" stroke-width=".7"/>`;
  }
  return `<svg viewBox="0 0 240 72" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><rect width="240" height="72" fill="url(#a81bg-${seat})"/>${pat}
    <ellipse cx="120" cy="36" rx="70" ry="44" fill="url(#a81rg-${seat})"/>
    <circle cx="120" cy="36" r="28" fill="#000" fill-opacity=".35" stroke="${c}" stroke-opacity=".32" stroke-dasharray="1.5 3"/><circle cx="120" cy="36" r="32.5" fill="none" stroke="${c}" stroke-opacity=".12"/>
    <path d="M120 1.5v4M120 66.5v4M85.5 36h4M150.5 36h4" stroke="${c}" stroke-opacity=".5"/>
    <use href="#gl-${emblemOf(x.name)}" x="98" y="14" width="44" height="44" style="color:${c}" filter="url(#a81gw)"/>
    ${date ? `<text x="231" y="65" text-anchor="end" font-family="Chakra Petch,sans-serif" font-size="9.5" letter-spacing=".6" fill="${c}" fill-opacity=".6">${date}</text>` : ''}</svg>`;
}
// card art for a house: its colour on a banner shaped by the country, with its emblem
function houseArt(f, mid) {
  GL.sprite();
  const R = artRng(artHash(f.name)), col = f.col, dk = f.dk;
  const shape = { irl: 'shield', gbr: 'shield', jpn: 'nobori', chn: 'pennant', usa: 'flag' }[mid] || 'swallow';
  const B = {
    shield: ['M102 9h36v22c0 14-9 22-18 27-9-5-18-13-18-27z', 104, 12, 32],
    nobori: ['M108 6h24v60h-24z', 109, 19, 22],
    pennant: ['M100 8h40l-6 8 6 8-6 8 6 8-6 8 6 8-20 12-20-12 6-8-6-8 6-8-6-8 6-8z', 104, 12, 32],
    flag: ['M96 12h48v32H96z', 104, 12, 32],
    swallow: ['M103 8h34v52l-17-10-17 10z', 104, 13, 32],
  }[shape];
  const rays = Array.from({ length: 7 }, (_, i) => { const x = 20 + i * 33 + R() * 10; return `<path d="M${x.toFixed(1)} 0l-26 72" stroke="${col}" stroke-opacity=".07" stroke-width="10"/>`; }).join('');
  const pole = shape === 'flag' ? '<path d="M96 8v60" stroke="#cfd3da" stroke-opacity=".55" stroke-width="1.4"/>' : shape === 'nobori' ? '<path d="M106 4v66M106 6h28" stroke="#cfd3da" stroke-opacity=".55" stroke-width="1.4"/>' : '<path d="M96 7h48" stroke="#cfd3da" stroke-opacity=".55" stroke-width="1.6"/><circle cx="96" cy="7" r="1.6" fill="#cfd3da" fill-opacity=".6"/><circle cx="144" cy="7" r="1.6" fill="#cfd3da" fill-opacity=".6"/>';
  return `<svg viewBox="0 0 240 72" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="hb-${f.id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${dk}"/><stop offset=".7" stop-color="#07080a"/></linearGradient><radialGradient id="hr-${f.id}" cx=".5" cy=".45" r=".5"><stop offset="0" stop-color="${col}" stop-opacity=".35"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient></defs>
    <rect width="240" height="72" fill="url(#hb-${f.id})"/>${rays}<ellipse cx="120" cy="34" rx="64" ry="40" fill="url(#hr-${f.id})"/>
    <path d="M0 64h86M154 64h86" stroke="${col}" stroke-opacity=".35" stroke-width=".7"/><path d="M0 67h70M170 67h70" stroke="${col}" stroke-opacity=".18" stroke-width=".7"/>
    ${typeof HERALD !== 'undefined' ? HERALD.crest(f, 46, mid, { full: true, ribbon: false }).replace(/ width="\d+" height="\d+"/, ' x="84" y="1" width="72" height="70"') : `${pole}<path d="${B[0]}" fill="${col}" stroke="#fff" stroke-opacity=".3" stroke-width=".8" filter="url(#a81gw)"/><use href="#gl-${emblemOf(f.name)}" x="${B[1]}" y="${B[2]}" width="${B[3]}" height="${B[3]}" style="color:#07090c"/>`}</svg>`;
}
// a small emblem for the House panel
const emblemIcon = (name, c) => { GL.sprite(); return `<svg class="emb" viewBox="0 0 48 48" aria-hidden="true" style="color:${c}"><use href="#gl-${emblemOf(name)}"/></svg>`; };
