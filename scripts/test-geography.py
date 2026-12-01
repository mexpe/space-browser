import json,hashlib,subprocess,sys
from pathlib import Path
from shapely.geometry import shape
p=Path(__file__).resolve().parents[1]/'public/data/jordaan.json'
before=p.read_bytes();d=json.loads(before)
assert d['metadata']['counts']['building']==2335
for f in d['features']:
 g=shape(f['geometry']);assert not g.is_empty and g.is_valid
 assert all(-400.000001<=v<=400.000001 for v in g.bounds)
 if f['properties']['kind']=='building':assert f['properties']['height']>0
subprocess.run([sys.executable,str(Path(__file__).with_name('import-geography.py'))],check=True)
assert hashlib.sha256(before).digest()==hashlib.sha256(p.read_bytes()).digest()
print('PASS: bounds, valid polygons, positive heights, counts, deterministic import')
