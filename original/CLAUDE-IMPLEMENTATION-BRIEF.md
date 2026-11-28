# ANATOLIA 81 — The Living Empire
## Creative direction and implementation brief for Claude Code

Act as the creative director, senior Three.js engineer, technical artist, UI/UX designer and QA engineer for a premium historical 4X strategy game. Transform the existing Anatolia 81 browser game into an immersive, visually coherent historical strategy experience. The six supplied concept images define the visual ambition; they are not screenshots of working functionality.

### 1. Audit and protect the existing game
- Read `game/Anatolia-81-original.html` completely (including rendering functions, state transitions, campaign data, save/load, rules and optional online play). Preserve the original byte-for-byte as a backup. Work on a new playable build, e.g. `game/Anatolia-81-enhanced.html`.
- Inspect the existing 3D renderer and its 2D fallback, province geometry, coordinate projection, hit testing, camera controls, ownership updates, markers, and state update/render lifecycle. Reuse the proven systems rather than replacing the simulation.
- Preserve all existing campaigns, irregular geographic province boundaries, adjacency, faction identities, production/dice mechanics, victory conditions, council roles and effects, research, diplomacy, trade, AI, Scholar mode, configurable rules, and online play where already present. Do not silently change rules, resource types, names or balance to match the mockups. Preserve existing saves where practicable; version and migrate if necessary.
- Establish a regression checklist before altering code. If the game has no automated tests, create a small reproducible smoke-test harness as practical. Do not treat a successful page load as proof that the game works.

### 2. Read and interpret the six concept images
| File | Role |
| --- | --- |
| `concepts/01-title-splash.png` | Direct-use artwork for the main menu or Turkey campaign introduction. Overlay real HTML title and controls. Because it is Ottoman-centric, do not imply that every campaign shares that culture. |
| `concepts/02-gameplay-target.png` | Primary visual target: miniature world, terrain, lighting, dynamic city labels, restrained HUD. Recreate its qualities in live Three.js; do not use it as a static map. |
| `concepts/03-terrain-asset-atlas.png` | Technical art reference for terrain, improvements, buildings, units and settlement progression. Not a ready-made sprite atlas or a source of new gameplay rules. |
| `concepts/04-ottoman-faction.png` | Direct-use artwork for Ottoman selection, introductory scenes and appropriate diplomacy panels. |
| `concepts/05-council-characters.png` | Concept and direct-use portrait source for Adam Smith, Alexander the Great and Epictetus. Crop portrait regions individually; exclude baked-in text and quotes. Use existing role names and mechanics, live HTML text and accurate content. |
| `concepts/06-interface-design.png` | Design-system reference: jade, bronze, parchment, ornamental borders, typography, controls, resource icon treatment. Implement real reusable responsive components rather than a background screenshot. |

The illustrated hexes are aesthetic examples only. This game is based on actual province shapes: DO NOT convert provinces into hexagons. Mockup dates, counts, example buildings, resource categories, faction emblems, labels and quotes are illustrative and may not match the existing game or historical evidence. Use the actual game state as the authority. Avoid fake controls. Preserve the working campaign data rather than adding speculative functionality.

### 3. Art direction
Blend three complementary styles: a living sculpted tabletop world (map), an illuminated imperial atlas (interface), and cinematic historical romanticism (faction and character art). Replace the neon/mint war-room look with natural terrain, deep jade, warm gold, parchment, burgundy and Aegean blue. Suggested tokens: jade #0F3B2E, burgundy #7A1F1F, gold #C9A65B, parchment #F5E7C8, blue #234A6B, stone #8B8475. Use classical display serif titles with readable body text and clear numerals. Restrict ornate frames to major panels; maintain contrast and avoid excessive gold clutter. Turkish/Ottoman motifs should be campaign-specific rather than imposed on the other campaigns. Give all campaigns a coherent base theme with configurable regional accents.

### 4. Rebuild the live world renderer
- Keep existing real province geometry and interaction. Create visual depth through natural-coloured land, coherent elevation, terrain shading, layered vegetation and carefully placed mountains, hills, fields and coastline features. Use deterministic seeded placement and geographic/resource metadata when available; do not pretend invented decorative terrain is accurate geographic data.
- Use faction colour for boundary strokes, flags, city shields and subtle shading rather than opaque province fills in the immersive map. Keep a high-contrast political view for rapid ownership assessment. Preserve selection, legal moves, adjacency, hover and attack highlights.
- Build readable low-poly/miniature models from procedural geometry or genuinely available licensed local assets. Use grouped meshes and instancing for trees, buildings and repeated objects; give terrain/building components consistent scale, stylised textures and baked or economical contact shadows. Do not treat a rendered picture of a castle as a 3D model.
- Reflect actual state changes visibly: ownership banner changes, capitals and existing market/settlement improvements, army size and unrest indicators, resource production. Cosmetic variations must not imply nonexistent gameplay mechanics. Use existing resource metadata to guide props where available.
- Improve sea colour gradients, shallow coastlines, subtle animated water and ambient movement. Use restrained shadows, warm directional light and atmospheric depth without sacrificing strategic clarity. Add model/label level-of-detail, zoom-dependent detail and label collision handling. Keep camera pan/zoom and picking correct, including when overlays are open.
- Maintain the 2D renderer as a functional low-power option and a useful atlas/political view. Ensure 3D and 2D select the same province and show the same state.

