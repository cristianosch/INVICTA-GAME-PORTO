import { test, expect } from "vitest";
import R from "@dimforge/rapier3d-compat";
import * as T from "three";
import { riverTraffic } from "../../src/world/RiverTraffic";

test("Cruzeiros e motas de água passam sob a ponte nos dois sentidos", async () => {
  await R.init();
  const sea = new R.World({ x: 0, y: 0, z: 0 });
  const traffic = riverTraffic(new T.Scene(), sea);
  expect(
    traffic.filter((v) => v.group.name === "Cruzeiro do Douro"),
  ).toHaveLength(2);
  expect(traffic.filter((v) => v.group.name === "Mota de água")).toHaveLength(
    3,
  );
  const counts = traffic.map(() => [0, 0]);
  const side = () =>
    traffic.map(({ body }) => {
      const p = body.translation();
      return p.x - 109.26 - ((p.z - 549.5) * 40.36) / 174.17;
    });
  let last = side();
  for (let i = 0; i < 60 * 210; i++) {
    for (const v of traffic) v.step(i / 60);
    sea.step();
    const now = side();
    now.forEach((value, k) => {
      if (value * last[k] < 0) counts[k][Number(value > 0)]++;
    });
    last = now;
  }
  sea.free();
  for (const pair of counts) expect(Math.min(...pair)).toBeGreaterThan(0);
}, 15000);
