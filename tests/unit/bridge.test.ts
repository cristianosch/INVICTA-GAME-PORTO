import { test, expect } from "vitest";
import R from "@dimforge/rapier3d-compat";
import * as T from "three";
import { douro } from "../../src/world/Douro";
test("Guardas e pilares detêm o peão e o carro nos dois sentidos", async () => {
  await R.init();
  const world = new R.World({ x: 0, y: 0, z: 0 });
  const { root } = douro(
    new T.Scene(),
    [
      [109.26, 549.5],
      [149.62, 723.67],
    ],
    world,
  );
  for (const x of [70, -2, 181])
    for (const side of [-1, 1])
      for (const car of [false, true]) {
        const body = world.createRigidBody(
          R.RigidBodyDesc.dynamic().lockRotations().setCcdEnabled(true),
        );
        body.setTranslation(root.localToWorld(new T.Vector3(x, 1, 0)), true);
        body.setRotation(root.quaternion, true);
        world.createCollider(
          car
            ? R.ColliderDesc.cuboid(2.14, 0.62, 0.95)
            : R.ColliderDesc.capsule(0.57, 0.33),
          body,
        );
        const v = new T.Vector3(0, 0, side * (car ? 30 : 6)).applyQuaternion(
          root.quaternion,
        );
        for (let i = 0; i < 80; i++) {
          body.setLinvel(v, true);
          world.step();
        }
        const pos = root.worldToLocal(new T.Vector3().copy(body.translation()));
        expect(side * pos.z).toBeGreaterThan(3.6);
        expect(side * pos.z).toBeLessThan(car ? 4.25 : 4.85);
        world.removeRigidBody(body);
      }
  world.free();
});
