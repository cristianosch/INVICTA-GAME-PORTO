from pathlib import Path
import io,time
from PIL import Image,ImageStat
from pyproj import Transformer
import requests

def build():
    east,north=Transformer.from_crs(4326,3763,always_xy=True).transform(-8.611,41.1456)
    path=Path("data/imagery")
    path.mkdir(parents=True,exist_ok=True)
    for x in (-256,0):
        for z in (0,256):
            output=path/f"ortho-{x}-{z}-1024.webp"
            if output.exists():continue
            bbox=[east+x,north-z-256,east+x+256,north-z]
            params=dict(service="WMS",version="1.3.0",request="GetMap",layers="Ortos2025-RGB",styles="",crs="EPSG:3763",bbox=",".join(map(str,bbox)),width=1024,height=1024,format="image/jpeg")
            r=requests.get("https://cartografia.dgterritorio.gov.pt/wms/ortos2025",params=params,timeout=45)
            r.raise_for_status()
            if "image/" not in r.headers.get("Content-Type",""):raise ValueError(r.text[:350])
            image=Image.open(io.BytesIO(r.content)).convert("RGB")
            if image.size!=(1024,1024) or max(ImageStat.Stat(image).stddev)<2:raise ValueError("Sem cobertura")
            for n in (256,512,1024):
                image.resize((n,n),Image.Resampling.LANCZOS).save(path/f"ortho-{x}-{z}-{n}.webp",quality=88)
            print(output,flush=True)
            time.sleep(1)
if __name__=="__main__":build()
