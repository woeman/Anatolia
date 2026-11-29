// title3d.js: the living landscape behind the main menu (Three.js r147, the same local copy the board uses).
// A lake valley at golden hour: a painted sky whose clouds drift and whose light slowly sinks to dusk and
// returns, far snow ranges fading into haze, forested shores, a hill town whose lamps come on as the light goes,
// chimney smoke, a sailing boat, a flock of birds, mist over the water and a lake that mirrors all of it.
// The camera drifts slowly and leans with the pointer. Nothing here belongs to one country, and nothing here
// touches the rules. When WebGL is missing, graphics are set to Low, or the context is lost, ui.js shows the
// engraved chart (titleChart) instead, as it always did.
const TITLE3D = (() => {
  const T = window.THREE;
  const st = { ok: false, failed: false, running: false };
  try { const c = document.createElement('canvas'); st.ok = !!(T && (c.getContext('webgl2') || c.getContext('webgl'))); } catch (e) { st.ok = false; }
  let renderer, scene, world, camera, rt, canvas, host = null, sky, water, sun, hemi, lamps, smoke = [], birds, boat, mist = [];
  let t0 = 0, last = 0, px = 0, py = 0, tpx = 0, tpy = 0, raf = 0, built = false;
  const lin = h => new T.Color(h).convertSRGBToLinear();
  const mixC = (a, b, k) => a.clone().lerp(b, k);

  // ---------- noise (seeded, so the valley is the same every visit) ----------
  const R = (k => () => (k = (k * 16807) % 2147483647) / 2147483647)(1981);
  const perm = new Uint8Array(512); { const p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) perm[i] = p[i & 255]; }
  const fade = t => t * t * t * (t * (t * 6 - 15) + 10);
  const grad = (h, x, y) => { const g = h & 7, u = g < 4 ? x : y, v = g < 4 ? y : x; return ((g & 1) ? -u : u) + ((g & 2) ? -2 * v : 2 * v); };
  function noise(x, y) {
    const X = Math.floor(x) & 255, Y = Math.floor(y) & 255; x -= Math.floor(x); y -= Math.floor(y);
    const u = fade(x), v = fade(y), a = perm[X] + Y, b = perm[X + 1] + Y;
    const l1 = grad(perm[a], x, y) + u * (grad(perm[b], x - 1, y) - grad(perm[a], x, y));
    const l2 = grad(perm[a + 1], x, y - 1) + u * (grad(perm[b + 1], x - 1, y - 1) - grad(perm[a + 1], x, y - 1));
    return (l1 + v * (l2 - l1)) * 0.35; // about -1..1
  }
  const fbm = (x, y, o = 5) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * noise(x * f, y * f); f *= 2.03; a *= 0.5; } return s; };
  const ridged = (x, y, o = 6) => { let s = 0, a = 0.5, f = 1, w = 1; for (let i = 0; i < o; i++) { let n = 1 - Math.abs(noise(x * f, y * f)); n *= n; s += n * a * w; w = Math.min(1, n * 1.6); f *= 2.1; a *= 0.5; } return s; };
  const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  // ---------- the valley ----------
  // the camera floats over the lake, looking north (-z). The lake fills the left and centre, so the menu sits over
  // calm water and sky; the hill town and its slopes rise on the right; snow ranges close the view far away.
  const lakeness = (x, z) => 1 - ((x + 40) / 150) ** 2 - ((z + 70) / 175) ** 2 + fbm(x * 0.01 + 7, z * 0.01) * 0.45;
  function height(x, z) {
    let h = 4 + fbm(x * 0.007, z * 0.007) * 20 + Math.abs(fbm(x * 0.03 + 3, z * 0.03)) * 4;
    h += sm(40, 150, x) * sm(110, -60, z) * sm(-330, -150, z) * (22 + fbm(x * 0.012 + 11, z * 0.012) * 26);   // the town's hills, right
    h += sm(-250, -420, z) * (14 + fbm(x * 0.004 + 9, z * 0.004) * 30);                                       // foothills beyond the lake
    h += sm(-420, -620, z) * (10 + ridged(x * 0.0036 + 2.3, z * 0.0036) * 120);                               // the far snow ranges
    const L = lakeness(x, z);
    return L > -0.05 ? h - (h + 9) * sm(-0.05, 0.32, L) : h;
  }
  const WATER = 0;

  function terrain(detail) {
    const W = 1700, D = 1500, nx = Math.round(260 * detail), nz = Math.round(250 * detail);
    const g = new T.PlaneGeometry(W, D, nx, nz); g.rotateX(-Math.PI / 2); g.translate(0, 0, -D / 2 + 140);
    const p = g.attributes.position, col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)));
    g.computeVertexNormals();
    const n = g.attributes.normal;
    const C = { sand: lin('#b7a079'), mead: lin('#6d8040'), mead2: lin('#4f6a30'), wood: lin('#2f4a26'), rock: lin('#857a69'), rock2: lin('#5f584e'), snow: lin('#f4f1ea'), bed: lin('#3d4a3f') };
    const c = new T.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), up = n.getY(i), k = fbm(x * 0.05, z * 0.05, 3);
      if (y < WATER - 0.5) c.copy(C.bed);
      else if (y < WATER + 1.6 + k * 1.2 && up > 0.85) c.copy(C.sand);
      else {
        c.copy(C.mead).lerp(C.mead2, sm(-0.3, 0.4, k));
        c.lerp(C.wood, sm(-0.2, 0.08, fbm(x * 0.012 + 5, z * 0.012, 3)) * sm(80, 50, y) * 0.8);
        const rocky = Math.max(sm(0.8, 0.6, up) * sm(20, 50, y), sm(60, 95, y + k * 20));
        c.lerp(C.rock, rocky); if (rocky > 0.5) c.lerp(C.rock2, sm(0.2, 0.6, k + 0.3) * 0.6);
        const snow = sm(88, 112, y + k * 26) * sm(0.45, 0.7, up);
        c.lerp(C.snow, snow);
      }
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new T.BufferAttribute(col, 3));
    return new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true }));
  }

  // trees: dark cypresses and round-crowned trees on the gentle slopes, one instanced draw call each
  function trees(count) {
    const cone = new T.ConeGeometry(1, 1, 7); cone.translate(0, 0.5, 0);
    const ball = new T.IcosahedronGeometry(1, 1); ball.translate(0, 1.0, 0);
    const mC = new T.InstancedMesh(cone, new T.MeshLambertMaterial({ color: lin('#203a22') }), count);
    const mB = new T.InstancedMesh(ball, new T.MeshLambertMaterial({ color: lin('#38532b') }), count);
    const m = new T.Matrix4(), q = new T.Quaternion(), s = new T.Vector3(), v = new T.Vector3();
    let a = 0, b = 0, tries = 0;
    while ((a < count || b < count) && tries++ < count * 30) {
      const x = -420 + R() * 840, z = 90 - R() * 470, y = height(x, z);
      if (y < WATER + 2.2 || y > 62) continue;
      const sl = Math.abs(height(x + 2, z) - height(x - 2, z)) + Math.abs(height(x, z + 2) - height(x, z - 2));
      if (sl > 5.5 || fbm(x * 0.02 + 5, z * 0.02, 3) < -0.1) continue;
      if (Math.hypot(x - TOWN.x, z - TOWN.z) < 26) continue;
      const big = 0.8 + R() * 0.7;
      if (R() < 0.6 && a < count) { s.set(1.3 * big, 7.5 * big, 1.3 * big); v.set(x, y - 0.4, z); m.compose(v, q, s); mC.setMatrixAt(a++, m); }
      else if (b < count) { s.set(2.4 * big, 2.2 * big, 2.4 * big); v.set(x, y - 0.6, z); m.compose(v, q, s); mB.setMatrixAt(b++, m); }
    }
    mC.count = a; mB.count = b;
    return [mC, mB];
  }

  // the hill town: whitewashed houses with tiled roofs, a tower and a dome, lamps in the windows
  const TOWN = { x: 118, z: -150 };
  function town() {
    const g = new T.Group(), wall = new T.MeshLambertMaterial({ color: lin('#dccdab') }), roof = new T.MeshLambertMaterial({ color: lin('#9a4f31') }), stone = new T.MeshLambertMaterial({ color: lin('#b9aa8a') });
    const box = new T.BoxGeometry(1, 1, 1), pyr = new T.ConeGeometry(0.75, 1, 4); pyr.rotateY(Math.PI / 4);
    const lights = [];
    for (let i = 0; i < 46; i++) {
      const a = R() * Math.PI * 2, r = Math.sqrt(R()) * 22, x = TOWN.x + Math.cos(a) * r, z = TOWN.z + Math.sin(a) * r * 0.8, y = height(x, z);
      if (y < WATER + 3) continue;
      const w = 1.8 + R() * 1.6, d = 1.8 + R() * 1.3, h = 1.6 + R() * 1.8, ry = R() * Math.PI;
      const hs = new T.Mesh(box, wall); hs.scale.set(w, h + 5, d); hs.position.set(x, y + (h + 5) / 2 - 5, z); hs.rotation.y = ry; g.add(hs);
      const rf = new T.Mesh(pyr, roof); rf.scale.set(w * 1.02, 1.2 + R() * 0.6, d * 1.02); rf.position.set(x, y + h + 0.55, z); rf.rotation.y = ry; g.add(rf);
      if (R() < 0.75) lights.push([x + Math.cos(ry) * (w / 2 + 0.05), y + h * 0.5, z - Math.sin(ry) * (w / 2 + 0.05)]);
    }
    // a bell tower and a domed hall at the top of the town
    const ty = height(TOWN.x + 4, TOWN.z - 4);
    const tw = new T.Mesh(box, stone); tw.scale.set(3, 15, 3); tw.position.set(TOWN.x + 4, ty + 5.5, TOWN.z - 4); g.add(tw);
    const tr = new T.Mesh(pyr, roof); tr.scale.set(3.2, 3.5, 3.2); tr.position.set(TOWN.x + 4, ty + 14.7, TOWN.z - 4); g.add(tr);
    lights.push([TOWN.x + 4, ty + 10, TOWN.z - 2.4]);
    const hy = height(TOWN.x - 7, TOWN.z - 8);
    const hall = new T.Mesh(box, wall); hall.scale.set(8, 7, 7); hall.position.set(TOWN.x - 7, hy + 1.5, TOWN.z - 8); g.add(hall);
    const dome = new T.Mesh(new T.SphereGeometry(3.2, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), stone); dome.position.set(TOWN.x - 7, hy + 5, TOWN.z - 8); g.add(dome);
    // a small harbour light and a farmhouse or two along the far shore
    for (const [x, z] of [[20, -262], [-60, -255], [130, -60], [-140, -240], [60, -300]]) { const y = height(x, z); if (y > WATER + 1) lights.push([x, y + 1.5, z]); }
    return { g, lights };
  }

  // soft round textures, drawn once on a canvas: a glow for lamps and a puff for smoke and mist
  function softTex(inner, outer) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, inner); gr.addColorStop(0.4, outer); gr.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 128, 128); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t;
  }

  // ---------- sky and water shaders ----------
  const NOISE_GLSL = `
    float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
    float fbm4(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * vn(p); p = p * 2.07 + vec2(1.7, 9.2); a *= 0.5; } return s; }`;
  const SKY_U = () => ({ uZen: { value: new T.Color() }, uHor: { value: new T.Color() }, uGlow: { value: new T.Color() }, uSunC: { value: new T.Color() }, uCloudD: { value: new T.Color() }, uSun: { value: new T.Vector3() }, uTime: { value: 0 }, uNight: { value: 0 }, uMir: { value: 1 } });
  function makeSky() {
    const mat = new T.ShaderMaterial({
      uniforms: SKY_U(), side: T.BackSide, depthWrite: false, fog: false,
      vertexShader: `varying vec3 vDir; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vDir = w.xyz - cameraPosition; gl_Position = projectionMatrix * viewMatrix * w; gl_Position.z = gl_Position.w; }`,
      fragmentShader: `uniform vec3 uZen, uHor, uGlow, uSunC, uCloudD, uSun; uniform float uTime, uNight, uMir; varying vec3 vDir; ${NOISE_GLSL}
        void main() {
          vec3 d = normalize(vDir * vec3(1.0, uMir, 1.0)); float e = d.y;
          float hz = pow(1.0 - clamp(e, 0.0, 1.0), 5.0);
          vec3 col = mix(uZen, uHor, hz);
          if (e < 0.0) col = uHor * mix(1.0, 0.55, clamp(-e * 5.0, 0.0, 1.0));
          float sd = max(dot(d, uSun), 0.0);
          col += uGlow * (pow(sd, 5.0) * 0.5 + pow(sd, 48.0) * 0.9) * (0.6 + 0.4 * hz);
          col += uSunC * smoothstep(0.99972, 0.99986, sd) * 9.0;
          // stars, coming out as the light goes
          vec2 su = vec2(atan(d.z, d.x), asin(clamp(e, -1.0, 1.0))) * 260.0; vec2 cell = floor(su); float hs = h21(cell);
          float star = step(0.993, hs) * smoothstep(0.45, 0.0, length(fract(su) - 0.5)) * (0.55 + 0.45 * sin(uTime * (1.5 + hs * 3.0) + hs * 60.0));
          col += vec3(1.0, 0.95, 0.85) * star * uNight * smoothstep(0.04, 0.35, e) * 1.6;
          // drifting clouds, lit gold from below on the sun's side
          if (e > 0.0) {
            vec2 uv = d.xz / (e + 0.1) * vec2(0.55, 1.25);
            float c = fbm4(uv * 0.9 + vec2(uTime * 0.0045, uTime * 0.0012));
            float c2 = fbm4(uv * 2.3 - vec2(uTime * 0.007, 0.0));
            float m = smoothstep(0.52, 0.82, c * 0.75 + c2 * 0.35) * smoothstep(0.0, 0.1, e) * (1.0 - smoothstep(0.55, 0.9, e));
            vec3 lit = mix(uCloudD, uGlow * 1.25 + uHor * 0.3, clamp(pow(sd, 2.5) * 1.1 + (1.0 - hz) * 0.05, 0.0, 1.0));
            lit = mix(lit, uHor * 1.1, smoothstep(0.75, 0.55, c2) * 0.35);
            col = mix(col, lit, m * 0.85);
          }
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }`,
    });
    const m = new T.Mesh(new T.SphereGeometry(1800, 48, 24), mat); m.frustumCulled = false; m.renderOrder = -1; return m;
  }
  function makeWater() {
    const mat = new T.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uRefl: { value: rt.texture }, uRes: { value: new T.Vector2(1, 1) }, uSun: { value: new T.Vector3() }, uSunC: { value: new T.Color() }, uDeep: { value: new T.Color() }, uFog: { value: new T.Color() }, uFogN: { value: 90 }, uFogF: { value: 1350 } },
      vertexShader: `varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform float uTime, uFogN, uFogF; uniform sampler2D uRefl; uniform vec2 uRes; uniform vec3 uSun, uSunC, uDeep, uFog; varying vec3 vW; ${NOISE_GLSL}
        vec2 wv(vec2 p, vec2 dir, float f, float sp, float a) { float ph = dot(p, dir) * f + uTime * sp; return dir * cos(ph) * f * a; }
        void main() {
          vec2 p = vW.xz; float dist = length(vW - cameraPosition); float fall = 1.0 / (1.0 + dist * 0.012);
          vec2 g = wv(p, normalize(vec2(1.0, 0.35)), 0.55, 1.1, 0.05) + wv(p, normalize(vec2(-0.6, 1.0)), 0.9, 1.6, 0.03) + wv(p, normalize(vec2(0.2, -1.0)), 1.7, 2.3, 0.014) + wv(p, normalize(vec2(-1.0, -0.2)), 3.1, 3.0, 0.007);
          vec2 q = p * 0.35 + vec2(uTime * 0.12, uTime * 0.05); float n0 = vn(q), nx = vn(q + vec2(0.15, 0.0)), nz = vn(q + vec2(0.0, 0.15));
          g += vec2(nx - n0, nz - n0) * 0.9;
          g *= fall;
          vec3 n = normalize(vec3(-g.x, 1.0, -g.y));
          vec3 V = normalize(vW - cameraPosition), Rf = reflect(V, n);
          float fres = 0.04 + 0.96 * pow(1.0 - max(dot(-V, n), 0.0), 5.0);
          vec2 uv = gl_FragCoord.xy / uRes + n.xz * vec2(0.05, 0.08);
          vec3 refl = texture2D(uRefl, clamp(uv, 0.002, 0.998)).rgb;
          vec3 col = mix(uDeep, refl * 0.92, clamp(fres * 0.7 + 0.42, 0.0, 1.0));
          float s = max(dot(Rf, uSun), 0.0);
          col += uSunC * (pow(s, 900.0) * 40.0 + pow(s, 90.0) * 0.7) * (0.4 + 0.6 * fall);
          col = mix(col, uFog, clamp((dist - uFogN) / (uFogF - uFogN), 0.0, 1.0));
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }`,
    });
    const m = new T.Mesh(new T.PlaneGeometry(1800, 1400), mat); m.rotation.x = -Math.PI / 2; m.position.set(0, WATER, -500); return m;
  }

  // a sailing boat that tacks slowly across the lake, and the birds
  function makeBoat() {
    const g = new T.Group(), dark = new T.MeshLambertMaterial({ color: lin('#4a3524') }), sail = new T.MeshLambertMaterial({ color: lin('#efe3c8'), side: T.DoubleSide });
    const hull = new T.Mesh(new T.BoxGeometry(1, 1, 1), dark); hull.scale.set(1.5, 0.7, 5); hull.position.y = 0.25; g.add(hull);
    const mast = new T.Mesh(new T.CylinderGeometry(0.07, 0.07, 7), dark); mast.position.set(0, 3.8, 0.3); g.add(mast);
    const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute([0, 7, 0.3, 0, 1, 0.3, 0, 1, -2.6, 0, 6.6, 0.55, 0, 1.2, 0.6, 0, 1.2, 2.6], 3)); sg.computeVertexNormals();
    g.add(new T.Mesh(sg, sail));
    return g;
  }
  function makeBirds() {
    const g = new T.Group(), mat = new T.MeshBasicMaterial({ color: lin('#1c1a16'), side: T.DoubleSide, fog: true });
    const wing = s => { const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute([0, 0, -0.35, 0, 0, 0.35, s * 1.6, 0.15, -0.1], 3)); return b; };
    for (let i = 0; i < 11; i++) {
      const b = new T.Group(); const l = new T.Mesh(wing(-1), mat), r = new T.Mesh(wing(1), mat); b.add(l, r);
      b.userData = { l, r, ph: R() * 6.28, off: new T.Vector3((R() - 0.5) * 22, (R() - 0.5) * 7, (R() - 0.5) * 16), sp: 7 + R() * 2 };
      g.add(b);
    }
    return g;
  }

  // ---------- light through the hours: golden afternoon, sinking to a red dusk and lamplight, then back ----------
  const P = {
    zen: [lin('#101a3a'), lin('#2a63a6')], hor: [lin('#d9653a'), lin('#ffd59a')], glow: [lin('#ff5f22'), lin('#ffb85e')], sunC: [lin('#ff7b3a'), lin('#fff0d0')],
    cloud: [lin('#2a2333'), lin('#a8949a')], sunL: [lin('#ff8a4a'), lin('#ffe4b8')], hemiS: [lin('#6a6a9a'), lin('#c4d2dc')], hemiG: [lin('#3a2e2a'), lin('#5a4a2e')],
    deep: [lin('#0a1a1c'), lin('#16343a')],
  };
  const CYCLE = 200;
  function light(t) {
    const ph = (t / CYCLE) % 1, el = 0.095 + 0.1 * Math.cos(ph * Math.PI * 2 - 0.25);
    const k = sm(-0.012, 0.16, el), az = 0.36;
    const dir = new T.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).normalize();
    const L = key => mixC(P[key][0], P[key][1], k);
    const su = sky.material.uniforms;
    su.uZen.value.copy(L('zen')); su.uHor.value.copy(L('hor')); su.uGlow.value.copy(L('glow')); su.uSunC.value.copy(L('sunC')); su.uCloudD.value.copy(L('cloud')); su.uSun.value.copy(dir); su.uTime.value = t; su.uNight.value = sm(0.32, 0.02, k);
    const fog = mixC(L('hor'), L('zen'), 0.22).multiplyScalar(0.92);
    scene.fog.color.copy(fog);
    const wu = water.material.uniforms; wu.uTime.value = t; wu.uSun.value.copy(dir); wu.uSunC.value.copy(L('sunC')); wu.uDeep.value.copy(L('deep')); wu.uFog.value.copy(fog);
    sun.position.copy(dir).multiplyScalar(500); sun.color.copy(L('sunL')); sun.intensity = 0.5 + 1.7 * k;
    hemi.color.copy(L('hemiS')); hemi.groundColor.copy(L('hemiG')); hemi.intensity = 0.7 + 0.35 * k;
    const night = sm(0.6, 0.12, k); lamps.material.opacity = night;
    for (const s of smoke) s.material.color.copy(mixC(lin('#6b6170'), lin('#d9cfc4'), k));
    for (const m of mist) m.material.color.copy(L('hor'));
    return night;
  }

  // ---------- build, run, stop ----------
  function build() {
    const q = qualityNow(), hi = q === 'high';
    canvas = document.createElement('canvas'); canvas.className = 'tland3d';
    renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, hi ? 1.5 : 1));
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); st.failed = true; stop(); if (typeof renderTitle === 'function' && !$('#title').hidden) renderTitle(); });
    scene = new T.Scene(); scene.fog = new T.Fog(0xffffff, 90, 1350);
    camera = new T.PerspectiveCamera(40, 16 / 9, 0.5, 4000); world = new T.Group(); scene.add(world);
    rt = new T.WebGLRenderTarget(512, 256);
    hemi = new T.HemisphereLight(0xffffff, 0x444444, 0.7); sun = new T.DirectionalLight(0xffffff, 1.5); scene.add(hemi, sun);
    sky = makeSky(); scene.add(sky);
    world.add(terrain(hi ? 1.25 : 0.85));
    for (const m of trees(hi ? 1500 : 800)) world.add(m);
    const tn = town(); world.add(tn.g);
    const lp = new Float32Array(tn.lights.flat()), lg = new T.BufferGeometry(); lg.setAttribute('position', new T.BufferAttribute(lp, 3));
    lamps = new T.Points(lg, new T.PointsMaterial({ size: 3.2, map: softTex('rgba(255,236,190,1)', 'rgba(255,180,90,.5)'), transparent: true, depthWrite: false, blending: T.AdditiveBlending, color: lin('#ffd18a'), opacity: 0 }));
    world.add(lamps);
    const puff = softTex('rgba(255,255,255,.55)', 'rgba(255,255,255,.18)');
    for (let i = 0; i < 14; i++) { const s = new T.Sprite(new T.SpriteMaterial({ map: puff, transparent: true, depthWrite: false, opacity: 0 })); s.userData = { ph: i / 14, base: i % 2 ? [TOWN.x - 9, height(TOWN.x - 9, TOWN.z + 6) + 4, TOWN.z + 6] : [TOWN.x + 10, height(TOWN.x + 10, TOWN.z - 12) + 4, TOWN.z - 12] }; smoke.push(s); world.add(s); }
    const mistT = softTex('rgba(255,255,255,.5)', 'rgba(255,255,255,.2)');
    for (let i = 0; i < 9; i++) { const s = new T.Sprite(new T.SpriteMaterial({ map: mistT, transparent: true, depthWrite: false, opacity: 0.13, fog: true })); s.scale.set(120 + R() * 90, 9 + R() * 6, 1); s.userData = { x: -260 + R() * 520, z: -60 - R() * 200, sp: 0.6 + R() * 0.8 }; mist.push(s); world.add(s); }
    water = makeWater(); scene.add(water);
    boat = makeBoat(); world.add(boat);
    birds = makeBirds(); world.add(birds);
    built = true;
  }
  function size() {
    if (!host) return;
    const w = host.clientWidth || innerWidth, h = host.clientHeight || innerHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    const pr = renderer.getPixelRatio(), k = qualityNow() === 'high' ? 0.5 : 0.35;
    rt.setSize(Math.max(256, Math.round(w * pr * k)), Math.max(128, Math.round(h * pr * k)));
    water.material.uniforms.uRes.value.set(w * pr, h * pr);
  }
  const look = new T.Vector3(), clip = new T.Plane(new T.Vector3(0, -1, 0), WATER + 0.05);
  function frame(now) {
    raf = 0;
    if (!host || !host.isConnected || $('#title').hidden || document.hidden) { st.running = false; return; }
    const still = reduce, t = st.at != null ? st.at : still ? 12 : (now - t0) / 1000 + 12;
    const dt = Math.min(0.1, (now - (last || now)) / 1000); last = now;
    light(t);
    // the camera drifts along the near shore and leans with the pointer
    px += (tpx - px) * Math.min(1, dt * 1.8); py += (tpy - py) * Math.min(1, dt * 1.8);
    const cx = Math.sin(t * 0.021) * 14 + px * 6, cy = 8.5 + Math.sin(t * 0.033) * 1.2 - py * 2;
    camera.position.set(cx, cy, 70 + Math.sin(t * 0.017) * 6);
    look.set(cx * 0.4 + 22 + Math.sin(t * 0.013) * 10, 30 - py * 4, -230); camera.lookAt(look);
    // the boat tacks on a long loop; the flock wheels over the town; smoke rises; mist drifts
    const bt = t * 0.012, bx = 5 + Math.sin(bt) * 55, bz = -70 + Math.sin(bt * 2) * 14;
    boat.position.set(bx, WATER + Math.sin(t * 1.3) * 0.12, bz); boat.rotation.set(Math.sin(t * 1.1) * 0.04, Math.atan2(Math.cos(bt) * 55, Math.cos(bt * 2) * 28) , Math.sin(t * 0.9) * 0.05);
    const fa = t * 0.05, fc = new T.Vector3(60 + Math.cos(fa) * 70, 48 + Math.sin(fa * 1.7) * 6, -150 + Math.sin(fa) * 40);
    birds.children.forEach((b, i) => { const u = b.userData, w = Math.sin(t * u.sp + u.ph) * 0.75; b.position.copy(fc).add(u.off).add(new T.Vector3(Math.sin(t * 0.4 + i) * 2, Math.sin(t * 0.7 + i * 2) * 1.2, 0)); b.rotation.y = -fa - Math.PI / 2; u.l.rotation.x = 0; u.l.rotation.z = w; u.r.rotation.z = -w; });
    for (const s of smoke) { const u = s.userData, a = ((t * 0.035 + u.ph) % 1); s.position.set(u.base[0] + a * 9 + Math.sin(t * 0.5 + u.ph * 9) * 0.8, u.base[1] + a * 22, u.base[2]); const sc = 2 + a * 9; s.scale.set(sc, sc, 1); s.material.opacity = Math.sin(a * Math.PI) * 0.32; }
    for (const m of mist) { const u = m.userData; let x = u.x + t * u.sp; x = ((x + 300) % 600 + 600) % 600 - 300; m.position.set(x, WATER + 2.5, u.z); }
    lamps.material.size = 3.2 + Math.sin(t * 7) * 0.15;
    // the lake's reflection: the world turned upside down under the water, drawn from the same camera into a
    // texture the water samples at its own screen position (three.js flips the face winding for a negative scale)
    world.scale.y = -1; sky.material.uniforms.uMir.value = -1;
    water.visible = false; renderer.clippingPlanes = [clip]; renderer.setRenderTarget(rt); renderer.render(scene, camera);
    renderer.setRenderTarget(null); renderer.clippingPlanes = []; water.visible = true;
    world.scale.y = 1; sky.material.uniforms.uMir.value = 1;
    renderer.render(scene, camera); water.visible = true;
    if (!still) raf = requestAnimationFrame(frame); else st.running = false;
  }
  function start() { if (st.running) return; st.running = true; last = 0; raf = requestAnimationFrame(frame); }
  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; st.running = false; }
  // ui.js calls mount(el) after drawing the title; it returns false when the engraved chart should be used instead
  function mount(el) {
    if (!st.ok || st.failed || qualityNow() === 'low') return false;
    try { if (!built) { build(); t0 = performance.now(); } } catch (e) { console.warn('title landscape unavailable', e); st.failed = true; return false; }
    host = el; el.appendChild(canvas); size(); start(); return true;
  }
  addEventListener('resize', () => { if (built && host && host.isConnected) { size(); if (!st.running) start(); } });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && built && host && host.isConnected) start(); });
  document.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || reduce) return; tpx = e.clientX / innerWidth - 0.5; tpy = e.clientY / innerHeight - 0.5; }, { passive: true });
  return Object.assign(st, { mount, start, stop, available: () => st.ok && !st.failed && qualityNow() !== 'low' });
})();
