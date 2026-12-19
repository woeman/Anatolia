# Iraq 3D Map for Vassalia (`maps/iraq-3d/`)

A painterly, geographically faithful 3D map of Iraq (**Mesopotamia 19**) built for **Vassalia**'s guided mode (`MAPS.irq`). It decodes the exact `MAPS.irq` province grid from `js/maps.js` and implements the full `V3` 3D board contract from `js/world3d.js`, so it plugs directly into Vassalia without altering existing game logic or other campaigns.

Everything in this folder is self-contained (zero external CDN requests, zero `BoxGeometry`/voxel primitives, and zero edits to files outside `maps/iraq-3d/`).

---

## What's Included

| File | Purpose |
| --- | --- |
| `iraq-geo-data.js` | Calibrated equirectangular projection (`38.8°E–48.7°E`, `29.0°N–37.4°N`) matching `MAPS.irq`, identical Base64-RLE grid decoder (`decodeGrid`), all 19 real governorate capitals, 10 historic landmarks, 8 rivers/tributaries, 6 lakes, 7 marsh lobes, Zagros mountain massifs, Western Desert wadis, and camera presets. |
| `iraq-terrain.js` | Continuous smooth 3D relief mesh (`340×340` on high quality), linear-space GLSL painterly oil-brushwork terrain shader, flowing 3D river ribbons, lakes, Persian Gulf, marsh lagoons, smooth watercolor political/guided-mode overlay (`1024×1024`), watertight shared-arc draped 3D province borders, and per-province pulsing highlight ribbons. |
| `iraq-cities.js` | Sculpted smooth architectural and organic meshes (`LatheGeometry`, `TubeGeometry`, `ExtrudeGeometry`, deformed spheres/icosahedrons — **no cubes or voxels**): real city skylines, regional landmarks, date palm groves, Kurdish oak/cypress trees, marsh reedbeds, animated lateen-sail dhows and mashhoof canoes, plus Vassalia parchment dice tokens and round gilded Iraqi army shields. |
| `iraq3d-map.js` | Main controller (`Iraq3DMap.create(...)`) implementing Vassalia's `V3` API (`sync`, `resize`, `enable`, `zoomBy`, `turn`, `pan`, `focus`, `project`, `footprint`, `zoomFactor`, `burst`, `ring`, `reset`, `setView`, `setQuality`, `retext`, `rebuild`, `motion`) plus the one-call `Iraq3DMap.attachToVassalia()` drop-in hook. |
| `index.html` & `preview.css` | Standalone interactive preview & Avicenna Guided Mode sandbox loading `../../js/vendor/three-r14x-orbit.js`, `../../js/maps.js`, and `../../css/fonts.css`. |

---

## Geographic & Visual Design

- **Exact `MAPS.irq` data loading**: `IRAQ_GEO.decodeGrid(MAPS.irq)` decodes the same Base64 run-length-encoded `170×170` grid (`0` = sea/Persian Gulf, `255` → `-1` = foreign land, `1..19` = governorates) as `loadMap('irq')` in `js/engine.js`. Province clicking, borders, watercolor ownership washes, and guided-mode highlights match Vassalia's gameplay grid cell-for-cell.
- **Rivers & Lakes**: Continuous sloped 3D water ribbons for the **Tigris**, **Euphrates**, **Shatt al-Arab**, **Greater Zab**, **Lesser Zab**, **Diyala**, **Shatt al-Gharraf**, and **Hillah branch**, plus Lakes **Tharthar**, **Razzaza**, **Habbaniyah**, **Mosul**, **Dokan**, and **Darbandikhan** flowing into the **Persian Gulf**.
- **Southern Marshes (Al-Ahwar)**: Interwoven turquoise lagoons, dense golden-olive reedbeds, curved reed **Mudhif** halls on separate islets, and black-pitched **mashhoof** canoes across Hawizeh, Central (Chibayish), and Hammar Marshes.
- **Zagros Foothills**: Folded mountain ridges rising across Duhok, Erbil, Sulaymaniyah, and Halabja with snow-dusted high summits, sunlit alpine valleys, and cypress/oak groves.
- **Western Desert**: Sunlit ochre limestone plateau across Al-Anbar, Najaf, and Muthanna carved by meandering dry wadis (Wadi Hauran, Wadi al-Ubayyid, Wadi al-Khirr) with wind-carved sandstone outcrops and sparse tamarisk scrub.
- **Clear Province Borders**: Shared-arc boundary extraction with junction-pinned Laplacian and Chaikin smoothing, draped smoothly onto the 3D relief with slope-adaptive lift so borders stay legible across valleys and steep Zagros ridges alike (sepia ink for internal governorate borders, antique gold and dark umber for the international frontier).
- **Cities in Their Real Places**: All 19 governorate capitals sit at their true latitude/longitude (verified inside their corresponding `MAPS.irq` governorates), accompanied by recognizable historic monuments: Baghdad's golden-domed Round City, Erbil Citadel, Mosul's leaning Al-Hadba minaret & Nineveh tell, Babylon's lapis Ishtar Gate at Hillah, Karbala & Najaf golden shrines, Samarra's spiral Malwiya minaret, the Arch of Ctesiphon, the Great Ziggurat of Ur, Ancient Uruk, Haditha waterwheels, Al-Ukhaidir desert palace, and Hatra.

