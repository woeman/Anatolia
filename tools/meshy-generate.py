#!/usr/bin/env python3
"""Make landmark models with Meshy text-to-3D: a preview (shape) then a refine (texture), 30 credits a model.

Usage: python3 tools/meshy-generate.py <outDir> key [key ...]
Prompts come from tools/meshy-landmarks.json. For each key it writes <key>.glb (Meshy's textured original),
<key>.png (thumbnail) and <key>.json (task ids) into outDir, skipping keys whose .glb is already there.
Bake the result with tools/meshy-bake.py. The Meshy key is added by the network proxy, so none is needed here.
"""
import json, os, sys, time, urllib.request
from concurrent.futures import ThreadPoolExecutor

API = 'https://api.meshy.ai/openapi/v2/text-to-3d'
HDR = {'Authorization': 'Bearer dummy', 'Content-Type': 'application/json'}
SPEC = json.load(open(os.path.join(os.path.dirname(__file__), 'meshy-landmarks.json')))

def call(url, body=None):
    req = urllib.request.Request(url, data=json.dumps(body).encode() if body else None, headers=HDR, method='POST' if body else 'GET')
    for t in range(5):
        try:
            with urllib.request.urlopen(req, timeout=60) as r: return json.loads(r.read())
        except Exception as e:
            if t == 4: raise
            print('retry', url, e, flush=True); time.sleep(5 * (t + 1))

def wait(tid, key, stage):
    while True:
        j = call(f'{API}/{tid}')
        if j['status'] == 'SUCCEEDED': return j
        if j['status'] in ('FAILED', 'CANCELED', 'EXPIRED'): raise RuntimeError(f'{key} {stage} {j["status"]} {j.get("task_error")}')
        time.sleep(10)

def fetch(url, path):
    with urllib.request.urlopen(url, timeout=120) as r, open(path, 'wb') as f: f.write(r.read())

def make(key, out):
    if os.path.exists(f'{out}/{key}.glb'): return key, 'exists'
    m = SPEC['models'][key]
    style = SPEC['style_port'] if m.get('port') else SPEC['style_group'] if m.get('group') else SPEC['style']
    prompt = (m['prompt'] + '. ' + style)[:600]
    pv = call(API, {'mode': 'preview', 'prompt': prompt, 'ai_model': 'latest', 'topology': 'triangle', 'target_polycount': 3000, 'should_remesh': True})['result']
    wait(pv, key, 'preview')
    rf = call(API, {'mode': 'refine', 'preview_task_id': pv, 'enable_pbr': False, 'texture_prompt': m['texture']})['result']
    j = wait(rf, key, 'refine')
    fetch(j['model_urls']['glb'], f'{out}/{key}.glb')
    if j.get('thumbnail_url'): fetch(j['thumbnail_url'], f'{out}/{key}.png')
    json.dump({'preview': pv, 'refine': rf}, open(f'{out}/{key}.json', 'w'))
    return key, 'ok'

if __name__ == '__main__':
    out, keys = sys.argv[1], sys.argv[2:]
    os.makedirs(out, exist_ok=True)
    with ThreadPoolExecutor(4) as ex:
        for f in [ex.submit(make, k, out) for k in keys]:
            try: print(*f.result(), flush=True)
            except Exception as e: print('FAILED', e, flush=True)
