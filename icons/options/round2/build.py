"""Round 2: app icons built from the game's own painted house arms, set on lacquer grounds.
Usage: python3 build.py <repo> <outdir>"""
import sys, math, random
from PIL import Image, ImageDraw, ImageFilter, ImageChops, ImageEnhance
REPO, OUT = sys.argv[1], sys.argv[2]
S = 1024
OPTS = [
  # (file stem, house id, ground inner, ground outer, glow)
  ('icon-4-lamassu', 'irq1', (40, 62, 120), (6, 10, 32), (230, 190, 110)),
  ('icon-5-eagle',   'tur1', (26, 92, 70),  (3, 22, 16), (230, 201, 131)),
  ('icon-6-dragon',  'gbr4', (118, 26, 30), (28, 4, 8),  (240, 190, 120)),
]
def radial(inner, outer, cy=0.46, power=1.25):
    g = Image.new('RGB', (S, S)); px = g.load()
    for y in range(S):
        for x in range(S):
            d = min(1, math.hypot((x - S/2) / (S*0.72), (y - S*cy) / (S*0.72)))
            t = d ** power
            px[x, y] = tuple(int(inner[i] + (outer[i] - inner[i]) * t) for i in range(3))
    return g
def damask(col, alpha=22):
    """a faint engraved lattice of quatrefoils, like the game's damask"""
    lay = Image.new('RGBA', (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    step = 96
    for j in range(-1, S // step + 2):
        for i in range(-1, S // step + 2):
            cx, cy = i * step + (step // 2 if j % 2 else 0), j * step * 0.87
            for k in range(4):
                a = math.radians(45 + 90 * k)
                ex, ey = cx + 17 * math.cos(a), cy + 17 * math.sin(a)
                d.ellipse((ex - 13, ey - 13, ex + 13, ey + 13), outline=col + (alpha,), width=3)
            d.ellipse((cx - 5, cy - 5, cx + 5, cy + 5), fill=col + (alpha + 8,))
            d.line((cx, cy - step*0.44, cx + step/2, cy), fill=col + (alpha // 2,), width=2)
            d.line((cx, cy + step*0.44, cx + step/2, cy), fill=col + (alpha // 2,), width=2)
    return lay
def grain(amount=10, seed=7):
    rnd = random.Random(seed)
    n = Image.effect_noise((S, S), 40).convert('L')
    return n
def fit_scale(crest, r_safe):
    a = crest.split()[3]; w, h = crest.size; px = a.load()
    cx, cy = w / 2, h / 2; m = 0
    for y in range(0, h, 2):
        for x in range(0, w, 2):
            if px[x, y] > 60: m = max(m, math.hypot(x - cx, y - cy))
    return r_safe / m
for stem, hid, inner, outer, glow in OPTS:
    crest = Image.open(f'{REPO}/assets/houses/{hid}/crest-384.webp').convert('RGBA')
    crest = crest.crop(crest.split()[3].getbbox())
    # pad to square around its own centre
    w, h = crest.size; side = max(w, h)
    sq = Image.new('RGBA', (side, side), (0, 0, 0, 0)); sq.paste(crest, ((side - w) // 2, (side - h) // 2)); crest = sq
    k = fit_scale(crest, 396)
    size = int(side * k)
    big = crest.resize((size, size), Image.LANCZOS)
    big = big.filter(ImageFilter.UnsharpMask(radius=2.2, percent=70, threshold=2))
    rgb = ImageEnhance.Contrast(big.convert('RGB')).enhance(1.06); rgb = ImageEnhance.Color(rgb).enhance(1.05)
    big = Image.merge('RGBA', (*rgb.split(), big.split()[3]))
    # ground
    g = radial(inner, outer).convert('RGBA')
    g = Image.alpha_composite(g, damask(tuple(min(255, c + 60) for c in inner), 20))
    # gold glow behind the arms
    gl = Image.new('RGBA', (S, S), (0, 0, 0, 0)); ImageDraw.Draw(gl).ellipse((S/2 - 330, S*0.47 - 330, S/2 + 330, S*0.47 + 330), fill=glow + (120,))
    g = Image.alpha_composite(g, gl.filter(ImageFilter.GaussianBlur(110)))
    # fine rays
    rays = Image.new('RGBA', (S, S), (0, 0, 0, 0)); rd = ImageDraw.Draw(rays)
    for a in range(0, 360, 6):
        a1, a2 = math.radians(a - 1.1), math.radians(a + 1.1)
        rd.polygon([(S/2, S/2), (S/2 + 760*math.cos(a1), S/2 + 760*math.sin(a1)), (S/2 + 760*math.cos(a2), S/2 + 760*math.sin(a2))], fill=glow + (10,))
    g = Image.alpha_composite(g, rays.filter(ImageFilter.GaussianBlur(2)))
    # vignette
    vg = Image.new('L', (S, S), 0); ImageDraw.Draw(vg).ellipse((-180, -180, S + 180, S + 180), fill=255)
    vg = ImageChops.invert(vg.filter(ImageFilter.GaussianBlur(160)))
    dark = Image.new('RGBA', (S, S), (0, 0, 0, 255)); dark.putalpha(vg.point(lambda v: int(v * 0.55)))
    g = Image.alpha_composite(g, dark)
    # painterly grain
    n = Image.effect_noise((S, S), 28).convert('L').point(lambda v: v)
    nl = Image.merge('RGBA', (n, n, n, Image.new('L', (S, S), 14)))
    g = Image.alpha_composite(g, nl)
    # shadow and arms
    ox, oy = (S - size) // 2, (S - size) // 2 + 6
    sh = Image.new('RGBA', (S, S), (0, 0, 0, 0)); sa = Image.new('RGBA', big.size, (0, 0, 0, 255)); sa.putalpha(big.split()[3].point(lambda v: int(v * 0.75)))
    sh.paste(sa, (ox, oy + 18), sa); g = Image.alpha_composite(g, sh.filter(ImageFilter.GaussianBlur(16)))
    g.paste(big, (ox, oy), big)
    g = g.convert('RGB')
    g.save(f'{OUT}/{stem}-1024.png')
    for s in (512, 192, 180, 96, 64, 48, 32):
        im = g.resize((s, s), Image.LANCZOS)
        if s <= 64: im = im.filter(ImageFilter.UnsharpMask(radius=0.8, percent=60, threshold=1))
        im.save(f'{OUT}/{stem}-{s}.png')
    print(stem, 'scale', round(k, 2), 'size', size)
