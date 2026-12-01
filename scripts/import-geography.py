"""Offline import. Requires Shapely 2.2.0; never contacts geographic services."""
import json, math, hashlib
from pathlib import Path
from collections import Counter
from shapely.geometry import shape, mapping, box
from shapely import transform
from shapely import make_valid
root=Path(__file__).resolve().parents[1]
source=root/'amsterdam-jordaan.geojson'
raw=source.read_bytes(); data=json.loads(raw)
lat,lon=52.3725,4.8815
radius=6371008.8
clip=box(-400,-400,400,400)
def project(x,y,z=None):
    return (radius*((x-lon)*math.pi/180)*math.cos(math.radians(lat)), -radius*((y-lat)*math.pi/180))
def number(value):
    try:return float(str(value).replace(' m','').split(';')[0])
    except (ValueError,TypeError):return None
features=[];counts=Counter();height_sources=Counter()
for f in data['features']:
    p=f.get('properties') or {}; geom=f.get('geometry')
    if not geom:continue
    kind='building' if p.get('building') and p['building']!='no' else 'road' if p.get('highway') else 'water' if p.get('waterway') or p.get('water') or p.get('natural')=='water' else None
    if not kind:continue
    g=make_valid(transform(shape(geom),project,interleaved=False)).intersection(clip)
    if g.is_empty:continue
    bridge=p.get('bridge') not in (None,'no','false','0')
    height=0;hs=None
    if kind=='building':
        height=number(p.get('height'));hs='height'
        if height is None or height<=0:
            levels=number(p.get('building:levels'));height=levels*3 if levels and levels>0 else 9+int(hashlib.sha256(str(p.get('@id',f.get('id',mapping(g)))).encode()).hexdigest()[:8],16)%7;hs='levels' if levels and levels>0 else 'estimate'
        height_sources[hs]+=1
    elif g.geom_type in ('LineString','MultiLineString'):
        width=number(p.get('width'))
        if not width or width<=0:width=18 if kind=='water' else 3 if p.get('highway') in ('footway','path','steps','cycleway') else 6
        g=g.buffer(width/2).intersection(clip)
    if g.geom_type not in ('Polygon','MultiPolygon'):continue
    features.append({'type':'Feature','properties':{'kind':kind,'height':height,'bridge':bridge,'osmId':p.get('@id'), 'heightSource':hs},'geometry':mapping(g)})
    counts[kind]+=1
    if bridge:counts['bridge']+=1
out={'type':'FeatureCollection','metadata':{'center':[lon,lat],'extent':800,'projection':'local equirectangular; x east, y south; metres','source':'amsterdam-jordaan.geojson; OpenStreetMap contributors','license':'ODbL-1.0','sourceSha256':hashlib.sha256(raw).hexdigest(),'counts':dict(counts),'heights':dict(height_sources)},'features':features}
path=root/'public/data/jordaan.json';path.write_text(json.dumps(out,separators=(',',':')))
print(json.dumps({'counts':dict(counts),'heights':dict(height_sources),'bytes':path.stat().st_size}))
