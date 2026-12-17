#!/usr/bin/env python3
"""Copy the pocket edition and only the assets it uses into one folder, with paths made local,
so it can be previewed on its own (for example as a private page) without touching the live site.
Usage: python3 phone/tools/stage.py OUT_DIR"""
import base64, json, os, re, shutil, subprocess, sys

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(REPO, '..', 'pocket-stage'))
shutil.rmtree(OUT, ignore_errors=True); os.makedirs(OUT)

def cp(rel):
    src = os.path.join(REPO, rel)
    if not os.path.exists(src):
        print('missing', rel); return
    dst = os.path.join(OUT, rel); os.makedirs(os.path.dirname(dst), exist_ok=True); shutil.copy2(src, dst)

# the prototype's own files, with ../ paths pointing beside them. For the private preview the main
# game's large shared files are swapped for small extracts: Three.js r147 from its public CDN, the one
# campaign's map raster and voice lines, and Google's copies of the two fonts. Music stays out of the
# preview (audio files can't be checked before they are shared); the game plays without it.
CDN = ('<script src="https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js"></script>\n'
       '<script src="https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/controls/OrbitControls.js"></script>')
FONTS = ('<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n'
         '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Alegreya+Sans:ital,wght@0,400;0,500;0,700;1,400&family=Cinzel:wght@600;700&display=swap">')
for f in ['index.html', 'style.css', 'geo.js', 'data.js', 'rules.js', 'board.js', 'game.js']:
    s = open(os.path.join(REPO, 'phone', f), encoding='utf8').read()
    if f == 'index.html':
        s = s.replace('<script src="../js/vendor/three-r14x-orbit.js"></script>', CDN)
        s = s.replace('../js/maps.js', './campaign-maps.js').replace('../js/voices.js', './campaign-voices.js')
        s = s.replace('<link rel="stylesheet" href="style.css">', FONTS + '\n<link rel="stylesheet" href="style.css">')
    if f == 'style.css': s = re.sub(r'@font-face \{[^}]*\}\n?', '', s)
    if f == 'data.js': s = re.sub(r"music: \[[^\]]*\]", 'music: []', s)
    s = s.replace('src="../', 'src="./').replace('url(../', 'url(./').replace("PHONE_ROOT = '../'", "PHONE_ROOT = './'")
    open(os.path.join(OUT, f), 'w', encoding='utf8').write(s)
for f in os.listdir(os.path.join(REPO, 'phone')):
    if f == 'art' and os.path.isdir(os.path.join(REPO, 'phone', f)):
        # the manifest beside index.html; the paintings where its repo-root paths point
        shutil.copytree(os.path.join(REPO, 'phone', f), os.path.join(OUT, 'phone', f), ignore=shutil.ignore_patterns('*.js', '*.md'))
        os.makedirs(os.path.join(OUT, f), exist_ok=True); shutil.copy2(os.path.join(REPO, 'phone', f, 'manifest.js'), os.path.join(OUT, f, 'manifest.js'))

node = r"""global.window={};const fs=require('fs');
eval(fs.readFileSync('js/maps.js','utf8').replace(/^const MAPS\s*=/m,'global.MAPS ='));
eval(fs.readFileSync('js/voices.js','utf8').replace(/^const (\w+)\s*=/mg,'global.$1 ='));
eval(fs.readFileSync('phone/data.js','utf8').replace('const PHONE_CAMPAIGNS','global.PHONE_CAMPAIGNS'));
const ids=Object.keys(PHONE_CAMPAIGNS), V=global.VOICES||window.VOICES, E=global.EVART||window.EVART, keep=['ev','msg','dip','end','tips','adv'];
console.log(JSON.stringify({c:PHONE_CAMPAIGNS,
  maps:Object.fromEntries(ids.map(i=>[i,{W:MAPS[i].W,H:MAPS[i].H,g:MAPS[i].g}])),
  voices:Object.fromEntries(ids.map(i=>[i,Object.fromEntries(keep.filter(k=>V[i][k]).map(k=>[k,V[i][k]]))])),
  evart:Object.fromEntries(ids.map(i=>[i,E[i]||[]]))}))"""
d = json.loads(subprocess.check_output(['node', '-e', node], cwd=REPO))
open(os.path.join(OUT, 'campaign-maps.js'), 'w').write('// map rasters extracted from js/maps.js\nconst MAPS = ' + json.dumps(d['maps']) + ';\n')
open(os.path.join(OUT, 'campaign-voices.js'), 'w').write('// lines extracted from js/voices.js\nconst VOICES = ' + json.dumps(d['voices'], indent=1, ensure_ascii=False) + ';\nconst EVART = ' + json.dumps(d['evart']) + ';\n')
for cid, c in d['c'].items():
    cp(f'assets/covers/{cid}.webp')
    for k in ['cover', 'victory', 'defeat']: cp(c[k])
    for p in d['evart'].get(cid, []): cp(p)
    for role in c['council'].values():
        for slug, *_ in role: cp(f'assets/characters/{slug}/avatar.webp')
    for k in ['castle', 'farm', 'mine', 'shrine', 'sign', 'town', 'village']:
        rel = f"assets/models/{c.get('models', cid)}-{k}.glb"
        if os.path.exists(os.path.join(REPO, rel)):  # preview hosts may not serve .glb: same bytes, as base64 in JSON
            dst = os.path.join(OUT, rel + '.json'); os.makedirs(os.path.dirname(dst), exist_ok=True)
            json.dump({'glb': base64.b64encode(open(os.path.join(REPO, rel), 'rb').read()).decode()}, open(dst, 'w'))
s = open(os.path.join(OUT, 'index.html'), encoding='utf8').read()
open(os.path.join(OUT, 'index.html'), 'w', encoding='utf8').write(s.replace("<script>window.PHONE_ROOT = './';", "<script>window.PHONE_ROOT = './'; window.PHONE_MODELS_AS_JSON = true;"))

total = sum(os.path.getsize(os.path.join(r, f)) for r, _, fs in os.walk(OUT) for f in fs)
print(f'staged {sum(len(fs) for _, _, fs in os.walk(OUT))} files, {total/1e6:.1f} MB in {OUT}')
