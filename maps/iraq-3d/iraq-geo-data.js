// iraq-geo-data.js — Real-world geographic dataset projected onto Vassalia's MAPS.irq 170x170 grid.
// Every governorate index (0..18) matches MAPS.irq.p in js/maps.js verbatim, and every city,
// river bend, lake, marsh, mountain ridge, and desert wadi is derived from real latitude/longitude
// verified to land within its exact MAPS.irq governorate polygon.
(function (global) {
  'use strict';

  // Exact equirectangular projection (cos(32.5°) aspect) calibrated to MAPS.irq (W=170, H=170):
  //   Westmost tip (Anbar/Jordan/Syria, 38.80°E) -> x = 5.0
  //   Eastmost tip (Al-Faw / Shatt al-Arab, 48.70°E) -> x = 164.0
  //   Northmost tip (Duhok/Turkey border, 37.40°N) -> z = 4.0
  //   Southmost tip (Muthanna/Saudi border, 29.00°N) -> z = 164.0
  const PROJ = {
    lon0: 38.8,
    lon1: 48.7,
    lat1: 37.4,
    lat0: 29.0,
    x0: 5.0,
    x1: 164.0,
    z0: 4.0,
    z1: 164.0,
  };

  function latLonToGrid(lat, lon) {
    const x = PROJ.x0 + ((lon - PROJ.lon0) / (PROJ.lon1 - PROJ.lon0)) * (PROJ.x1 - PROJ.x0);
    const z = PROJ.z0 + ((PROJ.lat1 - lat) / (PROJ.lat1 - PROJ.lat0)) * (PROJ.z1 - PROJ.z0);
    return [x, z];
  }

  function gridToLatLon(x, z) {
    const lon = PROJ.lon0 + ((x - PROJ.x0) / (PROJ.x1 - PROJ.x0)) * (PROJ.lon1 - PROJ.lon0);
    const lat = PROJ.lat1 - ((z - PROJ.z0) / (PROJ.z1 - PROJ.z0)) * (PROJ.lat1 - PROJ.lat0);
    return [lat, lon];
  }

  // Matches js/engine.js loadMap() base64-RLE decoder byte for byte.
  function decodeGrid(mapd) {
    const W = mapd.W;
    const H = mapd.H;
    const G = new Int16Array(W * H);
    const bin = typeof atob === 'function' ? atob(mapd.g) : Buffer.from(mapd.g, 'base64').toString('binary');
    let k = 0;
    for (let i = 0; i < bin.length; i += 2) {
      const v = bin.charCodeAt(i);
      const n = bin.charCodeAt(i + 1);
      const val = v === 255 ? -1 : v;
      for (let j = 0; j < n; j++) G[k++] = val;
    }
    return { W, H, G };
  }

  // All 19 Iraqi governorates (indices 0..18 matching MAPS.irq.p) with REAL city positions.
  // `city` is the real historical/capital city name; `pName` matches MAPS.irq.p[i].n.
  const CITIES_RAW = [
    {
      idx: 0, pName: 'Duhok', city: 'Duhok', native: 'دهوك · دهۆک', region: 'KUR',
      lat: 36.866, lon: 42.988, tier: 'regional', style: 'kurdish', landmark: 'kurdish_fort',
      note: 'Mountain valley city nestled between the Zawa and Bekhair ridges of the northern Zagros foothills.',
    },
    {
      idx: 1, pName: 'Nineveh', city: 'Mosul', altCity: 'Nineveh', native: 'الموصل · نينوى', region: 'UP',
      lat: 36.340, lon: 43.130, tier: 'key', style: 'upper_mesopotamia', landmark: 'mosul_nineveh',
      note: 'Astride the Upper Tigris opposite the ancient Assyrian walls and mounds of Nineveh.',
    },
    {
      idx: 2, pName: 'Erbil', city: 'Erbil', native: 'أربيل · هەولێر', region: 'KUR',
      lat: 36.191, lon: 44.009, tier: 'major', style: 'kurdish', landmark: 'erbil_citadel',
      note: 'Ancient Arbela, crowned by its circular earthen citadel overlooking the plains below the Zagros.',
    },
    {
      idx: 3, pName: 'Kirkuk', city: 'Kirkuk', native: 'كركوك', region: 'UP',
      lat: 35.468, lon: 44.392, tier: 'regional', style: 'upper_mesopotamia', landmark: 'kirkuk_citadel',
      note: 'Historic citadel town at the gateway between the Mesopotamian steppe and the Zagros foothills.',
    },
    {
      idx: 4, pName: 'Sulaymaniyah', city: 'Sulaymaniyah', native: 'السليمانية · سلێمانی', region: 'KUR',
      lat: 35.557, lon: 45.435, tier: 'major', style: 'kurdish', landmark: 'kurdish_town',
      note: 'Highland cultural seat framed by the Goizha and Piramagrun ranges of the central Zagros.',
    },
    {
      idx: 5, pName: 'Halabja', city: 'Halabja', native: 'حلبجة · هەڵەبجە', region: 'KUR',
      lat: 35.178, lon: 45.986, tier: 'town', style: 'kurdish', landmark: 'orchard_valley',
      note: 'Pomegranate orchards on the fertile Sharazur plain at the steep foot of the Hawraman range.',
    },
    {
      idx: 6, pName: 'Saladin', city: 'Tikrit', altCity: 'Samarra', native: 'تكريت · صلاح الدين', region: 'UP',
      lat: 34.615, lon: 43.679, tier: 'regional', style: 'river_brick', landmark: 'river_citadel',
      note: 'Clifftop Tigris town north of Abbasid Samarra and its spiral Malwiya minaret.',
    },
    {
      idx: 7, pName: 'Diyala', city: 'Baqubah', native: 'بعقوبة · ديالى', region: 'CEN',
      lat: 33.748, lon: 44.644, tier: 'regional', style: 'oasis_brick', landmark: 'citrus_bazaar',
      note: 'Citrus and date orchards irrigated by the Diyala River descending from the Zagros foothills.',
    },
    {
      idx: 8, pName: 'Anbar', city: 'Ramadi', native: 'الرمادي · الأنبار', region: 'CEN',
      lat: 33.426, lon: 43.308, tier: 'regional', style: 'euphrates_adobe', landmark: 'euphrates_fort',
      note: 'Euphrates river crossing beside Lake Habbaniyah, gateway to the vast Western Desert plateau.',
    },
    {
      idx: 9, pName: 'Baghdad', city: 'Baghdad', native: 'بغداد', region: 'CEN',
      lat: 33.315, lon: 44.366, tier: 'key', style: 'abbasid', landmark: 'baghdad_round_city',
      note: 'City of Peace on the great bend of the Tigris, famed for its golden domes, courts, and House of Wisdom.',
    },
    {
      idx: 10, pName: 'Wasit', city: 'Kut', native: 'الكوت · واسط', region: 'CEN',
      lat: 32.513, lon: 45.818, tier: 'regional', style: 'river_brick', landmark: 'river_khan',
      note: 'Fertile Tigris bend where the Shatt al-Gharraf branches south across the alluvial plain.',
    },
    {
      idx: 11, pName: 'Babil', city: 'Hillah', altCity: 'Babylon', native: 'الحلة · بابل', region: 'CEN',
      lat: 32.520, lon: 44.421, tier: 'major', style: 'babylonian', landmark: 'ishtar_gate',
      note: 'On the Euphrates beside ancient Babylon, the lapis-glazed Ishtar Gate, and lush palm groves.',
    },
    {
      idx: 12, pName: 'Karbala', city: 'Karbala', native: 'كربلاء', region: 'CEN',
      lat: 32.616, lon: 44.025, tier: 'regional', style: 'shrine_city', landmark: 'gold_shrine',
      note: 'Oasis shrine city ringed by date orchards at the desert margin east of Lake Razzaza.',
    },
    {
      idx: 13, pName: 'Najaf', city: 'Najaf', native: 'النجف', region: 'SOU',
      lat: 31.999, lon: 44.315, tier: 'major', style: 'shrine_city', landmark: 'gold_shrine',
      note: 'Ridge-top city of scholarship overlooking the Euphrates plain and the Sea of Najaf depression.',
    },
    {
      idx: 14, pName: 'Qadisiyyah', city: 'Diwaniyah', native: 'الديوانية · القادسية', region: 'SOU',
      lat: 31.988, lon: 44.925, tier: 'town', style: 'river_brick', landmark: 'river_khan',
      note: 'Rich irrigated grain and amber-rice lands laced with Euphrates canals in the lower plain.',
    },
    {
      idx: 15, pName: 'Muthanna', city: 'Samawah', altCity: 'Uruk', native: 'السماوة · المثنى', region: 'SOU',
      lat: 31.332, lon: 45.294, tier: 'regional', style: 'euphrates_adobe', landmark: 'uruk_tell',
      note: 'Euphrates river town near ancient Uruk, backing onto the quiet southern limestone desert.',
    },
    {
      idx: 16, pName: 'Dhi Qar', city: 'Nasiriyah', altCity: 'Ur', native: 'الناصرية · ذي قار', region: 'SOU',
      lat: 31.044, lon: 46.258, tier: 'major', style: 'sumerian', landmark: 'ziggurat_ur',
      note: 'Lower Euphrates river port beside the Great Ziggurat of Ur and the western Hammar Marshes.',
    },
    {
      idx: 17, pName: 'Maysan', city: 'Amarah', native: 'العمارة · ميسان', region: 'SOU',
      lat: 31.836, lon: 47.145, tier: 'regional', style: 'marsh_town', landmark: 'marsh_mudhif',
      note: 'Tigris trade town opening directly onto the shimmering reedbeds of the Hawizeh and Central Marshes.',
    },
    {
      idx: 18, pName: 'Basra', city: 'Basra', native: 'البصرة', region: 'SOU',
      lat: 30.508, lon: 47.780, tier: 'key', style: 'port_city', landmark: 'basra_port',
      note: 'Great river port of the Shatt al-Arab, shaded by vast date groves sailing out to the Persian Gulf.',
    },
  ];

  const CITIES = CITIES_RAW.map(c => {
    const [x, z] = latLonToGrid(c.lat, c.lon);
    return Object.assign({}, c, { x, z });
  });

  // Standalone historic & geographical landmarks at their exact real-world sites (distinct from city centres)
  const SITES_RAW = [
    { id: 'samarra', name: 'Malwiya Minaret (Samarra)', provIdx: 6, lat: 34.206, lon: 43.880, kind: 'malwiya' },
    { id: 'ctesiphon', name: 'Arch of Ctesiphon', provIdx: 10, lat: 33.035, lon: 44.670, kind: 'ctesiphon' },
    { id: 'ur', name: 'Great Ziggurat of Ur', provIdx: 16, lat: 30.963, lon: 46.103, kind: 'ziggurat' },
    { id: 'uruk', name: 'Ancient Uruk (Warka)', provIdx: 15, lat: 31.322, lon: 45.636, kind: 'ancient_tell' },
    { id: 'haditha', name: 'Haditha Waterwheels', provIdx: 8, lat: 34.137, lon: 42.378, kind: 'waterwheel' },
    { id: 'ukhaidir', name: 'Al-Ukhaidir Fortress', provIdx: 12, lat: 32.441, lon: 43.603, kind: 'desert_fort' },
    { id: 'hatra', name: 'Hatra Sun Temple', provIdx: 1, lat: 35.588, lon: 42.718, kind: 'hatra' },
    { id: 'chibayish', name: 'Al-Chibayish Marshes', provIdx: 16, lat: 30.965, lon: 47.020, kind: 'mudhif_cluster' },
    { id: 'hawizeh_mudhif', name: 'Hawizeh Marsh Village', provIdx: 17, lat: 31.540, lon: 47.490, kind: 'mudhif_cluster' },
    { id: 'qurnah', name: 'Al-Qurnah Confluence', provIdx: 18, lat: 31.015, lon: 47.440, kind: 'confluence_palms' },
  ];

  const SITES = SITES_RAW.map(s => {
    const [x, z] = latLonToGrid(s.lat, s.lon);
    return Object.assign({}, s, { x, z });
  });

  // Real-world river courses (latitude, longitude, halfWidth in grid units, riparianWidth)
  // Ordered downstream from headwaters to confluence / Persian Gulf.
  const RIVERS_RAW = [
    {
      id: 'tigris',
      name: 'Tigris',
      native: 'دجلة',
      major: true,
      // [lat, lon, riverHalfWidth, lushHalfWidth]
      pts: [
        [37.62, 41.52, 0.58, 2.2],
        [37.38, 41.96, 0.62, 2.4],
        [37.18, 42.26, 0.68, 2.6],
        [37.06, 42.36, 0.72, 2.8], // Faysh Khabur entry
        [36.82, 42.62, 0.85, 3.2],
        [36.64, 42.83, 1.05, 3.6], // Lake Mosul reach
        [36.34, 43.13, 0.92, 4.2], // Mosul / Nineveh
        [35.98, 43.30, 0.94, 4.5],
        [35.65, 43.28, 0.96, 4.4], // Sharqat / Assur
        [35.22, 43.42, 0.98, 4.5],
        [34.93, 43.51, 1.02, 4.8], // Baiji
        [34.61, 43.68, 1.04, 5.2], // Tikrit
        [34.20, 43.88, 1.08, 5.8], // Samarra
        [33.88, 44.20, 1.12, 6.8], // Balad
        [33.56, 44.34, 1.18, 8.2], // Taji
        [33.32, 44.38, 1.24, 9.6], // Baghdad
        [33.10, 44.58, 1.22, 9.5], // Ctesiphon
        [32.92, 44.82, 1.18, 9.0], // Suwayrah
        [32.76, 45.22, 1.16, 8.6], // Aziziyah
        [32.51, 45.82, 1.18, 8.8], // Kut
        [32.45, 46.38, 1.14, 8.2], // Shaykh Saad
        [32.45, 46.70, 1.12, 8.0], // Ali al-Gharbi
        [32.16, 46.86, 1.14, 8.2], // Kumayt
        [31.84, 47.15, 1.18, 9.0], // Amarah
        [31.52, 47.28, 1.16, 9.5], // Qalat Salih
        [31.26, 47.42, 1.18, 10.0], // Al-Uzayr
        [31.01, 47.44, 1.32, 10.5], // Al-Qurnah confluence
      ],
    },
    {
      id: 'euphrates',
      name: 'Euphrates',
      native: 'الفرات',
      major: true,
      pts: [
        [35.15, 40.38, 0.72, 3.0],
        [34.78, 40.66, 0.78, 3.2],
        [34.48, 40.88, 0.82, 3.4],
        [34.39, 40.98, 0.86, 3.6], // Al-Qaim
        [34.46, 41.48, 0.90, 3.8], // Rawa
        [34.44, 41.94, 0.94, 4.0], // Anah
        [34.14, 42.38, 0.98, 4.4], // Haditha
        [33.88, 42.56, 0.96, 4.5],
        [33.64, 42.82, 0.98, 4.8], // Hit
        [33.43, 43.31, 1.04, 5.6], // Ramadi
        [33.35, 43.78, 1.08, 6.8], // Fallujah
        [33.04, 44.12, 1.10, 8.2], // Latifiya / Iskandariya
        [32.79, 44.28, 1.12, 9.2], // Musayyib
        [32.53, 44.41, 1.14, 9.8], // Babylon / Hillah
        [32.22, 44.38, 1.12, 9.2], // Kifl
        [32.03, 44.40, 1.12, 8.8], // Kufa / Najaf
        [31.82, 44.50, 1.08, 8.2], // Abu Sukhayr
        [31.58, 44.66, 1.06, 7.6], // Shinafiyah
        [31.33, 45.29, 1.08, 7.2], // Samawah
        [31.18, 45.65, 1.10, 7.4], // Al-Khidr
        [31.04, 46.26, 1.14, 8.2], // Nasiriyah
        [30.90, 46.48, 1.18, 9.2], // Suq al-Shuyukh
        [30.95, 46.98, 1.24, 10.2], // Al-Chibayish
        [31.01, 47.44, 1.32, 10.5], // Al-Qurnah confluence
      ],
    },
    {
      id: 'shatt_al_arab',
      name: 'Shatt al-Arab',
      native: 'شط العرب',
      major: true,
      pts: [
        [31.01, 47.44, 1.36, 10.5], // Al-Qurnah
        [30.78, 47.62, 1.46, 10.0], // Hartha
        [30.51, 47.82, 1.56, 9.5],  // Basra
        [30.36, 48.08, 1.68, 8.5],  // Abu al-Khasib
        [30.18, 48.32, 1.85, 7.0],  // Siba
        [29.97, 48.48, 2.20, 5.5],  // Al-Faw
        [29.80, 48.62, 2.80, 3.0],  // Persian Gulf mouth
      ],
    },
    {
      id: 'greater_zab',
      name: 'Greater Zab',
      native: 'الزاب الكبير',
      major: false,
      pts: [
        [37.45, 44.08, 0.36, 1.8],
        [37.12, 43.92, 0.42, 2.1],
        [36.84, 43.96, 0.48, 2.4],
        [36.56, 43.82, 0.54, 2.8],
        [36.26, 43.65, 0.58, 3.2], // Kalak (between Mosul & Erbil)
        [35.99, 43.34, 0.62, 3.5], // Joins Tigris south of Nimrud
      ],
    },
    {
      id: 'lesser_zab',
      name: 'Lesser Zab',
      native: 'الزاب الصغير',
      major: false,
      pts: [
        [36.45, 45.38, 0.34, 1.6],
        [36.18, 45.12, 0.42, 2.0],
        [35.95, 44.95, 0.48, 2.4], // Lake Dokan
        [35.75, 44.58, 0.52, 2.8], // Taqtaq
        [35.74, 44.14, 0.56, 3.0], // Altun Kupri
        [35.42, 43.76, 0.58, 3.2], // Hawija edge
        [35.22, 43.44, 0.60, 3.2], // Joins Tigris near Fatha
      ],
    },
    {
      id: 'diyala',
      name: 'Diyala',
      native: 'ديالى',
      major: false,
      pts: [
        [35.12, 46.28, 0.34, 1.8],
        [35.11, 45.74, 0.46, 2.4], // Lake Darbandikhan
        [34.62, 45.32, 0.50, 2.8], // Jalawla / Khanaqin
        [34.12, 44.96, 0.54, 3.6], // Lake Hamrin
        [33.75, 44.64, 0.58, 4.8], // Baqubah
        [33.42, 44.54, 0.60, 5.2],
        [33.21, 44.50, 0.62, 5.5], // Joins Tigris south of Baghdad
      ],
    },
    {
      id: 'gharraf',
      name: 'Shatt al-Gharraf',
      native: 'شط الغراف',
      major: false,
      pts: [
        [32.51, 45.82, 0.56, 5.2], // Branches from Tigris at Kut
        [32.16, 45.98, 0.52, 5.0], // Hai
        [31.72, 46.12, 0.50, 5.0], // Rifai
        [31.38, 46.20, 0.48, 5.2], // Shatrah
        [31.06, 46.27, 0.46, 5.4], // Meets Euphrates / Hammar near Nasiriyah
      ],
    },
    {
      id: 'euphrates_hillah',
      name: 'Hillah Branch',
      native: 'شط الحلة',
      major: false,
      pts: [
        [32.70, 44.28, 0.48, 5.4], // Branches east below Hindiyah barrage
        [32.47, 44.44, 0.50, 5.8], // Hillah
        [32.22, 44.68, 0.48, 5.6], // Hashimiyah
        [31.99, 44.93, 0.48, 5.4], // Diwaniyah
        [31.64, 45.06, 0.44, 4.8], // Hamza
        [31.34, 45.28, 0.44, 4.6], // Rejoins Euphrates at Samawah
      ],
    },
  ];

  const RIVERS = RIVERS_RAW.map(r => ({
    id: r.id,
    name: r.name,
    native: r.native,
    major: r.major,
    pts: r.pts.map(([lat, lon, rw, lw]) => {
      const [x, z] = latLonToGrid(lat, lon);
      return { x, z, rw, lw };
    }),
  }));

  // Real lakes and reservoirs of Iraq (elliptical/lobed basins)
  const LAKES_RAW = [
    { id: 'tharthar', name: 'Lake Tharthar', lat: 33.98, lon: 43.26, rx: 3.1, rz: 6.2, angle: -0.22, depth: 0.48 },
    { id: 'razzaza', name: 'Lake Razzaza', lat: 32.73, lon: 43.67, rx: 3.2, rz: 4.0, angle: -0.35, depth: 0.40 },
    { id: 'habbaniyah', name: 'Lake Habbaniyah', lat: 33.285, lon: 43.475, rx: 2.3, rz: 1.9, angle: 0.15, depth: 0.36 },
    { id: 'mosul_lake', name: 'Lake Mosul', lat: 36.68, lon: 42.82, rx: 2.5, rz: 1.5, angle: 0.55, depth: 0.40 },
    { id: 'dokan', name: 'Lake Dokan', lat: 36.02, lon: 44.95, rx: 1.8, rz: 1.5, angle: -0.45, depth: 0.42 },
    { id: 'darbandikhan', name: 'Lake Darbandikhan', lat: 35.12, lon: 45.74, rx: 1.4, rz: 1.2, angle: 0.3, depth: 0.38 },
  ];

  const LAKES = LAKES_RAW.map(l => {
    const [x, z] = latLonToGrid(l.lat, l.lon);
    return Object.assign({}, l, { x, z });
  });

  // The Mesopotamian Marshes (Al-Ahwar) in southern Iraq: Hawizeh, Central/Qurnah, and Hammar
  const MARSHES_RAW = [
    // Hawizeh Marshes (Maysan — east of Tigris along Iran border)
    { id: 'hawizeh_n', name: 'Hawizeh Marshes', lat: 31.64, lon: 47.55, rx: 6.8, rz: 7.2, angle: -0.18, strength: 1.0 },
    { id: 'hawizeh_s', name: 'Hawizeh Marshes', lat: 31.26, lon: 47.62, rx: 6.0, rz: 5.8, angle: -0.1, strength: 0.95 },
    // Central Marshes (Al-Chibayish / Qurnah triangle between Tigris & Euphrates)
    { id: 'central_w', name: 'Central Marshes', lat: 31.18, lon: 46.96, rx: 6.8, rz: 4.8, angle: 0.08, strength: 0.95 },
    { id: 'central_e', name: 'Central Marshes', lat: 31.12, lon: 47.28, rx: 5.6, rz: 4.5, angle: 0.02, strength: 1.0 },
    // Hammar Marshes (south of Euphrates between Nasiriyah and Basra)
    { id: 'hammar_w', name: 'Hammar Marshes', lat: 30.86, lon: 46.66, rx: 7.5, rz: 4.4, angle: 0.16, strength: 0.95 },
    { id: 'hammar_e', name: 'Hammar Marshes', lat: 30.78, lon: 47.26, rx: 7.4, rz: 4.6, angle: 0.12, strength: 1.0 },
    // Shatt al-Arab tidal marsh & palm belt
    { id: 'shatt_delta', name: 'Shatt al-Arab Marshes', lat: 30.46, lon: 47.82, rx: 5.2, rz: 5.5, angle: -0.52, strength: 0.62 },
  ];

  const MARSHES = MARSHES_RAW.map(m => {
    const [x, z] = latLonToGrid(m.lat, m.lon);
    return Object.assign({}, m, { x, z });
  });

  // Zagros Mountains, Kurdish Foothills, Jabal Hamrin, Jabal Sinjar, and border highlands.
  // Broad, realistic 22-38° folded ridges stepping smoothly from Kirkuk/Erbil foothills up to the high Zagros crests.
  const MOUNTAINS_RAW = [
    // High Zagros along Iraq-Iran-Turkey frontier
    { name: 'Cheekha Dar & Halgurd', lat: 36.78, lon: 44.92, rx: 19.0, rz: 10.5, angle: 0.65, height: 6.4, ridge: 0.92 },
    { name: 'Qandil Massif', lat: 36.44, lon: 45.14, rx: 19.5, rz: 10.0, angle: 0.72, height: 6.1, ridge: 0.92 },
    { name: 'Duhok & Gara / Matin Ranges', lat: 37.22, lon: 43.38, rx: 21.0, rz: 9.8, angle: 0.16, height: 5.2, ridge: 0.85 },
    { name: 'Bradost & Barzan Highlands', lat: 37.02, lon: 44.22, rx: 18.0, rz: 9.5, angle: 0.44, height: 5.5, ridge: 0.88 },
    { name: 'Piramagrun & Goizha', lat: 35.82, lon: 45.40, rx: 20.0, rz: 9.8, angle: 0.74, height: 5.0, ridge: 0.85 },
    { name: 'Avroman (Hawraman)', lat: 35.22, lon: 46.16, rx: 18.5, rz: 9.2, angle: 0.80, height: 5.6, ridge: 0.90 },
    // Outer Zagros foothills stepping gradually down into Erbil, Kirkuk, Sulaymaniyah, and NE Diyala
    { name: 'Safeen & Harir Foothills', lat: 36.36, lon: 44.40, rx: 16.5, rz: 8.4, angle: 0.66, height: 3.1, ridge: 0.68 },
    { name: 'Qara Dagh & Bazian Ridges', lat: 35.36, lon: 45.28, rx: 18.0, rz: 8.2, angle: 0.72, height: 3.0, ridge: 0.68 },
    { name: 'Bamo & Diyala Foothills', lat: 34.70, lon: 45.84, rx: 18.5, rz: 8.6, angle: 0.78, height: 3.4, ridge: 0.72 },
    { name: 'Kirkuk & Chemchemal Hills', lat: 35.58, lon: 44.74, rx: 14.5, rz: 7.4, angle: 0.68, height: 2.0, ridge: 0.50 },
    { name: 'Jabal Hamrin Anticline', lat: 34.62, lon: 44.62, rx: 20.0, rz: 4.8, angle: 0.66, height: 1.45, ridge: 0.62 },
    { name: 'Jabal Makhoul', lat: 35.15, lon: 43.36, rx: 10.5, rz: 4.0, angle: 0.56, height: 1.25, ridge: 0.55 },
    { name: 'Jabal Sinjar', lat: 36.36, lon: 41.86, rx: 13.0, rz: 5.0, angle: -0.05, height: 2.35, ridge: 0.76 },
    // Broad continuous Iranian Zagros & Turkish Taurus backdrop ranges framing the horizon naturally
    { name: 'Iranian Zagros North', lat: 36.45, lon: 46.35, rx: 30.0, rz: 15.0, angle: 0.75, height: 6.2, ridge: 0.88 },
    { name: 'Iranian Zagros Central', lat: 34.70, lon: 47.05, rx: 32.0, rz: 15.5, angle: 0.80, height: 5.8, ridge: 0.85 },
    { name: 'Iranian Zagros Pusht-e Kuh', lat: 33.25, lon: 47.10, rx: 28.0, rz: 14.0, angle: 0.78, height: 4.9, ridge: 0.82 },
    { name: 'Iranian Lorestan Foothills', lat: 32.35, lon: 48.05, rx: 26.0, rz: 12.5, angle: 0.74, height: 4.0, ridge: 0.74 },
    { name: 'Turkish Taurus Border', lat: 37.85, lon: 43.65, rx: 42.0, rz: 14.5, angle: 0.08, height: 5.8, ridge: 0.86 },
  ];

  const MOUNTAINS = MOUNTAINS_RAW.map(m => {
    const [x, z] = latLonToGrid(m.lat, m.lon);
    return Object.assign({}, m, { x, z });
  });

  // Western Desert dry wadis (carved pale gravel/limestone drainage valleys in Anbar, Najaf, Muthanna)
  const WADIS_RAW = [
    {
      id: 'wadi_hauran',
      name: 'Wadi Hauran',
      pts: [
        [32.85, 39.42, 0.95],
        [33.05, 40.15, 1.05],
        [33.30, 40.82, 1.15],
        [33.54, 41.48, 1.20],
        [33.76, 42.06, 1.25],
        [33.98, 42.48, 1.10], // Meets Euphrates near Haditha/Baghdadi
      ],
    },
    {
      id: 'wadi_ubayyid',
      name: 'Wadi Al-Ubayyid',
      pts: [
        [31.85, 40.92, 0.85],
        [32.14, 41.68, 0.95],
        [32.35, 42.42, 1.05],
        [32.54, 43.12, 1.10],
        [32.68, 43.62, 0.95], // Drains toward Lake Razzaza
      ],
    },
    {
      id: 'wadi_ghadaf',
      name: 'Wadi Al-Ghadaf',
      pts: [
        [32.42, 39.75, 0.80],
        [32.68, 40.55, 0.92],
        [32.90, 41.32, 0.98],
        [33.06, 42.15, 1.00],
        [33.15, 42.95, 0.88],
      ],
    },
    {
      id: 'wadi_khirr',
      name: 'Wadi Al-Khirr',
      pts: [
        [30.55, 42.60, 0.82],
        [30.98, 43.25, 0.92],
        [31.38, 43.78, 0.98],
        [31.76, 44.18, 0.90], // Drains toward Najaf depression
      ],
    },
    {
      id: 'wadi_batin',
      name: 'Wadi Al-Batin',
      pts: [
        [28.85, 46.20, 1.00],
        [29.25, 46.62, 1.08],
        [29.72, 47.08, 1.12],
        [30.16, 47.42, 1.00], // Along Muthanna/Basra/Kuwait frontier
      ],
    },
  ];

  const WADIS = WADIS_RAW.map(w => ({
    id: w.id,
    name: w.name,
    pts: w.pts.map(([lat, lon, rw]) => {
      const [x, z] = latLonToGrid(lat, lon);
      return { x, z, rw };
    }),
  }));

  // Curated camera views for guided mode & geographic exploration
  const CAMERA_PRESETS = {
    overview: {
      label: 'Full Iraq',
      target: [90, 1.0, 91],
      position: [86, 160, 240],
      desc: 'From the Zagros peaks of Kurdistan across the Tigris and Euphrates to the southern marshes and the Gulf.',
    },
    baghdad: {
      label: 'Baghdad & Twin Rivers',
      target: [94.5, 0.8, 86.0],
      position: [82, 34, 130],
      desc: 'Baghdad on the Tigris, Babylon on the Euphrates, Ctesiphon, Karbala, and the irrigated alluvial heartland.',
    },
    zagros: {
      label: 'Zagros Foothills',
      target: [96, 2.2, 33],
      position: [72, 38, 82],
      desc: 'Folded Zagros mountain ridges across Duhok, Erbil, Sulaymaniyah, and Halabja, cut by the Greater and Lesser Zab.',
    },
    marshes: {
      label: 'Southern Marshes',
      target: [137, 0.5, 124],
      position: [122, 30, 166],
      desc: 'Al-Ahwar: the Hawizeh, Central, and Hammar Marshes meeting at Al-Qurnah and flowing past Basra to the Gulf.',
    },
    desert: {
      label: 'Western Desert',
      target: [54, 1.6, 84],
      position: [40, 44, 136],
      desc: 'The sunlit limestone plateau and dry wadis of Al-Anbar rising west of the Euphrates and Lake Habbaniyah.',
    },
    babylon_ur: {
      label: 'Babylon, Najaf & Ur',
      target: [108, 0.6, 111],
      position: [90, 36, 155],
      desc: 'The Euphrates corridor through Babylon, Karbala, Najaf, Samawah, ancient Uruk, and the Great Ziggurat of Ur.',
    },
    mosul_samarra: {
      label: 'Mosul & Samarra',
      target: [80, 1.4, 44],
      position: [56, 38, 88],
      desc: 'Upper Mesopotamia from Jabal Sinjar and Mosul/Nineveh down the Tigris past Tikrit, Lake Tharthar, and Samarra.',
    },
  };

  // Geographic regional labels (physical features shown subtly in painterly italic cartography)
  const GEO_LABELS_RAW = [
    { text: 'ZAGROS FOOTHILLS', lat: 36.18, lon: 45.28, kind: 'mountain', rot: 34 },
    { text: 'WESTERN DESERT', lat: 32.78, lon: 40.95, kind: 'desert', rot: 0 },
    { text: 'SOUTHERN MARSHES', lat: 31.18, lon: 47.04, kind: 'marsh', rot: -6 },
    { text: 'TIGRIS', lat: 34.48, lon: 43.92, kind: 'river', rot: 64 },
    { text: 'EUPHRATES', lat: 33.86, lon: 42.36, kind: 'river', rot: 38 },
    { text: 'SHATT AL-ARAB', lat: 30.28, lon: 48.05, kind: 'river', rot: 46 },
    { text: 'PERSIAN GULF', lat: 29.52, lon: 48.45, kind: 'sea', rot: 0 },
  ];

  const GEO_LABELS = GEO_LABELS_RAW.map(l => {
    const [x, z] = latLonToGrid(l.lat, l.lon);
    return Object.assign({}, l, { x, z });
  });

  global.IRAQ_GEO = {
    PROJ,
    latLonToGrid,
    gridToLatLon,
    decodeGrid,
    CITIES,
    SITES,
    RIVERS,
    LAKES,
    MARSHES,
    MOUNTAINS,
    WADIS,
    CAMERA_PRESETS,
    GEO_LABELS,
  };
})(typeof window !== 'undefined' ? window : globalThis);
