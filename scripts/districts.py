"""Generate short, obstacle-free walking paths and fill gaps between car circuits."""
from shapely import Point, LineString, Polygon, STRtree, get_parts, union_all
from shapely.ops import substring
import math
import networkx as nx

def districts(roads, chunks, river, routes, graph, spawn):
    buildings = STRtree([Polygon(b['r'][0],b['r'][1:]) for group in chunks.values() for b in group])
    lanes=STRtree([LineString(r["p"]).buffer(r["w"]/2+.14,quad_segs=3) for r in roads])
    walks, lights, extra = [], [], []
    covered = list(routes)+[LineString(spawn)]
    def clear(line, width):
        return not len(buildings.query(line, predicate='dwithin',distance=width)) and not river.intersects(line)
    def coords(line):
        return [[round(x,2),round(z,2)] for x,z in line.coords]
    for road in sorted(roads,key=lambda r:-LineString(r['p']).length):
        line=LineString(road['p'])
        if line.length<6 or tuple(spawn[1]) in line.coords: continue
        count=max(1,math.ceil(line.length/28))
        for i in range(count):
            section=substring(line,i/count,(i+1)/count,normalized=True)
            for sign in [1,-1]:
                path=section.offset_curve(sign*(road['w']/2+.72),quad_segs=2)
                if path.geom_type!="LineString" or path.length<5 or path.length>40:continue
                nearby=lanes.query(path,predicate="intersects")
                if len(nearby):
                    remaining=path.difference(union_all(lanes.geometries.take(nearby)))
                    path=max(get_parts(remaining),key=lambda p:p.length,default=None)
                if path is None or path.length<4 or not clear(path,.38):continue
                walks.append(coords(path))
                # Offset the lamp from the walking line.
                pole=path.offset_curve(sign*.45).interpolate(.5,normalized=True)
                if pole.is_empty or not clear(pole,.2) or len(lanes.query(pole,predicate="intersects")):break
                if all(math.hypot(pole.x-x,pole.y-z)>12 for x,z in lights):
                    lights.append([round(pole.x,2),round(pole.y,2)])
                break
        if line.length<36:continue
        if not all(graph.has_edge(a,b) and graph.has_edge(b,a) for a,b in zip(road['p'],road['p'][1:])):continue
        for i in range(math.ceil(line.length/150)):
            piece=substring(line,i*150+4,min((i+1)*150,line.length)-4)
            if piece.length<28 or not clear(piece,2.4):continue
            if min(piece.distance(other) for other in covered)<10:continue
            loop=piece.buffer(1.38,quad_segs=5).exterior
            if loop.length>2*piece.length+10:continue
            extra.append(coords(loop))
            covered.append(piece)
    # Fill quieter areas with a return trip over connected two-way streets.
    two_way = graph.to_undirected(reciprocal=True)
    for start in sorted(two_way):
        point = Point(start)
        if any(route.distance(point)<105 for route in covered): continue
        lengths, paths = nx.single_source_dijkstra(two_way,start,cutoff=130,weight="length")
        for end in sorted(lengths,key=lengths.get,reverse=True):
            if lengths[end]<30:break
            piece=LineString(paths[end])
            if not clear(piece,2.25) or any(piece.distance(other)<10 for other in covered):continue
            loop=piece.buffer(1.32,quad_segs=5).exterior
            if abs(loop.length-2*piece.length)>10:continue
            extra.append(coords(loop))
            covered.append(piece)
            break
    # Place occasional parked vehicles away from circulating traffic.
    parked=[]
    for road in roads:
        line=LineString(road["p"])
        if line.length<10 or not any(graph.has_edge(a,b) or graph.has_edge(b,a) for a,b in zip(road['p'],road['p'][1:])):continue
        for d in range(5,int(line.length)-3,44):
            mid=line.interpolate(d)
            if any(other.distance(mid)<58 for other in covered):continue
            if any(math.hypot(mid.x-x,mid.y-y)<36 for x,y,_ in parked):continue
            for sign in [1,-1]:
                a,b=line.interpolate(d-2),line.interpolate(d+2)
                angle=math.atan2(b.x-a.x,b.y-a.y)
                x=mid.x+sign*(road["w"]/2-1)*math.cos(angle)
                z=mid.y-sign*(road["w"]/2-1)*math.sin(angle)
                if clear(Point(x,z),2.3):
                    parked.append([round(x,2),round(z,2),round(angle,4)])
                    break
    print("parked",len(parked))
    print("walks, lamps, extra circuits",len(walks),len(lights),len(extra))
    return dict(walks=walks,lights=lights,extra=extra,parked=parked)
