import type { MapData, Point } from "./World";

// Garantir espaço para a guarda mesmo entre dois vértices da margem OSM.
export function alignQuay(m: MapData) {
  const roads = m.roads.filter(
    (r) =>
      r.name === "Avenida de Gustavo Eiffel" ||
      r.name === "Rua do Cais da Ribeira",
  );
  function edge(x: number, z: number): Point {
    if (z > 600) return [x, z];
    for (const r of roads) {
      for (let j = 1; j < r.p.length; j++) {
        const [a, b] = r.p[j - 1],
          [c, d] = r.p[j];
        if (x < a || x > c || a === c) continue;
        const slope = (d - b) / (c - a);
        const width = r.name === "Avenida de Gustavo Eiffel" ? 9.6 : 8.1;
        z = Math.max(z, b + slope * (x - a) + width * Math.hypot(1, slope));
      }
    }
    return [x, z];
  }
  for (const polygon of m.water) {
    const ring = polygon[0],
      out: Point[] = [];
    for (let i = 0; i < ring.length; i++) {
      const [x, z] = ring[i],
        [a, b] = ring[(i + 1) % ring.length];
      out.push(edge(x, z));
      if (Math.min(z, b) > 600) continue;
      const n = Math.ceil(Math.abs(x - a) / 2);
      for (let j = 1; j < n; j++)
        out.push(edge(x + ((a - x) * j) / n, z + ((b - z) * j) / n));
    }
    polygon[0] = out;
  }
}
