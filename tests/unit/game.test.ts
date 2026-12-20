import { test, expect } from "vitest";
import R from "@dimforge/rapier3d-compat";
import proj4 from "proj4";
import { sector, shape } from "../../src/world/World";
import { vehicle, drive } from "../../src/physics/Vehicle";
import m from "../../public/maps/porto/manifest.json";
test("PT-TM06 e origem local", () => {
  const projection =
    "+proj=tmerc +lat_0=39.66825833333333 +lon_0=-8.133108333333334 +k=1 +ellps=GRS80 +units=m";
  const [x, y] = proj4(projection, [-8.611, 41.1456]);
  expect(x).toBeCloseTo(m.origin[0], 1);
  expect(y).toBeCloseTo(m.origin[1], 1);
  expect(m.keys.length).toBeGreaterThan(10);
});
test("Rapier trava o veículo contra uma fachada e liberta o setor", async () => {
  await R.init();
  const w = new R.World({ x: 0, y: 0, z: 0 });
  const b = vehicle(w);
  w.createCollider(R.ColliderDesc.cuboid(1, 0.5, 2), b);
  b.setTranslation({ x: 0, y: 1, z: 0 }, true);
  const block = sector(
    [
      {
        id: 1,
        r: [
          [
            [-5, -10],
            [5, -10],
            [5, -20],
            [-5, -20],
            [-5, -10],
          ],
        ],
        h: 8,
      },
    ],
    w,
  );
  expect(
    shape([
      [
        [0, 0],
        [1, 1],
        [1, 0],
      ],
      [
        [0.2, 0.1],
        [0.3, 0.1],
        [0.3, 0.2],
      ],
    ]).holes.length,
  ).toBe(1);
  for (let i = 0; i < 180; i++) {
    drive(b, 0, 1, 0, false);
    w.step();
  }
  expect(b.translation().z).toBeCloseTo(-8, 1);
  block.dispose();
  expect(w.colliders.len()).toBe(1);
  w.free();
});
