# App icon options, round 2 (not live)

Will turned down round one (flat vector crest, provinces, seal) and asked for "a complicated emblem crest sort of thing". These three use the painted house arms already in the game (`assets/houses/<id>/crest-384.webp`), each set on a lacquered ground with a damask lattice, a gold glow, fine rays, a vignette and a drop shadow.

1. **The Lamassu** (`icon-4-lamassu-*.png`): house `irq1`, on lapis blue.
2. **The Double Eagle** (`icon-5-eagle-*.png`): house `tur1`, on jade.
3. **The Crowned Dragon** (`icon-6-dragon-*.png`): house `gbr4`, on oxblood.

Each is full-bleed with the arms inside the maskable safe circle (radius about 39% of the icon), so one file serves as both the normal and the maskable icon. `contact-sheet.png` shows the safe circle in magenta.

The arms are painted at 384 px, so the 1024 px versions are upscaled and a little soft; 512 and below are crisp. A larger original of the chosen house's arms would sharpen the 1024.

Rebuild: `python3 icons/options/round2/build.py . icons/options/round2` from the repo root (needs Pillow).