---

## How to Plug It Into Vassalia

### Option 1: Drop-In Integration in `index.html` (Recommended)

In the repository's root `index.html`, load the four map scripts right after `js/world3d.js` (before `js/ui.js`) and call `Iraq3DMap.attachToVassalia()`:

```html
<script src="js/world3d.js"></script>
<!-- Painterly 3D Iraq map plug-in (active whenever MAPD.id === 'irq') -->
<script src="maps/iraq-3d/iraq-geo-data.js"></script>
<script src="maps/iraq-3d/iraq-terrain.js"></script>
<script src="maps/iraq-3d/iraq-cities.js"></script>
<script src="maps/iraq-3d/iraq3d-map.js"></script>
<script>Iraq3DMap.attachToVassalia();</script>
<script src="js/port-models.js"></script>
```

#### What `Iraq3DMap.attachToVassalia()` does automatically

1. **Scoped to Iraq (`MAPD.id === 'irq'`)**: Whenever Vassalia starts or loads Iraq — including **Guided Mode** (`js/guide.js` with Avicenna), **Easy / Watch Mode** (`js/easy.js`, where `FIRST_MAP = 'irq'`), or a standard Iraq campaign — `V3` delegates transparently to `Iraq3DMap`. Switching to Turkey or any other map disables the Iraq canvas and delegates back to `js/world3d.js`.
2. **Full `V3` & Guided Mode parity**:
   - **Picking & selection**: Clicking any governorate raycasts the 3D terrain, resolves the `MAPS.irq` province index, and calls Vassalia's `pickTerr(p)`.
   - **Guided spotlights & labels**: `V3.project(p)` projects each governorate's **real city coordinate** in 3D, so `LBL` province labels and `GUIDE`'s pulsing spotlight ring (`#guideRing` in `js/guide.js`) anchor cleanly onto the real cities.
   - **Minimap, camera & effects**: `V3.footprint()`, `V3.focus()`, `V3.reset()`, `V3.zoomBy()`, `V3.turn()`, `V3.pan()`, `V3.burst()`, `V3.ring()`, `#zLbl` zoom readout, `Immersive` / `Political` view toggle (`P`), quality setting (`low` / `medium` / `high`), and reduced-motion mode all work seamlessly.
   - **State & highlights**: `V3.sync()` reads `S`, `hatchMap()`, and `showNums` directly, updating faction watercolor washes, settle/attack/march glow ribbons, parchment dice tokens, and round gilded Iraqi army shields.
3. **Offline standalone bundle**: Because `maps/iraq-3d/*.js` are pure scripts with no external asset fetches, running `python3 tools/build-standalone.py` automatically inlines them into `dist/Vassalia.html`.

### Option 2: Direct Programmatic Usage

If you want to mount the map in a dedicated guided-mode view or custom container:

```html
<script src="js/vendor/three-r14x-orbit.js"></script>
<script src="js/maps.js"></script>
<script src="maps/iraq-3d/iraq-geo-data.js"></script>
<script src="maps/iraq-3d/iraq-terrain.js"></script>
<script src="maps/iraq-3d/iraq-cities.js"></script>
<script src="maps/iraq-3d/iraq3d-map.js"></script>
<script>
  const map = Iraq3DMap.create({
    container: document.getElementById('stage'),
    labelLayer: document.getElementById('labels'), // optional; omit when Vassalia's LBL renders labels
    mapd: MAPS.irq,
    quality: 'high',       // 'low' | 'medium' | 'high'
    view: 'immersive',     // 'immersive' | 'political'
    showBorders: true,
    showLabels: true,
    showPieces: true,
    onPick: idx => console.log('Picked governorate:', idx, MAPS.irq.p[idx]?.n),
  });

  // Push any Vassalia game state S and optional Int8Array hatch map (-1 none, 0 settle, 1 attack, 2 march)
  map.sync(S, hatch);

  // Guided camera fly-to presets: 'overview' | 'baghdad' | 'zagros' | 'marshes' | 'desert' | 'babylon' | 'mosul'
  map.flyTo('marshes');
</script>
```

---

## Standalone Preview

Open `maps/iraq-3d/index.html` directly in a browser (from a local static server or `file://`) to explore the map and test an interactive Avicenna Guided Mode preview:

- **Mouse / Touch**: Left-drag to pan, right-drag (or two-finger rotate) to orbit, scroll/pinch to zoom, click any governorate to inspect or settle/raise armies.
- **Shortcuts**: `P` Political/Immersive view · `B` Borders · `L` Labels · `G` Guided Mode · `R` Reset camera · `1`–`7` Geographic camera presets.
- **URL Parameters**: `?preset=overview|baghdad|zagros|marshes|desert|babylon|mosul`, `?political=1`, `?guided=0`, `?borders=0`, `?labels=0`, `?quality=low|medium|high`, `?clean=1` (hides chrome).
