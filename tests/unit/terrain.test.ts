import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import R from "@dimforge/rapier3d-compat";
import { grid } from "../../src/world/Terrain";
test("A superfície de colisão coincide com o relevo em ambas as metades das células", async () => {
  await R.init();
  const raw = readFileSync("public/maps/porto/terrain/porto.bin");
  const { mesh, height } = grid(
    new Int16Array(raw.buffer, raw.byteOffset, raw.byteLength / 2),
  );
  const world = new R.World({ x: 0, y: -9.81, z: 0 });
  world.createCollider(
    R.ColliderDesc.trimesh(
      new Float32Array(mesh.getAttribute("position").array),
      new Uint32Array(mesh.index!.array),
      R.TriMeshFlags.FIX_INTERNAL_EDGES,
    ),
  );
  world.step();
  for (const [x, z] of [
    [-117.38, 852.84],
    [-304.5, -7.85],
    [113.7, 12.4],
    [-20.2, 310.8],
    [127, 630],
    [-910, -503],
  ]) {
    const hit = world.castRay(
      new R.Ray({ x, y: 200, z }, { x: 0, y: -1, z: 0 }),
      300,
      true,
    );
    expect(200 - hit!.timeOfImpact).toBeCloseTo(height(x, z), 3);
  }
  expect(height(-304, -8)).toBeGreaterThan(height(-117, 852) + 30);
  mesh.dispose();
  world.free();
});
