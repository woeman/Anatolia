// iraq-cities.js — Smooth sculpted Mesopotamian cities, iconic Iraqi landmarks, date palm groves,
// Zagros hillside trees, southern marsh reeds, curved dhows & mashhoof canoes, and Vassalia gameplay
// markers. Strictly ZERO cubes, voxels, or blocky box primitives — every structure uses smooth
// lathed domes, curved arches, battered sloping ziggurat terraces, helical ramps, and organic foliage.
(function (global) {
  'use strict';

  const T = global.THREE;
  const GEO = global.IRAQ_GEO;

  function makeRng(seed) {
    let s = seed | 0;
    return () => {
      s = (s + 0x6D2B79F5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---------- Smooth Geometry Batcher (vertex-colored smooth normals, zero flat-block artifacts) ----------
  const _mat = new T.Matrix4();
  const _quat = new T.Quaternion();
  const _pos = new T.Vector3();
  const _scl = new T.Vector3();
  const _eul = new T.Euler();
  const _nmat = new T.Matrix3();
  const _v = new T.Vector3();
  const _colCache = {};

  function linColor(hex) {
    if (!_colCache[hex]) _colCache[hex] = new T.Color(hex).convertSRGBToLinear();
    return _colCache[hex];
  }

  class SmoothBatch {
    constructor() {
      this.p = [];
      this.n = [];
      this.c = [];
    }

    add(srcGeo, x, y, z, sx, sy, sz, hex, ry, rx, rz, shadeShift) {
      _eul.set(rx || 0, ry || 0, rz || 0);
      _quat.setFromEuler(_eul);
      _pos.set(x, y, z);
      _scl.set(sx, sy, sz);
      _mat.compose(_pos, _quat, _scl);
      _nmat.getNormalMatrix(_mat);

      const pa = srcGeo.attributes.position.array;
      const na = srcGeo.attributes.normal.array;
      const idx = srcGeo.index ? srcGeo.index.array : null;
      const base = linColor(hex);
      const shift = 1 + (shadeShift || 0);

      const pushVert = vi => {
        const i3 = vi * 3;
        _v.set(pa[i3], pa[i3 + 1], pa[i3 + 2]).applyMatrix4(_mat);
        const vy = _v.y;
        this.p.push(_v.x, vy, _v.z);
        _v.set(na[i3], na[i3 + 1], na[i3 + 2]).applyMatrix3(_nmat).normalize();
        this.n.push(_v.x, _v.y, _v.z);
        // Subtle vertical gradient (warmer sunlit tops, slightly grounded shadowed bases — oil painting depth!)
        const vShade = shift * (0.91 + 0.14 * Math.max(0, Math.min(1, (_v.y + 0.35))));
        this.c.push(base.r * vShade, base.g * vShade, base.b * vShade);
      };

      if (idx) {
        for (let k = 0; k < idx.length; k++) pushVert(idx[k]);
      } else {
        const cnt = pa.length / 3;
        for (let k = 0; k < cnt; k++) pushVert(k);
      }
    }

    build() {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
      g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
      g.computeBoundingSphere();
      return g;
    }
  }

  // ---------- Sculpted Smooth Architectural & Organic Primitives (NO BoxGeometry, NO Voxels!) ----------
  function buildPrimitives() {
    // 1. Pointed Mesopotamian / Abbasid Dome (LatheGeometry, smooth ogee profile + finial!)
    const domePts = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      const ang = t * Math.PI * 0.52;
      const r = Math.max(0.001, Math.cos(ang) * (1 + 0.12 * Math.sin(t * Math.PI)));
      const y = Math.pow(Math.sin(ang), 0.85) * 1.08 + (t > 0.85 ? (t - 0.85) * 1.4 : 0);
      domePts.push(new T.Vector2(r, y));
    }
    domePts.push(new T.Vector2(0.001, 1.38));
    const dome = new T.LatheGeometry(domePts, 18);
    dome.computeVertexNormals();

    // 2. Smooth Cylindrical / Slightly Tapered Drum & Tower (16 radial segs)
    const drum = new T.CylinderGeometry(0.92, 1.0, 1.0, 16, 1, false);
    drum.translate(0, 0.5, 0);
    drum.computeVertexNormals();

    // 3. Fluted Slender Minaret Shaft with Corbeled Shurfa Balcony (LatheGeometry)
    const minPts = [
      new T.Vector2(0.18, 0.0),
      new T.Vector2(0.16, 0.14),
      new T.Vector2(0.135, 0.68),
      new T.Vector2(0.21, 0.72), // balcony corbel
      new T.Vector2(0.21, 0.77),
      new T.Vector2(0.115, 0.78),
      new T.Vector2(0.10, 0.90),
      new T.Vector2(0.12, 0.94),
      new T.Vector2(0.04, 1.06),
      new T.Vector2(0.001, 1.15),
    ];
    const minaret = new T.LatheGeometry(minPts, 16);
    minaret.computeVertexNormals();

    // 4. Battered Sloped Trapezoidal Mud-Brick Terrace (authentic Sumerian/Babylonian masonry — NOT a cube!)
    // Tapered 4-sided frustum with softened silhouette
    const ziggTier = new T.CylinderGeometry(0.84, 1.0, 1.0, 4, 1, false);
    ziggTier.rotateY(Math.PI / 4);
    ziggTier.translate(0, 0.5, 0);
    ziggTier.computeVertexNormals();

    // 5. Rounded Bevelled Courtyard Pavilion / Qubba Dwelling (octagonal battered wall + softly domed earthen roof)
    const qubbaPts = [
      new T.Vector2(1.0, 0.0),
      new T.Vector2(0.94, 0.62),
      new T.Vector2(0.97, 0.66),
      new T.Vector2(0.76, 0.70),
      new T.Vector2(0.70, 0.85),
      new T.Vector2(0.42, 1.05),
      new T.Vector2(0.001, 1.14),
    ];
    const qubba = new T.LatheGeometry(qubbaPts, 10);
    qubba.computeVertexNormals();

    // 6. Smooth Parabolic Barrel Vault (for Arch of Ctesiphon, vaulted iwans, and Marsh Mudhif reed halls!)
    const vaultShape = new T.Shape();
    const vSteps = 16;
    for (let i = 0; i <= vSteps; i++) {
      const t = i / vSteps;
      const x = -0.5 + t;
      const y = (1 - 4 * x * x) * 1.0;
      if (i === 0) vaultShape.moveTo(x, 0);
      else vaultShape.lineTo(x, Math.max(0, y));
    }
    vaultShape.lineTo(0.5, 0);
    vaultShape.lineTo(0.36, 0);
    for (let i = vSteps; i >= 0; i--) {
      const t = i / vSteps;
      const x = -0.36 + t * 0.72;
      const u = x / 0.36;
      const y = (1 - u * u) * 0.78;
      vaultShape.lineTo(x, Math.max(0, y));
    }
    vaultShape.closePath();
    const vault = new T.ExtrudeGeometry(vaultShape, { depth: 1.0, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.025, bevelSegments: 2 });
    vault.translate(0, 0, -0.5);
    vault.computeVertexNormals();

    // 7. Solid Parabolic Mudhif Reed Hall (graceful arched reed-bundle building)
    const mudhifShape = new T.Shape();
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      const x = -0.5 + t;
      const y = Math.pow(Math.max(0, 1 - 4 * x * x), 0.75) * 0.85;
      if (i === 0) mudhifShape.moveTo(x, 0);
      else mudhifShape.lineTo(x, y);
    }
    mudhifShape.lineTo(0.5, 0);
    mudhifShape.closePath();
    const mudhif = new T.ExtrudeGeometry(mudhifShape, { depth: 1.45, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.03, bevelSegments: 2 });
    mudhif.translate(0, 0, -0.725);
    mudhif.computeVertexNormals();

    // 8. Smooth Terraced Earthen Tell / Citadel Mound (for Erbil Citadel, Nineveh, Uruk)
    const tellPts = [
      new T.Vector2(1.0, -0.08),
      new T.Vector2(0.95, 0.05),
      new T.Vector2(0.76, 0.34),
      new T.Vector2(0.68, 0.65),
      new T.Vector2(0.62, 0.74),
      new T.Vector2(0.001, 0.76),
    ];
    const tell = new T.LatheGeometry(tellPts, 24);
    tell.computeVertexNormals();

    // 9. Helical Malwiya Spiral Minaret of Samarra (genuine continuous 5-turn spiral cone!)
    const malwiyaCore = new T.CylinderGeometry(0.18, 0.72, 1.0, 24, 1, false);
    malwiyaCore.translate(0, 0.5, 0);
    const spiralPts = [];
    const turns = 5.0, sSteps = 80;
    for (let i = 0; i <= sSteps; i++) {
      const t = i / sSteps;
      const ang = t * turns * Math.PI * 2;
      const r = 0.74 * (1 - t * 0.74);
      spiralPts.push(new T.Vector3(Math.cos(ang) * r, t * 0.96 + 0.02, Math.sin(ang) * r));
    }
    const spiralCurve = new T.CatmullRomCurve3(spiralPts);
    const malwiyaRamp = new T.TubeGeometry(spiralCurve, 72, 0.068, 7, false);
    malwiyaRamp.computeVertexNormals();

    // 10. Graceful Curved Date Palm Trunk (arched slender ringed stem)
    const palmCurve = new T.CatmullRomCurve3([
      new T.Vector3(0, 0, 0),
      new T.Vector3(0.06, 0.32, 0.02),
      new T.Vector3(0.14, 0.68, 0.05),
      new T.Vector3(0.18, 1.0, 0.07),
    ]);
    const palmTrunk = new T.TubeGeometry(palmCurve, 8, 0.048, 7, false);
    palmTrunk.computeVertexNormals();

    // 11. Arched Drooping Date Palm Frond (curved tapered frond blade)
    const frondCurve = new T.CatmullRomCurve3([
      new T.Vector3(0, 0, 0),
      new T.Vector3(0.18, 0.14, 0),
      new T.Vector3(0.42, 0.12, 0),
      new T.Vector3(0.62, -0.06, 0),
    ]);
    const palmFrond = new T.TubeGeometry(frondCurve, 7, 0.042, 5, false);
    palmFrond.scale(1, 0.42, 1.45);
    palmFrond.computeVertexNormals();

    // 12. Organic Smooth Canopy Cloud (for olive, oak, pomegranate, citrus orchards)
    const canopy = new T.SphereGeometry(1.0, 12, 9);
    canopy.scale(1.0, 0.76, 1.0);
    canopy.computeVertexNormals();

    // 13. Graceful Slender Mediterranean Cypress (LatheGeometry flame silhouette)
    const cypPts = [
      new T.Vector2(0.05, 0.0),
      new T.Vector2(0.05, 0.15),
      new T.Vector2(0.22, 0.28),
      new T.Vector2(0.24, 0.52),
      new T.Vector2(0.17, 0.78),
      new T.Vector2(0.07, 0.96),
      new T.Vector2(0.001, 1.06),
    ];
    const cypress = new T.LatheGeometry(cypPts, 12);
    cypress.computeVertexNormals();

    // 14. Marsh Reed Stalk Plume (slender curving stalk)
    const reedCurve = new T.CatmullRomCurve3([
      new T.Vector3(0, 0, 0),
      new T.Vector3(0.04, 0.45, 0),
      new T.Vector3(0.12, 0.92, 0),
    ]);
    const reed = new T.TubeGeometry(reedCurve, 5, 0.025, 5, false);
    reed.computeVertexNormals();

    // 15. Wooden Waterwheel Rim (for Haditha Na'ur)
    const wheel = new T.TorusGeometry(0.45, 0.042, 8, 22);
    wheel.computeVertexNormals();

    // 16. Double-ended Curved River Boat Hull (Dhow & Mashhoof canoe)
    const hullCurve = new T.CatmullRomCurve3([
      new T.Vector3(-0.62, 0.18, 0),
      new T.Vector3(-0.34, 0.02, 0),
      new T.Vector3(0.0, 0.0, 0),
      new T.Vector3(0.34, 0.02, 0),
      new T.Vector3(0.65, 0.22, 0),
    ]);
    const hull = new T.TubeGeometry(hullCurve, 12, 0.12, 7, false);
    hull.scale(1, 0.65, 1.25);
    hull.computeVertexNormals();

    // 17. Billowing Curved Lateen Sail (for Shatt al-Arab & Tigris dhows)
    const sailShape = new T.Shape();
    sailShape.moveTo(-0.38, 0.08);
    sailShape.quadraticCurveTo(0.08, 0.45, 0.44, 0.92);
    sailShape.quadraticCurveTo(0.22, 0.34, 0.28, 0.04);
    sailShape.quadraticCurveTo(0.0, 0.12, -0.38, 0.08);
    const sail = new T.ExtrudeGeometry(sailShape, { depth: 0.02, bevelEnabled: false, curveSegments: 10 });
    sail.computeVertexNormals();

    // 18. Tapered Sloped Stairway Ramp (for Ur Ziggurat & Tell ascents)
    const rampShape = new T.Shape();
    rampShape.moveTo(0, 0);
    rampShape.lineTo(1.0, 0);
    rampShape.lineTo(1.0, 0.65);
    rampShape.lineTo(0, 0.06);
    rampShape.closePath();
    const ramp = new T.ExtrudeGeometry(rampShape, { depth: 0.26, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 1 });
    ramp.translate(-0.5, 0, -0.13);
    ramp.computeVertexNormals();

    // 19. Smooth Curved Wall Ring Segment (arched enclosure walls for Baghdad Round City, Erbil, Hatra)
    const ringWall = new T.CylinderGeometry(1.0, 1.06, 1.0, 24, 1, true);
    ringWall.translate(0, 0.5, 0);
    ringWall.computeVertexNormals();

    // 20. Organic Wind-Carved Desert Limestone Outcrop (deformed icosahedron — zero cubes or flat discs)
    const desertRock = new T.IcosahedronGeometry(1.0, 2);
    {
      const pos = desertRock.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        let vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
        // Sculpt asymmetric stratified ridge crest
        const ridge = 1.0 + 0.24 * Math.sin(vx * 3.1 + vz * 1.9) + 0.16 * Math.cos(vz * 4.2 - vx * 1.4);
        const strata = 1.0 + 0.10 * Math.sin(vy * 7.0);
        vx *= 1.35 * ridge * strata;
        vz *= 0.72 * ridge;
        vy = vy < 0 ? vy * 0.28 : Math.pow(vy, 0.85) * 0.58 * (0.85 + 0.3 * Math.sin(vx * 2.3 + 0.6));
        pos.setXYZ(i, vx, vy, vz);
      }
      desertRock.computeVertexNormals();
    }

    return {
      dome, drum, minaret, ziggTier, qubba, vault, mudhif, tell,
      malwiyaCore, malwiyaRamp, palmTrunk, palmFrond, canopy, cypress,
      reed, wheel, hull, sail, ramp, ringWall, desertRock,
    };
  }

  // ---------- Painterly Materials (Smooth Warm Plaster/Masonry + Gleaming Gold/Lapis Glaze) ----------
  function makePainterlyMaterials() {
    const matte = new T.MeshStandardMaterial({
      vertexColors: true,
      flatShading: false,
      roughness: 0.86,
      metalness: 0.03,
      side: T.DoubleSide,
    });

    const glaze = new T.MeshStandardMaterial({
      vertexColors: true,
      flatShading: false,
      roughness: 0.30,
      metalness: 0.38,
      side: T.DoubleSide,
    });

    const foliage = new T.MeshStandardMaterial({
      vertexColors: true,
      flatShading: false,
      roughness: 0.90,
      metalness: 0.0,
      side: T.DoubleSide,
    });

    // Soft radial ambient-occlusion shadow disc painted smoothly beneath cities & palm groves
    const aoCanvas = document.createElement('canvas');
    aoCanvas.width = 128;
    aoCanvas.height = 128;
    const g = aoCanvas.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 6, 64, 64, 62);
    gr.addColorStop(0.0, 'rgba(42, 30, 18, 0.42)');
    gr.addColorStop(0.55, 'rgba(42, 30, 18, 0.18)');
    gr.addColorStop(1.0, 'rgba(42, 30, 18, 0.0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
    const aoTex = new T.CanvasTexture(aoCanvas);
    const aoMat = new T.MeshBasicMaterial({
      map: aoTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });

    return { matte, glaze, foliage, aoMat, aoTex };
  }

  // ---------- Builder Helpers for Organic Foliage & Bespoke Mesopotamian Architecture ----------
  function addDatePalm(gbFoliage, gbMatte, P, x, y, z, s, rng) {
    const ry = rng() * Math.PI * 2;
    const h = s * (0.88 + rng() * 0.34);
    const lean = (rng() - 0.5) * 0.18;
    gbMatte.add(P.palmTrunk, x, y - 0.04, z, h, h, h, '#8a6b48', ry, lean, 0, (rng() - 0.5) * 0.08);
    // Tip of arched trunk in world space
    const c = Math.cos(ry), sn = Math.sin(ry);
    const tx = x + (0.18 * c + 0.07 * sn) * h;
    const ty = y + 0.98 * h;
    const tz = z + (-0.18 * sn + 0.07 * c) * h;
    const fronds = 7;
    const cols = ['#4a7432', '#5b8238', '#3f682d', '#688c3e'];
    for (let k = 0; k < fronds; k++) {
      const a = ry + (k / fronds) * Math.PI * 2 + (rng() - 0.5) * 0.25;
      const pitch = k % 2 === 0 ? 0.12 : -0.18;
      const fScale = h * (0.78 + rng() * 0.22);
      gbFoliage.add(P.palmFrond, tx, ty, tz, fScale, fScale, fScale, cols[k % cols.length], a, 0, pitch, (rng() - 0.5) * 0.08);
    }
  }

  function addKurdishTree(gbFoliage, gbMatte, P, x, y, z, s, kind, rng) {
    const ry = rng() * Math.PI * 2;
    if (kind === 'cypress') {
      gbMatte.add(P.drum, x, y - 0.03, z, 0.05 * s, 0.24 * s, 0.05 * s, '#634932', ry);
      gbFoliage.add(P.cypress, x, y + 0.05 * s, z, 0.72 * s, 1.05 * s, 0.72 * s, rng() < 0.5 ? '#35572c' : '#406534', ry, 0, 0, (rng() - 0.5) * 0.08);
    } else {
      // Painterly multi-cloud olive/oak canopy (ZERO sharp icosahedrons)
      gbMatte.add(P.drum, x, y - 0.03, z, 0.055 * s, 0.34 * s, 0.055 * s, '#6d5239', ry);
      const pal = kind === 'orchard' ? ['#587c36', '#6d9142', '#7da14c'] : ['#4a6b33', '#5c7a3b', '#6d8345'];
      gbFoliage.add(P.canopy, x, y + 0.42 * s, z, 0.32 * s, 0.28 * s, 0.32 * s, pal[0], ry, 0, 0, (rng() - 0.5) * 0.08);
      gbFoliage.add(P.canopy, x + 0.14 * s * Math.cos(ry), y + 0.36 * s, z + 0.14 * s * Math.sin(ry), 0.24 * s, 0.22 * s, 0.24 * s, pal[1], ry + 1, 0, 0, 0.04);
      gbFoliage.add(P.canopy, x - 0.12 * s * Math.cos(ry), y + 0.46 * s, z - 0.11 * s * Math.sin(ry), 0.22 * s, 0.20 * s, 0.22 * s, pal[2], ry + 2, 0, 0, 0.06);
    }
  }

  function addReedClump(gbFoliage, P, x, y, z, s, rng) {
    const cols = ['#7f8f47', '#9ba156', '#697c3d', '#b0a65d'];
    const n = 5;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + rng() * 0.5;
      const rr = (0.08 + rng() * 0.16) * s;
      const h = s * (0.55 + rng() * 0.45);
      gbFoliage.add(P.reed, x + Math.cos(a) * rr, y - 0.04, z + Math.sin(a) * rr, h, h, h, cols[k % cols.length], a, 0, 0.14, (rng() - 0.5) * 0.08);
    }
  }

  function addCourtyardCluster(gbMatte, gbGlaze, P, x, y, z, s, count, wallPal, domePal, rng) {
    for (let k = 0; k < count; k++) {
      const a = (k / count) * Math.PI * 2 + (rng() - 0.5) * 0.55;
      const rr = (0.52 + rng() * 0.62) * s;
      const hx = x + Math.cos(a) * rr;
      const hz = z + Math.sin(a) * rr;
      const hs = (0.28 + rng() * 0.16) * s;
      const wc = wallPal[k % wallPal.length];
      gbMatte.add(P.qubba, hx, y - 0.05, hz, hs, hs * (0.95 + rng() * 0.35), hs * (0.88 + rng() * 0.24), wc, a + rng(), 0, 0, (rng() - 0.5) * 0.08);
      if (domePal && rng() < 0.32) {
        gbGlaze.add(P.dome, hx, y + hs * 0.72, hz, hs * 0.48, hs * 0.45, hs * 0.48, domePal[k % domePal.length], 0);
      }
    }
  }

  // ---------- Build All 19 Real-Place Cities, 10 Iconic Landmarks, Groves, Reeds & Boats ----------
  function buildCitiesAndLandmarks(terrain, opts) {
    const quality = (opts && opts.quality) || 'high';
    const P = buildPrimitives();
    const mats = makePainterlyMaterials();
    const gbMatte = new SmoothBatch();
    const gbGlaze = new SmoothBatch();
    const gbFoliage = new SmoothBatch();
    const root = new T.Group();
    root.name = 'IraqCitiesAndScenery';

    const aoGeo = new T.PlaneGeometry(1, 1);
    aoGeo.rotateX(-Math.PI / 2);

    const addShadowDisc = (x, z, radius) => {
      const y = terrain.elevationAt(x, z) + 0.035;
      const m = new T.Mesh(aoGeo, mats.aoMat);
      m.position.set(x, y, z);
      m.scale.set(radius * 2, 1, radius * 2);
      m.renderOrder = 1;
      root.add(m);
    };

    const MUD = ['#dfc79a', '#d3b685', '#e5d2ab', '#c9aa78'];
    const STONE = ['#dcd3c1', '#ccc2ae', '#e3dbcb', '#bfb49f'];
    const GOLD_DOME = ['#e2b84f', '#d4a63f'];
    const LAPIS_DOME = ['#2c7399', '#34879c', '#266185'];

    // --- 1. Build all 19 Governorate Capitals at their REAL Geographic Coordinates ---
    const cityAnchors = [];
    for (let i = 0; i < GEO.CITIES.length; i++) {
      const c = GEO.CITIES[i];
      const rng = makeRng(1009 + i * 313);
      const x = c.x, z = c.z;
      const y = Math.max(0.24, terrain.elevationAt(x, z));
      const s = c.tier === 'key' ? 1.85 : c.tier === 'major' ? 1.50 : c.tier === 'regional' ? 1.25 : 1.08;

      cityAnchors.push({ idx: i, x, y, z, s, city: c });
      addShadowDisc(x, z, s * 1.65);

      if (c.landmark === 'baghdad_round_city') {
        // Baghdad: Golden-domed Abbasid sanctuary + concentric circular Round City ring + twin turquoise domes + slender minarets + riverside palms!
        gbMatte.add(P.tell, x, y - 0.06, z, s * 1.45, s * 0.24, s * 1.45, '#cbb184', 0);
        gbMatte.add(P.ringWall, x, y + 0.04, z, s * 1.05, s * 0.28, s * 1.05, '#d6bc8f', 0);
        // Four cardinal arched gate bastions on the Round City
        for (let k = 0; k < 4; k++) {
          const a = k * Math.PI * 0.5 + 0.3;
          gbMatte.add(P.drum, x + Math.cos(a) * s * 1.04, y + 0.02, z + Math.sin(a) * s * 1.04, s * 0.17, s * 0.42, s * 0.17, '#cfb280', a);
          gbGlaze.add(P.dome, x + Math.cos(a) * s * 1.04, y + s * 0.42, z + Math.sin(a) * s * 1.04, s * 0.15, s * 0.14, s * 0.15, '#307e99', a);
        }
        // Central Golden-Domed Palace / Mosque
        gbMatte.add(P.drum, x, y + 0.08, z, s * 0.48, s * 0.44, s * 0.48, '#e6d6b4', 0);
        gbGlaze.add(P.dome, x, y + s * 0.50, z, s * 0.46, s * 0.52, s * 0.46, '#e5bc52', 0);
        // Flanking Abbasid minarets
        gbMatte.add(P.minaret, x - s * 0.54, y + 0.06, z - s * 0.28, s * 0.9, s * 1.12, s * 0.9, '#e0cca2', 0);
        gbMatte.add(P.minaret, x + s * 0.56, y + 0.06, z - s * 0.24, s * 0.85, s * 1.02, s * 0.85, '#e0cca2', 0);
        addCourtyardCluster(gbMatte, gbGlaze, P, x, y, z, s * 1.15, 8, MUD, LAPIS_DOME, rng);
        for (let k = 0; k < 6; k++) {
          const a = k * 1.05 + 0.2;
          addDatePalm(gbFoliage, gbMatte, P, x + Math.cos(a) * s * 1.55, terrain.elevationAt(x + Math.cos(a) * s * 1.55, z + Math.sin(a) * s * 1.55), z + Math.sin(a) * s * 1.55, s * 0.55, rng);
        }
      } else if (c.landmark === 'mosul_nineveh') {
        // Mosul & Ancient Nineveh: Al-Hadba leaning cylindrical minaret + limestone domes + Nineveh earthen tell across Tigris
        gbMatte.add(P.drum, x - s * 0.18, y - 0.02, z, s * 0.42, s * 0.36, s * 0.42, '#ded4c2', 0);
        gbGlaze.add(P.dome, x - s * 0.18, y + s * 0.33, z, s * 0.38, s * 0.40, s * 0.38, '#537b8c', 0);
        // Famous leaning Al-Hadba cylindrical brick minaret
        gbMatte.add(P.minaret, x - s * 0.62, y - 0.02, z - s * 0.12, s * 0.92, s * 1.18, s * 0.92, '#cfa87a', 0, 0.06, 0.11);
        // Ancient Nineveh tell & arched Nergal gateway just east
        gbMatte.add(P.tell, x + s * 0.95, y - 0.06, z - s * 0.18, s * 0.92, s * 0.48, s * 0.72, '#c8ae82', 0.3);
        gbMatte.add(P.vault, x + s * 0.95, y + s * 0.26, z - s * 0.18, s * 0.45, s * 0.34, s * 0.34, '#d8c298', 0.2);
        addCourtyardCluster(gbMatte, gbGlaze, P, x - s * 0.15, y, z, s * 1.0, 6, STONE, null, rng);
      } else if (c.landmark === 'erbil_citadel') {
        // Erbil: Iconic smooth elliptical terraced earthen citadel mound crowned by continuous arched wall & minaret
        gbMatte.add(P.tell, x, y - 0.06, z, s * 1.38, s * 0.82, s * 1.24, '#c7ab7c', 0.2);
        gbMatte.add(P.ringWall, x, y + s * 0.56, z, s * 0.84, s * 0.26, s * 0.76, '#dfd0b4', 0);
        gbMatte.add(P.drum, x, y + s * 0.58, z, s * 0.34, s * 0.28, s * 0.34, '#e5d8bf', 0);
        gbGlaze.add(P.dome, x, y + s * 0.85, z, s * 0.30, s * 0.32, s * 0.30, '#3a8499', 0);
        gbMatte.add(P.minaret, x + s * 0.42, y + s * 0.56, z - s * 0.22, s * 0.78, s * 0.92, s * 0.78, '#d4b788', 0);
        addCourtyardCluster(gbMatte, gbGlaze, P, x, y, z, s * 1.35, 6, STONE, null, rng);
        for (let k = 0; k < 4; k++) {
          const a = k * 1.55 + 0.5;
          addKurdishTree(gbFoliage, gbMatte, P, x + Math.cos(a) * s * 1.55, terrain.elevationAt(x + Math.cos(a) * s * 1.55, z + Math.sin(a) * s * 1.55), z + Math.sin(a) * s * 1.55, s * 0.65, 'cypress', rng);
        }
      } else if (c.landmark === 'ishtar_gate') {
        // Babylon / Hillah: Gleaming lapis-lazuli glazed Ishtar Gate arch + twin bastions + palms!
        gbMatte.add(P.tell, x, y - 0.06, z, s * 1.25, s * 0.22, s * 1.15, '#cca976', 0);
        gbGlaze.add(P.vault, x, y + 0.06, z, s * 0.82, s * 0.72, s * 0.52, '#245d9c', 0.2);
        for (const side of [-1, 1]) {
          gbGlaze.add(P.drum, x + side * s * 0.44, y + 0.04, z, s * 0.22, s * 0.86, s * 0.22, '#2868ad', 0);
          gbGlaze.add(P.dome, x + side * s * 0.44, y + s * 0.88, z, s * 0.16, s * 0.14, s * 0.16, '#dfb752', 0);
        }
        addCourtyardCluster(gbMatte, gbGlaze, P, x, y, z, s * 1.05, 6, MUD, LAPIS_DOME, rng);
        for (let k = 0; k < 5; k++) {
          const a = k * 1.25 + 0.4;
          const px = x + Math.cos(a) * s * 1.45, pz = z + Math.sin(a) * s * 1.45;
          addDatePalm(gbFoliage, gbMatte, P, px, terrain.elevationAt(px, pz), pz, s * 0.62, rng);
        }
      } else if (c.landmark === 'gold_shrine') {
        // Karbala & Najaf: Luminous golden ribbed dome + twin golden minarets + oasis palm ring
        gbMatte.add(P.ringWall, x, y - 0.02, z, s * 0.78, s * 0.24, s * 0.78, '#e3d5b7', 0);
        gbMatte.add(P.drum, x, y + 0.02, z, s * 0.38, s * 0.36, s * 0.38, '#ece0c6', 0);
        gbGlaze.add(P.dome, x, y + s * 0.36, z, s * 0.38, s * 0.46, s * 0.38, '#e8bf4e', 0);
        gbGlaze.add(P.minaret, x - s * 0.44, y + 0.02, z - s * 0.14, s * 0.76, s * 0.96, s * 0.76, '#e2b749', 0);
        gbGlaze.add(P.minaret, x + s * 0.44, y + 0.02, z - s * 0.14, s * 0.76, s * 0.96, s * 0.76, '#e2b749', 0);
        addCourtyardCluster(gbMatte, gbGlaze, P, x, y, z, s * 1.05, 5, MUD, GOLD_DOME, rng);
        for (let k = 0; k < 5; k++) {
          const a = k * 1.25 + 0.1;
          const px = x + Math.cos(a) * s * 1.38, pz = z + Math.sin(a) * s * 1.38;
          addDatePalm(gbFoliage, gbMatte, P, px, terrain.elevationAt(px, pz), pz, s * 0.56, rng);
        }
      } else if (c.landmark === 'basra_port') {
        // Basra: Shatt al-Arab port domes, timber-warm khan, lush date palms & nearby harbor dhows!
        gbMatte.add(P.drum, x, y - 0.02, z, s * 0.44, s * 0.34, s * 0.44, '#e0cda6', 0);
        gbGlaze.add(P.dome, x, y + s * 0.31, z, s * 0.40, s * 0.42, s * 0.40, '#328294', 0);
        gbMatte.add(P.minaret, x - s * 0.52, y - 0.02, z - s * 0.18, s * 0.82, s * 0.98, s * 0.82, '#d8be8f', 0);
        addCourtyardCluster(gbMatte, gbGlaze, P, x, y, z, s * 1.08, 7, MUD, LAPIS_DOME, rng);
        for (let k = 0; k < 8; k++) {
          const a = k * 0.78 + 0.2;
          const px = x + Math.cos(a) * s * (1.25 + (k % 2) * 0.45);
          const pz = z + Math.sin(a) * s * (1.25 + (k % 2) * 0.45);
          addDatePalm(gbFoliage, gbMatte, P, px, terrain.elevationAt(px, pz), pz, s * 0.65, rng);
        }
      } else if (c.landmark === 'marsh_mudhif') {
        // Amarah (Maysan): River town paired with arched reed Mudhif halls & palm-lined marsh channels
        gbMatte.add(P.mudhif, x, y - 0.02, z, s * 0.82, s * 0.62, s * 0.72, '#c8ac6d', 0.35);
        gbMatte.add(P.mudhif, x + s * 0.65, y - 0.02, z + s * 0.42, s * 0.54, s * 0.44, s * 0.52, '#bfa060', -0.4);
        addCourtyardCluster(gbMatte, gbGlaze, P, x - s * 0.2, y, z - s * 0.15, s * 0.92, 5, MUD, LAPIS_DOME, rng);
        for (let k = 0; k < 5; k++) {
          const a = k * 1.25;
          const px = x + Math.cos(a) * s * 1.35, pz = z + Math.sin(a) * s * 1.35;
          addDatePalm(gbFoliage, gbMatte, P, px, terrain.elevationAt(px, pz), pz, s * 0.58, rng);
        }
      } else if (c.style === 'kurdish') {
        // Duhok, Sulaymaniyah, Halabja: Terraced Kurdish hillside stone-and-plaster clusters + slender tower + cypress/orchards
        gbMatte.add(P.tell, x, y - 0.08, z, s * 1.05, s * 0.34, s * 0.95, '#bfb5a2', 0);
        gbMatte.add(P.drum, x, y + s * 0.18, z, s * 0.36, s * 0.34, s * 0.36, '#e3dac8', 0);
        gbGlaze.add(P.dome, x, y + s * 0.50, z, s * 0.32, s * 0.34, s * 0.32, '#437e8f', 0);
        gbMatte.add(P.minaret, x + s * 0.42, y + s * 0.12, z - s * 0.22, s * 0.76, s * 0.88, s * 0.76, '#d9cfbc', 0);
        addCourtyardCluster(gbMatte, gbGlaze, P, x, y + 0.04, z, s * 1.02, 6, STONE, null, rng);
        for (let k = 0; k < 5; k++) {
          const a = k * 1.25 + 0.3;
          const px = x + Math.cos(a) * s * 1.35, pz = z + Math.sin(a) * s * 1.35;
          addKurdishTree(gbFoliage, gbMatte, P, px, terrain.elevationAt(px, pz), pz, s * 0.68, k % 2 ? 'cypress' : 'orchard', rng);
        }
      } else {
        // Kirkuk, Tikrit, Baqubah, Ramadi, Kut, Diwaniyah, Samawah, Nasiriyah: authentic domed Mesopotamian river towns!
        gbMatte.add(P.drum, x, y - 0.02, z, s * 0.38, s * 0.34, s * 0.38, '#dfca9f', 0);
        gbGlaze.add(P.dome, x, y + s * 0.31, z, s * 0.34, s * 0.38, s * 0.34, c.idx === 16 ? '#c99b52' : '#327b94', 0);
        gbMatte.add(P.minaret, x - s * 0.42, y - 0.02, z - s * 0.16, s * 0.75, s * 0.90, s * 0.75, '#d5bc8d', 0);
        addCourtyardCluster(gbMatte, gbGlaze, P, x, y, z, s * 0.98, 5, MUD, LAPIS_DOME, rng);
        for (let k = 0; k < 4; k++) {
          const a = k * 1.55 + 0.4;
          const px = x + Math.cos(a) * s * 1.32, pz = z + Math.sin(a) * s * 1.32;
          addDatePalm(gbFoliage, gbMatte, P, px, terrain.elevationAt(px, pz), pz, s * 0.56, rng);
        }
      }
    }

    // --- 2. Build Standalone Real-World Iconic Landmarks ---
    for (let i = 0; i < GEO.SITES.length; i++) {
      const st = GEO.SITES[i];
      const rng = makeRng(4409 + i * 197);
      const x = st.x, z = st.z;
      const y = Math.max(0.22, terrain.elevationAt(x, z));

      if (st.kind === 'malwiya') {
        // Great Spiral Minaret of Samarra (continuous helical ramp!)
        const s = 1.95;
        addShadowDisc(x, z, s * 1.1);
        gbMatte.add(P.ziggTier, x, y - 0.04, z, s * 0.95, s * 0.24, s * 0.95, '#ccb07f', 0);
        gbMatte.add(P.malwiyaCore, x, y + s * 0.20, z, s * 0.78, s * 1.28, s * 0.78, '#d9bf8e', 0);
        gbMatte.add(P.malwiyaRamp, x, y + s * 0.20, z, s * 0.78, s * 1.28, s * 0.78, '#c5a570', 0);
        gbMatte.add(P.dome, x, y + s * 1.46, z, s * 0.17, s * 0.22, s * 0.17, '#e2cb9c', 0);
      } else if (st.kind === 'ctesiphon') {
        // Taq Kasra (Arch of Ctesiphon) — giant parabolic brick barrel vault cleanly east of Baghdad
        const s = 1.38;
        addShadowDisc(x, z, s * 1.0);
        gbMatte.add(P.vault, x, y - 0.04, z, s * 1.12, s * 0.96, s * 0.82, '#c79f6b', 0.35);
        gbMatte.add(P.ziggTier, x - s * 0.68, y - 0.04, z - s * 0.12, s * 0.38, s * 0.66, s * 0.16, '#cfa976', 0.35);
      } else if (st.kind === 'ziggurat') {
        // Great Ziggurat of Ur — 3 sloped battered mud-brick terraces + triple converging grand staircases
        const s = 2.05;
        addShadowDisc(x, z, s * 1.3);
        gbMatte.add(P.ziggTier, x, y - 0.05, z, s * 1.15, s * 0.38, s * 0.92, '#c8a36c', 0.25);
        gbMatte.add(P.ziggTier, x, y + s * 0.32, z, s * 0.82, s * 0.30, s * 0.66, '#d3b079', 0.25);
        gbMatte.add(P.ziggTier, x, y + s * 0.61, z, s * 0.50, s * 0.24, s * 0.42, '#dbb984', 0.25);
        // Central grand stair + two flanking staircases
        gbMatte.add(P.ramp, x, y - 0.02, z + s * 0.68, s * 0.78, s * 0.68, s * 0.68, '#bfa06b', Math.PI / 2);
        gbMatte.add(P.ramp, x - s * 0.52, y - 0.02, z + s * 0.42, s * 0.62, s * 0.55, s * 0.55, '#bfa06b', 0.2);
        gbMatte.add(P.ramp, x + s * 0.52, y - 0.02, z + s * 0.42, s * 0.62, s * 0.55, s * 0.55, '#bfa06b', Math.PI - 0.2);
      } else if (st.kind === 'ancient_tell') {
        // Ancient Uruk (Warka) weathered warm-ochre earthen mound, battered sanctuary & oasis palms
        const s = 1.55;
        addShadowDisc(x, z, s * 1.2);
        gbMatte.add(P.tell, x, y - 0.06, z, s * 1.15, s * 0.46, s * 0.95, '#bc9867', 0.4);
        gbMatte.add(P.ziggTier, x, y + s * 0.30, z, s * 0.52, s * 0.24, s * 0.46, '#cfa973', 0.4);
        gbMatte.add(P.ziggTier, x, y + s * 0.52, z, s * 0.30, s * 0.15, s * 0.28, '#d9b782', 0.4);
        addDatePalm(gbFoliage, gbMatte, P, x + s * 1.05, y, z + s * 0.45, s * 0.55, rng);
        addDatePalm(gbFoliage, gbMatte, P, x - s * 0.95, y, z + s * 0.62, s * 0.48, rng);
      } else if (st.kind === 'waterwheel') {
        // Haditha Euphrates Waterwheels (Na'ur) — curved wooden wheel on arched stone pier
        const s = 1.5;
        addShadowDisc(x, z, s * 0.9);
        gbMatte.add(P.vault, x, y - 0.05, z, s * 0.85, s * 0.45, s * 0.24, '#cfb993', 0.5);
        gbMatte.add(P.wheel, x + s * 0.12, y + s * 0.42, z + s * 0.18, s * 0.92, s * 0.92, s * 0.92, '#7d5b3a', 0.5);
        addDatePalm(gbFoliage, gbMatte, P, x - s * 0.65, y, z + s * 0.4, s * 0.62, rng);
        addDatePalm(gbFoliage, gbMatte, P, x + s * 0.65, y, z - s * 0.35, s * 0.58, rng);
      } else if (st.kind === 'desert_fort') {
        // Al-Ukhaidir Abbasid Desert Palace — curved bastion ring wall on a warm sandstone plinth
        const s = 1.42;
        addShadowDisc(x, z, s * 1.15);
        gbMatte.add(P.tell, x, y - 0.06, z, s * 1.05, s * 0.16, s * 1.05, '#c2a070', 0);
        gbMatte.add(P.ringWall, x, y + 0.02, z, s * 0.82, s * 0.34, s * 0.82, '#cfa976', 0);
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2;
          gbMatte.add(P.drum, x + Math.cos(a) * s * 0.84, y + 0.02, z + Math.sin(a) * s * 0.84, s * 0.13, s * 0.42, s * 0.13, '#c49d6b', a);
        }
        gbMatte.add(P.vault, x, y + 0.04, z, s * 0.46, s * 0.44, s * 0.34, '#d9b98a', 0);
      } else if (st.kind === 'hatra') {
        // Hatra vaulted iwans in the Upper Mesopotamian Jazira
        const s = 1.55;
        addShadowDisc(x, z, s * 1.0);
        gbMatte.add(P.vault, x, y - 0.04, z, s * 0.68, s * 0.62, s * 0.52, '#d5c19b', 0.1);
        gbMatte.add(P.vault, x + s * 0.54, y - 0.04, z + s * 0.08, s * 0.52, s * 0.48, s * 0.44, '#cbb58d', 0.1);
        gbMatte.add(P.ringWall, x + s * 0.2, y - 0.05, z, s * 1.02, s * 0.18, s * 0.96, '#c7b089', 0);
      } else if (st.kind === 'mudhif_cluster') {
        // Marsh Arab curved Mudhif reed halls resting cleanly on separate reed islets + mashhoof canoes!
        const s = 1.25;
        const my = Math.max(0.28, y);
        addShadowDisc(x, z, s * 1.35);
        gbMatte.add(P.tell, x, my - 0.14, z, s * 1.25, s * 0.22, s * 1.05, '#7e7d47', 0.25);
        gbMatte.add(P.mudhif, x - s * 0.15, my, z - s * 0.1, s * 0.78, s * 0.58, s * 0.72, '#caa562', 0.35);
        gbMatte.add(P.mudhif, x + s * 0.92, my - 0.02, z + s * 0.52, s * 0.54, s * 0.42, s * 0.52, '#bd9656', 0.30);
        for (let k = 0; k < 6; k++) {
          const a = k * 1.05 + 0.3;
          addReedClump(gbFoliage, P, x + Math.cos(a) * s * 1.35, my - 0.06, z + Math.sin(a) * s * 1.35, s * 0.76, rng);
        }
        // Slender black-pitched mashhoof canoes gliding beside the reed island
        gbMatte.add(P.hull, x - s * 1.05, 0.22, z + s * 0.55, s * 0.65, s * 0.42, s * 0.42, '#2d2620', 0.65);
        gbMatte.add(P.hull, x + s * 1.45, 0.22, z - s * 0.35, s * 0.56, s * 0.38, s * 0.38, '#382f27', 1.15);
      } else if (st.kind === 'confluence_palms') {
        // Al-Qurnah confluence grove where Tigris meets Euphrates
        for (let k = 0; k < 7; k++) {
          const a = k * 0.9;
          const px = x + Math.cos(a) * (0.7 + (k % 2) * 0.7), pz = z + Math.sin(a) * (0.7 + (k % 2) * 0.7);
          addDatePalm(gbFoliage, gbMatte, P, px, Math.max(0.2, terrain.elevationAt(px, pz)), pz, 0.85, rng);
        }
      }
    }

    // --- 3. Scatter Organic Date Palm Groves, Zagros Mountain Trees & Marsh Reeds across Iraq ---
    const rngEnv = makeRng(90210);
    const densityMult = quality === 'low' ? 0.45 : quality === 'medium' ? 0.75 : 1.0;

    const farFromCities = (x, z, minD) => {
      for (let i = 0; i < cityAnchors.length; i++) {
        if (Math.hypot(x - cityAnchors[i].x, z - cityAnchors[i].z) < minD) return false;
      }
      for (let i = 0; i < GEO.SITES.length; i++) {
        if (Math.hypot(x - GEO.SITES[i].x, z - GEO.SITES[i].z) < minD * 0.8) return false;
      }
      return true;
    };

    // Date palms hugging the Tigris, Euphrates, Diyala, and densely around Basra / Shatt al-Arab
    const palmTarget = Math.round(230 * densityMult);
    let palmsPlaced = 0;
    for (let tries = 0; tries < palmTarget * 12 && palmsPlaced < palmTarget; tries++) {
      const x = 34 + rngEnv() * 130;
      const z = 44 + rngEnv() * 106;
      const g = terrain.sampleGeography(x, z);
      if (g.iraq < 0.6 || g.water > 0.25 || g.sea > 0.1 || g.lush < 0.36) continue;
      if (!farFromCities(x, z, 2.3)) continue;
      addDatePalm(gbFoliage, gbMatte, P, x, g.elev, z, 0.72 + rngEnv() * 0.36, rngEnv);
      palmsPlaced++;
    }

    // Zagros foothill oak, pistachio & cypress trees in Kurdistan & northern valleys (Duhok, Erbil, Sulaymaniyah, Halabja)
    const treeTarget = Math.round(210 * densityMult);
    let treesPlaced = 0;
    for (let tries = 0; tries < treeTarget * 12 && treesPlaced < treeTarget; tries++) {
      const x = 58 + rngEnv() * 72;
      const z = 5 + rngEnv() * 62;
      const g = terrain.sampleGeography(x, z);
      if (g.iraq < 0.55 || g.water > 0.2 || g.elev > 5.3 || g.elev < 1.1) continue;
      if (g.rock < 0.16 && g.lush < 0.28) continue;
      if (!farFromCities(x, z, 2.4)) continue;
      const kind = rngEnv() < 0.32 ? 'cypress' : (g.lush > 0.35 ? 'orchard' : 'oak');
      addKurdishTree(gbFoliage, gbMatte, P, x, g.elev, z, 0.85 + rngEnv() * 0.55, kind, rngEnv);
      treesPlaced++;
    }

    // Southern Marsh golden-olive reed clusters weaving across Hawizeh, Central, and Hammar Marshes!
    const reedTarget = Math.round(310 * densityMult);
    let reedsPlaced = 0;
    for (let tries = 0; tries < reedTarget * 10 && reedsPlaced < reedTarget; tries++) {
      const x = 118 + rngEnv() * 38;
      const z = 104 + rngEnv() * 38;
      const g = terrain.sampleGeography(x, z);
      if (g.iraq < 0.5 || g.marsh < 0.28 || g.sea > 0.15) continue;
      if (!farFromCities(x, z, 2.0)) continue;
      addReedClump(gbFoliage, P, x, Math.max(0.18, g.elev), z, 0.82 + rngEnv() * 0.48, rngEnv);
      reedsPlaced++;
    }

    // Organic wind-carved sandstone outcrops & sparse tamarisk scrub across Western Desert (Anbar, Najaf & Muthanna — ZERO cubes!)
    const desertScrubTarget = Math.round(105 * densityMult);
    let desertPlaced = 0;
    for (let tries = 0; tries < desertScrubTarget * 10 && desertPlaced < desertScrubTarget; tries++) {
      const x = 10 + rngEnv() * 116;
      const z = 56 + rngEnv() * 102;
      const g = terrain.sampleGeography(x, z);
      if (g.iraq < 0.65 || g.desert < 0.42 || g.water > 0.08 || g.lush > 0.22) continue;
      if (!farFromCities(x, z, 3.2)) continue;
      if (rngEnv() < 0.52) {
        // Multi-lobe asymmetric wind-scoured limestone ridge cluster
        const rs = 0.34 + rngEnv() * 0.48;
        const rot = rngEnv() * 6.28;
        const rockCol = rngEnv() < 0.5 ? '#ba9362' : '#ab8353';
        const rockCol2 = '#c5a070';
        gbMatte.add(P.desertRock, x, g.elev - 0.04, z, rs * 1.15, rs * 0.72, rs * 0.92, rockCol, rot);
        if (rngEnv() < 0.72) {
          const ox = Math.cos(rot + 0.5) * rs * 0.82, oz = Math.sin(rot + 0.5) * rs * 0.82;
          gbMatte.add(P.desertRock, x + ox, terrain.elevationAt(x + ox, z + oz) - 0.05, z + oz, rs * 0.68, rs * 0.46, rs * 0.62, rockCol2, rot + 0.8);
        }
      } else {
        // Clustered desert tamarisk / dry steppe scrub tufts
        const ss = 0.22 + rngEnv() * 0.20;
        const c1 = rngEnv() < 0.5 ? '#757d4e' : '#858559';
        const c2 = '#6c7548';
        gbFoliage.add(P.canopy, x, g.elev + ss * 0.14, z, ss * 1.15, ss * 0.50, ss * 0.95, c1, rngEnv() * 6.28);
        gbFoliage.add(P.canopy, x + ss * 0.65, g.elev + ss * 0.10, z - ss * 0.42, ss * 0.75, ss * 0.38, ss * 0.72, c2, rngEnv() * 6.28);
      }
      desertPlaced++;
    }

    const matteMesh = new T.Mesh(gbMatte.build(), mats.matte);
    matteMesh.castShadow = true;
    matteMesh.receiveShadow = true;
    const glazeMesh = new T.Mesh(gbGlaze.build(), mats.glaze);
    glazeMesh.castShadow = true;
    glazeMesh.receiveShadow = true;
    const foliageMesh = new T.Mesh(gbFoliage.build(), mats.foliage);
    foliageMesh.castShadow = true;
    foliageMesh.receiveShadow = true;
    root.add(matteMesh, glazeMesh, foliageMesh);

    // --- 4. Animated River Dhows & Marsh Mashhoofs (slowly gliding on Shatt al-Arab, Tigris & Gulf) ---
    const boats = [];
    const boatPaths = [
      // Shatt al-Arab merchant dhows
      { kind: 'dhow', pts: [[144.8, 127.6], [148.5, 133.5], [152.5, 137.4], [156.8, 141.0]], y: 0.12, speed: 0.022, s: 1.05 },
      { kind: 'dhow', pts: [[158.0, 142.2], [161.2, 146.4], [164.8, 150.2]], y: 0.10, speed: 0.028, s: 1.15 },
      // Tigris merchant boat between Baghdad & Kut
      { kind: 'dhow', pts: [[96.2, 84.0], [100.5, 88.6], [107.0, 92.2], [114.5, 95.8]], y: 0.62, speed: 0.018, s: 0.85 },
      // Marsh mashhoof gliding through Central / Hammar Marshes
      { kind: 'mashhoof', pts: [[134.0, 128.0], [137.5, 126.5], [141.0, 125.6]], y: 0.20, speed: 0.020, s: 0.90 },
      { kind: 'mashhoof', pts: [[144.0, 114.5], [146.5, 116.8], [145.2, 119.8]], y: 0.20, speed: 0.018, s: 0.88 },
    ];

    for (let b = 0; b < boatPaths.length; b++) {
      const bp = boatPaths[b];
      const bg = new SmoothBatch();
      const s = bp.s;
      if (bp.kind === 'dhow') {
        bg.add(P.hull, 0, 0, 0, s, s, s, '#6c4b30', 0);
        bg.add(P.drum, 0, 0.04 * s, 0, 0.02 * s, 0.85 * s, 0.02 * s, '#4c3624', 0);
        bg.add(P.sail, 0, 0.12 * s, 0, s * 0.92, s * 0.92, s * 0.92, '#f2e6cc', 0);
      } else {
        bg.add(P.hull, 0, 0, 0, s * 0.88, s * 0.62, s * 0.56, '#2b241f', 0);
      }
      const mesh = new T.Mesh(bg.build(), mats.matte);
      mesh.castShadow = true;
      root.add(mesh);
      const curve = new T.CatmullRomCurve3(bp.pts.map(([px, pz]) => new T.Vector3(px, Math.max(bp.y, terrain.elevationAt(px, pz) + 0.08), pz)));
      boats.push({ mesh, curve, speed: bp.speed, phase: b * 0.23 });
    }

    function updateBoats(timeSec, reducedMotion) {
      for (let i = 0; i < boats.length; i++) {
        const b = boats[i];
        const t = reducedMotion ? b.phase : (b.phase + timeSec * b.speed) % 1.0;
        const pingPong = t < 0.5 ? t * 2 : (1 - t) * 2;
        const pos = b.curve.getPointAt(pingPong);
        const tan = b.curve.getTangentAt(pingPong);
        b.mesh.position.set(pos.x, pos.y + (reducedMotion ? 0 : Math.sin(timeSec * 2.2 + i) * 0.02), pos.z);
        b.mesh.rotation.y = Math.atan2(-tan.z, tan.x) + (t >= 0.5 ? Math.PI : 0);
      }
    }

    // ---------- Vassalia Gameplay Pieces Layer (Parchment Dice Discs & Gilded Round Iraqi Shields) ----------
    const markersGroup = new T.Group();
    markersGroup.name = 'IraqGameMarkers';
    root.add(markersGroup);

    const texCache = {};
    const DISP = '"Cinzel", Georgia, serif';
    const SANS = '"Alegreya Sans", "Segoe UI", sans-serif';
    const pipsOf = n => 6 - Math.abs(7 - n);

    function makeCanvasTex(w, h, fn) {
      const cv = document.createElement('canvas');
      cv.width = w; cv.height = h;
      fn(cv.getContext('2d'), w, h);
      const tx = new T.CanvasTexture(cv);
      tx.encoding = T.sRGBEncoding;
      return tx;
    }

    function getDiceTex(n) {
      const k = 'd_' + n;
      if (texCache[k]) return texCache[k];
      return (texCache[k] = makeCanvasTex(128, 128, g => {
        const gr = g.createRadialGradient(54, 48, 8, 64, 64, 62);
        gr.addColorStop(0, '#fcf4df');
        gr.addColorStop(1, '#dfc99a');
        g.fillStyle = gr;
        g.beginPath(); g.arc(64, 64, 58, 0, Math.PI * 2); g.fill();
        g.strokeStyle = '#927035'; g.lineWidth = 5;
        g.beginPath(); g.arc(64, 64, 55, 0, Math.PI * 2); g.stroke();
        g.strokeStyle = 'rgba(116,84,34,0.45)'; g.lineWidth = 1.8;
        g.beginPath(); g.arc(64, 64, 48, 0, Math.PI * 2); g.stroke();
        g.fillStyle = (n === 6 || n === 8) ? '#8e1f1f' : '#2b2216';
        g.font = `700 56px ${DISP}`; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(String(n), 64, 58);
        const kP = pipsOf(n);
        for (let i = 0; i < kP; i++) {
          g.beginPath();
          g.arc(64 + (i - (kP - 1) / 2) * 10, 96, 3.2, 0, Math.PI * 2);
          g.fill();
        }
      }));
    }

    // Gilded round Mesopotamian shield matching Vassalia's BADGE_SHAPE.irq = 'round'
    function getShieldTex(count, col, dk, isCap) {
      const k = 's_' + count + '_' + col + '_' + (isCap ? '1' : '0');
      if (texCache[k]) return texCache[k];
      return (texCache[k] = makeCanvasTex(112, 128, g => {
        const cx = 56, cy = 70, R = 42;
        if (isCap) {
          g.beginPath();
          g.moveTo(34, 28); g.lineTo(32, 10); g.lineTo(44, 19);
          g.lineTo(56, 4); g.lineTo(68, 19); g.lineTo(80, 10); g.lineTo(78, 28);
          g.closePath();
          g.fillStyle = '#e7c160'; g.fill();
          g.lineWidth = 2.2; g.strokeStyle = '#33200a'; g.stroke();
        }
        g.save();
        g.shadowColor = 'rgba(0,0,0,0.48)'; g.shadowBlur = 7; g.shadowOffsetY = 2;
        g.beginPath(); g.arc(cx, cy, R + 3, 0, Math.PI * 2); g.fillStyle = '#24180b'; g.fill();
        g.restore();

        const rim = g.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
        rim.addColorStop(0, '#fff2c2'); rim.addColorStop(0.4, '#c79739'); rim.addColorStop(0.8, '#f4d884'); rim.addColorStop(1, '#8c5e17');
        g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fillStyle = rim; g.fill();

        const field = g.createRadialGradient(cx - 10, cy - 12, 4, cx, cy, R - 6);
        field.addColorStop(0, col); field.addColorStop(1, dk || '#2b1a0c');
        g.beginPath(); g.arc(cx, cy, R - 7, 0, Math.PI * 2); g.fillStyle = field; g.fill();
        g.lineWidth = 2; g.strokeStyle = '#f3d47d'; g.stroke();

        g.font = `800 ${String(count).length > 2 ? 32 : 42}px ${SANS}`;
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.lineWidth = 7; g.strokeStyle = 'rgba(20,12,4,0.88)'; g.strokeText(String(count), cx, cy + 1);
        g.fillStyle = '#fff9ec'; g.fillText(String(count), cx, cy + 1);
      }));
    }

    const activeSprites = [];
    function clearMarkers() {
      for (let i = 0; i < activeSprites.length; i++) {
        markersGroup.remove(activeSprites[i]);
        activeSprites[i].material.dispose();
      }
      activeSprites.length = 0;
    }

    // Sync gameplay tokens (dice numbers & army shields) cleanly above real city sites
    function syncMarkers(gameState, optsM) {
      clearMarkers();
      if (!gameState || !gameState.pv) return;
      const showNums = !!(optsM && optsM.showNums);
      const showPieces = optsM && optsM.showPieces !== undefined ? optsM.showPieces : true;
      if (!showPieces) return;

      for (let i = 0; i < cityAnchors.length; i++) {
        const a = cityAnchors[i];
        const pv = gameState.pv[i];
        if (!pv) continue;
        if (pv.o < 0) {
          if (pv.num > 0) {
            const mat = new T.SpriteMaterial({ map: getDiceTex(pv.num), sizeAttenuation: false, transparent: true, depthTest: false });
            const sp = new T.Sprite(mat);
            sp.scale.set(0.019, 0.019, 1);
            sp.position.set(a.x, a.y + a.s * 1.55 + 1.15, a.z);
            sp.renderOrder = 10;
            markersGroup.add(sp);
            activeSprites.push(sp);
          }
        } else {
          const fac = gameState.f && gameState.f[pv.o];
          if (!fac) continue;
          const isCap = fac.cap === i;
          const mat = new T.SpriteMaterial({ map: getShieldTex(pv.a, fac.col, fac.dk, isCap), sizeAttenuation: false, transparent: true, depthTest: false });
          const sp = new T.Sprite(mat);
          const h = isCap ? 0.030 : 0.025;
          sp.scale.set(h * (112 / 128), h, 1);
          sp.position.set(a.x, a.y + a.s * 1.7 + 1.35, a.z);
          sp.renderOrder = 11;
          markersGroup.add(sp);
          activeSprites.push(sp);

          if (showNums && pv.num > 0) {
            const dm = new T.SpriteMaterial({ map: getDiceTex(pv.num), sizeAttenuation: false, transparent: true, depthTest: false });
            const ds = new T.Sprite(dm);
            ds.scale.set(0.018, 0.018, 1);
            ds.position.set(a.x - 2.2, a.y + a.s * 1.2 + 0.7, a.z + 1.4);
            ds.renderOrder = 10;
            markersGroup.add(ds);
            activeSprites.push(ds);
          }
        }
      }
    }

    function dispose() {
      clearMarkers();
      for (const k in texCache) texCache[k].dispose();
      matteMesh.geometry.dispose();
      glazeMesh.geometry.dispose();
      foliageMesh.geometry.dispose();
      mats.matte.dispose();
      mats.glaze.dispose();
      mats.foliage.dispose();
      mats.aoMat.dispose();
      mats.aoTex.dispose();
      aoGeo.dispose();
      for (let i = 0; i < boats.length; i++) boats[i].mesh.geometry.dispose();
      for (const k in P) P[k].dispose();
    }

    return {
      root,
      cityAnchors,
      updateBoats,
      syncMarkers,
      clearMarkers,
      dispose,
    };
  }

  global.IRAQ_CITIES = {
    buildCitiesAndLandmarks,
  };
})(typeof window !== 'undefined' ? window : globalThis);
