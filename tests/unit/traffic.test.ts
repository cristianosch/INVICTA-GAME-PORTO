import { test, expect } from "vitest";
import R from "@dimforge/rapier3d-compat";
import * as T from "three";
import { traffic, signal, nextSpeed } from "../../src/systems/Traffic";
import { daylight, localTime } from "../../src/systems/Clock";
import type { MapData } from "../../src/world/World";
test("relógio atravessa a meia-noite e distingue a noite do meio-dia", () => {
  expect(localTime(24)).toBe("00:00");
  expect(daylight(22)).toBe(0);
  expect(daylight(12)).toBe(1);
});
test("semáforo e travagem", () => {
  expect([0, 10, 13, 20].map(signal)).toEqual([
    "green",
    "amber",
    "red",
    "green",
  ]);
  expect(nextSpeed(5, 0, 5, 1 / 60)).toBeLessThan(5);
  expect(nextSpeed(0, 0, 5, 1 / 60)).toBe(0);
});
test("os carros param antes da passadeira e retomam a marcha", async () => {
  await R.init();
  const physics = new R.World({ x: 0, y: 0, z: 0 });
  const m: MapData = {
    roads: [
      {
        p: [
          [0, 0],
          [150, 0],
        ],
        w: 6,
      },
    ],
    spawn: [
      [0, 0],
      [150, 0],
    ],
    bridge: [],
    water: [],
    size: 256,
    keys: [],
  };
  const city = traffic(new T.Scene(), physics, m, [], () => 0);
  let stops = 0,
    passed = 0;
  for (let i = 0; i < 60 * 25; i++) {
    city.step(1 / 60, []);
    physics.step();
    physics.forEachRigidBody((b) => {
      const x = b.translation().x;
      if (i > 14 * 60 && i < 19 * 60) {
        expect(Math.abs(x - 66)).toBeGreaterThan(3);
        if (Math.abs(x - 66) < 9) stops++;
      }
      if (i > 20 * 60 && Math.abs(x - 66) < 1) passed++;
    });
  }
  expect(stops).toBeGreaterThan(0);
  expect(passed).toBeGreaterThan(0);
  physics.free();
});
