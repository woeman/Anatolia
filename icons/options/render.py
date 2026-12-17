"""Renders the option SVGs to PNG. Usage: python3 icons/options/render.py icons/options icons/options (needs cairosvg, Pillow)"""
import cairosvg, sys, os
from PIL import Image, ImageDraw
src, out = sys.argv[1], sys.argv[2]
for n in ['icon-1-crest', 'icon-2-provinces', 'icon-3-seal']:
    cairosvg.svg2png(url=f'{src}/{n}.svg', write_to=f'{out}/{n}-1024.png', output_width=1024, output_height=1024)
    im = Image.open(f'{out}/{n}-1024.png').convert('RGBA')
    for s in (512, 192, 32):
        im.resize((s, s), Image.LANCZOS).save(f'{out}/{n}-{s}.png')
print('rendered')
