"""Offline working catalogue. Never serves upstream HTML or original files."""
import hashlib, html, io, json, os, re, sqlite3, sys, time
from pathlib import Path
from urllib.parse import urlparse
import requests
from PIL import Image, ImageOps
import imagehash
from dotenv import load_dotenv
load_dotenv()
ROOT=Path("data/imagery")
ROOT.mkdir(exist_ok=True,parents=True)
SITES="""Sé do Porto|Porto Cathedral|41.1428|-8.6111
Ponte D. Luís I|Dom Luís I Bridge|41.14|-8.6095
Ribeira|Ribeira Porto|41.1407|-8.613
Torre dos Clérigos|Torre dos Clérigos|41.1457|-8.6146
Igreja dos Clérigos|Igreja dos Clérigos|41.1457|-8.614
Estação de São Bento|São Bento railway station|41.1456|-8.6106
Avenida dos Aliados|Avenida dos Aliados|41.148|-8.611
Câmara Municipal do Porto|Porto City Hall|41.1496|-8.6109
Mercado do Bolhão|Mercado do Bolhão|41.149|-8.6075
Rua de Santa Catarina|Rua de Santa Catarina Porto|41.149|-8.606
Capela das Almas|Capela das Almas Porto|41.1497|-8.6057
Igreja do Carmo|Igreja do Carmo Porto|41.147|-8.6163
Palácio da Bolsa|Palácio da Bolsa|41.1414|-8.6157
Jardim da Cordoaria|Jardim da Cordoaria|41.1455|-8.6168
Mosteiro da Serra do Pilar|Mosteiro da Serra do Pilar|41.1388|-8.6076
Cais de Gaia|Cais de Gaia|41.1378|-8.615"""
sites=[line.split('|') for line in SITES.splitlines()]
session=requests.Session()
session.headers["User-Agent"]="InvictaPorto/0.1 (local architectural reference study; Python requests)"
def get(url,params=None):
    key=hashlib.sha256((url+str(params)).encode()).hexdigest()
    cached=ROOT/(key+".json")
    if cached.exists():return json.loads(cached.read_text())
    time.sleep(2)
    for attempt in range(3):
        response=session.get(url,params=params,timeout=(6,20))
        if response.status_code!=429:break
        time.sleep(int(response.headers.get("Retry-After","30"))+2)
    if response.status_code==429:
        raise SystemExit("Limite atingido. Retomar após "+response.headers.get("Retry-After","pausa"))
    response.raise_for_status()
    obj=response.json()
    if "error" in obj: raise ValueError(str(obj["error"])[:160])
    cached.write_text(json.dumps(obj))
    return obj

db=sqlite3.connect(ROOT/"catalog.sqlite")
db.execute("create table if not exists photos(id text primary key,site text,hash text unique,record text)")
def rows():
    return [json.loads(r[0]) for r in db.execute("select record from photos")]
def save(row):
    db.execute("insert or replace into photos values(?,?,?,?)",(row["id"],row["site"],row["hash"],json.dumps(row)))
    db.commit()

def commons(**params):
    return get("https://commons.wikimedia.org/w/api.php",dict(action="query",format="json",formatversion=2,prop="imageinfo",iiprop="url|size|extmetadata|mime",iiurlwidth=960,**params))

def number(value):
    try:return float(value)
    except (ValueError,TypeError):return None

