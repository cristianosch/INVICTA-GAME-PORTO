from pathlib import Path
import numpy as np
import rasterio
from rasterio.warp import reproject, Resampling
from rasterio.features import rasterize
from rasterio.transform import from_origin
import requests

URL = "https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N41_00_W009_00_DEM/Copernicus_DSM_COG_10_N41_00_W009_00_DEM.tif"

def elevation(origin, river, out):
    path = Path("data/raw/porto-dem.tif")
    if not path.exists():
        response = requests.get(URL, timeout=60)
        response.raise_for_status()
        path.write_bytes(response.content)
    # Grid vertices span [-1250,1050] x [-850,1450] in local metres.
    heights = np.zeros((231,231), dtype="float32")
    with rasterio.open(path) as src:
        reproject(rasterio.band(src,1), heights,
                  dst_transform=from_origin(origin[0]-1255,origin[1]+855,10,10),
                  dst_crs="EPSG:3763", resampling=Resampling.bilinear)
    mask = rasterize([river], out_shape=heights.shape,
                     transform=from_origin(-1255,-855,10,-10),all_touched=True).astype(bool)
    # Suppress roof spikes and transition gently to the quays.
    heights = np.maximum(3, heights-6)
    for i in range(24):
        heights[mask]=3
        padded=np.pad(heights,1,mode='edge')
        heights=sum(padded[j:j+231,k:k+231] for j in range(3) for k in range(3))/9
    heights[mask]=3
    # Limit grades on the playable grid to avoid impassable DSM cliffs.
    for _ in range(32):
        padded=np.pad(heights,1,mode="edge")
        heights=np.minimum.reduce([heights]+[padded[j:j+231,k:k+231]+2.4 for j,k in [(0,1),(1,0),(2,1),(1,2)]])
    assert np.isfinite(heights).all() and heights.max()>50
    (out/'terrain').mkdir(exist_ok=True)
    (heights*100).round().astype('<i2').tofile(out/'terrain/porto.bin')
    print('Terrain', heights.min(),heights.max())
