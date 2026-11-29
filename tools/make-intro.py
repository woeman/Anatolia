#!/usr/bin/env python3
"""Render the opening cinematic: assets/video/intro.webm (and a poster still).

Usage: python3 tools/make-intro.py [--preview]   (--preview renders at half size and 12 fps, for a quick look)

The film is cut from the game's own paintings (Will's ChatGPT art): the eight campaign titles drift past with slow
camera moves, then, as the menu music swells at about 24 s, three victory paintings carry it to the end, where the
picture brightens into a warm haze and the page fades it out over the title screen.
The video is silent: the menu music (audio/music/tur-menu.mp3) plays alongside it from the top, so the cut times
below follow that piece. Golden dust, a slow light leak, a vignette and a gentle warm grade make it read as one film.
Nothing here is random at run time (fixed seed), so a re-render gives the same file.
"""
import os, subprocess, sys
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREVIEW = '--preview' in sys.argv
W, H = (640, 360) if PREVIEW else (1280, 720)
FPS = 12 if PREVIEW else 30
XF = 1.0                     # crossfade length, seconds
SWELL = 24.3                 # the menu music's big entry: a hard cut under a warm flash
END = 37.0

# (painting, start time, camera from, camera to); a camera is (centre x, centre y, zoom) in fractions of the
# painting, zoom 1 = the whole painting fills the frame
SHOTS = [
    ('chn/title',   0.0, (.55, .45, 1.32), (.50, .50, 1.08)),   # out of the mist
    ('jpn/title',   3.1, (.40, .55, 1.10), (.58, .45, 1.28)),
    ('pak/title',   6.2, (.62, .50, 1.30), (.46, .52, 1.12)),
    ('irq/title',   9.3, (.30, .48, 1.15), (.62, .48, 1.22)),
    ('tur/title',  12.4, (.50, .52, 1.06), (.56, .48, 1.34)),
    ('gbr/title',  15.5, (.70, .50, 1.30), (.42, .52, 1.12)),
    ('irl/title',  18.6, (.45, .40, 1.12), (.55, .52, 1.30)),
    ('usa/title',  21.7, (.40, .52, 1.22), (.66, .50, 1.36)),
    ('chn/victory', SWELL, (.50, .40, 1.40), (.50, .48, 1.14)),  # fireworks on the swell
    ('jpn/victory', 28.0, (.62, .46, 1.12), (.44, .50, 1.30)),
    ('gbr/victory', 31.7, (.50, .46, 1.36), (.50, .50, 1.00)),  # pull back to the whole scene, then the haze
]

def ease(t): return t * t * (3 - 2 * t)

def load(name):
    im = Image.open(os.path.join(ROOT, 'assets', 'campaigns', name.split('/')[0], name.split('/')[1] + '-1920.webp')).convert('RGB')
    return im

def frame_of(im, cam):
    cx, cy, z = cam
    sw, sh = im.size
    cw, ch = sw / z, sh / z
    x0 = min(max(cx * sw - cw / 2, 0), sw - cw); y0 = min(max(cy * sh - ch / 2, 0), sh - ch)
    # an affine map from output pixels to the painting, so the move is sub-pixel smooth (no zoompan jitter)
    a = cw / W; e = ch / H
    out = im.transform((W, H), Image.AFFINE, (a, 0, x0, 0, e, y0), resample=Image.BICUBIC)
    return np.asarray(out, dtype=np.float32) / 255.0

