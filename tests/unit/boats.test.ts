import { test, expect } from "vitest";
import R from "@dimforge/rapier3d-compat";
import * as T from "three";
import { pier } from "../../src/world/Pier";
import { douro } from "../../src/world/Douro";
async function setup() {
  await R.init();
  const scene = new T.Scene(),
    world = new R.World({ x: 0, y: 0, z: 0 });
  const player = world.createRigidBody(
    R.RigidBodyDesc.dynamic().setTranslation(48, 1, 580),
  );
  const { root, boats } = douro(
    scene,
    [
      [109.26, 549.5],
      [149.62, 723.67],
    ],
    world,
  );
  const ship = pier(scene, world, boats, root);
  ship.interact(player);
  ship.toggle();
  return { ship, boats, player, world };
}
test("Passagem nos dois sentidos sob o tabuleiro", async () => {
  const { ship, boats, player, world } = await setup();
  const mast = boats[0].children.at(-1)!;
  for (let i = 0; i < 1150; i++) ship.step(player, -1, 0, () => true);
  expect(boats[0].position.x).toBeGreaterThan(115);
  expect(mast.scale.y).toBeLessThan(0.3);
  expect(ship.clearance).toBe(0);
  for (let i = 0; i < 750; i++) ship.step(player, -1, 0, () => true);
  expect(boats[0].position.x).toBeGreaterThan(160);
  expect(mast.scale.y).toBe(1);
  for (let i = 0; i < 800; i++) ship.step(player, 1, 0, () => true);
  expect(boats[0].position.x).toBeLessThan(60);
  world.free();
});
test("Impacto entre os cascos desloca o segundo barco", async () => {
  const { ship, boats, player, world } = await setup();
  ship.leap();
  for (let i = 0; i < 45; i++) ship.step(player, 0, 0, () => true);
  ship.toggle();
  for (let i = 0; i < 160; i++)
    ship.step(player, 1, i < 60 ? -1 : 0, () => true);
  expect(boats[0].position.z).toBeLessThan(584.4);
  expect(ship.takeImpact()).toBeGreaterThan(0);
  world.free();
});
