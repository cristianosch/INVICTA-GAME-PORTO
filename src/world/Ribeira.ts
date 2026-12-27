import { bridgeAccess } from "../physics/RoadImpact";
import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import type { Ground } from "./Terrain";
import type { MapData } from "./World";
import { post, furniture } from "../physics/Scenery";

// +X follows the road eastwards, +Z faces the Douro.
export function ribeira(
  scene: T.Scene,
  map: MapData,
  height: Ground,
  physics: R.World,
) {
  const iron = 0x293740,
    granite = 0xa49782,
    light = 0xd6cbb6,
    glass = 0x254751;
  const batches = new Map<
    T.BufferGeometry,
    { matrix: T.Matrix4; color: number }[]
  >();
  const cube = new T.BoxGeometry(),
    rock = new T.IcosahedronGeometry(0.5, 1);
  function frame(p: T.Vector3, yaw: number) {
    const basis = new T.Matrix4().makeRotationY(yaw).setPosition(p);
    return (
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      l: number,
      color: number,
      roll = 0,
      g: T.BufferGeometry = cube,
    ) => {
      const matrix = new T.Matrix4()
        .makeRotationZ(roll)
        .scale(new T.Vector3(w, h, l))
        .setPosition(x, y, z)
        .premultiply(basis);
      if (!batches.has(g)) batches.set(g, []);
      batches.get(g)!.push({ matrix, color });
    };
  }
  for (const road of map.roads) {
    const quay = road.name === "Rua do Cais da Ribeira";
    if (!quay && road.name !== "Avenida de Gustavo Eiffel") continue;
    const path = new T.CurvePath<T.Vector3>();
    for (let i = 1; i < road.p.length; i++) {
      const [x, z] = road.p[i - 1],
        [a, b] = road.p[i];
      if (x !== a || z !== b)
        path.add(
          new T.LineCurve3(new T.Vector3(x, 0, z), new T.Vector3(a, 0, b)),
        );
    }
    const length = path.getLength();
    if (length < 10) continue;
    const count = Math.ceil(length / 5),
      step = length / count;
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count,
        p = path.getPoint(t),
        dir = path.getTangent(t);
      const angle = Math.atan2(-dir.z, dir.x);
      function at(offset: number) {
        const q = p
          .clone()
          .addScaledVector(new T.Vector3(-dir.z, 0, dir.x), offset);
        q.y = height(q.x, q.z);
        return q;
      }
      const shore = at(quay ? 7.2 : 8.7),
        rail = frame(shore, angle);
      if (bridgeAccess(map.bridge, shore.x, shore.z)) continue;
      if (quay && Math.abs(shore.x - 48) < 4.7) continue;
      function support(
        x: number,
        top: number,
        w: number,
        depth: number,
        color: number,
      ) {
        const bottom =
          Math.min(
            0,
            height(shore.x + x * dir.x, shore.z + x * dir.z) - shore.y,
          ) - 0.09;
        rail(x, (bottom + top) / 2, 0, w, top - bottom, depth, color);
      }
      if (quay) {
        for (const y of [0.27, 0.63, 1.04])
          rail(0, y, 0, step + 0.06, 0.055, 0.055, iron);
        for (const x of [-0.4, -0.2, 0, 0.2, 0.4])
          support(step * x, 1.04, 0.045, 0.045, iron);
      } else {
        rail(0, 0.63, 0, step + 0.08, 0.22, 0.48, granite);
        for (let j = 0; j < 4; j++)
          support(step * (j / 4 - 0.375), 0.58, 0.37, 0.39, granite);
      }
      furniture(
        physics,
        shore,
        shore.y,
        angle,
        0,
        0,
        step,
        quay ? 1.04 : 0.75,
        0.18,
      );
      const verge = at(road.w / 2 + 0.63),
        pole = frame(verge, angle);
      if (i % 4 === 1) {
        pole(0, 2.4, 0, 0.1, 4.8, 0.1, iron);
        for (const side of [-1, 1]) {
          pole(side * 0.44, 4.82, 0, 0.97, 0.09, 0.13, iron, side * 0.16);
          pole(side * 0.88, 4.91, 0, 0.52, 0.14, 0.3, light);
        }
        post(physics, verge.x, verge.y, verge.z, 0.1, 4.9);
      } else if (!quay || i % 3 === 0) {
        pole(0, 0.4, 0, 0.11, 0.82, 0.11, iron);
        post(physics, verge.x, verge.y, verge.z, 0.08, 0.82);
      }
      if (i % 4 === 2) {
        const q = at(quay ? 5 : 6.7),
          bench = frame(q, angle);
        for (let k = -2; k <= 2; k++)
          bench(0, 0.47, k * 0.104, 2.55, 0.09, 0.09, 0x563a2c);
        for (const side of [-1, 1]) {
          const x = side * 0.92,
            bottom =
              Math.min(0, height(q.x + x * dir.x, q.z + x * dir.z) - q.y) -
              0.08;
          bench(x, (0.445 + bottom) / 2, 0, 0.14, 0.445 - bottom, 0.5, iron);
        }
        furniture(physics, q, q.y, angle, 0, 0, 2.55, 0.51, 0.56);
      }
      if (!quay) {
        if ((p.x > 158 && p.x < 298) || (p.x > 320 && p.x < 360)) {
          const cliff = frame(at(-11.5), angle);
          const h = 7 + 3 * Math.sin(i * 0.48);
          cliff(0, h * 0.36, 0, 10, h * 1.6, 8, 0x81786b, 0, rock);
          for (let j = 0; j < 6; j++)
            cliff(
              Math.sin(i + j) * 2,
              h * (0.12 + j * 0.15),
              2.85,
              3,
              3.8,
              2.8,
              [0x466332, 0x677a3f, 0x344c29][(i + j) % 3],
              0.3,
              rock,
            );
        }
        continue;
      }
      if (p.x > 40 || p.x < -143 || i % 9 === 0) continue;
      const q = at(-4.9),
        arch = frame(q, angle);
      const paint = [0xb75c43, 0xe3ad4a, 0x76a5a9, 0xdfc9a7, 0xb48164][i % 5];
      arch(0, 1.85, -0.54, step, 4.4, 0.65, granite);
      arch(0, 1.29, -0.16, 2.98, 3.25, 0.12, glass);
      for (const s of [-1, 1]) {
        arch(
          (s * (step / 2 + 1.5)) / 2,
          1.6,
          0,
          step / 2 - 1.5,
          4.5,
          0.51,
          granite,
        );
        arch(s * 1.52, 1.06, 0.22, 0.19, 2.95, 0.23, light);
      }
      for (let j = 0; j < 15; j++) {
        const a = ((j + 0.5) * Math.PI) / 15;
        arch(
          1.54 * Math.cos(a),
          2.16 + 1.54 * Math.sin(a),
          0.19,
          0.33,
          0.31,
          0.33,
          j % 2 ? granite : light,
          a,
        );
      }
      arch(0, 4, 0.1, step, 0.35, 0.64, light);
      arch(0, 7.08, -1.7, step - 0.04, 6, 2.7, paint);
      arch(0, 10.15, -1.7, step, 0.23, 3.1, 0xa84b33);
      for (const y of [5.65, 8.5])
        for (const x of [-1, 1]) {
          arch(x, y, -0.29, 1.22, 2.23, 0.16, light);
          arch(x, y, -0.18, 1, 2, 0.09, glass);
          arch(x, y, -0.11, 0.055, 2, 0.06, light);
          arch(x, y, -0.11, 1, 0.065, 0.06, light);
          arch(x, y - 1.08, 0.03, 1.55, 0.14, 0.93, light);
          arch(x, y - 0.31, 0.46, 1.53, 0.06, 0.05, iron);
          for (let j = -3; j <= 3; j++)
            arch(x + j * 0.24, y - 0.69, 0.46, 0.033, 0.78, 0.033, iron);
        }
      furniture(physics, q, q.y, angle, 0, -0.35, step, 4.1, 0.94);
    }
  }
  const material = new T.MeshStandardMaterial({ roughness: 0.88 });
  for (const [geo, parts] of batches) {
    const mesh = new T.InstancedMesh(geo, material, parts.length);
    parts.forEach(({ matrix, color }, i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, new T.Color(color));
    });
    mesh.receiveShadow = true;
    scene.add(mesh);
  }
}
