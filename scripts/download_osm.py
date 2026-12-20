from pathlib import Path
import requests,time
base='https://api.openstreetmap.org/api/0.6/'
def fetch(key,url):
    path=Path(f'data/raw/{key}.json')
    path.parent.mkdir(parents=True,exist_ok=True)
    if path.exists(): return
    for attempt in range(2):
        try:
            r=requests.get(base+url,timeout=50,headers={'User-Agent':'InvictaPorto/0.1 offline MVP'})
            r.raise_for_status()
            r.json()
            path.write_bytes(r.content)
            time.sleep(2)
            return
        except requests.RequestException as e:
            print(e)
            if e.response is not None and e.response.status_code<500: break
            time.sleep(8)
if __name__=='__main__':
    fetch('river','relation/3688750/full.json')
    for i,x in enumerate([-8.625,-8.6125]):
        for j,y in enumerate([41.134,41.143]):
            fetch(f'tile{i}{j}',f'map.json?bbox={x},{y},{x+.0125:.5f},{y+.009:.5f}')
