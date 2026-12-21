import * as T from "three";
import type { MapData, Point } from "../world/World";
import type { Ground } from "../world/Terrain";

type Node = { p: Point; adj: Node[]; component: number };
type Edge = { a: Node; b: Node; name: string };
const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// Shared mapped vertices are junctions. Crossing lines alone never form a turn.
export function network(roads: MapData["roads"]) {
  const nodes = new Map<string, Node>(),
    edges: Edge[] = [];
  function node(p: Point) {
    const key = p.join(",");
    if (!nodes.has(key)) nodes.set(key, { p, adj: [], component: 0 });
    return nodes.get(key)!;
  }
  for (const road of roads) {
    const points = road.p.map(node);
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        b = points[i];
      if (a === b) continue;
      a.adj.push(b);
      b.adj.push(a);
      edges.push({ a, b, name: road.name || "" });
    }
  }
  let index = 0;
  for (const n of nodes.values())
    if (!n.component) {
      const stack = [n];
      n.component = ++index;
      while (stack.length) {
        for (const v of stack.pop()!.adj)
          if (!v.component) {
            v.component = index;
            stack.push(v);
          }
      }
    }
  function snap(p: Point, component = 0) {
    let best = Infinity,
      edge: Edge | undefined,
      point = p;
    for (const e of edges) {
      if (component && e.a.component !== component) continue;
      const [x, z] = e.a.p,
        dx = e.b.p[0] - x,
        dz = e.b.p[1] - z;
      const t = Math.max(
        0,
        Math.min(1, ((p[0] - x) * dx + (p[1] - z) * dz) / (dx * dx + dz * dz)),
      );
      const d = (p[0] - x - t * dx) ** 2 + (p[1] - z - t * dz) ** 2;
      if (d < best) {
        best = d;
        edge = e;
        point = [x + t * dx, z + t * dz];
      }
    }
    return edge ? { point, edge, gap: Math.sqrt(best) } : null;
  }
  function directions(origin: Point, target: Point) {
    const start = snap(origin);
    if (!start || start.gap > 90) return null;
    const end = snap(target, start.edge.a.component);
    if (!end || end.gap > 95) return null;
    const result = (points: Point[]) => ({
      points,
      meters: points
        .slice(1)
        .reduce((sum, p, i) => sum + distance(points[i], p), 0),
      gap: end.gap,
      name: end.edge.name,
    });
    if (start.edge === end.edge) return result([start.point, end.point]);
    const cost = new Map<Node, number>(),
      prev = new Map<Node, Node>(),
      queue = new Set<Node>();
    for (const n of [start.edge.a, start.edge.b]) {
      cost.set(n, distance(start.point, n.p));
      queue.add(n);
    }
    while (queue.size) {
      let current: Node | undefined,
        min = Infinity;
      for (const n of queue) {
        const score = cost.get(n)! + distance(n.p, end.point);
        if (score < min) {
          current = n;
          min = score;
        }
      }
      const u = current!;
      if (u === end.edge.a || u === end.edge.b) {
        const reversed = [end.point];
        for (let v: Node | undefined = u; v; v = prev.get(v))
          reversed.push(v.p);
        return result([...reversed, start.point].reverse());
      }
      queue.delete(u);
      for (const v of u.adj) {
        const d = cost.get(u)! + distance(u.p, v.p);
        if (d < (cost.get(v) ?? Infinity)) {
          cost.set(v, d);
          prev.set(v, u);
          queue.add(v);
        }
      }
    }
    return null;
  }
  return { snap, directions };
}

export function gps(scene: T.Scene, roads: MapData["roads"], height: Ground) {
  const graph = network(roads);
  const ribbon = new T.Mesh(
    new T.BufferGeometry(),
    new T.MeshBasicMaterial({
      color: 0x00ffca,
      side: T.DoubleSide,
      toneMapped: false,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    }),
  );
  scene.add(ribbon);
  let goal: Point | undefined,
    from: Point = [Infinity, Infinity],
    route: ReturnType<typeof graph.directions> = null;
  let street = "";
  function update(p: Point, destination?: Point) {
    if (goal === destination && distance(p, from) < 4) return { route, street };
    from = p;
    goal = destination;
    street = graph.snap(p)?.edge.name || "";
    route = goal ? graph.directions(p, goal) : null;
    ribbon.visible = !!route;
    if (route) {
      const vertices: number[] = [];
      const points = route.points;
      for (let i = 1; i < points.length; i++) {
        const [x, z] = points[i - 1],
          dx = points[i][0] - x,
          dz = points[i][1] - z,
          d = Math.hypot(dx, dz);
        if (d < 0.01) continue;
        const count = Math.ceil(d / 1.5);
        function vertex(j: number, side: number) {
          const a = x + (dx * j) / count + (side * 0.36 * dz) / d,
            b = z + (dz * j) / count - (side * 0.36 * dx) / d;
          vertices.push(a, height(a, b) + 0.13, b);
        }
        for (let j = 0; j < count; j++) {
          vertex(j, -1);
          vertex(j, 1);
          vertex(j + 1, -1);
          vertex(j + 1, -1);
          vertex(j, 1);
          vertex(j + 1, 1);
        }
      }
      ribbon.geometry.dispose();
      ribbon.geometry = new T.BufferGeometry();
      ribbon.geometry.setAttribute(
        "position",
        new T.Float32BufferAttribute(vertices, 3),
      );
    }
    return { route, street };
  }
  return update;
}
