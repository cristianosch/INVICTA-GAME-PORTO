"""Municipal tree inventory and mapped public gardens."""
import json
from pathlib import Path
import requests
from shapely import Point, Polygon, STRtree, get_parts, make_valid

URL="https://dadosabertos.cm-porto.pt/dataset/7177befc-9e19-11f1-84ed-6abdb6d5cf34/resource/d0a25fb0-b28d-44d3-b0a6-a77fa63c4264/download/identificacao-e-caracterizacao-do-arvoredo-do-municipio-do-porto_geojson.geojson"

def detail(area,local,trees,ways,line,rings,save):
    path=Path("data/raw/cmp-trees.geojson")
    if not path.exists():
        r=requests.get(URL,timeout=60)
        r.raise_for_status()
        path.write_bytes(r.content)
    inventory={}
    for feature in json.loads(path.read_bytes())['features']:
        geom=feature['geometry']
        if not geom or geom['type']!='Point':continue
        pos=local(*geom['coordinates'][:2])
        if area.contains(Point(pos)):
            name=feature['properties'].get('esp_nomecientifico') or ''
            inventory[pos]=1 if name.startswith(('Phoenix','Washingtonia')) else 2 if name.startswith(('Pinus','Cupressus')) else 0
    index=STRtree([Point(p) for p in inventory])
    other=[p for p in trees.values() if not len(index.query(Point(p),predicate='dwithin',distance=3))]
    save('terrain/trees.json',[[*p,k] for p,k in inventory.items()]+other)
    parks=[]
    for i,w in ways.items():
        t=w.get('tags',{})
        if t.get('leisure') not in ('park','garden') and t.get('landuse') not in ('grass','forest','village_green'):continue
        coords=line(i)
        if len(coords)<4 or coords[0]!=coords[-1]:continue
        for p in get_parts(make_valid(Polygon(coords)).intersection(area)):
            if p.geom_type=='Polygon' and p.area>12:parks.append(rings(p))
    save('terrain/gardens.json',parks)
    print("CMP, OSM, parks",len(inventory),len(other),len(parks))
