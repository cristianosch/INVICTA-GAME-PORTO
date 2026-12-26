"""Reservar a faixa jogável no mapa exportado e verificar os polígonos finais."""
import json
from math import sin, cos, hypot
from pathlib import Path
from shapely import LineString, Point, Polygon, STRtree, box, get_parts, make_valid, union_all
from shapely.affinity import rotate, translate

ROOT = Path("public/maps/porto")


def save(path, data):
    path.write_text(json.dumps(data, separators=(",", ":")))


def polygon(b):
    return Polygon(b["r"][0], b["r"][1:])


def process(root=ROOT, check=False):
    manifest = root / "manifest.json"
    m = json.loads(manifest.read_bytes())
    axes = [LineString(r["p"]) for r in m["roads"]]
    roads = STRtree(axes)
    lanes = STRtree([line.buffer(r["w"]/2 + .38, quad_segs=8)
                     for line, r in zip(axes, m["roads"])])
    changed = blocked = total = count = 0
    obstacles = [Polygon(r[0],r[1:]) for r in m["water"]]
    for key in m["keys"]:
        path = root / "chunks" / (key + ".json")
        data = json.loads(path.read_bytes())
        output = []
        for building in data:
            total += 1
            shape = make_valid(polygon(building))
            hits = lanes.query(shape, predicate="intersects")
            if check or not any(shape.distance(axes[i]) < m["roads"][i]["w"]/2+.22 for i in hits):
                output.append(building)
                continue
            changed += 1
            blocked += int(len(roads.query(shape, predicate="intersects")) > 0)
            cut = shape.difference(union_all(lanes.geometries[hits]))
            for part in get_parts(cut):
                if part.geom_type != "Polygon" or part.area < 5 or part.buffer(-.45).is_empty:
                    continue
                part = part.simplify(.06)
                rings = [[[round(x,3),round(z,3)] for x,z in ring.coords]
                         for ring in [part.exterior,*part.interiors]]
                output.append(dict(building, r=rings))
        for b in output:
            shape = polygon(b)
            assert shape.is_valid
            obstacles.append(shape)
            for i in roads.query(shape, predicate="dwithin", distance=5):
                if shape.distance(axes[i]) < m["roads"][i]["w"]/2:
                    raise ValueError((key,b["id"],i))
        count += len(output)
        if output != data:
            save(path,output)
    district = root / "districts.json"
    d = json.loads(district.read_bytes())
    buildings = obstacles[len(m["water"]):]
    fixed = STRtree(obstacles)
    def free(shape, distance):
        return not len(roads.query(shape, predicate="dwithin", distance=distance))
    def parked_box(x,z,yaw):
        return translate(rotate(box(-.87,-2,.87,2),-yaw,use_radians=True),x,z)

    def parking(x,z,yaw):
        footprint = parked_box(x,z,yaw)
        return free(footprint,2.55) and not len(fixed.query(footprint,predicate="dwithin",distance=.22))
    before = len(d["parked"])
    moved = []
    for x,z,yaw in d["parked"]:
        for delta in [0,1.6,-1.6,2,-2,2.6,-2.6,3,-3]:
            pt = [round(x+cos(yaw)*delta,2),round(z-sin(yaw)*delta,2),yaw]
            if parking(*pt):
                moved.append(pt)
                break
    if check:
        assert moved == d["parked"]
    d["parked"] = moved
    trees = root / "terrain/trees.json"
    all_trees = json.loads(trees.read_bytes())
    kept = [p for p in all_trees if free(Point(p[:2]),2.8)]
    if check:
        # Um disco com raio igual à meia diagonal cobre qualquer rotação
        # do colisor horizontal, incluindo todo o percurso entre vértices.
        static = STRtree(buildings + [parked_box(*p) for p in moved])
        for kind, width, length in [("coupé", .95, 2.14), ("mota", .39, 1.06)]:
            conflicts = static.query(axes, predicate="dwithin",
                                     distance=hypot(width, length) + .20)
            if conflicts.shape[1]:
                raise ValueError((kind, conflicts[:, 0]))
        assert count == m["count"] and before == len(d["parked"]) and kept == all_trees
    else:
        from map_layer import map_layer
        map_layer(root, buildings)
        m["count"] = count
        save(manifest,m)
        save(district,d)
        save(trees,kept)
    print(dict(roads=len(axes),buildings=total,adjusted=changed,across=blocked,
               final=count,parking_removed=before-len(d["parked"]),trees_removed=len(all_trees)-len(kept)))


if __name__ == "__main__":
    import sys
    process(check="--check" in sys.argv)
