import { test, expect } from "vitest";
import { network } from "../../src/systems/GPS";
import { Impacts } from "../../src/physics/Impact";
import { lightVehicle } from "../../src/physics/LightVehicle";
import { Vector3 } from "three";
import { readFileSync } from "node:fs";
test("GPS segue a rede e não corta esquinas", () => {
  const g = network([
    {
      p: [
        [0, 0],
        [100, 0],
        [100, 100],
      ],
      w: 6,
    },
  ]);
  expect(g.directions([12, 0], [100, 83])?.meters).toBe(171);
  expect(g.directions([12, 0], [18, 1])?.meters).toBe(6);
  expect(g.directions([0, 0], [800, 500])).toBeNull();
});
test("GPS atravessa o Douro de Gaia até aos Clérigos", () => {
  const m = JSON.parse(readFileSync("public/maps/porto/manifest.json", "utf8"));
  const result = network(m.roads).directions(m.spawn[1], [-305, -8]);
  expect(result?.meters).toBeGreaterThan(900);
  expect(
    result?.points.some(([x, z]) => x > 95 && x < 165 && z > 500 && z < 750),
  ).toBe(true);
});
test("impacto orientado e recuperação", () => {
  const hits = new Impacts();
  const p = new Vector3(0, 0, -2);
  hits.observe([{ id: 1, p }]);
  expect(hits.check(0, { x: 0, z: 0 }, { x: 0, z: 10 }, 0, 1, 2)).toBe(false);
  expect(hits.check(0, { x: 0, z: 0 }, { x: 0, z: -10 }, 0, 1, 2)).toBe(true);
  expect(hits.pose(1, p, 1)?.angle).toBeGreaterThan(1.4);
  expect(p.z).toBeLessThan(-2);
  hits.update(6);
  expect(hits.pose(1, p, 6)).toBeUndefined();
});
test("mota e tuk-tuk têm condutor independente", () => {
  for (const tuk of [true, false])
    expect(lightVehicle(tuk).getObjectByName("driver")?.visible).toBe(false);
});