def main():
    rng = np.random.default_rng(81)
    ims = {n: load(n) for n, *_ in SHOTS}
    starts = [s[1] for s in SHOTS]
    ends = [(starts[i + 1] + (0 if starts[i + 1] == SWELL else XF)) if i + 1 < len(SHOTS) else END for i in range(len(SHOTS))]
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    nx, ny = (xx / W - .5) * 2, (yy / H - .5) * 2
    vignette = np.clip(1 - 0.38 * (nx ** 2 * .8 + ny ** 2) ** 1.2, 0, 1)[..., None]
    # golden dust: soft motes rising slowly, each with its own drift and twinkle
    N = 140
    px, py = rng.uniform(0, W, N), rng.uniform(0, H, N)
    vy, vx = rng.uniform(6, 22, N) * W / 1280, rng.uniform(-6, 6, N) * W / 1280
    rad, ph, br = rng.uniform(1.2, 3.6, N) * W / 1280, rng.uniform(0, 6.28, N), rng.uniform(.25, .8, N)
    gold = np.array([1.0, .78, .42], np.float32)
    outdir = os.path.join(ROOT, 'assets', 'video'); os.makedirs(outdir, exist_ok=True)
    out = os.path.join(outdir, 'intro-preview.webm' if PREVIEW else 'intro.webm')
    # frames go to a near-lossless master first, then a two-pass VP9 encode holds the film to about 6 MB
    # (detailed paintings that are always moving defeat a constant-quality encode, which came out at 13 MB)
    master = os.path.join(outdir, '_intro-master.mkv')
    enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                            '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '12', '-pix_fmt', 'yuv420p', master], stdin=subprocess.PIPE)
    nf = int(END * FPS)
    for f in range(nf):
        t = f / FPS
        img = np.zeros((H, W, 3), np.float32); wsum = 0.0
        for i, (n, s, c0, c1) in enumerate(SHOTS):
            e = ends[i]
            if t < s or t >= e: continue
            u = ease((t - s) / (e - s)) * .85 + (t - s) / (e - s) * .15   # mostly eased, never quite still
            cam = tuple(a + (b - a) * u for a, b in zip(c0, c1))
            w = 1.0
            if i > 0 and s != SWELL: w = min(w, (t - s) / XF)                        # fade in over the last shot
            if i + 1 < len(SHOTS) and starts[i + 1] != SWELL: w = min(w, (e - t) / XF) # and out under the next
            w = ease(max(0.0, min(1.0, w)))
            img += frame_of(ims[n], cam) * w; wsum += w
        if wsum > 0: img /= max(wsum, 1e-6) if wsum > 1 else 1
        # warm grade: lift the shadows a touch towards umber, warm the highlights
        img = img * np.array([1.03, 1.0, .93], np.float32) + np.array([.025, .015, 0], np.float32)
        img *= vignette
        # a slow light leak from the upper left, breathing
        leak = np.exp(-(((xx - W * (.15 + .1 * np.sin(t * .23))) / (W * .55)) ** 2 + ((yy + H * .2) / (H * .7)) ** 2))[..., None]
        img += leak * gold * (.10 + .05 * np.sin(t * .7))
        # dust
        cx = (px + vx * t) % W; cy = (py - vy * t) % H
        tw = br * (.6 + .4 * np.sin(t * 1.7 + ph))
        for k in range(N):
            r = rad[k]; x0, x1 = int(max(cx[k] - 3 * r, 0)), int(min(cx[k] + 3 * r + 1, W)); y0, y1 = int(max(cy[k] - 3 * r, 0)), int(min(cy[k] + 3 * r + 1, H))
            if x1 <= x0 or y1 <= y0: continue
            g = np.exp(-(((xx[y0:y1, x0:x1] - cx[k]) ** 2 + (yy[y0:y1, x0:x1] - cy[k]) ** 2) / (r * r)))[..., None]
            img[y0:y1, x0:x1] += g * gold * tw[k] * .55
        # the flash on the swell, and the haze at the end
        if SWELL - .15 <= t < SWELL + .9:
            k = (t - SWELL + .15) / .15 if t < SWELL else 1 - (t - SWELL) / .9
            img = img + (np.array([1, .86, .6], np.float32) - img) * (.75 * max(0, k) ** 1.5)
        if t > END - 2.2:
            k = ease((t - (END - 2.2)) / 2.2)
            img = img + (np.array([1, .9, .7], np.float32) - img) * (.55 * k)
        if t < 1.2: img *= ease(t / 1.2)                                       # up from black
        enc.stdin.write((np.clip(img, 0, 1) * 255 + .5).astype(np.uint8).tobytes())
        if f % (FPS * 4) == 0: print(f'{t:5.1f}s', flush=True)
    enc.stdin.close(); enc.wait()
    rate = '500k' if PREVIEW else '1300k'
    for p in (1, 2):
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', master, '-c:v', 'libvpx-vp9', '-b:v', rate, '-maxrate', '2000k', '-row-mt', '1', '-cpu-used', '2',
                        '-pass', str(p), '-passlogfile', master + '.log', '-an'] + (['-f', 'null', os.devnull] if p == 1 else [out]), check=True)
    for f in os.listdir(outdir):
        if f.startswith('_intro-master'): os.remove(os.path.join(outdir, f))
    print('wrote %s (%.2f MB)' % (os.path.relpath(out, ROOT), os.path.getsize(out) / 1e6))
    if not PREVIEW:
        # the poster: the first painting as the film first shows it, for the "click to begin" gate
        p = Image.fromarray((np.clip(frame_of(ims['chn/title'], SHOTS[0][2]) * vignette, 0, 1) * 255).astype(np.uint8))
        p.save(os.path.join(outdir, 'intro-poster.webp'), 'WEBP', quality=72, method=6)

if __name__ == '__main__': main()
