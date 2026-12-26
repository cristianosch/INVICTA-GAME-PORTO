import { test, expect } from "vitest";
import { readFileSync } from "node:fs";
import R from "@dimforge/rapier3d-compat";
import { vehicle, drive } from "../../src/physics/Vehicle";
import { sector, type Building } from "../../src/world/World";
import { grid } from "../../src/world/Terrain";

// Estes segmentos estavam sobrepostos a edifícios no mapa 04.
test.each([
  ["Praça de Lisboa", -359.56, -28.21, -333.38, -68.38],
  ["Rua de Cabo Simão", 244.77, 721.62, 215.7, 744.91],
] as const)("%s · passagem de carro e mota", async (_, x, z, a, b) => {
  await R.init();
  const world = new R.World({ x: 0, y: -9.81, z: 0 });
  const base = "public/maps/porto/";
  const { mesh, height } = grid(
    new Int16Array(
      Uint8Array.from(readFileSync(base + "terrain/porto.bin")).buffer,
    ),
  );
  world.createCollider(
    R.ColliderDesc.trimesh(
      new Float32Array(mesh.getAttribute("position").array),
      new Uint32Array(mesh.index!.array),
      R.TriMeshFlags.FIX_INTERNAL_EDGES,
    ).setFriction(0),
  );
  const key = Math.floor(x / 256) + "_" + Math.floor(z / 256);
  const data: Building[] = JSON.parse(
    readFileSync(base + "chunks/" + key + ".json", "utf8"),
  );
  const region = sector(
    data.filter(({ r }) =>
      r[0].some(([px, pz]) => Math.hypot(px - x, pz - z) < 70),
    ),
    world,
    height,
  );
  const length = Math.hypot(a - x, b - z);
  const yaw = Math.atan2(x - a, z - b);
  for (const [kind, w, l] of [
    [0, 0.95, 2.14],
    [2, 0.39, 1.06],
  ]) {
    const body = vehicle(world);
    world.createCollider(
      R.ColliderDesc.cuboid(w, 0.62, l).setFriction(0),
      body,
    );
    body.setTranslation({ x, y: height(x, z) + 0.75, z }, true);
    let distance = 0;
    for (let i = 0; i < 320 && distance < length - 1; i++) {
      drive(body, yaw, 1, 0, false, kind);
      world.step();
      const pos = body.translation();
      distance = ((pos.x - x) * (a - x) + (pos.z - z) * (b - z)) / length;
      expect(
        Math.abs((pos.x - x) * (b - z) - (pos.z - z) * (a - x)) / length,
      ).toBeLessThan(1);
    }
    expect(distance).toBeGreaterThanOrEqual(length - 1);
    world.removeRigidBody(body);
  }
  region.dispose();
  world.free();
});
