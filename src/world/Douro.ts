import { label } from "./Furnishings";
import R from "@dimforge/rapier3d-compat";
import * as T from "three";
import type { Point } from "./World";
type XYZ = [number, number, number];

// Coordenadas locais em metros, de Porto para Gaia, com o cais a oeste (+Z).
export function douro(
  scene: T.Scene,
  [[x, z], [a, b]]: Point[],
  physics: R.World,
) {
  const root = new T.Group(),
    L = Math.hypot(a - x, b - z);
  root.rotation.y = Math.atan2(z - b, a - x);
  root.position.set(x, 3.06, z);
  scene.add(root);
  function obstacle(p: XYZ, size: XYZ) {
    const v = root.localToWorld(new T.Vector3(...p));
    physics.createCollider(
      R.ColliderDesc.cuboid(size[0] / 2, size[1] / 2, size[2] / 2)
        .setTranslation(v.x, v.y, v.z)
        .setRotation(root.quaternion)
        .setFriction(0),
    );
  }
  function base(p: XYZ, size: XYZ, c: number) {
    part(p, size, c);
    obstacle(p, size);
  }

  const steel = 0xa3b4be,
    dark = 0x354655,
    stone = 0xb5a38c,
    white = 0xfff1d6;
  const iron = new T.MeshStandardMaterial({ roughness: 0.58, metalness: 0.18 });
  const lamp = new T.MeshBasicMaterial();
  const solid = new T.MeshStandardMaterial();
  const cube = new T.BoxGeometry(),
    drum = new T.CylinderGeometry(1, 1, 1, 24);
  const batches = new Map<T.Material, Map<T.BufferGeometry, T.Object3D[]>>();
  function part(
    p: XYZ,
    size: XYZ,
    color: number,
    mat: T.Material = solid,
    geo: T.BufferGeometry = cube,
  ) {
    let group = batches.get(mat);
    if (!group) batches.set(mat, (group = new Map()));
    let list = group.get(geo);
    if (!list) group.set(geo, (list = []));
    const obj = new T.Object3D();
    obj.position.set(...p);
    obj.scale.set(...size);
    obj.userData.color = color;
    list.push(obj);
    return obj;
  }
  function finish(parent: T.Group) {
    batches.forEach((group, mat) =>
      group.forEach((list, geo) => {
        const mesh = new T.InstancedMesh(geo, mat, list.length);
        list.forEach((o, i) => {
          o.updateMatrix();
          mesh.setMatrixAt(i, o.matrix);
          mesh.setColorAt(i, new T.Color(o.userData.color));
        });
        parent.add(mesh);
      }),
    );
    batches.clear();
  }
  function beam(p: XYZ, q: XYZ, w: number, c = steel, mat: T.Material = iron) {
    const v = new T.Vector3(...q).sub(new T.Vector3(...p));
    part(
      [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2],
      [v.length() + w * 0.25, w, w],
      c,
      mat,
    ).quaternion.setFromUnitVectors(new T.Vector3(1, 0, 0), v.normalize());
  }
  const span = L + 180;
  part([L / 2, -0.44, 0], [L, 0.92, 10], 0x474b52);
  part([L / 2, 48.65, 0], [span, 0.7, 10], 0x606a76);
  for (let i = 1; i < L; i += 5) part([i, 0.035, 0], [2, 0.018, 0.12], white);
  for (const s of [-1, 1]) {
    const u = s * 4.85;
    obstacle([L / 2, 1.15, u], [L, 2.7, 0.26]);
    part([L / 2, 0.095, s * 4.1], [L, 0.15, 1.65], stone);
    for (const h of [0.48, 1.14, 2.38, 45, 48.3, 50.2]) {
      const top = h > 40;
      part(
        [L / 2, h, u],
        [top ? span : L, h === 45 ? 0.42 : 0.15, 0.22],
        top ? steel : dark,
        iron,
      );
    }
    for (const v of [1.12, 2.56])
      part([L / 2, 49.045, s * v], [span, 0.09, 0.11], dark);
    part([L / 2, 49.02, s * 3.3], [span, 0.04, 0.16], 0xffb335);
    for (let i = -90; i < L + 90; i += 3.5) {
      const j = Math.min(i + 3.5, L + 90);
      beam([i, 45, u], [j, 48.5, u], 0.18);
      beam([i, 48.5, u], [j, 45, u], 0.18);
      beam([i, 48, u], [i, 50.2, u], 0.09, dark);
      if (Math.round((i + 90) / 3.5) % 2 === 0)
        part([i, 49.34, u], [0.45, 0.32, 0.38], white, lamp);
    }
    for (let i = 0; i < L; i += 0.55)
      beam([i, 0.16, u], [i, 1.15, u], 0.052, dark);
    for (let i = 0; i < L; i += 3) {
      beam([i, 0.2, u], [i + 3, 2.38, u], 0.16, dark);
      beam([i, 2.38, u], [i + 3, 0.2, u], 0.16, dark);
      if (i % 9 === 0) part([i, 2.51, u], [0.32, 0.22, 0.28], white, lamp);
    }
    for (let i = -85; i < L + 90; i += 28) {
      beam([i, 49, u], [i, 55, u], 0.115, dark);
      beam([i, 54.7, u], [i, 54, s * 0.65], 0.08, dark);
    }
    beam([-85, 54, s * 1.84], [L + 82, 54, s * 1.84], 0.038, dark);
    for (const i of [-89, -43, 0, L, L + 43, L + 89]) {
      const h = i === 0 || i === L ? 9 : 24;
      base([i, h / 2 - 4, s * 6.6], [6, h + 8, 3.2], stone);
      base([i, h, s * 6.6], [7, 1, 4], 0xe2ceb1);
      for (const d of [-1, 1])
        beam([i + d * 2, h, s * 6], [i + d, 45, u], 0.45);
      for (let k = 0; k < 8; k++) {
        const y = h + ((45 - h) * k) / 8;
        for (const d of [-1, 1])
          beam(
            [i + d * (2 - k / 8), y, s * (6 - k * 0.144)],
            [
              i - d * (2 - (k + 1) / 8),
              y + (45 - h) / 8,
              s * (6 - (k + 1) * 0.144),
            ],
            0.18,
          );
      }
    }
    const rib = (i: number, upper = 0): XYZ => {
      const t = (i / 24 - 1) ** 2;
      return [
        (i * L) / 48,
        39 - 40 * t + upper * (6 + 2 * t),
        s * (4.8 + 1.6 * t),
      ];
    };
    for (let i = 0; i < 48; i++) {
      const p = rib(i),
        q = rib(i + 1),
        r = rib(i, 1),
        t = rib(i + 1, 1);
      beam(p, q, 0.67);
      beam(r, t, 0.59);
      beam(p, t, 0.25);
      beam(r, q, 0.25);
      beam(p, r, 0.18);
      if (p[1] > 5 && q[1] > 5) beam(p, [q[0], q[1], -q[2]], 0.23);
      if (i % 8 === 0 && i > 0 && i !== 24) {
        for (const d of [-1, 1])
          beam([p[0] + d, 0.2, u], [p[0] + d, p[1], p[2]], 0.14, dark);
        for (let k = 0; k < 6; k++)
          beam(
            [p[0] + (k % 2 ? 1 : -1), (p[1] * k) / 6, u],
            [p[0] + (k % 2 ? -1 : 1), (p[1] * (k + 1)) / 6, u],
            0.09,
            dark,
          );
        beam(r, [p[0], 45, u], 0.32);
      }
    }
  }
  // Porto portal, seen from Rua da Ribeira Negra. Keep the deck clear.
  part([0, 8.52, 0], [6, 1.9, 10.1], stone);
  for (const face of [-1, 1]) {
    part([face * 3.1, 9.52, 0], [0.45, 0.36, 16.9], 0xd4c4a8);
    for (let i = 0; i < 19; i++) {
      const theta = ((i + 0.5) * Math.PI) / 19;
      const z = 4.96 * Math.cos(theta),
        y = 5.1 + 2.55 * Math.sin(theta);
      if (face === -1)
        part(
          [0, (y + 8.1) / 2, z],
          [6.02, 8.1 - y, 0.84 * Math.sin(theta) + 0.02],
          stone,
        );
      part(
        [face * 3.09, y, z],
        [0.28, 0.6, 0.83],
        i % 2 ? 0xb5a38c : 0xc2b39e,
      ).rotation.x = Math.atan2(2.55 * Math.cos(theta), 4.96 * Math.sin(theta));
    }
    for (const side of [-1, 1]) {
      // Fiadas desencontradas em relevo nas faces de granito do portal.
      for (let row = 0; row < 16; row++) {
        const count = row % 2 ? 4 : 3;
        for (let col = 0; col < count; col++) {
          const w = 3.2 / count;
          part(
            [face * 3.018, row * 0.53 + 0.265, side * (5 + w * (col + 0.5))],
            [0.055, 0.514, w - 0.014],
            [0xbba990, 0xc3b197, 0xb7a58d, 0xcab99f][(row * 3 + col) % 4],
          );
        }
      }
      for (let j = 0; j < 10; j++)
        part(
          [face * 3.04, 0.28 + j * 0.54, side * 5.2],
          [0.18, 0.52, j % 2 ? 0.54 : 0.68],
          0xc8b89e,
        );
      part([face * 3.1, 1.25, side * 6.6], [0.39, 0.26, 3.54], 0xd6c6af);
      part([face * 3.15, 4.35, side * 5.45], [0.42, 0.65, 0.38], white, lamp);
    }
  }
  if (typeof document !== "undefined") {
    const plaque = label("P O N T E   L U I Z   I", 5.5);
    plaque.rotation.y = -Math.PI / 2;
    plaque.position.set(-3.2, 8.65, 0);
    root.add(plaque);
  }
  // Serra do Pilar e arcadas sobre o escarpado
  const chapel = new T.MeshStandardMaterial();
  const hill = L + 71;
  part([hill, 23, -49], [54, 54, 60], 0x827667);
  part([hill, 53, -49], [51, 7, 58], stone);
  for (let i = -75; i < -20; i += 4) {
    part([hill - 25.6, 52, i], [0.3, 5, 3], 0x643b24);
    part([hill - 25.9, 54, i], [0.32, 0.42, 2.7], 0xffae56, lamp);
  }
  const cone = new T.CylinderGeometry(0.15, 1, 1, 32);
  for (const [h, r, y, c] of [
    [63, 12, 14, white],
    [70, 13, 1, stone],
    [73, 12, 6, 0xb35e39],
    [77, 2, 4, white],
    [80, 2, 2, 0xd18d35],
  ]) {
    part(
      [hill, h, -47],
      [r, y, r],
      c,
      chapel,
      h === 73 || h === 80 ? cone : drum,
    );
  }
  for (let i = 0; i < 16; i++) {
    const t = (i * Math.PI) / 8;
    part(
      [hill + 12 * Math.sin(t), 64, -47 + 12 * Math.cos(t)],
      [1.3, 4, 0.4],
      dark,
    ).rotation.y = t;
  }
  for (let i = 0; i < 25; i++) {
    part([-72, 28, -24 - i * 3], [5, 46, 3], 0x94897c);
    part([-72, 52, -24 - i * 3], [5, 2, 1.6], stone);
  }

  const foliage = new T.IcosahedronGeometry(1, 1);
  for (let row = 0; row < 3; row++) {
    const front = hill - 31 - row * 9;
    for (let i = 0; i < 8; i++) {
      const z = -71 + i * 9 + row * 2;
      const top = 46 - row * 11 + Math.sin(i * 17 + row) * 2;
      part([front + 5, top / 2 - 5, z], [11, top - 12, 9], 0x807367);
      part(
        [front + 4, top - 5, z],
        [8, 10, 8.8],
        [0xf7ebdb, 0xd39866, 0xecc890, 0x83aeb5][(i + row) % 4],
      );
      for (const s of [-1, 1]) {
        part(
          [front + 4, top + 0.65, z + 2.25 * s],
          [8.6, 0.38, 4.9],
          0xaa4d2e,
        ).rotation.x = 0.29 * s;
        for (let f = 0; f < 3; f++)
          part(
            [front - 0.07, top - 2 - f * 3, z + 2 * s],
            [0.2, 1.8, 1.15],
            (i + f) % 5 === 0 ? 0xffbc68 : dark,
            (i + f) % 5 === 0 ? lamp : solid,
          );
      }
      part([front - 1, top - 10, z + 3], [2.5, 2, 3], 0x365433, solid, foliage);
    }
  }
  finish(root);
  const boats: T.Group[] = [];
  for (const [i, j, paint] of [
    [21, 104, 0xc41c23],
    [43, 128, 0xffbb27],
    [145, 80, 0xbe2820],
    [68, -58, 0xffb21a],
    [118, -108, 0xaa2920],
  ]) {
    const boat = new T.Group();
    boat.position.set(i, -4, j);
    boat.rotation.y = i * 0.4;
    root.add(boat);
    boats.push(boat);
    for (let k = -10; k <= 10; k++) {
      const t = k / 11,
        w = 3.9 * (1 - t * t),
        h = 0.73 + t ** 4;
      part(
        [0, h / 2 - 0.16, k],
        [w, h, 1.04],
        Math.abs(k) > 7 ? paint : 0x211c1c,
      );
      part([0, h - 0.13, k], [w + 0.08, 0.11, 1.04], white);
      part([0, h - 0.04, k], [w, 0.08, 1.04], 0x72442c);
    }
    for (let k = -3; k <= 3; k += 1.5) {
      part([0, 1.13, k], [0.54, 2.5, 0.54], 0x935835, solid, drum).rotation.z =
        Math.PI / 2;
      for (const d of [-1, 1])
        part(
          [d * 0.99, 1.13, k],
          [0.56, 0.12, 0.56],
          dark,
          solid,
          drum,
        ).rotation.z = Math.PI / 2;
    }
    finish(boat);
    const mast = new T.Group();
    boat.add(mast);
    beam([0, 0.6, -4], [0, 9, -3], 0.16, 0x552c1a, solid);
    for (const d of [-1, 1])
      beam([0, 8, -3], [0, 1, 9 * d], 0.045, dark, solid);
    part([0, 8.4, -2], [0.07, 0.95, 1.5], 0xd11c24);
    part([0, 8.4, -2.8], [0.08, 0.95, 0.6], 0x158141);
    finish(mast);
  }
  return {
    root,
    boats,
    update(day: number) {
      iron.emissive.setRGB(0.58, 0.47, 0.29).multiplyScalar(1 - day);
      chapel.emissive.setRGB(0.86, 0.61, 0.32).multiplyScalar(1 - day);
      lamp.color.setScalar(1 + 5 * (1 - day));
    },
  };
}