def collect(page,name,query):
    info=page["imageinfo"][0]
    meta=info.get("extmetadata",{})
    def field(key):
        raw=meta.get(key,{}).get("value","")
        return html.unescape(re.sub("<[^>]*>","",raw)).strip() or None
    lic=field("LicenseShortName") or ""
    if not re.fullmatch(r"(CC BY(-SA)? [1-4]\.0|CC0( 1.0)?|Public domain)",lic,re.I):return
    lat,lon=number(field("GPSLatitude")),number(field("GPSLongitude"))
    if lat is not None and lon is not None and not (41.134<=lat<=41.152 and -8.625<=lon<=-8.6):return
    if info["mime"]!="image/jpeg" or info["width"]<900:return
    uid="commons-"+str(page["pageid"])
    if db.execute("select 1 from photos where id=?",(uid,)).fetchone():return
    url=info.get("thumburl",info["url"])
    if urlparse(url).hostname not in ("upload.wikimedia.org","thumb.wikimedia.org"):return
    time.sleep(2)
    r=session.get(url,timeout=(6,18))
    if r.status_code==429:raise SystemExit("Pausa Wikimedia 429")
    r.raise_for_status()
    sha=hashlib.sha256(r.content).hexdigest()
    if db.execute("select 1 from photos where hash=?",(sha,)).fetchone():return
    picture=ImageOps.exif_transpose(Image.open(io.BytesIO(r.content))).convert("RGB")
    fingerprint=str(imagehash.phash(picture))
    if any(v["phash"]==fingerprint for v in rows()):return
    dest=ROOT/(uid+".jpg")
    dest.write_bytes(r.content)
    picture.thumbnail((560,520))
    picture.save(ROOT/(uid+".webp"),quality=81)
    save(dict(id=uid,site=name,source="Wikimedia Commons",title=page["title"],page=info["descriptionurl"],
        url=info["url"],preview=url,author=field("Artist"),license=lic,licenseUrl=field("LicenseUrl"),
        lat=number(field("GPSLatitude")),lon=number(field("GPSLongitude")),direction=number(field("GPSImgDirection")),
        captured=field("DateTimeOriginal"),resolution=[info["width"],info["height"]],path=str(dest),hash=sha,
        phash=fingerprint,validation="Revisão pendente",reuse=False,purpose="Referência interna",
        group="share-alike" if "SA" in lic else "standard",search=query))
    print(name,uid,lic,flush=True)

def fetch():
    path=ROOT/"sources.json"
    entities=json.loads(path.read_text()).get("Wikidata",{}) if path.exists() else {}
    limit=min(20,int(os.getenv("PER_SITE","2")))
    for name,q,lat,lon in sites:
        queries=[dict(generator="search",gsrnamespace=6,gsrsearch=q+" filetype:bitmap",gsrlimit=15),
                 dict(generator="geosearch",ggscoord=lat+"|"+lon,ggsradius=110,ggsnamespace=6,ggslimit=15)]
        if name=="Mosteiro da Serra do Pilar":queries.insert(0,dict(generator="categorymembers",gcmtitle="Category:"+name,gcmtype="file",gcmlimit=20))
        if name=="Sé do Porto":
            queries.insert(0,dict(generator="categorymembers",gcmtitle="Category:Main facade of Sé do Porto",gcmtype="file",gcmlimit=20))
        for qid,entity in entities.items():
            pos=next(iter(entity.get("P625",[])),None)
            if not pos or not (41.134<=pos["latitude"]<=41.152 and -8.625<=pos["longitude"]<=-8.6):continue
            if abs(pos["latitude"]-float(lat))>.0007 or abs(pos["longitude"]-float(lon))>.00095:continue
            for category in entity.get("P373",[]):
                queries.append(dict(generator="categorymembers",gcmtitle="Category:"+category,gcmtype="file",gcmlimit=20))
            for filename in entity.get("P18",[]):
                queries.append(dict(titles="File:"+filename))
        for query in queries:
            for _ in range(2):
                count=lambda:sum(v["site"]==name for v in rows())
                if count()>=limit or len(rows())>=300:break
                try:data=commons(**query)
                except Exception as e:print(name,str(e)[:150],flush=True);break
                for page in data.get("query",{}).get("pages",[]):
                    if count()>=limit or len(rows())>=300:break
                    try:collect(page,name,query)
                    except Exception as e:print(str(e)[:120],flush=True)
                if "continue" not in data:break
                query.update(data["continue"])

if __name__=="__main__" and sys.argv[1]=="fetch":fetch()

