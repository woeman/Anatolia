#!/usr/bin/env python3
"""Assemble the website that GitHub Pages publishes.

Usage: python3 tools/build-site.py [out-dir]   ->  _site/ by default

    _site/index.html          the landing page (from site/)
    _site/play/               the multi-file game: index.html, manifest.webmanifest, css, fonts, js, assets, audio/music
    _site/download/Vassalia.html   the single-file build, for playing offline (if dist/ has it)

Only what the game loads is copied. Concept art, screenshots, the untouched recordings in audio/originals,
the original file, tests and tools stay in the repository but are not published.
"""
import os, re, shutil, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, '_site'))
GAME = ['index.html', 'manifest.webmanifest', 'css', 'fonts', 'js', 'assets', 'audio/music']

def copy(src, dst):
    src = os.path.join(ROOT, src)
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    if os.path.isdir(src): shutil.copytree(src, dst)
    else: shutil.copy2(src, dst)

def size(p):
    return sum(os.path.getsize(os.path.join(d, f)) for d, _, fs in os.walk(p) for f in fs)

def main():
    if os.path.exists(OUT): shutil.rmtree(OUT)
    shutil.copytree(os.path.join(ROOT, 'site'), OUT)
    for p in GAME: copy(p, os.path.join(OUT, 'play', p))
    # online play only works inside claude.ai, so the website hides that part of the campaign setup screen
    game = os.path.join(OUT, 'play', 'index.html')
    html = open(game, encoding='utf-8').read()
    hide = '<style>/* website build: online play needs claude.ai */ h3:has(+ #online), #online { display: none !important; }</style>\n</head>'
    # the web manifest (home-screen name and icons) is linked only here: opened from disk, browsers refuse it with a console error
    hide = '<link rel="manifest" href="manifest.webmanifest">\n' + hide
    open(game, 'w', encoding='utf-8').write(html.replace('</head>', hide, 1))
    single = os.path.join(ROOT, 'dist', 'Vassalia.html')
    if os.path.exists(single) and os.path.getsize(single) > 1_000_000:
        copy('dist/Vassalia.html', os.path.join(OUT, 'download', 'Vassalia.html'))
    else:   # no single-file build to offer: drop the "Play offline" parts of the landing page
        land = os.path.join(OUT, 'index.html')
        page = open(land, encoding='utf-8').read()
        page = re.sub(r'<!--offline-->.*?<!--/offline-->', '', page, flags=re.S)
        open(land, 'w', encoding='utf-8').write(page)
    open(os.path.join(OUT, '.nojekyll'), 'w').close()
    # GitHub Pages refuses files over 100 MB and sites over 1 GB
    big = [os.path.join(d, f) for d, _, fs in os.walk(OUT) for f in fs if os.path.getsize(os.path.join(d, f)) > 100 * 2**20]
    if big: sys.exit('too big for GitHub Pages: %s' % big)
    total = size(OUT)
    if total > 1000 * 2**20: sys.exit('site is %d MB, over the 1 GB Pages limit' % (total >> 20))
    print('site built in %s: %d MB (game %d MB)' % (OUT, total >> 20, size(os.path.join(OUT, 'play')) >> 20))

main()
