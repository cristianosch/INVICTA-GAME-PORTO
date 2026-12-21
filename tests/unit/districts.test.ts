import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import type { MapData, Point } from "../../src/world/World";

const read = (name: string) =>
  JSON.parse(readFileSync("public/maps/porto/" + name + ".json", "utf8"));
test("As ruas em ambas as margens ficam perto de iluminação e percursos pedonais", () => {
  const map: MapData = read("manifest");
  const data: {
    walks: Point[][];
    lights: Point[];
    extra: Point[][];
    parked: Point[];
  } = read("districts");
  const roads = map.roads.flatMap((r) => r.p);
  function covered(samples: Point[], radius: number) {
    const cells = new Set<string>();
    const key = (x: number, z: number) =>
      Math.floor(x / 50) + ":" + Math.floor(z / 50);
    for (const [x, z] of samples) cells.add(key(x, z));
    const n = Math.ceil(radius / 50);
    return roads.every(([x, z]) => {
      for (let i = -n; i <= n; i++)
        for (let j = -n; j <= n; j++)
          if (cells.has(key(x + i * 50, z + j * 50))) return true;
      return false;
    });
  }
  expect(covered(data.lights, 100)).toBe(true);
  expect(covered(data.walks.flat(), 100)).toBe(true);
  expect(
    covered(
      [...data.parked, ...data.extra.flat(), ...read("traffic").flat()],
      210,
    ),
  ).toBe(true);
  for (const route of data.extra) expect(route[0]).toEqual(route.at(-1));
});
