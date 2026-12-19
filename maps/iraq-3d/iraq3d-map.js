// iraq3d-map.js — Vassalia-compatible 3D Map Engine for Iraq (MAPS.irq).
// Implements the full V3 renderer contract used by js/ui.js, js/guide.js, and js/easy.js,
// and exposes Iraq3DMap.create(...) for standalone preview plus Iraq3DMap.attachToVassalia()
// for zero-conflict plug-in integration on main.
(function (global) {
  'use strict';

  const T = global.THREE;
  const GEO = global.IRAQ_GEO;
  const TERRAIN = global.IRAQ_TERRAIN;
  const CITIES = global.IRAQ_CITIES;

  // Vassalia declares MAPS, MAPD, S, V3, CFG, LBL, MINI, reduce, showNums, qualityNow as top-level const/let
  // lexical bindings (not properties on window), so resolve lexical scope first with window fallback.
  const getV3 = () => (typeof V3 !== 'undefined' ? V3 : global.V3);
  const getMAPS = () => (typeof MAPS !== 'undefined' ? MAPS : global.MAPS);
  const getMAPD = () => (typeof MAPD !== 'undefined' ? MAPD : global.MAPD);
  const getS = () => (typeof S !== 'undefined' ? S : global.S);
  const getCFG = () => (typeof CFG !== 'undefined' ? CFG : global.CFG);
  const getLBL = () => (typeof LBL !== 'undefined' ? LBL : global.LBL);
  const getMINI = () => (typeof MINI !== 'undefined' ? MINI : global.MINI);
  const getReduce = () => (typeof reduce !== 'undefined' ? !!reduce : !!global.reduce);
  const getShowNums = () => (typeof showNums !== 'undefined' ? !!showNums : !!global.showNums);
  const getQualityNow = () => (typeof qualityNow === 'function' ? qualityNow() : (typeof global.qualityNow === 'function' ? global.qualityNow() : 'high'));
  const getHatchMap = () => (typeof hatchMap === 'function' ? hatchMap() : (typeof global.hatchMap === 'function' ? global.hatchMap() : null));
  const callPickTerr = p => {
    if (typeof pickTerr === 'function') pickTerr(p);
    else if (typeof global.pickTerr === 'function') global.pickTerr(p);
  };

  const HATCH_COLS = ['#2fe0a8', '#ff3b22', '#38b6ff']; // settle (green), attack (red), march (blue)
  const GOLD_COL = '#ffc21a';
  const HOVER_COL = '#fff5d6';

  // Painted warm Mesopotamian sky dome so low oblique views over the Zagros or marshes
  // frame against a warm golden-hour atmospheric gradient instead of flat void.
  function createSkyDome() {
    const geo = new T.SphereGeometry(620, 32, 20);
    const mat = new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: {
        uZenith: { value: new T.Color('#477399').convertSRGBToLinear() },
        uMid: { value: new T.Color('#9cb4c2').convertSRGBToLinear() },
        uHorizon: { value: new T.Color('#d2c2a3').convertSRGBToLinear() },
        uSunGlow: { value: new T.Color('#f7dca0').convertSRGBToLinear() },
        uSunDir: { value: new T.Vector3(-0.66, 0.36, -0.56).normalize() },
      },
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        precision mediump float;
        uniform vec3 uZenith, uMid, uHorizon, uSunGlow, uSunDir;
        varying vec3 vDir;
        void main() {
          float h = clamp(vDir.y, 0.0, 1.0);
          vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.28, h));
          col = mix(col, uZenith, smoothstep(0.22, 0.85, h));
          float sunDot = max(dot(normalize(vDir), uSunDir), 0.0);
          col += uSunGlow * pow(sunDot, 10.0) * 0.22;
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }
      `,
    });
    const mesh = new T.Mesh(geo, mat);
    mesh.position.set(85, -10, 85);
    mesh.renderOrder = -10;
    return mesh;
  }

  function create(options) {
    const opts = options || {};
    const container = opts.container;
    const labelLayer = opts.labelLayer || null;
    const allMaps = getMAPS();
    const mapd = opts.mapd || (allMaps && allMaps.irq);
    if (!mapd) throw new Error('Iraq3DMap requires MAPS.irq (load js/maps.js first).');
    if (!T) throw new Error('Iraq3DMap requires THREE (load js/vendor/three-r14x-orbit.js first).');

    const quality = opts.quality || 'high';
    const onPick = typeof opts.onPick === 'function' ? opts.onPick : null;
    const onHover = typeof opts.onHover === 'function' ? opts.onHover : null;

    // ---------- Renderer, Scene, Warm Painterly Lighting, OrbitControls ----------
    const canvas = opts.canvas || document.createElement('canvas');
    if (!opts.canvas && container) {
      canvas.className = 'iraq3d-canvas';
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', 'Three-dimensional painterly map of Iraq with its 19 governorates, Tigris and Euphrates rivers, southern marshes, Zagros foothills, and western desert.');
      container.appendChild(canvas);
    }

    const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!opts.preserveDrawingBuffer });
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.98;
    renderer.setPixelRatio(Math.min(quality === 'low' ? 1 : quality === 'medium' ? 1.5 : 2, global.devicePixelRatio || 1));

    const shadowSz = quality === 'low' ? 0 : quality === 'medium' ? 1024 : 2048;
    renderer.shadowMap.enabled = shadowSz > 0;
    renderer.shadowMap.type = T.PCFSoftShadowMap;

    const scene = new T.Scene();
    const bgCol = new T.Color('#c8ba9f').convertSRGBToLinear();
    scene.background = bgCol;
    scene.fog = new T.Fog(bgCol, 265, 660);

    const camera = new T.PerspectiveCamera(35, 1.6, 0.8, 1200);

    const sky = createSkyDome();
    scene.add(sky);

    const hemi = new T.HemisphereLight(new T.Color('#e8f1f6').convertSRGBToLinear(), new T.Color('#8a6f4c').convertSRGBToLinear(), 0.62);
    scene.add(hemi);

    const sun = new T.DirectionalLight(new T.Color('#ffe5ba').convertSRGBToLinear(), 1.42);
    sun.position.set(85 - 92, 118, 85 - 78);
    sun.target.position.set(85, 0, 85);
    if (shadowSz > 0) {
      sun.castShadow = true;
      sun.shadow.mapSize.set(shadowSz, shadowSz);
      sun.shadow.bias = -0.0006;
      sun.shadow.normalBias = 0.25;
      Object.assign(sun.shadow.camera, { left: -125, right: 125, top: 125, bottom: -125, near: 10, far: 360 });
      sun.shadow.camera.updateProjectionMatrix();
    }
    scene.add(sun, sun.target);

    const fill = new T.DirectionalLight(new T.Color('#8cb2db').convertSRGBToLinear(), 0.30);
    fill.position.set(170, 52, 165);
    scene.add(fill);

    // ---------- Build Continuous Sculpted Terrain, Rivers, Marshes, Borders & Real Cities ----------
    const terrain = TERRAIN.createTerrainSystem(mapd, { quality });
    const cities = CITIES.buildCitiesAndLandmarks(terrain, { quality });

    const root = new T.Group();
    root.name = 'Iraq3DRoot';
    root.add(terrain.terrainMesh, terrain.waterGroup, terrain.bordersGroup, terrain.highlightGroup, cities.root);
    scene.add(root);

    // Expanding conquest / settle / guided-mode pulse rings
    const fxRings = [];
    const ringGeo = new T.RingGeometry(0.76, 1.0, 48);
    ringGeo.rotateX(-Math.PI / 2);

    // ---------- OrbitControls (matches Vassalia's pan/rotate/zoom ergonomics) ----------
    const controls = new T.OrbitControls(camera, canvas);
    controls.enableDamping = true;
    controls.dampingFactor = 0.11;
    controls.screenSpacePanning = false;
    controls.minPolarAngle = 0.26;
    controls.maxPolarAngle = 1.24;
    controls.minDistance = 16;
    controls.maxDistance = 300;
    controls.rotateSpeed = 0.58;
    controls.zoomSpeed = 0.92;
    controls.mouseButtons = { LEFT: T.MOUSE.PAN, MIDDLE: T.MOUSE.DOLLY, RIGHT: T.MOUSE.ROTATE };
    controls.touches = { ONE: T.TOUCH.PAN, TWO: T.TOUCH.DOLLY_ROTATE };
    controls.addEventListener('change', () => {
      const t = controls.target;
      t.x = Math.max(-10, Math.min(terrain.W + 10, t.x));
      t.z = Math.max(-10, Math.min(terrain.H + 10, t.z));
      t.y = Math.max(0, Math.min(8, t.y));
    });

    let flyAnim = null;
    controls.addEventListener('start', () => { flyAnim = null; });

    // ---------- State & Options ----------
    const st = {
      on: true,
      ok: true,
      built: mapd.id,
      view: opts.view || 'immersive', // 'immersive' | 'political'
      showBorders: opts.showBorders !== false,
      showLabels: opts.showLabels !== false,
      showGeoLabels: opts.showGeoLabels !== false,
      showPieces: opts.showPieces !== false,
      showNums: !!opts.showNums,
      reducedMotion: !!opts.reducedMotion,
      hovered: -1,
      selected: -1,
      gameState: null,
      hatch: null,
      homeDist: 165,
      rafId: 0,
      lastTime: 0,
    };

    // ---------- Accurate 3D Terrain Raycast Picking ----------
    const ray = new T.Raycaster();
    const ndc = new T.Vector2();

    function pickAtClient(clientX, clientY) {
      const r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return -1;
      ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      const hits = ray.intersectObject(terrain.terrainMesh, false);
      if (!hits.length) return -1;
      const pt = hits[0].point;
      return terrain.provinceAt(pt.x, pt.z);
    }

    function pick(e) {
      return e ? pickAtClient(e.clientX, e.clientY) : -1;
    }

    let downPt = null;
    let hoverRaf = 0;
    let lastMove = null;
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    canvas.addEventListener('pointerdown', e => { downPt = [e.clientX, e.clientY]; });
    canvas.addEventListener('pointerup', e => {
      if (downPt && Math.hypot(e.clientX - downPt[0], e.clientY - downPt[1]) < 6) {
        const p = pick(e);
        if (onPick) onPick(p, e);
        else if (opts.vassaliaBound) callPickTerr(p);
      }
      downPt = null;
    });
    canvas.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse' || e.buttons) return;
      lastMove = { clientX: e.clientX, clientY: e.clientY };
      if (hoverRaf) return;
      hoverRaf = requestAnimationFrame(() => {
        hoverRaf = 0;
        if (!lastMove) return;
        const p = pickAtClient(lastMove.clientX, lastMove.clientY);
        if (p !== st.hovered) {
          st.hovered = p;
          canvas.style.cursor = p >= 0 ? 'pointer' : 'grab';
          if (onHover) onHover(p, lastMove);
          sync();
        }
      });
    });
    canvas.addEventListener('pointerleave', () => {
      if (st.hovered !== -1) {
        st.hovered = -1;
        canvas.style.cursor = 'grab';
        if (onHover) onHover(-1, null);
        sync();
      }
    });

    // ---------- Camera Projection, Framing & Guided-Mode Fly-To ----------
    const _pv = new T.Vector3();
    function projectWorld(wx, wy, wz) {
      _pv.set(wx, wy, wz).project(camera);
      if (_pv.z > 1 || _pv.z < -1) return null;
      return [(_pv.x + 1) * 0.5 * canvas.clientWidth, (1 - _pv.y) * 0.5 * canvas.clientHeight, _pv.z];
    }

    // Matches Vassalia's V3.project(i, lift): projects the province's REAL city position!
    function project(i, lift) {
      const a = cities.cityAnchors[i];
      if (!a) return null;
      return projectWorld(a.x, a.y + (lift || 0) + a.s * 0.9, a.z);
    }

    function zoomFactor() {
      return st.homeDist / Math.max(1, camera.position.distanceTo(controls.target));
    }

    const _groundPlane = new T.Plane(new T.Vector3(0, 1, 0), -0.6);
    const _hitPt = new T.Vector3();
    function footprint() {
      const out = [];
      const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      for (let i = 0; i < corners.length; i++) {
        ndc.set(corners[i][0], corners[i][1]);
        ray.setFromCamera(ndc, camera);
        if (ray.ray.intersectPlane(_groundPlane, _hitPt)) out.push([_hitPt.x, _hitPt.z]);
        else {
          const d = ray.ray.direction;
          out.push([camera.position.x + d.x * 500, camera.position.z + d.z * 500]);
        }
      }
      return out;
    }

    function reset(instant) {
      const preset = GEO.CAMERA_PRESETS.overview;
      const t = new T.Vector3(preset.target[0], preset.target[1], preset.target[2]);
      const p = new T.Vector3(preset.position[0], preset.position[1], preset.position[2]);
      // Adjust distance slightly for narrow portrait/laptop aspect ratios so all 19 governorates fit comfortably
      const aspect = camera.aspect || 1.6;
      if (aspect < 1.35) {
        const off = p.clone().sub(t).multiplyScalar(1.35 / Math.max(0.65, aspect));
        p.copy(t).add(off);
      }
      st.homeDist = p.distanceTo(t);
      if (instant || st.reducedMotion) {
        controls.target.copy(t);
        camera.position.copy(p);
        controls.update();
        camera.updateMatrixWorld();
        flyAnim = null;
      } else {
        flyAnim = {
          fromT: controls.target.clone(),
          toT: t,
          fromP: camera.position.clone(),
          toP: p,
          t0: performance.now(),
          dur: 720,
        };
      }
    }

    function flyTo(presetKey, instant) {
      const pr = GEO.CAMERA_PRESETS[presetKey];
      if (!pr) return;
      const toT = new T.Vector3(pr.target[0], pr.target[1], pr.target[2]);
      const toP = new T.Vector3(pr.position[0], pr.position[1], pr.position[2]);
      if (instant || st.reducedMotion) {
        controls.target.copy(toT);
        camera.position.copy(toP);
        controls.update();
        flyAnim = null;
      } else {
        flyAnim = {
          fromT: controls.target.clone(),
          toT,
          fromP: camera.position.clone(),
          toP,
          t0: performance.now(),
          dur: 780,
        };
      }
    }

    function focus(p, x, z) {
      let tx = x, ty = 0.8, tz = z;
      if (p >= 0 && cities.cityAnchors[p]) {
        const a = cities.cityAnchors[p];
        tx = a.x; ty = Math.min(3.5, a.y); tz = a.z;
      }
      if (tx === undefined || tz === undefined) return;
      const toT = new T.Vector3(tx, ty, tz);
      const off = camera.position.clone().sub(controls.target);
      const toP = toT.clone().add(off);
      if (st.reducedMotion) {
        controls.target.copy(toT);
        camera.position.copy(toP);
        controls.update();
        flyAnim = null;
      } else {
        flyAnim = {
          fromT: controls.target.clone(),
          toT,
          fromP: camera.position.clone(),
          toP,
          t0: performance.now(),
          dur: 540,
        };
      }
    }

    function zoomBy(f) {
      const t = controls.target;
      const off = camera.position.clone().sub(t);
      const d = Math.max(controls.minDistance, Math.min(controls.maxDistance, off.length() * f));
      camera.position.copy(t).add(off.setLength(d));
      controls.update();
    }

    function turn(a) {
      const t = controls.target;
      const off = camera.position.clone().sub(t);
      off.applyAxisAngle(new T.Vector3(0, 1, 0), a);
      camera.position.copy(t).add(off);
      controls.update();
    }

    function pan(dx, dz) {
      const fwd = new T.Vector3();
      camera.getWorldDirection(fwd);
      fwd.y = 0; fwd.normalize();
      const right = new T.Vector3(-fwd.z, 0, fwd.x);
      const d = camera.position.distanceTo(controls.target) * 0.08;
      const move = right.multiplyScalar(dx * d).add(fwd.multiplyScalar(-dz * d));
      camera.position.add(move);
      controls.target.add(move);
      controls.update();
    }

    // ---------- Expanding Ring / Conquest Burst (Vassalia V3.ring & V3.burst) ----------
    function ring(i, col, scale, dur) {
      const a = cities.cityAnchors[i];
      if (!a) return;
      const mat = new T.MeshBasicMaterial({
        color: new T.Color(col || GOLD_COL),
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
        side: T.DoubleSide,
      });
      const m = new T.Mesh(ringGeo, mat);
      m.position.set(a.x, a.y + 0.16, a.z);
      m.renderOrder = 9;
      root.add(m);
      fxRings.push({
        mesh: m,
        mat,
        t0: performance.now(),
        dur: ((dur || 1.1) * (st.reducedMotion ? 0.5 : 1)) * 1000,
        maxR: (scale || 1.2) * 5.2,
      });
    }

    function burst(i, col, scale) {
      ring(i, col || GOLD_COL, scale || 1.35, 1.25);
    }

    // ---------- Painterly Cartographic HTML Labels (Real Cities + Provinces + Physical Features) ----------
    const cityLabelEls = [];
    const geoLabelEls = [];
    function buildLabels() {
      if (!labelLayer) return;
      labelLayer.innerHTML = '';
      cityLabelEls.length = 0;
      geoLabelEls.length = 0;

      // Subtle italic regional geography labels (Tigris, Euphrates, Zagros Foothills, Southern Marshes, Western Desert)
      for (let i = 0; i < GEO.GEO_LABELS.length; i++) {
        const gl = GEO.GEO_LABELS[i];
        const el = document.createElement('div');
        el.className = 'iq-geo-lbl iq-geo-' + gl.kind;
        el.textContent = gl.text;
        el.dataset.rot = String(gl.rot || 0);
        labelLayer.appendChild(el);
        geoLabelEls.push({ el, gl, y: terrain.elevationAt(gl.x, gl.z) + 0.4 });
      }

      // Real city + governorate labels anchored strictly at each city's true geographic location!
      for (let i = 0; i < cities.cityAnchors.length; i++) {
        const a = cities.cityAnchors[i];
        const c = a.city;
        const el = document.createElement('div');
        el.className = 'iq-city-lbl tier-' + c.tier;
        const showProv = c.city !== c.pName;
        el.innerHTML = `<span class="iq-dot"></span><span class="iq-cname">${c.city}</span>${showProv ? `<span class="iq-pname">${c.pName}</span>` : ''}`;
        labelLayer.appendChild(el);
        cityLabelEls.push({ el, anchor: a, idx: i });
      }
    }

    function updateLabels() {
      if (!labelLayer) return;
      const zf = zoomFactor();
      const showCities = st.showLabels;
      const showGeo = st.showGeoLabels && st.view !== 'political';
      const placed = [];

      // Place physical geography labels
      for (let i = 0; i < geoLabelEls.length; i++) {
        const item = geoLabelEls[i];
        if (!showGeo) { item.el.style.opacity = '0'; continue; }
        const pr = projectWorld(item.gl.x, item.y, item.gl.z);
        if (!pr) { item.el.style.opacity = '0'; continue; }
        const rot = item.gl.rot || 0;
        item.el.style.transform = `translate3d(${pr[0].toFixed(1)}px, ${pr[1].toFixed(1)}px, 0) translate(-50%, -50%) rotate(${rot}deg)`;
        item.el.style.opacity = zf > 2.8 ? '0.45' : '0.82';
      }

      // Priority-sorted city labels (selected/hovered first, then key cities, major cities, then regional/towns)
      const tierRank = { key: 3, major: 2, regional: 1, town: 0 };
      const order = cityLabelEls.slice().sort((a, b) => {
        const pa = (a.idx === st.selected ? 20 : 0) + (a.idx === st.hovered ? 15 : 0) + tierRank[a.anchor.city.tier];
        const pb = (b.idx === st.selected ? 20 : 0) + (b.idx === st.hovered ? 15 : 0) + tierRank[b.anchor.city.tier];
        return pb - pa;
      });

      const cw = canvas.clientWidth, ch = canvas.clientHeight;
      for (let i = 0; i < order.length; i++) {
        const item = order[i];
        if (!showCities) { item.el.style.opacity = '0'; continue; }
        const a = item.anchor;
        const pr = projectWorld(a.x, a.y + 0.15, a.z);
        if (!pr || pr[0] < -30 || pr[1] < -20 || pr[0] > cw + 30 || pr[1] > ch + 20) {
          item.el.style.opacity = '0';
          continue;
        }
        const bw = (item.el.offsetWidth || (item.anchor.city.tier === 'key' ? 82 : 70)) + 4;
        const bh = (item.el.offsetHeight || 20) + 2;
        let x = pr[0];
        let y = pr[1] + 9;
        const collides = (cx, cy) => {
          for (let j = 0; j < placed.length; j++) {
            const o = placed[j];
            if (Math.abs(cx - o[0]) < (bw + o[2]) * 0.48 && Math.abs(cy - o[1]) < (bh + o[3]) * 0.52) return true;
          }
          return false;
        };
        let hit = collides(x, y);
        // Try nudging cleanly around the city dot before hiding, so all 19 capitals stay legible in overview!
        const nudges = [
          [-34, 6], [34, 6], [0, 20], [0, -20], [26, 16], [-26, 16], [38, -12], [-38, -12], [0, 32],
        ];
        if (hit) {
          for (let n = 0; n < nudges.length; n++) {
            const nx = x + nudges[n][0], ny = y + nudges[n][1];
            if (!collides(nx, ny)) { x = nx; y = ny; hit = false; break; }
          }
        }
        const mustShow = item.idx === st.selected || item.idx === st.hovered || item.anchor.city.tier === 'key' || zf > 1.75;
        if (hit && !mustShow) {
          item.el.style.opacity = '0';
          continue;
        }
        placed.push([x, y, bw, bh]);
        item.el.classList.toggle('is-sel', item.idx === st.selected);
        item.el.classList.toggle('is-hov', item.idx === st.hovered);
        item.el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, 0)`;
        item.el.style.opacity = '1';
      }
    }

    // ---------- Sync Live Vassalia State (or Preview State) into Painterly Wash, Borders & Pieces ----------
    function sync(externalState, externalHatch) {
      const S = externalState !== undefined ? externalState : (st.gameState || (opts.vassaliaBound ? getS() : null));
      if (externalState !== undefined) st.gameState = externalState;
      const hatch = externalHatch !== undefined ? externalHatch : (st.hatch || (opts.vassaliaBound ? getHatchMap() : null));
      if (externalHatch !== undefined) st.hatch = externalHatch;

      const pol = st.view === 'political';
      terrain.setPolitical(pol);
      const sel = S && typeof S.sel === 'number' ? S.sel : st.selected;
      st.selected = sel;

      const states = new Array(terrain.NP);
      for (let i = 0; i < terrain.NP; i++) {
        const pv = S && S.pv ? S.pv[i] : null;
        const fac = pv && pv.o >= 0 && S.f ? S.f[pv.o] : null;
        const hm = hatch ? hatch[i] : -1;
        const isSel = i === sel;
        const isHov = i === st.hovered;

        let hiCol = null;
        let hiOp = 0;
        let hiPulse = false;
        if (isSel) { hiCol = GOLD_COL; hiOp = 0.96; hiPulse = true; }
        else if (hm >= 0) { hiCol = HATCH_COLS[hm] || HATCH_COLS[0]; hiOp = hm === 0 ? 0.86 : 0.94; hiPulse = true; }
        else if (isHov) { hiCol = HOVER_COL; hiOp = 0.65; hiPulse = false; }

        states[i] = {
          ownerCol: fac ? fac.col : null,
          highlightCol: hiCol,
          unsettled: !!(pv && pv.un > 0),
          selected: isSel,
          hovered: isHov,
        };

        const ph = terrain.provHighlights[i];
        if (ph) {
          if (hiCol) ph.targetCol.set(hiCol);
          ph.targetOp = hiOp;
          ph.pulse = hiPulse;
        }
      }

      terrain.paintOverlay(states, pol);
      cities.syncMarkers(S, { showNums: st.showNums, showPieces: st.showPieces });
      updateLabels();
    }

    // ---------- Resize & Animation Loop ----------
    function resize() {
      const host = (opts.vassaliaBound && document.getElementById('mapwrap')) || container || canvas.parentElement;
      const w = (host && host.clientWidth) || global.innerWidth || 1280;
      const h = (host && host.clientHeight) || global.innerHeight || 720;
      renderer.setSize(w, h, false);
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      updateLabels();
    }

    let lastCamSig = '';
    let snapFrames = opts.preserveDrawingBuffer ? 6 : 0;
    function frame(now) {
      if (!st.on) { st.rafId = 0; return; }
      if (snapFrames > 0) {
        snapFrames--;
        if (snapFrames > 0) st.rafId = requestAnimationFrame(frame);
        else st.rafId = 0;
      } else {
        st.rafId = requestAnimationFrame(frame);
      }
      const tSec = now * 0.001;
      terrain.updateTime(tSec, st.reducedMotion);
      cities.updateBoats(tSec, st.reducedMotion);

      // Smooth guided fly-to camera animation
      if (flyAnim) {
        const a = Math.min(1, (now - flyAnim.t0) / flyAnim.dur);
        const e = a * a * (3 - 2 * a);
        controls.target.lerpVectors(flyAnim.fromT, flyAnim.toT, e);
        camera.position.lerpVectors(flyAnim.fromP, flyAnim.toP, e);
        if (a >= 1) flyAnim = null;
      }

      // Smooth highlight ribbon pulse
      const pulse = st.reducedMotion ? 0.85 : (0.64 + 0.36 * Math.sin(now / 260));
      for (let i = 0; i < terrain.provHighlights.length; i++) {
        const ph = terrain.provHighlights[i];
        ph.mat.color.lerp(ph.targetCol, 0.22);
        const wantOp = ph.targetOp * (ph.pulse ? pulse : 1);
        ph.mat.opacity += (wantOp - ph.mat.opacity) * 0.22;
        ph.mesh.visible = ph.mat.opacity > 0.015;
      }

      // Expanding settle / conquest pulse rings
      for (let i = fxRings.length - 1; i >= 0; i--) {
        const r = fxRings[i];
        const a = (now - r.t0) / r.dur;
        if (a >= 1) {
          root.remove(r.mesh);
          r.mat.dispose();
          fxRings.splice(i, 1);
        } else {
          const sc = 0.8 + a * r.maxR;
          r.mesh.scale.setScalar(sc);
          r.mat.opacity = 0.9 * (1 - a) * (1 - a);
        }
      }

      controls.update();
      renderer.render(scene, camera);

      const sig = camera.matrixWorld.elements[12].toFixed(2) + ',' + camera.matrixWorld.elements[13].toFixed(2) + ',' + camera.matrixWorld.elements[14].toFixed(2) + ',' + camera.matrixWorld.elements[0].toFixed(3) + ',' + camera.aspect.toFixed(3);
      if (sig !== lastCamSig) {
        lastCamSig = sig;
        updateLabels();
        if (opts.vassaliaBound) {
          const lbl = getLBL();
          const mini = getMINI();
          if (lbl) lbl.place(project, zoomFactor());
          if (mini) mini.view();
          const zl = document.getElementById('zLbl');
          if (zl) zl.textContent = (Math.round(zoomFactor() * 10) / 10) + '×';
        }
      }
    }

    function enable(on) {
      st.on = !!on;
      canvas.hidden = !st.on;
      canvas.style.display = st.on ? 'block' : 'none';
      if (st.on) {
        resize();
        if (!st.rafId) st.rafId = requestAnimationFrame(frame);
        sync();
      } else if (st.rafId) {
        cancelAnimationFrame(st.rafId);
        st.rafId = 0;
      }
    }

    function renderOnce() {
      controls.update();
      renderer.render(scene, camera);
      updateLabels();
    }

    function dispose() {
      enable(false);
      terrain.dispose();
      cities.dispose();
      ringGeo.dispose();
      sky.geometry.dispose();
      sky.material.dispose();
      controls.dispose();
      renderer.dispose();
    }

    buildLabels();
    resize();
    reset(true);
    sync();
    st.rafId = requestAnimationFrame(frame);

    return {
      // Full Vassalia V3 API parity
      get on() { return st.on; },
      set on(v) { st.on = !!v; },
      ok: true,
      get built() { return st.built; },
      get view() { return st.view; },
      sync,
      resize,
      enable,
      zoomBy,
      turn,
      pan,
      focus,
      flyTo,
      project,
      footprint,
      zoomFactor,
      burst,
      ring,
      reset,
      pick,
      setView(v) { st.view = v === 'political' ? 'political' : 'immersive'; sync(); },
      setBordersVisible(v) { st.showBorders = !!v; terrain.setBordersVisible(st.showBorders); },
      setLabelsVisible(v) { st.showLabels = !!v; updateLabels(); },
      setGeoLabelsVisible(v) { st.showGeoLabels = !!v; updateLabels(); },
      setPiecesVisible(v) { st.showPieces = !!v; sync(); },
      setNumsVisible(v) { st.showNums = !!v; sync(); },
      setQuality() { /* handled via rebuild if desired */ },
      retext() { sync(); },
      rebuild() { sync(); },
      motion(red) { st.reducedMotion = red !== undefined ? !!red : getReduce(); },
      renderOnce,
      dispose,
      // Debug / inspection handle
      _debug: () => ({ scene, camera, controls, renderer, terrain, cities }),
    };
  }

  // ---------- Optional One-Line Plug-In Hook for Live Vassalia (index.html) ----------
  // Call Iraq3DMap.attachToVassalia() after js/world3d.js & js/ui.js load.
  // Whenever MAPD.id === 'irq' (guided mode, easy mode, watch mode, or full Iraq campaign),
  // V3 delegates seamlessly to our painterly 3D Iraq map while all other 7 maps keep V3!
  function attachToVassalia() {
    const v3 = getV3();
    const allMaps = getMAPS();
    if (!v3 || !allMaps || !allMaps.irq || global.__iraq3dAttached) return false;
    const orig = Object.assign({}, v3);
    let inst = null;
    const isIraq = () => { const md = getMAPD(); return !!(md && md.id === 'irq'); };

    function ensureIraq() {
      if (inst) return inst;
      const host = document.querySelector('#mapwrap .mapscroll');
      if (!host) return null;
      const cfg = getCFG();
      inst = create({
        container: host,
        mapd: allMaps.irq,
        quality: getQualityNow(),
        view: cfg ? cfg.view : 'immersive',
        reducedMotion: getReduce(),
        vassaliaBound: true,
        showLabels: false, // Vassalia's own LBL layer renders province labels via V3.project()
        showGeoLabels: true,
      });
      const el = inst._debug().renderer.domElement;
      el.id = 'map3-iraq';
      el.setAttribute('role', 'img');
      el.setAttribute('aria-label', 'Three-dimensional painterly map of Iraq.');
      el.tabIndex = -1;
      el.style.cssText = 'display:block;touch-action:none;cursor:grab;outline:none;position:absolute;inset:0;width:100%;height:100%;';
      return inst;
    }

    const wrap = (name, fn) => { v3[name] = fn; };
    wrap('enable', on => {
      if (isIraq()) {
        orig.enable(false);
        const m = ensureIraq();
        if (m) {
          m.enable(on);
          document.body.classList.toggle('three', !!on);
          const flat = document.getElementById('map');
          if (flat) flat.hidden = !!on;
          v3.built = 'irq';
          v3.view = m.view;
        }
        v3.on = !!on;
      } else {
        if (inst) inst.enable(false);
        orig.enable(on);
      }
    });
    wrap('sync', () => {
      if (isIraq() && v3.on) {
        const m = ensureIraq();
        if (!m) return orig.sync();
        const origCanvas = document.getElementById('map3');
        if (origCanvas) origCanvas.hidden = true;
        m.enable(true);
        m.setNumsVisible(getShowNums());
        m.sync(getS(), getHatchMap());
        v3.built = 'irq';
      } else {
        if (inst && inst.on) inst.enable(false);
        orig.sync();
      }
    });
    wrap('setView', v => {
      v3.view = v;
      if (isIraq() && inst && inst.on) inst.setView(v);
      else orig.setView(v);
    });
    wrap('setQuality', () => {
      if (isIraq() && inst) {
        inst.dispose();
        const old = document.getElementById('map3-iraq');
        if (old && old.parentNode) old.parentNode.removeChild(old);
        inst = null;
        if (v3.on) {
          const m = ensureIraq();
          if (m) { m.enable(true); v3.sync(); }
        }
      } else {
        orig.setQuality();
      }
    });
    for (const k of ['resize', 'zoomBy', 'turn', 'pan', 'focus', 'project', 'footprint', 'zoomFactor', 'burst', 'ring', 'reset', 'retext', 'rebuild', 'motion']) {
      wrap(k, (...args) => (isIraq() && inst && inst.on ? inst[k](...args) : orig[k](...args)));
    }
    global.__iraq3dAttached = true;
    if (isIraq() && v3.on) v3.sync();
    return true;
  }

  global.Iraq3DMap = {
    create,
    attachToVassalia,
    GEO,
  };
})(typeof window !== 'undefined' ? window : globalThis);
