import { test, expect } from "vitest";
import R from "@dimforge/rapier3d-compat";
import { Scene } from "three";
import { traffic } from "../../src/systems/Traffic";
import { post } from "../../src/physics/Scenery";
import { vehicle } from "../../src/physics/Vehicle";
import type { MapData } from "../../src/world/World";

test.each([
  ["mesa", -189.35, 1],
  ["mesa com carro", -192.65, 1],
  ["cadeira", -188.55, 1],
  ["poste", -170, -1],
  ["árvore", -160, -1],
  ["vaso", -187, -1],
  ["semáforo", -131, -1],
] as const)("Colisão com %s na avenida", async (_, x, direction) => {
  await R.init();
  const world = new R.World({ x: 0, y: 0, z: 0 });
  const p = [
    [-200, 0],
    [-50, 0],
  ];
  const map = {
    roads: [{ p, name: "Avenida de Diogo Leite" }],
    spawn: p,
  } as unknown as MapData;
  traffic(new Scene(), world, map, [], () => 0);
  post(world, -170, 0, -5, 0.105);
  post(world, -160, 0, -5, 0.23);
  const body = vehicle(world);
  world.createCollider(
    R.ColliderDesc.cuboid(
      _ === "mesa com carro" ? 0.95 : 0.39,
      0.62,
      _ === "mesa com carro" ? 2.14 : 1.06,
    ),
    body,
  );
  body.setTranslation({ x, y: 0.64, z: 0 }, true);
  for (let i = 0; i < 30; i++) {
    body.setLinvel({ x: 0, y: 0, z: direction * 24 }, true);
    world.step();
  }
  const distance = body.translation().z * direction;
  expect(distance).toBeGreaterThan(1.7);
  expect(distance).toBeLessThan(4.95);
  world.free();
});

test.each([2, 7, 15])(
  "Mobiliário após impacto de %s m/s e reposição",
  async (speed) => {
    await R.init();
    const world = new R.World({ x: 0, y: 0, z: 0 });
    const p = [
      [-200, 0],
      [-50, 0],
    ];
    const map = {
      roads: [{ p, name: "Avenida de Diogo Leite" }],
      spawn: p,
    } as unknown as MapData;
    const city = traffic(new Scene(), world, map, [], () => 0);
    const body = vehicle(world);
    world.createCollider(R.ColliderDesc.cuboid(0.2, 0.52, 0.45), body);
    body.setTranslation({ x: -188.55, y: 0.63, z: 4.7 }, true);
    world.step();
    const foot = { x: -188.55, y: 0.9, z: 4.7 };
    expect(city.seat(foot)).toBeDefined();
    for (let i = 0; i < 60; i++) {
      const v = { x: 0, y: 0, z: speed };
      body.setLinvel(v, true);
      city.damage(body, v);
      world.step();
    }
    expect(body.translation().z).toBeGreaterThan(6);
    expect(city.seat(foot)).toBeUndefined();
    city.draw(body.translation(), false, false);
    city.reset();
    world.step();
    expect(
      world.intersectionWithShape(
        { x: -188.55, y: 0.6, z: 5.8 },
        { x: 0, y: 0, z: 0, w: 1 },
        new R.Ball(0.1),
        undefined,
        undefined,
        undefined,
        body,
      ),
    ).not.toBeNull();
    world.free();
  },
);
test("Coupé atravessa mesas e cadeiras consecutivas sem voltar a acelerar", async () => {
  await R.init();
  const world = new R.World({ x: 0, y: 0, z: 0 });
  const p = [
    [-200, 0],
    [-50, 0],
  ];
  const city = traffic(
    new Scene(),
    world,
    {
      roads: [{ p, name: "Avenida de Diogo Leite" }],
      spawn: p,
    } as unknown as MapData,
    [],
    () => 0,
  );
  const body = vehicle(world);
  world.createCollider(R.ColliderDesc.cuboid(0.95, 0.62, 2.14), body);
  body.setRotation({ x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 }, true);
  body.setTranslation({ x: -197, y: 0.65, z: 5.8 }, true);
  world.step();
  body.setLinvel({ x: 12, y: 0, z: 0 }, true);
  for (let i = 0; i < 100; i++) {
    city.damage(body, body.linvel());
    world.step();
  }
  expect(body.translation().x).toBeGreaterThan(-186);
  expect(body.linvel().x).toBeGreaterThan(5);
  expect(city.seat({ x: -188.55, y: 0.9, z: 4.7 })).toBeUndefined();
  world.free();
});
