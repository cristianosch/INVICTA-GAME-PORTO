import R from "@dimforge/rapier3d-compat";
import * as T from "three";
import type { MapData } from "../world/World";
import type { Ground } from "../world/Terrain";

type Vehicle = {
  body: R.RigidBody;
  width: number;
  length: number;
  yaw: number;
};
type Position = { x: number; z: number };
const rotation = (yaw: number) => ({
  x: 0,
  y: Math.sin(yaw / 2),
  z: 0,
  w: Math.cos(yaw / 2),
});

export function recovery(
  world: R.World,
  floor: R.Collider,
  height: Ground,
  allowed: (x: number, z: number) => boolean,
) {
  const capsule = new R.Capsule(0.57, 0.33);
  function canTurn(c: Vehicle, yaw: number) {
    // Reserve clearance for movement between rotation checks.
    return !world.intersectionWithShape(
      c.body.translation(),
      rotation(yaw),
      new R.Cuboid(c.width + 0.045, 0.62, c.length + 0.045),
      undefined,
      undefined,
      floor,
      c.body,
    );
  }
  function exit(
    c: Vehicle,
    origin: Position = c.body.translation(),
    yaw = c.yaw,
  ) {
    const cos = Math.cos(yaw),
      sin = Math.sin(yaw);
    const offsets: [[number, number], ...[number, number][]] = [
      [2, 0],
      [c.width + 0.49, 0],
      [c.width + 0.5, c.length * 0.65],
      [c.width + 0.5, -c.length * 0.65],
      [0, c.length + 0.6],
      [0, -c.length - 0.6],
    ];
    for (const [across, along] of offsets)
      for (const sign of [-1, 1]) {
        const x = origin.x + cos * sign * across + sin * along,
          z = origin.z - sin * sign * across + cos * along;
        if (!allowed(x, z)) continue;
        const pos = new T.Vector3(x, height(x, z) + 1, z);
        if (
          world.intersectionWithShape(
            pos,
            rotation(0),
            capsule,
            undefined,
            undefined,
            undefined,
            c.body,
          )
        )
          continue;
        // Never put the driver on the other side of a thin wall.
        const start = new T.Vector3(
          origin.x,
          height(origin.x, origin.z) + 1,
          origin.z,
        );
        const delta = pos.clone().sub(start),
          distance = delta.length();
        if (
          world.castRay(
            new R.Ray(start, delta.normalize()),
            distance,
            true,
            undefined,
            undefined,
            floor,
            c.body,
          )
        )
          continue;
        return { pos, sign };
      }
  }
  function find(c: Vehicle, roads: MapData["roads"]) {
    const origin = c.body.translation();
    const choices: { x: number; z: number; yaw: number; cost: number }[] = [];
    for (const { p, w } of roads)
      for (let i = 1; i < p.length; i++) {
        const [a, b] = p[i - 1],
          [x, z] = p[i];
        if (
          Math.min(a, x) > origin.x + 90 ||
          Math.max(a, x) < origin.x - 90 ||
          Math.min(b, z) > origin.z + 90 ||
          Math.max(b, z) < origin.z - 90
        )
          continue;
        const n = Math.max(1, Math.ceil(Math.hypot(x - a, z - b) / 3));
        let yaw = Math.atan2(x - a, z - b);
        if (Math.cos(yaw - c.yaw) < 0) yaw += Math.PI;
        for (let j = 0; j <= n; j++) {
          const px = a + ((x - a) * j) / n,
            pz = b + ((z - b) * j) / n;
          const d = Math.hypot(px - origin.x, pz - origin.z);
          if (d < 5 || d > 90) continue;
          choices.push({
            x: px,
            z: pz,
            yaw,
            cost: d + (9 - w) * 2 + 5 * (1 - Math.cos(yaw - c.yaw)),
          });
        }
      }
    // Validate a whole manoeuvring corridor, including space to pull away.
    choices.sort((a, b) => a.cost - b.cost);
    for (const margin of [1.4, 0.45]) {
      const box = new R.Cuboid(c.width + margin, 0.78, c.length + margin * 2);
      for (const { x, z, yaw } of choices) {
        if (!allowed(x, z)) continue;
        const y = height(x, z);
        if (
          world.intersectionWithShape(
            { x, y: y + 0.8, z },
            rotation(yaw),
            box,
            undefined,
            undefined,
            floor,
            c.body,
          )
        )
          continue;
        // Building trimeshes are hollow. Check for a roof above the candidate.
        if (
          world.castRay(
            new R.Ray({ x, y: y + 0.4, z }, { x: 0, y: 1, z: 0 }),
            100,
            true,
            undefined,
            undefined,
            floor,
            c.body,
          )
        )
          continue;
        if (!exit(c, { x, z }, yaw)) continue;
        let top = y;
        for (const side of [-1, 1])
          for (const end of [-1, 1]) {
            const px =
              x +
              side * c.width * Math.cos(yaw) +
              end * c.length * Math.sin(yaw);
            const pz =
              z -
              side * c.width * Math.sin(yaw) +
              end * c.length * Math.cos(yaw);
            top = Math.max(top, height(px, pz));
          }
        return { pos: new T.Vector3(x, top + 0.69, z), yaw };
      }
    }
  }
  return { exit, canTurn, find };
}
