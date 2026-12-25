// boardfx.js: the weather and the pageantry of the 3D board (js/world3d.js draws everything else).
//   weather   gusts of wind that sweep across the land in view, drifting cloud shadows, wheeling birds
//   sea       the water shader: swell, sun glitter, and waves that roll in, break and wash up every shore
//   pageantry house banners flying over every region, the painted arms standing over each capital, conquest sparks
// Nothing here touches the rules. Each effect is one draw call however many copies it draws, and a gust costs
// nothing between gusts. With reduced motion there are no gusts, birds or sparks, and the sea barely moves.
const BOARDFX = window.THREE && (() => {
  const T = THREE, lin = h => new T.Color(h).convertSRGBToLinear();
  const U = {
    uTime: { value: 0 },
    uGust: { value: new T.Vector4(1, 0, 0, 0) },   // wind direction (x, z), how far the front has got, strength
    uGustB: { value: new T.Vector4(20, 0, 30, 0) },  // length of the gust behind its front, sideways centre, half width
    uCloud: { value: 1 }, uFlow: { value: 1 }, uNoise: { value: null },
  };
  const link = sh => { for (const k in U) sh.uniforms[k] = U[k]; };

  // ---------- GLSL shared by the land, the scenery and the sea, so one gust and one sky cross all three ----------
  const GUST = `uniform vec4 uGust, uGustB; uniform float uTime;
    float gustAt(vec2 p){
      if (uGust.w < 0.002) return 0.0;
      float s = dot(p, uGust.xy), l = dot(p, vec2(-uGust.y, uGust.x)) - uGustB.y;
      float b = (uGust.z - s) / uGustB.x + 0.10 * sin(l * 5.0 / uGustB.z + 1.3) + 0.05 * sin(l * 13.0 / uGustB.z);
      return uGust.w * smoothstep(0.0, 0.16, b) * (1.0 - smoothstep(0.35, 1.0, b)) * (1.0 - smoothstep(0.55, 1.0, abs(l) / uGustB.z));
    }
  `;
  const SKY = `uniform float uCloud, uFlow; uniform sampler2D uNoise;
    float cloudAt(vec2 p){
      return smoothstep(0.50, 0.70, texture2D(uNoise, p * 0.0062 + uTime * uFlow * vec2(0.0036, 0.0013)).b) * uCloud;
    }
    vec3 cloudTint(vec2 p){ return mix(vec3(1.0), vec3(0.60, 0.67, 0.80), cloudAt(p)); }
  `;
  // give a standard material the drifting cloud shadows; the scenery and cloth also bend in the wind
  // the "wave" attribute: above 0 it is cloth (how far from the pole), below 0 it is a plant (minus its height above the ground)
  function weather(mat, bend, key) {
    const before = mat.onBeforeCompile;
    mat.onBeforeCompile = (sh, r) => {
      if (before) before(sh, r); link(sh); sh.uniforms.uWave = U.uFlow;
      sh.vertexShader = (bend ? 'attribute float wave;\nuniform float uWave;\n' + GUST : '') + 'varying vec2 vWx;\n' + sh.vertexShader.replace('#include <project_vertex>', `
        { vec4 wq = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            wq = instanceMatrix * wq;
          #endif
          vWx = (modelMatrix * wq).xz; }
        #include <project_vertex>`);
      if (bend) sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        if (wave != 0.0 && uWave > 0.0) {
          float g = gustAt(position.xz);
          if (wave > 0.0) {
            float ph = uTime * 3.4 - wave * 6.0 + position.x * 1.7 + position.z * 1.1;
            transformed.z += (sin(ph) * 0.16 + sin(uTime * 11.0 - wave * 9.0 + position.x) * 0.14 * g) * wave;
            transformed.y += (cos(ph * 0.7) * 0.04 + 0.05 * g) * wave;
          } else {
            float ph = uTime * 1.7 + position.x * 0.9 + position.z * 1.3;
            float lean = 0.035 * sin(ph) + g * (0.30 + 0.12 * sin(uTime * 7.0 + position.x * 2.1 + position.z * 1.7));
            transformed.xz -= uGust.xy * wave * lean; transformed.y += wave * lean * lean * 0.4;
          }
        }`);
      sh.fragmentShader = (bend ? 'uniform float uTime;\n' : GUST) + SKY + 'varying vec2 vWx;\n' + sh.fragmentShader.replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb *= cloudTint(vWx);\n#include <tonemapping_fragment>');
      // the grass lies over as a gust passes: long silky streaks of light running with the wind
      if (!bend) sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { float g = gustAt(vWx); if (g > 0.003) {
          float s = dot(vWx, uGust.xy), l = dot(vWx, vec2(-uGust.y, uGust.x));
          float a = texture2D(uNoise, vec2(s * 0.022 - uTime * 0.42, l * 0.115)).b, b = texture2D(uNoise, vec2(s * 0.05 - uTime * 0.75, l * 0.31)).b;
          diffuseColor.rgb *= 1.0 + g * (smoothstep(0.42, 0.78, a * 0.6 + b * 0.4) * 1.45 - 0.17);
        } }`);
    };
    mat.customProgramCacheKey = () => 'weather-' + key;
    return mat;
  }

  // ---------- one tiling noise texture: water slopes (r, g), soft cloud height (b), a lace of foam bubbles (a) ----------
  function noiseTex(h2, aniso) {
    if (U.uNoise.value) return U.uNoise.value;
    const S = 256, d = new Uint8Array(S * S * 4), H = new Float32Array(S * S), B = new Float32Array(S * S);
    const layer = (out, per, amp, seed) => {
      const L = new Float32Array(per * per); for (let j = 0; j < per; j++) for (let i = 0; i < per; i++) L[j * per + i] = h2(i, j, seed);
      const c = S / per, E = new Float32Array(c); for (let i = 0; i < c; i++) { const f = i / c; E[i] = f * f * f * (f * (f * 6 - 15) + 10); }
      for (let y = 0; y < S; y++) { const j = (y / c) | 0, v = E[y % c], j0 = j * per, j1 = ((j + 1) % per) * per; for (let x = 0; x < S; x++) { const i = (x / c) | 0, u = E[x % c], i1 = (i + 1) % per, a = L[j0 + i], b = L[j0 + i1]; out[y * S + x] += amp * (a + (b - a) * u + ((L[j1 + i] - a) + (L[j1 + i1] - L[j1 + i] - b + a) * u) * v); } }
    };
    [[8, 0.5], [16, 0.34], [32, 0.22], [64, 0.1]].forEach(([p, a], i) => layer(H, p, a, 301 + i));
    [[4, 0.5], [8, 0.27], [16, 0.15], [32, 0.08]].forEach(([p, a], i) => layer(B, p, a, 401 + i));
    let lo = 9, hi = -9; for (const v of B) { if (v < lo) lo = v; if (v > hi) hi = v; }
    // the lace: thin bright walls between the cells of a wrapped Voronoi pattern
    const C = 14, cs = S / C, cx = [], cy = []; for (let j = 0; j < C; j++) for (let i = 0; i < C; i++) { cx.push((i + 0.15 + 0.7 * h2(i, j, 501)) * cs); cy.push((j + 0.15 + 0.7 * h2(i, j, 502)) * cs); }
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const k = y * S + x, sx = H[y * S + ((x + 1) & 255)] - H[y * S + ((x - 1) & 255)], sy = H[((y + 1) & 255) * S + x] - H[((y - 1) & 255) * S + x];
      const ci = (x / cs) | 0, cj = (y / cs) | 0; let a = 1e9, b = 1e9;
      for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const q = ((cj + v + C) % C) * C + (ci + u + C) % C; let dx = Math.abs(cx[q] - x), dy = Math.abs(cy[q] - y); if (dx > S / 2) dx = S - dx; if (dy > S / 2) dy = S - dy; const r = Math.hypot(dx, dy); if (r < a) { b = a; a = r; } else if (r < b) b = r; }
      d[k * 4] = Math.max(0, Math.min(255, 128 + sx * 1400)); d[k * 4 + 1] = Math.max(0, Math.min(255, 128 + sy * 1400));
      d[k * 4 + 2] = (B[k] - lo) / (hi - lo) * 255; d[k * 4 + 3] = Math.max(0, 1 - (b - a) / (cs * 0.42)) * 255;
    }
    const t = new T.DataTexture(d, S, S, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(8, aniso || 1); t.needsUpdate = true;
    return (U.uNoise.value = t);
  }

  // ---------- the sea ----------
  // true distance from every point of the sea to the nearest shore, in board units, on a half-cell grid: rounded and
  // smooth, so the surf follows the coast in curves (exact Euclidean transform, Felzenszwalb and Huttenlocher)
  function shoreDistance(land, W, H) {
    const w = W * 2, h = H * 2, INF = 1e6, f = new Float32Array(w * h), n = Math.max(w, h), v = new Int32Array(n), z = new Float32Array(n + 1), g = new Float32Array(n), o = new Float32Array(n);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) f[y * w + x] = land((x >> 1), (y >> 1)) ? 0 : INF;
    const line = N => { let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF; for (let q = 1; q < N; q++) { let s; do { const r = v[k]; s = (g[q] + q * q - g[r] - r * r) / (2 * q - 2 * r); } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = INF; } k = 0; for (let q = 0; q < N; q++) { while (z[k + 1] < q) k++; o[q] = (q - v[k]) * (q - v[k]) + g[v[k]]; } };
    for (let x = 0; x < w; x++) { for (let y = 0; y < h; y++) g[y] = f[y * w + x]; line(h); for (let y = 0; y < h; y++) f[y * w + x] = o[y]; }
    for (let y = 0; y < h; y++) { for (let x = 0; x < w; x++) g[x] = f[y * w + x]; line(w); for (let x = 0; x < w; x++) f[y * w + x] = Math.max(0, Math.sqrt(o[x]) - 0.5) / 2; }
    // a light blur rounds off the grid's corners
    const b = new Float32Array(w * h); for (let p = 0; p < 2; p++) { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const x0 = Math.max(0, x - 1), x1 = Math.min(w - 1, x + 1), y0 = Math.max(0, y - 1) * w, y1 = Math.min(h - 1, y + 1) * w, c = y * w; b[c + x] = (f[y0 + x0] + f[y0 + x1] + f[y1 + x0] + f[y1 + x1] + 2 * (f[y0 + x] + f[y1 + x] + f[c + x0] + f[c + x1]) + 4 * f[c + x]) / 16; } f.set(b); }
    const data = new Uint16Array(w * h * 4); for (let k = 0; k < w * h; k++) { const q = T.DataUtils.toHalfFloat(Math.min(60, f[k])); data[k * 4] = data[k * 4 + 1] = data[k * 4 + 2] = q; data[k * 4 + 3] = 15360; }
    const t = new T.DataTexture(data, w, h, T.RGBAFormat, T.HalfFloatType); t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; return t;
  }
  function seaMaterial({ dist, W, H, sea, fog, still }) {
    const [deep, shal, coast] = sea;
    const m = new T.ShaderMaterial({
      extensions: { derivatives: true, shaderTextureLOD: true },
      uniforms: { uDist: { value: dist }, uSize: { value: new T.Vector2(W, H) }, uDeep: { value: lin(deep) }, uShallow: { value: lin(shal) }, uCoast: { value: lin(coast) }, uFoam: { value: lin('#fbf6ea') }, uSand: { value: lin('#d8c595') },
        uFog: { value: fog.clone() }, uFogNear: { value: 200 }, uFogFar: { value: 600 }, uSun: { value: new T.Vector3(-0.52, 0.66, -0.54).normalize() }, uMotion: { value: still ? 0.15 : 1 } },
      vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: GUST + SKY + `uniform sampler2D uDist; uniform vec2 uSize; uniform float uFogNear, uFogFar, uMotion; uniform vec3 uDeep, uShallow, uCoast, uFoam, uSand, uFog, uSun; varying vec3 vW;
        vec2 dPx, dPy;
        vec4 N4(vec2 p){ return texture2D(uNoise, p); }
        vec4 NG(vec2 p, float k){ return texture2DGradEXT(uNoise, p, dPx * k, dPy * k); }   // the same, safe inside a branch
        vec3 wv(vec2 p, vec2 dir, float fr, float amp, float sp, float t){ float ph = dot(dir, p) * fr + t * sp; return vec3(amp * sin(ph), amp * fr * cos(ph) * dir); }
        void main(){
          float t = uTime * uMotion; vec2 p = vW.xz, uv = p / uSize; dPx = dFdx(p); dPy = dFdy(p); float fp = length(abs(dPx) + abs(dPy));
          float g = gustAt(p), far = 1.0 - smoothstep(0.45, 1.2, fp);
          // distance to the shore, in board units; past the edge of the map the shelf just keeps sinking
          vec2 out2 = max(vec2(0.0), max(-uv, uv - 1.0)) * uSize;
          float dw = texture2D(uDist, clamp(uv, 0.25 / uSize, 1.0 - 0.25 / uSize)).r + length(out2) * 0.9;
          vec4 big = N4(p * 0.011 + 0.2); float m = big.b;
          float d = clamp(dw / 22.0 * (0.72 + 0.6 * m), 0.0, 1.0);
          // the swell bends as it goes, so its crests never line up into a grid
          vec2 q = p + (big.rg - 0.5) * 9.0;
          vec3 Wv = (wv(q, vec2(0.94, 0.34), 0.36, 0.11, 0.85, t) + wv(q, vec2(-0.37, 0.93), 0.57, 0.06, 1.05, t)) * (1.0 - smoothstep(1.0, 4.0, fp));
          float hw = Wv.x;
          // three sizes of wind ripple sliding over one another, rougher under a gust
          vec4 n2 = N4(p * 0.058 + vec2(-t * 0.014, t * 0.017)); vec2 r2 = n2.rg * 2.0 - 1.004, r3 = N4(p * 0.19 + vec2(t * 0.05, -t * 0.034)).rg * 2.0 - 1.004, r4 = N4(p * 0.47 + vec2(t * 0.10, t * 0.075)).rg * 2.0 - 1.004;
          float calm = 1.0 - smoothstep(0.03, 0.13, fp); r3 *= 0.25 + 0.75 * calm; r4 *= calm;   // from high up the small ripples melt together instead of sparkling like sand
          vec2 rip = r2 * 0.34 + r3 * 0.19 + r4 * 0.11, slope = (Wv.yz * 1.1 + rip * (0.62 + 0.75 * g)) * (0.4 + 0.6 * smoothstep(0.0, 8.0, dw));

          // ---- the colour of the water: turquoise over the shelf, deep blue beyond
          vec3 col = mix(uShallow, uDeep, smoothstep(0.12, 0.62, d));
          col *= 0.93 + hw * 0.6 + 0.16 * (m - 0.5) + (r2.x + r3.y) * 0.07;
          float foam = 0.0, sand = 0.0; vec3 wet = uSand;
          if (dw < 9.8) {
            vec4 na = NG(p * 0.021 + 0.6, 0.021), nl = NG(p * 0.20 + r2 * 0.03 + t * 0.006, 0.20); float shoreN = na.b, froth = clamp(nl.a * 0.9 + (r4.x + r3.y) * 0.45, 0.0, 1.0);
            col = mix(uCoast * 1.12, col, smoothstep(0.6, 3.4, dw));
            // sand showing through, and sunlight in the shallows: a drifting web of caustics
            col = mix(col, uSand * vec3(0.80, 0.93, 0.86), (1.0 - smoothstep(0.35, 2.1, dw + r2.x * 0.7)) * 0.72);
            float ca = nl.a * NG(p * 0.263 - r2 * 0.05 - vec2(0.0, t * 0.015), 0.263).a; ca *= ca * 1.5;
            col += mix(uCoast, vec3(1.0), 0.5) * ca * (1.0 - smoothstep(1.2, 5.5, dw)) * (1.0 - smoothstep(0.12, 0.4, fp)) * 0.22;

            // ---- waves rolling in: each crest rises on the shelf, leans, breaks and trails foam behind it
            float L = 2.7, ph = dw / L + t * 0.21 + shoreN * 2.6 + r2.y * 0.08, id = floor(ph), f = fract(ph);
            float run = NG(p * 0.0185 + id * vec2(0.37, 0.61), 0.0185).b;            // each wave breaks along its own stretch of the coast
            float seg = smoothstep(0.36, 0.58, run + 0.12 * g) * far;
            float shelf = smoothstep(0.35, 1.1, dw), rise = (1.0 - smoothstep(4.5, 9.5, dw)) * shelf, brk = (1.0 - smoothstep(2.6, 5.2, dw + (run - 0.5) * 3.0)) * shelf;
            float aa = clamp(fp / L * 1.2, 0.0, 0.2);
            float face = smoothstep(0.72, 0.97, f) * (1.0 - smoothstep(0.985, 1.0, f)), crest = smoothstep(0.0, 0.03 + aa, f) * (1.0 - smoothstep(0.07 + aa, 0.20 + aa, f));
            col *= 1.0 - face * rise * seg * 0.30;                                   // the shaded face in front
            col += uCoast * crest * rise * seg * 0.38;                               // light through the lip
            foam = (crest * (0.62 + 0.38 * froth) + (1.0 - smoothstep(0.12, 0.62, f)) * smoothstep(0.45, 1.0, froth) * 0.5) * brk * seg;
            // the wash: water runs up the sand, stops, and slides back, leaving it wet
            float reach = 0.36 + 0.24 * sin(t * 0.85 + shoreN * 14.0) + (n2.b - 0.5) * 0.34, edge = 0.05 + fp * 0.7;
            sand = 1.0 - smoothstep(reach - edge, reach + edge * 0.4, dw);
            foam = max(foam, (1.0 - smoothstep(0.03, 0.16 + fp, abs(dw - reach - 0.05))) * 0.95);
            foam = max(foam, smoothstep(0.45, 1.0, froth * (0.55 + 0.9 * run)) * (1.0 - smoothstep(0.1, 1.15, dw - reach)) * step(reach, dw) * 0.7);
            foam = max(foam, (1.0 - smoothstep(0.1, 1.2 + fp * 2.0, dw)) * (1.0 - far) * 0.75);   // from far away, a clean white hem
            foam *= 0.90 + 0.10 * froth;
            wet = uSand * (0.66 + 0.24 * smoothstep(-0.1, 0.5, reach - dw) + (r4.x + r3.y) * 0.05);
          } else if (fp < 0.2) {
            // whitecaps out at sea, more of them where the wind is: short streaks along the crests
            float wc = smoothstep(0.13, 0.20, hw + (n2.b - 0.5) * 0.16 + 0.03 * g) * smoothstep(9.8, 13.0, dw) * (1.0 - smoothstep(0.06, 0.2, fp));
            if (wc > 0.01) foam = wc * 0.34 * smoothstep(0.48, 0.66, NG(vec2(dot(p, vec2(0.94, 0.34)) * 0.34, dot(p, vec2(-0.34, 0.94)) * 0.10) + r2 * 0.03, 0.34).b);
          }

          // ---- light: sky at a glancing angle, a broad sheen, and glitter where the ripples face the sun
          col *= 1.0 - 0.17 * g;                                                     // a cat's-paw darkens the water it crosses
          vec3 toEye = cameraPosition - vW; float away = length(toEye);
          vec3 N = normalize(vec3(-slope.x, 1.0, -slope.y)), V = toEye / away, Hs = normalize(V + uSun);
          float cl = cloudAt(p), fr = 1.0 - max(dot(N, V), 0.0); fr *= fr; fr *= fr;
          col = mix(col, uFog * 1.15, fr * 0.42);
          float sp = max(dot(N, Hs), 0.0), sf = max(dot(normalize(vec3(-slope.x - (r3.x + r4.x) * 0.33, 1.0, -slope.y - (r3.y + r4.y) * 0.33)), Hs), 0.0);
          col += vec3(1.0, 0.80, 0.52) * (pow(sp, 36.0) * mix(0.022, 0.085, calm) + pow(sp, 260.0) * 0.20 * calm + min(1.0, pow(sf, 700.0) * 1.3) * (0.90 * (1.0 - smoothstep(0.02, 0.09, fp)))) * (1.0 - cl) * (0.35 + 0.65 * smoothstep(1.0, 7.0, dw));
          col = mix(mix(col, wet, sand), uFoam * 0.84, clamp(foam, 0.0, 1.0));
          col *= mix(vec3(1.0), vec3(0.60, 0.67, 0.80), cl);
          gl_FragColor = vec4(mix(col, uFog, smoothstep(uFogNear, uFogFar, away)), 1.0);
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }`,
    });
    link(m); return m;
  }

  // ---------- the gust itself: ribbons of moving air and whatever this country's wind carries ----------
  const CARRY = { // leaves, petals, seeds or sand: [colours, size, how flat a scatter]
    tur: [['#d9534a', '#e9c46a', '#a8b85a'], 1], irq: [['#e8cf9a', '#d9b77a', '#f1dfb8'], 0.55], chn: [['#e9b93a', '#f0cf6a', '#e88aa0'], 1], usa: [['#c8502a', '#e09a34', '#a83a24'], 1.05],
    jpn: [['#f7b8c8', '#ffd9e2', '#f29ab2'], 0.95], irl: [['#7fae4a', '#a9c86a', '#d9d07a'], 0.95], gbr: [['#a8b85a', '#d98a3a', '#7f9a4a'], 1], pak: [['#f0a830', '#f7c85a', '#e8783a'], 0.9],
  };
  function gustMeshes(mapId) {
    const g = new T.Group(), base = { transparent: true, depthWrite: false, side: T.DoubleSide }, rnd = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
    // ribbons
    const SEG = 56, NR = 13, rb = new T.InstancedBufferGeometry(), uv = [], ix = [], seed = [];
    for (let i = 0; i <= SEG; i++) uv.push(i / SEG, -1, 0, i / SEG, 1, 0); for (let i = 0; i < SEG; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    for (let i = 0; i < NR; i++) seed.push((i + 0.5 + (rnd(i, 1) - 0.5) * 0.9) / NR * 2 - 1, rnd(i, 2), rnd(i, 3), rnd(i, 4));
    rb.setIndex(ix); rb.setAttribute('position', new T.Float32BufferAttribute(uv, 3)); rb.setAttribute('seed', new T.InstancedBufferAttribute(new Float32Array(seed), 4)); rb.instanceCount = NR;
    const UL = { uGustP: { value: new T.Vector4(0, 0, 0, 1) }, uColor: { value: lin('#fffaf0') } }; // centre of the view (x, z), progress 0..1, reach
    const ribbons = new T.Mesh(rb, new T.ShaderMaterial({ ...base, uniforms: { ...U, ...UL }, vertexShader: `uniform vec4 uGust, uGustP; uniform float uTime; attribute vec4 seed; varying vec2 vU; varying float vA;
        vec3 path(float s, float R){ // s in units of the reach, along the wind
          float w = s * 3.1 + seed.y * 6.28, side = seed.x * 0.86 + 0.045 * sin(w) + 0.02 * sin(w * 2.7 + seed.z * 6.0);
          float up = (0.055 + 0.045 * seed.z) + 0.018 * sin(w * 1.6 + 1.0), along = s;
          if (seed.w > 0.55) { float c = (seed.y - 0.5) * 0.9, k = smoothstep(c, c + 0.26, s), a = k * 6.2832, r = 0.05 + 0.03 * seed.z; along = s - k * 0.26 + r * sin(a) + k * 0.26; up += r * (1.0 - cos(a)) * 0.9; } // some loop the loop
          return vec3(uGustP.x + (uGust.x * along - uGust.y * side) * R, 1.6 + up * R, uGustP.y + (uGust.y * along + uGust.x * side) * R); }
        void main(){
          float R = uGustP.w, len = 0.42 + 0.3 * seed.z, lag = seed.y * 0.5, head = -1.3 + (uGustP.z * 3.6 - lag) , s = head - (1.0 - position.x) * len;
          vec3 a = path(s, R), b = path(s + 0.012, R); vec4 A = viewMatrix * vec4(a, 1.0), B = viewMatrix * vec4(b, 1.0);
          vec2 dir = normalize(B.xy - A.xy + 1e-5), nrm = vec2(-dir.y, dir.x);
          float taper = sin(3.1416 * pow(position.x, 1.6)); A.xy += nrm * position.y * taper * R * (0.0046 + 0.0032 * seed.w);
          vU = position.xy; vA = taper * (0.55 + 0.45 * seed.w) * smoothstep(-1.25, -0.8, s) * (1.0 - smoothstep(0.75, 1.25, s)); gl_Position = projectionMatrix * A; }`,
      fragmentShader: `uniform vec3 uColor; uniform vec4 uGust; varying vec2 vU; varying float vA; void main(){ float e = 1.0 - vU.y * vU.y; gl_FragColor = vec4(uColor, vA * e * e * 0.74 * uGust.w);
          #include <encodings_fragment>
        }` }));
    // leaves, petals or sand
    const [cols, size] = CARRY[mapId] || CARRY.tur, NL = 110, lf = new T.InstancedBufferGeometry(), s1 = [], s2 = [], cc = [], pal = cols.map(lin);
    lf.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 0, 0, 0.5, 0, 0, -0.5, 1, 0, 0, 0, 0, -0.5, 0, 0, 0.5], 3));
    for (let i = 0; i < NL; i++) { s1.push(rnd(i, 11) * 2 - 1, rnd(i, 12), rnd(i, 13), rnd(i, 14)); const c = pal[i % pal.length]; cc.push(c.r, c.g, c.b); }
    lf.setAttribute('seed', new T.InstancedBufferAttribute(new Float32Array(s1), 4)); lf.setAttribute('tint', new T.InstancedBufferAttribute(new Float32Array(cc), 3)); lf.instanceCount = NL;
    const leaves = new T.Mesh(lf, new T.ShaderMaterial({ ...base, uniforms: { ...U, ...UL, uLeaf: { value: size } }, vertexShader: `uniform vec4 uGust, uGustP; uniform float uTime, uLeaf; attribute vec4 seed; attribute vec3 tint; varying vec3 vC; varying float vA;
        void main(){
          float R = uGustP.w, s = -1.25 + uGustP.z * (2.9 + seed.z * 0.9) - seed.y * 0.95, w = uTime * (2.0 + seed.z * 2.0) + seed.w * 6.28;
          float side = seed.x * 0.9 + 0.05 * sin(w * 0.7 + s * 4.0), up = 0.03 + 0.085 * seed.w + 0.022 * sin(w + s * 6.0);
          vec3 c = vec3(uGustP.x + (uGust.x * s - uGust.y * side) * R, 1.5 + up * R, uGustP.y + (uGust.y * s + uGust.x * side) * R);
          float a = w * 2.3, b = w * 1.7 + seed.y * 6.0; vec3 q = position * R * 0.0082 * uLeaf * (0.65 + 0.7 * seed.y);
          q = vec3(q.x * cos(a) - q.z * sin(a), 0.0, q.x * sin(a) + q.z * cos(a)); q = vec3(q.x, q.z * sin(b), q.z * cos(b));
          vC = tint * (0.8 + 0.35 * abs(sin(b))); vA = smoothstep(-1.2, -0.85, s) * (1.0 - smoothstep(0.9, 1.25, s)); gl_Position = projectionMatrix * viewMatrix * vec4(c + q, 1.0); }`,
      fragmentShader: `uniform vec4 uGust; varying vec3 vC; varying float vA; void main(){ gl_FragColor = vec4(vC, vA * min(1.0, uGust.w * 1.6));
          #include <encodings_fragment>
        }` }));
    for (const m of [ribbons, leaves]) { m.frustumCulled = false; m.renderOrder = 4; m.userData.p = -1; g.add(m); }
    g.visible = false; g.userData.u = UL; return g;
  }
  // the weather clock: calm, then a gust that crosses whatever the player is looking at
  const wind = { next: 0, t0: 0, dur: 0, on: false, group: null, n: 0 };
  function startGust(now, view) {
    const a = 0.32 + (Math.sin(++wind.n * 2.4) * 0.5) * 0.7, R = Math.max(14, view.reach), dx = Math.cos(a), dz = Math.sin(a), s0 = view.x * dx + view.z * dz;
    Object.assign(wind, { on: true, t0: now, dur: 6200, R, s0 }); U.uGust.value.set(dx, dz, 0, 0); U.uGustB.value.set(R * 1.15, view.z * dx - view.x * dz, R * 1.25, 0);
    if (wind.group) wind.group.userData.u.uGustP.value.set(view.x, view.z, 0, R);
  }
  function tick(now, { view, calm, soft }) {
    U.uTime.value = now / 1000; U.uFlow.value = calm ? 0 : 1; U.uCloud.value += ((soft ? 0 : 1) - U.uCloud.value) * 0.08;
    if (calm || !view) { wind.on = false; U.uGust.value.w = 0; if (wind.group) wind.group.visible = false; return; }
    if (!wind.next) wind.next = now + 2500;
    if (!wind.on && now > wind.next) startGust(now, view);
    if (wind.on) {
      const k = (now - wind.t0) / wind.dur;
      if (k >= 1 || k < 0) { wind.on = false; wind.next = now + 6500 + Math.random() * 8000; U.uGust.value.w = 0; }
      else { U.uGust.value.z = wind.s0 + wind.R * (-1.35 + 3.9 * k); U.uGust.value.w = Math.min(1, k * 8, (1 - k) * 5); if (wind.group) wind.group.userData.u.uGustP.value.z = k; }
    }
    if (wind.group) wind.group.visible = wind.on && !soft;
  }

  // ---------- birds: a few skeins crossing the country, high enough to clear the peaks ----------
  function birds(W, H, size, mapId) {
    const g = new T.InstancedBufferGeometry(), wing = (q) => [0, 0, 0.28, q, 0, 0.02, 0, 0, -0.22]; // one triangle a wing, one for the body and tail
    g.setAttribute('position', new T.Float32BufferAttribute([...wing(-1.25), ...wing(1.25), -0.1, 0.02, 0.1, 0.1, 0.02, 0.1, 0, 0.02, -0.62, -0.07, 0.02, 0.2, 0.07, 0.02, 0.2, 0, 0.02, 0.62], 3));
    const s = [], F = 4; for (let f = 0; f < F; f++) { const n = 5 + (f * 3) % 5; for (let k = 0; k < n; k++) { const r = (k + 1) >> 1, sd = k % 2 ? 1 : -1; s.push(f, r * sd * 1.9 + Math.sin(k * 5.1 + f) * 0.4, -r * 1.7 + Math.cos(k * 3.7) * 0.4, k * 1.7 + f); } }
    g.setAttribute('seed', new T.InstancedBufferAttribute(new Float32Array(s), 4)); g.instanceCount = s.length / 4;
    const m = new T.Mesh(g, new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { ...U, uSize: { value: new T.Vector3(W, H, size) }, uTint: { value: lin(mapId === 'usa' || mapId === 'pak' ? '#4a4038' : '#fbf7ec') }, uTip: { value: lin('#2b2622') } },
      vertexShader: `uniform float uTime; uniform vec3 uSize; attribute vec4 seed; varying float vT;
        void main(){ float f = seed.x, sp = 3.2 + f * 0.5, a0 = f * 1.9 + 0.5, L = length(uSize.xy) * 1.25, s = mod(uTime * sp + f * L * 0.31, L) - L * 0.5;
          float a = a0 + 0.35 * sin(s / L * 6.28 + f), c = cos(a0), n = sin(a0); vec2 ctr = uSize.xy * 0.5 + vec2(-n, c) * (f - 1.5) * uSize.y * 0.2;
          vec2 at = ctr + vec2(c, n) * s + vec2(-n, c) * sin(s / L * 12.0 + f) * 6.0, fwd = normalize(vec2(c, n) + vec2(-n, c) * 0.35 * cos(s / L * 12.0 + f));
          float flap = sin(uTime * 7.5 + seed.w) * (0.35 + 0.65 * smoothstep(-0.2, 0.5, sin(uTime * 0.6 + seed.w * 0.4))); vec3 q = position; vT = abs(q.x); q.y += abs(q.x) * (0.12 + 0.42 * flap); q.x *= 1.0 - 0.12 * abs(flap);
          q.xz += seed.yz; q *= uSize.z; vec3 w = vec3(at.x - fwd.y * q.x + fwd.x * q.z, uSize.z * 11.0 + f * 1.2 + q.y + sin(uTime * 0.9 + seed.w) * 0.12, at.y + fwd.x * q.x + fwd.y * q.z);
          gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`,
      fragmentShader: `uniform vec3 uTint, uTip; varying float vT; void main(){ gl_FragColor = vec4(mix(uTint, uTip, smoothstep(0.75, 1.0, vT)), 1.0);
          #include <encodings_fragment>
        }` }));
    m.frustumCulled = false; m.userData.p = -1; return m;
  }

  // ---------- pictures from the interface's own line art and paintings, for drawing into textures ----------
  const pics = {};
  function picture(key, src, done) {
    const p = pics[key] || (pics[key] = (() => { const o = { im: new Image(), ok: false, q: [] }; o.im.onload = () => { o.ok = true; o.q.forEach(f => f(o.im)); o.q = []; }; o.im.onerror = () => { o.q = []; }; o.im.src = src(); return o; })());
    if (p.ok) done(p.im); else p.q.push(done);
  }
  const svgUrl = s => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
  const inner = id => { const e = document.getElementById(id); return e ? new XMLSerializer().serializeToString(e) : ''; };
  function chargeSvg(name, col, w) {
    GL.sprite(); const k = GL.has(EMBLEM[name]) ? EMBLEM[name] : 'star8', e = document.getElementById('gl-' + k);
    return `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="-2 -2 52 52" fill="none" stroke="${col}" color="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${e ? [...e.childNodes].map(n => new XMLSerializer().serializeToString(n)).join('') : ''}</svg>`;
  }
  // a house's full arms: Will's painting where the browser lets a page read it, else the drawn arms. (A page opened
  // straight from disk may show a picture but not copy it into a texture; the single-file build has no such limit.)
  function arms(f, mid, done) {
    const art = typeof artFor === 'function' ? artFor('house', f.fid || f.id, 'crest', mid) : null;
    if (art && (location.protocol !== 'file:' || /^data:/.test(art.src))) return picture('art' + (f.fid || f.id), () => art.src, done);
    picture('drawn' + mid + (f.fid || f.id), () => {
      const s = HERALD.crest(f, 60, mid, { drawn: true, full: false }).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ').replace(/width="\d+" height="\d+"/, 'width="256" height="331"');
      const d = document.getElementById('hgGold'), defs = d ? new XMLSerializer().serializeToString(d.closest('defs')) : '', ch = (s.match(/#(gl-\w+)/) || [])[1];
      return svgUrl(s.replace(/>/, '>' + defs + (ch ? inner(ch) : '')));
    }, done);
  }
  function canvasTex(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8; return t; }
  const GOLD = [[0, '#fff4c6'], [0.18, '#f3d27a'], [0.4, '#c08f31'], [0.55, '#8d5f18'], [0.7, '#e7c364'], [0.86, '#fbe8a6'], [1, '#9c6c1f']];
  const gold = (g, x0, y0, x1, y1) => { const m = g.createLinearGradient(x0, y0, x1, y1); GOLD.forEach(([o, c]) => m.addColorStop(o, c)); return m; };

  // the arms over a capital: the painted shield on a gilded medallion ringed in the exact colour of the house's
  // borders and army shields, crowned with rays for the player, and standing on a point like a planted standard
  function capitalTex(f, mid, mine) {
    const t = canvasTex(256, 320), g = t.image.getContext('2d'), X = 128, Y = 142, R = 98;
    const paint = im => {
      g.clearRect(0, 0, 256, 320);
      const halo = g.createRadialGradient(X, Y, R * 0.8, X, Y, 128); halo.addColorStop(0, f.col); halo.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = 0.55; g.fillStyle = halo; g.fillRect(0, 0, 256, 280); g.globalAlpha = 1;
      if (mine) { g.fillStyle = gold(g, 30, 20, 220, 260); for (let k = 0; k < 24; k++) { const a = k / 24 * 6.2832, r = k % 2 ? 114 : 126, w = 0.075; g.beginPath(); g.moveTo(X + Math.cos(a - w) * R, Y + Math.sin(a - w) * R); g.lineTo(X + Math.cos(a) * r, Y + Math.sin(a) * r); g.lineTo(X + Math.cos(a + w) * R, Y + Math.sin(a + w) * R); g.fill(); } }
      // two pennon tails in the house colours, and the point they are planted on
      g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = '#1b1208';
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(X + s * 34, Y + 70); g.lineTo(X + s * 104, Y + 92); g.lineTo(X + s * 88, Y + 116); g.lineTo(X + s * 98, Y + 146); g.lineTo(X + s * 14, Y + 118); g.closePath(); g.stroke(); const l = g.createLinearGradient(X, 0, X + s * 104, 0); l.addColorStop(0, f.dk); l.addColorStop(1, f.col); g.fillStyle = l; g.fill(); g.save(); g.clip(); g.strokeStyle = '#f3d27a'; g.lineWidth = 5; g.beginPath(); g.moveTo(X + s * 14, Y + 111); g.lineTo(X + s * 100, Y + 139); g.stroke(); g.restore(); g.lineWidth = 5; g.strokeStyle = '#1b1208'; }
      g.beginPath(); g.moveTo(X - 26, Y + 84); g.lineTo(X + 26, Y + 84); g.lineTo(X, 316); g.closePath(); g.stroke(); g.fillStyle = gold(g, X - 24, 0, X + 24, 0); g.fill();
      const ring = (r, s) => { g.beginPath(); g.arc(X, Y, r, 0, 7); g.fillStyle = s; g.fill(); };
      g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 10; ring(R + 3, '#1b1208'); g.shadowColor = 'transparent';
      ring(R, gold(g, 40, 50, 210, 240)); ring(R - 7, '#1b1208'); ring(R - 9, f.col); ring(R - 24, gold(g, 200, 230, 50, 60)); ring(R - 28, '#1b1208');
      const fld = g.createRadialGradient(X - 20, Y - 26, 6, X, Y, R - 29); fld.addColorStop(0, '#fbf1d8'); fld.addColorStop(0.7, '#e6d2a4'); fld.addColorStop(1, '#a98a52'); ring(R - 29, fld);
      g.fillStyle = '#fff3c4'; for (let k = 0; k < 28; k++) { const a = k / 28 * 6.2832; g.beginPath(); g.arc(X + Math.cos(a) * (R - 16.5), Y + Math.sin(a) * (R - 16.5), 2.7, 0, 7); g.fill(); }
      if (im) { const k = Math.min(176 / im.width, 186 / im.height), w = im.width * k, h = im.height * k; g.shadowColor = 'rgba(20,10,0,.7)'; g.shadowBlur = 9; g.shadowOffsetY = 3; g.drawImage(im, X - w / 2, Y - h / 2 - 2, w, h); g.shadowColor = 'transparent'; g.shadowOffsetY = 0; }
      t.needsUpdate = true;
    };
    paint(null); arms(f, mid, paint); return t;
  }
  // the seal laid on the ground round a capital: a road of the house colour between gold kerbs, with laurel leaves
  function sealTex(f) {
    const t = canvasTex(256, 256), g = t.image.getContext('2d'), X = 128;
    const band = (r, w, s) => { g.beginPath(); g.arc(X, X, r, 0, 7); g.lineWidth = w; g.strokeStyle = s; g.stroke(); };
    g.globalAlpha = 0.9; band(108, 30, f.dk); g.globalAlpha = 1; band(108, 20, f.col); band(124, 4, gold(g, 0, 0, 256, 256)); band(92, 4, gold(g, 256, 0, 0, 256));
    g.fillStyle = '#ffe9ae'; for (let k = 0; k < 40; k++) { const a = k / 40 * 6.2832; g.save(); g.translate(X + Math.cos(a) * 108, X + Math.sin(a) * 108); g.rotate(a + Math.PI / 2 + (k % 2 ? 0.5 : -0.5)); g.beginPath(); g.ellipse(0, 0, 7.5, 2.7, 0, 0, 7); g.fill(); g.restore(); }
    t.needsUpdate = true; return t;
  }
  // every house's flag side by side in one texture, so all the flags on the board are a single draw call
  const CELL = [192, 128];
  function flagAtlas(houses, mid) {
    const n = houses.length, t = canvasTex(CELL[0] * n, CELL[1]), g = t.image.getContext('2d');
    houses.forEach((f, i) => {
      const x = i * CELL[0]; g.save(); g.beginPath(); g.rect(x, 0, CELL[0], CELL[1]); g.clip();
      // swallow-tailed, in the house colour with a dark hoist and gold edging
      const cut = r => { g.beginPath(); g.moveTo(x + r, r + 2); g.lineTo(x + 188 - r * 1.6, r + 2); g.lineTo(x + 156 - r, 64); g.lineTo(x + 188 - r * 1.6, 126 - r); g.lineTo(x + r, 126 - r); g.closePath(); };
      cut(0); g.fillStyle = '#e7c364'; g.fill(); cut(7); g.fillStyle = f.col; g.fill(); g.save(); g.clip(); g.fillStyle = f.dk; g.fillRect(x, 0, 24, 128); g.fillStyle = '#e7c364'; g.fillRect(x + 24, 0, 5, 128); g.restore();
      g.restore();
      picture('charge' + f.name, () => svgUrl(chargeSvg(f.name, '#1b1208', 6)), a => { g.drawImage(a, x + 38, 13, 102, 102); picture('charge2' + f.name, () => svgUrl(chargeSvg(f.name, '#fff3cf', 2.9)), b => { g.drawImage(b, x + 38, 13, 102, 102); t.needsUpdate = true; }); });
    });
    t.needsUpdate = true; return t;
  }
  function flagMesh(houses, mid, max) {
    const g = new T.PlaneGeometry(1, 1, 10, 3).translate(0.5, 0, 0), cell = new T.InstancedBufferAttribute(new Float32Array(max), 1); g.setAttribute('aCell', cell);
    const m = new T.MeshStandardMaterial({ map: flagAtlas(houses, mid), roughness: 0.8, metalness: 0, side: T.DoubleSide, alphaTest: 0.5, emissive: new T.Color(1, 1, 1), emissiveIntensity: 0.16 }); m.emissiveMap = m.map; // a little of its own light, so the colours carry in shade
    m.onBeforeCompile = sh => {
      link(sh); sh.vertexShader = 'attribute float aCell;\n' + GUST + 'uniform float uFlow; varying vec2 vWx; varying float vFold;\n' + sh.vertexShader
        .replace('#include <uv_vertex>', `vUv = vec2((uv.x + aCell) / ${houses.length}.0, uv.y);`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          { vec2 at = instanceMatrix[3].xz; float g = gustAt(at) * uFlow, x = uv.x, k = at.x * 1.7 + at.y * 1.1, ph = uTime * 3.6 * uFlow - x * 6.5 + k, p2 = uTime * 12.0 * uFlow - x * 10.0 + k;
            float w = (sin(ph) * 0.17 + sin(p2) * 0.13 * g) * x; transformed.z += w; vFold = cos(ph) * 0.20 * x + cos(p2) * 0.16 * g * x; transformed.y -= x * x * 0.30 * (1.0 - g) + sin(ph * 0.8) * 0.05 * x; transformed.x *= 0.93 + 0.07 * g;
            vWx = (instanceMatrix * vec4(transformed, 1.0)).xz; }`);
      sh.fragmentShader = GUST + SKY + 'varying vec2 vWx; varying float vFold;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb *= 1.0 + vFold * 1.6;').replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb *= cloudTint(vWx);\n#include <tonemapping_fragment>');
    };
    m.customProgramCacheKey = () => 'flags' + houses.length;
    const M = new T.InstancedMesh(g, m, max); M.count = 0; M.frustumCulled = false; M.castShadow = false; M.userData.p = -1; M.userData.cell = cell; return M;
  }

  // ---------- conquest: a fountain of sparks in the new owner's colours ----------
  const SPARK_N = 70;
  function sparks(x, y, z, size, col) {
    const p = [], v = [], c = [], a = lin(col), b = lin('#ffdf8a'); for (let i = 0; i < SPARK_N; i++) { const an = Math.random() * 6.283, r = 0.35 + Math.random() * 0.9, u = 1.9 + Math.random() * 2.4, q = i % 3 ? a : b; p.push(x, y, z); v.push(Math.cos(an) * r, u, Math.sin(an) * r); c.push(q.r, q.g, q.b); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('vel', new T.Float32BufferAttribute(v, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
    const m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexColors: true, uniforms: { uA: { value: 0 }, uS: { value: size }, uPx: { value: 1 } },
      vertexShader: 'attribute vec3 vel; uniform float uA, uS, uPx; varying vec3 vC; varying float vL; void main(){ vC = color; float t = uA * 1.5, k = fract(vel.y * 7.3); vL = max(0.0, 1.0 - uA * (0.85 + 0.6 * k)); vec3 q = position + (vel * t - vec3(0.0, 1.55 * t * t, 0.0)) * uS; vec4 e = viewMatrix * vec4(q, 1.0); gl_Position = projectionMatrix * e; gl_PointSize = clamp(uPx * uS * (0.10 + 0.10 * k) * vL / -e.z, 1.5, 16.0); }',
      fragmentShader: `varying vec3 vC; varying float vL; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; float k = 1.0 - smoothstep(0.0, 1.0, r); gl_FragColor = vec4(mix(vC, vec3(1.0), k * k * 0.55) * 1.5, k * vL);
          #include <encodings_fragment>
        }` }));
    m.frustumCulled = false; m.renderOrder = 9; return m;
  }

  return { U, weather, noiseTex, shoreDistance, seaMaterial, gustMeshes, wind, tick, birds, capitalTex, sealTex, flagMesh, sparks };
})();