def analyze():
    from pyproj import Transformer
    from shapely import Point,Polygon,LineString,STRtree
    from math import atan2,degrees
    import cv2
    import numpy as np
    transform=Transformer.from_crs(4326,3763,always_xy=True).transform
    ox,oy=transform(-8.611,41.1456)
    buildings=[b for path in sorted(Path("public/maps/porto/chunks").glob("*.json")) for b in json.loads(path.read_bytes())]
    shapes=[Polygon(b["r"][0],b["r"][1:]) for b in buildings]
    index=STRtree(shapes)
    assigned=set()
    for row in rows():
        image=cv2.imread(row["path"])
        if image is None:continue
        image=cv2.resize(image,(480,round(480*image.shape[0]/image.shape[1])))
        h,w=image.shape[:2]
        sample=image[h//3:3*h//4,w//6:5*w//6].reshape(-1,3)
        color=np.median(sample,axis=0).astype(int)[::-1]
        edges=cv2.Canny(image,65,155)
        contours,_=cv2.findContours(edges,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE)
        rects=[cv2.boundingRect(c) for c in contours]
        windows=[[x,y,a,b] for x,y,a,b in rects if 7<a<65 and 1.15*a<b<2.8*a and b<100]
        levels=[]
        for _,y,_,b in sorted(windows,key=lambda r:r[1]):
            if not levels or y-levels[-1]>b*.6:levels.append(y)
        row["estimates"]={"centralColour":{"value":"#%02x%02x%02x"%tuple(color),"confidence":.35},
            "windowCandidates":{"value":windows[:60],"confidence":.18},
            "floorCandidates":{"value":len(levels) or None,"confidence":.12}}
        row["building"]=None
        if row["id"] in ("commons-16042389","commons-20111108"):
            row["validation"]="Fachada confirmada, direitos adicionais por rever"
            row["wikidata"]="Q1441255"
            row["building"]={"osm":210461448,"method":"Fachada confirmada visualmente","confidence":.97}
            row["estimates"]["features"]={"value":["granito","rosácea","portal","duas torres","cúpulas"],"confidence":.9}
        elif row["lat"] is not None and row["lon"] is not None:
            e,n=transform(row["lon"],row["lat"])
            camera=Point(e-ox,oy-n)
            options=[]
            for i in index.query(camera,predicate="dwithin",distance=65):
                shape=shapes[i]
                target=shape.exterior.interpolate(shape.exterior.project(camera))
                direction=degrees(atan2(target.x-camera.x,camera.y-target.y))
                diff=abs((direction-row["direction"]+180)%360-180) if row["direction"] is not None else 0
                if diff>50:continue
                ray=LineString([camera,target])
                if any(j!=i and ray.crosses(shapes[j]) for j in index.query(ray)):continue
                options.append((ray.length+diff*.55,i))
            if options:
                score,i=min(options)
                row["building"]={"osm":buildings[i]["id"],"method":"Candidato por proximidade e visibilidade","confidence":round((.7 if row["direction"]!=None else .25)/(1+score/50),2)}
        if row.get("lat") is not None and row.get("lon") is not None and not (41.134<=row["lat"]<=41.152 and -8.625<=row["lon"]<=-8.600):
            row["building"]=None
        if row["building"] and row["building"]["confidence"]>.8:assigned.add(row["building"]["osm"])
        save(row)
    (ROOT/"missing.json").write_text(json.dumps([[b["id"],round(p.centroid.x),round(p.centroid.y)] for b,p in zip(buildings,shapes) if b["id"] not in assigned]))

def export():
    from collections import Counter
    photos=rows()
    features=[dict(type="Feature",properties=r,geometry=None if None in (r["lon"],r["lat"]) else dict(type="Point",coordinates=[r["lon"],r["lat"]])) for r in photos]
    for name,obj in [("catalog.json",photos),("catalog.geojson",dict(type="FeatureCollection",features=features))]:
        (ROOT/name).write_text(json.dumps(obj,ensure_ascii=False))
    result=dict(total=len(photos),coordinates=sum(bool(f["geometry"]) for f in features),licenses=Counter(r["license"] for r in photos),sites=Counter(r["site"] for r in photos),sources=Counter(r["source"] for r in photos))
    print(json.dumps(result,ensure_ascii=False))
    (ROOT/"report.json").write_text(json.dumps(result,ensure_ascii=False,indent=2))

if __name__=="__main__":
    command=sys.argv[1]
    if command in ("sources","build"):
        from imagery_sources import discover
        discover(get,sites,ROOT)
    if command=="build":fetch()
    if command in ("analyze","build"):analyze()
    if command in ("orthophotos","build"):
        from orthos import build
        build()
    export()
