import json,os,math,re
from pathlib import Path
from collections import defaultdict
from pyproj import Transformer
from shapely import Polygon,LineString,box,polygonize,union_all,get_parts,make_valid
from datetime import datetime,timezone

raw=Path('data/raw')
out=Path('public/maps/porto')
(out/'chunks').mkdir(parents=True,exist_ok=True)
Path('data/processed').mkdir(parents=True,exist_ok=True)
size=int(os.getenv('CHUNK_SIZE',256))
tiles=sorted(raw.glob('tile??.json'))
files=tiles.copy() if len(tiles)==4 else [raw/'map.json']
files.append(raw/'river.json')
project=Transformer.from_crs(4326,3763,always_xy=True).transform
origin=project(-8.611,41.1456)
def local(x,y):
    a,b=project(x,y)
    return round(a-origin[0],2),round(origin[1]-b,2)
bounds=list(map(float,os.getenv('BOUNDS','-8.625,41.134,-8.600,41.152' if len(tiles)==4 else '-8.617,41.137,-8.606,41.146').split(',')))
area=box(*local(bounds[0],bounds[3]),*local(bounds[2],bounds[1]))
nodes={}
trees={}
ways={}
for f in files:
    for e in json.loads(f.read_bytes())['elements']:
        if e['type']=='node': nodes[e['id']]=local(e['lon'],e['lat'])
        elif e['type']=='way': ways[e['id']]=e
        elif e['id']==3688750: members=e['members']
        if e['type']=='node' and e.get('tags',{}).get('natural')=='tree': trees[e['id']]=nodes[e['id']]
def line(i): return [nodes[n] for n in ways[i]['nodes']]
def rings(p):
    return [[[round(x,2),round(y,2)] for x,y in r.coords] for r in [p.exterior,*p.interiors]]
river=union_all(get_parts(polygonize([LineString(line(m['ref'])) for m in members if m['role']=='outer']))).intersection(area)
assert river.area>10000
chunks=defaultdict(list)
roads=[]
def number(t,k):
    s=re.match(r'^\d+(?:\.\d+)?$',t.get(k,''))
    return float(s[0]) if s else 0
for i,w in ways.items():
    t=w.get('tags',{})
    pts=line(i)
    if t.get('building') and len(pts)>3 and pts[0]==pts[-1]:
        h=number(t,'height')
        levels=number(t,'building:levels')
        for p in get_parts(make_valid(Polygon(pts)).intersection(area)):
            if p.geom_type!='Polygon' or p.area<5: continue
            key='_'.join(str(math.floor(c/size)) for c in p.centroid.coords[0])
            chunks[key].append(dict(r=rings(p),id=i,h=h or levels*3.2 or 7+i%10,source='height' if h else 'levels' if levels else 'seed'))
    elif t.get('highway') in 'primary secondary tertiary residential unclassified living_street pedestrian service trunk primary_link secondary_link'.split() and not t.get('tunnel') and i!=98835981:
        for l in get_parts(LineString(pts).intersection(area)):
            if l.length>0: roads.append(dict(p=list(l.coords),name=t.get('name',''),w=9 if t['highway'] in ['primary','secondary','tertiary'] or i==165660759 else 6))
def save(name,d):
    (out/name).write_text(json.dumps(d,separators=(',',':')))
for key,data in chunks.items(): save('chunks/'+key+'.json',data)
meta=dict(bounds=bounds,origin=origin,size=size,keys=list(chunks),count=sum(map(len,chunks.values())),date=datetime.fromtimestamp(files[0].stat().st_mtime,timezone.utc).isoformat(),credit='© OpenStreetMap contributors ODbL 1.0')
Path('data/processed/report.json').write_text(json.dumps(meta))
save('manifest.json',dict(**meta,roads=roads,water=[rings(p) for p in get_parts(river)],spawn=line(112516904)[:3],bridge=line(165660759)))
print(meta['count'],len(roads),len(chunks),river.area,line(112516904),line(165660759))
from terrain import elevation
elevation(origin, river, out)
print('Trees',len(trees))
landmarks={}
for name,osm_id in [('clerigos',247168260),('se',210461448),('bento',1159533444)]:
    if osm_id in ways:
        footprint=Polygon(line(osm_id))
        landmarks[name]=list(footprint.centroid.coords[0])
save('terrain/landmarks.json',landmarks)
import networkx as nx
g=nx.DiGraph()
for i,w in ways.items():
    t=w.get("tags",{})
    if t.get('highway') not in 'primary secondary tertiary residential unclassified living_street'.split() or t.get('tunnel') or t.get('access')=='private': continue
    pts=line(i)
    for a,b in zip(pts,pts[1:]):
        if not area.contains(LineString([a,b])) or a==b:continue
        if t.get("oneway")!="-1":g.add_edge(a,b,length=math.dist(a,b))
        if t.get("oneway") not in ('yes','1') and t.get('junction')!='roundabout':g.add_edge(b,a,length=math.dist(a,b))
routes=[]
for cycle in sorted(nx.cycle_basis(g.to_undirected()),key=len,reverse=True):
    path=cycle+[cycle[0]]
    if not nx.is_path(g,path):path.reverse()
    if not nx.is_path(g,path):continue
    linework=LineString(path)
    if not 240<linework.length<1300 or not linework.is_simple:continue
    if any(linework.distance(other)<18 for other in routes):continue
    routes.append(linework)
    if len(routes)==12:break
print("routes",len(routes))
save("traffic.json",[list(route.coords) for route in routes])
from districts import districts
save('districts.json',districts(roads,chunks,river,routes,g,line(112516904)))

from porto_detail import detail
detail(area, local, trees, ways, line, rings, save)

from clearance import process
process(out)
meta['count']=json.loads((out/'manifest.json').read_bytes())['count']
Path('data/processed/report.json').write_text(json.dumps(meta))
