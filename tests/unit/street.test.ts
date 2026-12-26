import { test, expect } from "vitest";
import R from "@dimforge/rapier3d-compat";
import { Scene } from "three";
import { traffic } from "../../src/systems/Traffic";
import { createPlayer } from "../../src/physics/Player";
import type { MapData } from "../../src/world/World";

async function setup() {
  await R.init();
  const world = new R.World({ x: 0, y: 0, z: 0 });
  const m = {
    roads: [
      {
        p: [
          [0, 0],
          [150, 0],
        ],
      },
    ],
    spawn: [
      [0, 0],
      [150, 0],
    ],
  } as unknown as MapData;
  const city = traffic(new Scene(), world, m, [], () => 0, [], [[10, 12, 0]]);
  world.step();
  return { world, city };
}
test("Tomar o carro e a mota em circulação, entrar num estacionado e repor", async () => {
  const { city, world } = await setup();
  city.step(1 / 60, []);
  world.step();
  for (const [x, z, name, occupied] of [
    [37, 3, "Automóvel", true],
    [90, 3, "Mota", true],
    [10, 14, "Automóvel", false],
  ] as const) {
    const p = { x, y: 0.9, z };
    const target = city.nearest(p, 3.15);
    expect(target?.name).toBe(name);
    expect(target?.occupied).toBe(occupied);
    const car = target!.take();
    expect(city.nearest(p, 3.15)).toBeUndefined();
    expect(car.body.isDynamic()).toBe(true);
    const count = city.draw(p, false, false).people;
    if (occupied) expect(count).toBeGreaterThan(15);
  }
  city.reset();
  world.step();
  expect(city.nearest({ x: 10, y: 0.9, z: 14 }, 3.15)?.occupied).toBe(false);
  world.free();
});
test("O peão bloqueia a passagem e só recebe socos de frente e ao alcance", async () => {
  const { world, city } = await setup();
  const player = createPlayer(world, () => 0);
  player.body.setTranslation({ x: -117.4, y: 0.9, z: 851 }, true);
  for (let i = 0; i < 60; i++) {
    city.draw(player.body.translation(), false, true);
    player.body.setLinvel({ x: 0, y: 0, z: -3 }, true);
    world.step();
  }
  const p = player.body.translation();
  expect(p.z).toBeGreaterThan(849.65);
  expect(city.punch(p, Math.PI)).toBe(false);
  expect(city.punch(p, 0)).toBe(true);
  city.draw(p, false, true);
  world.step();
  expect(city.punch(p, 0)).toBe(false);
  world.free();
});
