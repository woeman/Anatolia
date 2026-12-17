# App icon options (not live)

Three candidate home-screen icons for Vassalia, drawn in the game's own palette (jade `#0f3b2e`, gold `#c9a65b`/`#e6c983`, burgundy `#7a1f1f`, parchment `#f5e7c8`) with the Cinzel V from `fonts/`.

1. **The Crest** (`icon-1-crest.svg`): crowned gilt shield in burgundy with a Cinzel V, on jade.
2. **The Provinces** (`icon-2-provinces.svg`): seven painted province tiles in house colours, crown on the centre tile, on sea blue.
3. **The Seal** (`icon-3-seal.svg`): red wax seal with a gold eight-pointed star (one point per campaign) and a V, jade ribbons, on vellum.

Each is full-bleed with its key art inside the maskable safe circle (radius 40% of the icon), so one file serves as both the normal and the maskable icon. `contact-sheet.png` shows the safe circle in magenta and the small sizes.

None of this is wired into the game yet. Once one is picked it goes into a web manifest (192, 512, maskable), `apple-touch-icon` (180) and the favicon.

Rebuild: `python3 icons/options/gen.py icons/options && python3 icons/options/render.py icons/options icons/options` (needs fonttools, brotli, cairosvg and Pillow).
