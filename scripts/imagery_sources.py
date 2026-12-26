"""Só metadados. Nenhuma descoberta concede direitos de incorporação."""
import json
import os
from pathlib import Path
import requests


def discover(get,sites,root:Path):
    report={}
    def request(name,url,params,select):
        try:
            result=select(get(url,params))
            report[name]=result
            print(name,len(result),flush=True)
        except (requests.RequestException,KeyError,ValueError,TypeError) as err:
            report[name]={"error":type(err).__name__}
            print(name,type(err).__name__,flush=True)
    titles="|".join(s[0] for s in sites)
    request("ptwiki","https://pt.wikipedia.org/w/api.php",
            dict(action="query",format="json",formatversion=2,prop="pageprops",titles=titles,redirects=1),
            lambda d:{p["title"]:p["pageprops"]["wikibase_item"] for p in d["query"]["pages"]
                      if "wikibase_item" in p.get("pageprops",{})})
    entities=report["ptwiki"]
    if entities and "error" not in entities:
        request("Wikidata","https://www.wikidata.org/w/api.php",
                dict(action="wbgetentities",format="json",ids="|".join(entities.values()),props="claims"),
                lambda d:{key:{prop:[claim["mainsnak"]["datavalue"]["value"] for claim in claims
                                    if "datavalue" in claim["mainsnak"]]
                               for prop,claims in obj.get("claims",{}).items() if prop in ("P18","P373","P625")}
                          for key,obj in d["entities"].items()})
    request("Porto","https://dadosabertos.cm-porto.pt/api/3/action/package_search",
            dict(q="património",rows=15),lambda d:[(i["name"],i["title"]) for i in d["result"]["results"]])
    request("Panoramax","https://api.panoramax.xyz/api/search",
            dict(bbox="-8.625,41.134,-8.600,41.152",limit=20),
            lambda d:[(f["id"],f["geometry"]) for f in d["features"]])
    request("Openverse","https://api.openverse.org/v1/images/",
            dict(q="Porto Cathedral Portugal",license="by,cc0,pdm",page_size=12),
            lambda d:[(v["title"],v["foreign_landing_url"],v["license"]) for v in d["results"]])
    request("Sketchfab","https://api.sketchfab.com/v3/search",
            dict(type="models",q="Porto Cathedral",downloadable="true"),
            lambda d:[(v["name"],v["viewerUrl"],v.get("license")) for v in d["results"]])
    request("ambientCG","https://ambientcg.com/api/v3/assets",
            dict(type="material",q="granite",limit=8,include="title,url"),lambda d:d)
    request("Poly Haven","https://api.polyhaven.com/assets",dict(type="textures"),
            lambda d:[k for k in d if any(s in k for s in ("granite","cobblestone","brick_wall"))][:20])
    token=os.getenv("MAPILLARY_TOKEN")
    if token:
        try:
            r=requests.get("https://graph.mapillary.com/images",
                 headers={"Authorization":"OAuth "+token},timeout=20,
                 params={"bbox":"-8.612,41.142,-8.610,41.144","fields":"id,geometry,compass_angle","limit":20})
            r.raise_for_status()
            report["Mapillary"]=r.json()["data"]
        except (requests.RequestException,KeyError,ValueError) as err:
            report["Mapillary"]={"error":type(err).__name__}
    (root/"sources.json").write_text(json.dumps(report,ensure_ascii=False,indent=2))