### 5. Full-screen strategy UI
Make the board dominate the viewport. Build a top resource/status bar (actual current resources and income), compact navigation/map controls, a collapsible contextual inspector, accessible council/research/trade/diplomacy panels, log/chronicle, and a prominent turn control. Add a minimap if technically practical using the existing geographic projection. Reuse existing commands, validation and tooltips. Surface disabled actions with reasons. Provide responsive layouts for laptop and larger displays and preserve keyboard/accessibility support. Prefer real HTML/CSS controls and reusable SVG ornaments over raster text. Avoid covering the play area with permanently open panels. Menu art should be responsive and use a readable gradient overlay.

### 6. Integrate original artwork correctly
Create an asset manifest with purpose, path, campaign/faction/character ID and fallback. Copy direct-use paintings to an appropriate runtime asset directory; optimise them as WebP or similar where useful, retain the untouched originals in `concepts/`, and produce separate council portrait crops. Do not assume concept sheets are transparent sprites. Do not stretch character faces or use a full sheet as an in-game icon. Use consistent original SVG/procedural placeholders for figures and campaigns without commissioned art rather than mismatching Ottoman imagery or making remote image requests. Provide graceful fallbacks if any asset fails to load. Keep all runtime assets local; no new CDN dependency unless clearly justified. Preserve the original offline functionality, and document whether a local HTTP server is needed. If single-file portability is practical, offer an optional bundled HTML build, not at the expense of a maintainable project.

### 7. Immersion and feedback
Add tasteful, skippable feedback for existing game events: dice rolls, production pulses and floating resource gains, conquest banner transitions, research completion, appointments, trades, victory and defeat. Add ambient details such as flags, water, smoke or ships only when appropriate and economical. Create a coherent hierarchy between ambient movement and important feedback. Avoid lengthy mandatory animations. Add sound only if you have lawful local assets or can synthesize tasteful cues; expose mute and volume controls, respect browser autoplay rules, and provide reduced-motion and quality settings. Do not fabricate audio or claim features you did not build.

### 8. Execution sequence and engineering constraints
1. Audit original, document actual rules and baseline. Preserve it.
2. Establish design tokens, main menu, concept integration and full-screen shell.
3. Build a vertical slice in the Turkey campaign: terrain, a coastal city, a mountainous province, fields, faction boundary, selected province, actual council portraits, and turn/production feedback. Verify interactions before expanding.
4. Generalise the renderer and UI across all existing campaigns, with culturally appropriate fallback themes. Implement other map overlays only if based on actual game data.
5. Polish and optimise. Avoid per-frame geometry allocation, rebuild only dirty layers, cap device pixel ratio as appropriate, manage textures and dispose of obsolete meshes/materials. Test larger campaigns and 2D fallback. Include scalable quality options. Aim for smooth laptop performance; report measurements if available, not invented benchmarks.
6. Test all critical flows and fix regressions. Use browser automation/screenshots if available; otherwise document which checks were not possible and provide a manual test plan.

You have creative and engineering discretion to improve this brief when the source supports a better approach. Prioritise a coherent playable build over ornamental feature count. If a feature is technically infeasible, implement a meaningful fallback and document the tradeoff. Do not stop after giving recommendations: edit the code, integrate the artwork and produce a working build. If constrained, leave a completed vertical slice rather than breaking the game across eight campaigns.

### 9. Acceptance criteria and deliverables
- Original is unchanged; enhanced game has clear launch instructions and local assets resolve.
- Real province boundaries, actual rules, state, campaign data and all existing modes remain intact; verify save/reload and online paths as far as available.
- Turkey campaign is visibly more immersive than the baseline: natural terrain, distinct building/army silhouettes, clear ownership, readable labels and coherent historical UI.
- Main menu and Ottoman faction panels use supplied splash artwork; the three council portraits are integrated where their actual IDs match.
- Turn progression, dice/production, recruitment/movement/combat where enabled, markets/trade, diplomacy, research, Scholar mode, victory/defeat and restart remain functional. Test campaign switching and selection in both renderers.
- Quality settings, reduced motion and fallback rendering work; no avoidable console errors or broken images. Check desktop/laptop sizes, zoom extremes and high-density maps.
- Deliver enhanced HTML and any supporting assets, concise README with how to run, controls and asset organisation, a changelog, regression test report with pass/fail/not tested and known issues, and screenshots of actual running game if browser access allows. Do not pass off concept artwork as implementation screenshots.

The central goal: retain the identity and accessibility of Anatolia 81 while making it feel like a professionally art-directed historical strategy game. Invest especially in the world renderer, clarity and responsiveness; avoid a superficial CSS reskin.
