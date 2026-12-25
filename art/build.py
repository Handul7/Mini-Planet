"""Builds the planet's paper models and packs them into assets/paper/models.bin.

  Blender --background --factory-startup --python art/build.py            everything
  Blender --background --factory-startup --python art/build.py -- rodi    one script, then pack
"""
import gzip, json, os, pickle, runpy, struct, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from kit import WORKBENCH, SHADE, DEEPEST, STEPS
SCRIPTS = ['people', 'homes', 'places', 'nature']
MODELS = os.path.join(os.path.dirname(HERE), 'assets', 'paper', 'models.bin')

wanted = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else SCRIPTS
if '--' not in sys.argv and os.path.isdir(WORKBENCH):
    for name in os.listdir(WORKBENCH): os.remove(os.path.join(WORKBENCH, name))
for script in wanted: runpy.run_path(os.path.join(HERE, script + '.py'), run_name='__main__')

names, table, blob, drawn = sorted(n[:-7] for n in os.listdir(WORKBENCH) if n.endswith('.pickle')), {}, bytearray(), 0
for name in names:
    with open(os.path.join(WORKBENCH, name + '.pickle'), 'rb') as f: parts, data, count = pickle.load(f)
    table[name] = dict(from_=len(blob), parts=parts); blob += data; drawn += count
head = json.dumps(dict(shade=SHADE, deepest=DEEPEST, steps=STEPS, models=table), separators=(',', ':')).replace('"from_"', '"from"').encode()
os.makedirs(os.path.dirname(MODELS), exist_ok=True)
with open(MODELS, 'wb') as f: f.write(gzip.compress(struct.pack('<I', len(head)) + head + bytes(blob), 9, mtime=0))
print(f'PACKED {len(names)} models, {drawn} triangles, {len(blob) / 1024:.0f} KB -> {os.path.getsize(MODELS) / 1024:.0f} KB')
