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
    [37, 3, "GNR", true],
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

test("Uma colisão lateral derruba o motociclista e a mota volta a circular", async () => {
  const { city, world } = await setup();
  const body = world.createRigidBody(
    R.RigidBodyDesc.dynamic().lockRotations().setTranslation(90.16, 0.65, 5.8),
  );
  world.createCollider(R.ColliderDesc.cuboid(0.8, 0.6, 1.9), body);
  city.step(1 / 60, []);
  world.step();
  body.setLinvel({ x: 0, y: 0, z: -12 }, true);
  const count = city.draw(body.translation(), false, false).people;
  let crash;
  for (let i = 0; i < 20 && !crash; i++) {
    const before = body.linvel();
    city.step(1 / 60, []);
    world.step();
    crash = city.crash(body, before);
  }
  const p = body.translation();
  expect(crash).toMatchObject({ vehicle: true, fall: true });
  expect(city.draw(p, false, false).people).toBe(count + 1);
  expect(city.nearest(p, 3)).toBeUndefined();
  for (let i = 0; i < 305; i++) {
    city.step(1 / 60, []);
    world.step();
  }
  expect(city.nearest(p, 3)?.name).toBe("Mota");
  world.free();
});
test("Um condutor bloqueado protesta sem repetir em cada passo", async () => {
  const { city, world } = await setup();
  const player = createPlayer(world, () => 0);
  player.body.setTranslation({ x: 42, y: 0.9, z: 1.48 }, true);
  let protests = 0;
  for (let i = 0; i < 240; i++) {
    city.step(1 / 60, [player.body.translation()], player.body);
    if (city.complaint) protests++;
    world.step();
  }
  expect(protests).toBe(1);
  world.free();
});

test("O soco estende o braço, roda os ombros e recupera a postura", async () => {
  const { world } = await setup();
  const player = createPlayer(world, () => 0);
  const right = player.root.getObjectByName("arm1")!;
  const left = player.root.getObjectByName("arm-1")!;
  player.animate(0);
  player.combat(0.33, 1, 0);
  expect(right.rotation.x).toBeGreaterThan(left.rotation.x);
  expect(right.parent!.rotation.y).toBeGreaterThan(0);
  player.animate(0);
  player.combat(0.33, -1, 0);
  expect(left.rotation.x).toBeGreaterThan(right.rotation.x);
  player.animate(0);
  player.combat(0, 1, 0);
  expect(right.parent!.rotation.y).toBeCloseTo(0);
  world.free();
});

test("Patrulhas, agentes, cães e sirene de emergência com distância", async () => {
  const { city, world } = await setup();
  const near = { x: 83, y: 1, z: -1.48 };
  const view = city.draw(near, false, true);
  expect(view.ambulances).toBeGreaterThan(0);
  expect(view.patrols).toBeGreaterThan(0);
  expect(view.dogs).toBeGreaterThan(0);
  expect(view.officers).toBeGreaterThan(0);
  expect(view.siren).toBeGreaterThan(0.85);
  expect(city.draw({ ...near, z: 110 }, false, true).siren).toBe(0);
  for (let i = 0; i < 60 * 17; i++) city.step(1 / 60, []);
  expect(city.draw(near, false, true).siren).toBe(0);
  world.free();
});

test("Sirene manual da GNR e da ambulância desliga sem condutor", async () => {
  const { city, world } = await setup();
  city.step(1 / 60, []);
  world.step();
  const ambulance = city.nearest({ x: 76.7, y: 0.9, z: -1.48 }, 3)!.take();
  const patrol = city.nearest({ x: 37, y: 0.9, z: 1.48 }, 3)!.take();
  expect(ambulance.name).toBe("Ambulância");
  expect(patrol.name).toBe("GNR");
  for (const car of [patrol, ambulance]) {
    const p = car.body.translation();
    expect(city.draw(p, false, false).siren).toBe(0);
    car.siren = true;
    expect(city.draw(p, false, false).siren).toBe(1);
    car.occupied = false;
    expect(city.draw(p, false, true).siren).toBe(0);
  }
  world.free();
});
