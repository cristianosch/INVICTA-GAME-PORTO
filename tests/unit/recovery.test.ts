import { test, expect } from "vitest";
import R from "@dimforge/rapier3d-compat";
import { recovery } from "../../src/physics/Recovery";
import { vehicle, drive } from "../../src/physics/Vehicle";

test.each([
  [0.95, 2.14],
  [0.39, 1.06],
  [0.71, 1.35],
])(
  "desatolar em corredor estreito (meia largura %s)",
  async (width, length) => {
    await R.init();
    const world = new R.World({ x: 0, y: -9.81, z: 0 });
    const floor = world.createCollider(
      R.ColliderDesc.cuboid(100, 0.5, 100)
        .setTranslation(0, -0.5, 0)
        .setFriction(0),
    );
    const body = vehicle(world);
    body.setTranslation({ x: 0, y: 0.62, z: 0 }, true);
    world.createCollider(
      R.ColliderDesc.cuboid(width, 0.62, length).setFriction(0),
      body,
    );
    const car = { body, width, length, yaw: 0 };
    for (const side of [-1, 1])
      world.createCollider(
        R.ColliderDesc.cuboid(0.1, 2, 7).setTranslation(
          side * (width + 0.18),
          1,
          0,
        ),
      );
    world.step();
    const rescue = recovery(
      world,
      floor,
      () => 0,
      (_, z) => z < 20,
    );
    expect(rescue.canTurn(car, 0)).toBe(true);
    expect(rescue.canTurn(car, Math.PI / 2)).toBe(false);
    const exit = rescue.exit(car);
    expect(exit).toBeDefined();
    expect(Math.abs(exit!.pos.z)).toBeGreaterThan(length);
    for (let i = 0; i < 60; i++) {
      car.yaw = drive(body, car.yaw, -1, 1, false, 0, (angle) =>
        rescue.canTurn(car, angle),
      );
      world.step();
    }
    expect(body.translation().z).toBeGreaterThan(1);
    expect(Math.abs(body.translation().x)).toBeLessThan(0.15);
    const spot = rescue.find(car, [
      {
        p: [
          [0, -24],
          [0, 24],
        ],
        w: 6,
      },
    ]);
    expect(spot).toBeDefined();
    expect(Math.abs(spot!.pos.z)).toBeGreaterThan(7 + length);
    expect(spot!.pos.z).toBeLessThan(20);
    expect(rescue.find(car, [])).toBeUndefined();
    world.free();
  },
);
