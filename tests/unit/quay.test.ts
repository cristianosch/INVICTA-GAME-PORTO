import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { alignQuay } from "../../src/world/Quay";
import type { MapData } from "../../src/world/World";

test("As guardas da marginal ficam em terra", () => {
  const m: MapData = JSON.parse(
    readFileSync("public/maps/porto/manifest.json", "utf8"),
  );
  alignQuay(m);
  const ring = m.water[0][0];
  let minimum = Infinity;
  for (const road of m.roads) {
    const quay = road.name === "Rua do Cais da Ribeira";
    if (!quay && road.name !== "Avenida de Gustavo Eiffel") continue;
    for (let j = 1; j < road.p.length; j++) {
      const [a, b] = road.p[j - 1],
        [c, d] = road.p[j];
      const length = Math.hypot(c - a, d - b);
      for (let t = 0; t < length; t++) {
        const side = quay ? 7.2 : 8.7;
        const x = a + ((c - a) * t - (d - b) * side) / length;
        const z = b + ((d - b) * t + (c - a) * side) / length;
        for (let i = 1; i < ring.length; i++) {
          const [u, v] = ring[i - 1],
            [p, q] = ring[i];
          if (u > x === p > x) continue;
          const gap = v + ((q - v) * (x - u)) / (p - u) - z;
          minimum = Math.min(minimum, gap);
        }
      }
    }
  }
  expect(minimum).toBeGreaterThan(0.25);
});
