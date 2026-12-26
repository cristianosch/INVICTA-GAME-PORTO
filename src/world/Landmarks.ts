import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Ground } from "./Terrain";

const granite = 0xa79983,
  light = 0xe6d6b7,
  shadow = 0x62584e,
  glass = 0x243340,
  blue = 0x28528c;
// Local +Z points out towards the square.
function facade(scene: T.Scene, x: number, y: number, z: number, yaw: number) {
  const parts: T.BufferGeometry[] = [];
  function add(
    g: T.BufferGeometry,
    c: number,
    a: number,
    b: number,
    d: number,
  ) {
    const geo = g.index ? g.toNonIndexed() : g;
    geo.translate(a, b, d);
    const attr = new T.BufferAttribute(
      new Float32Array(geo.attributes.position.count * 3),
      3,
    );
    const color = new T.Color(c);
    for (let i = 0; i < attr.count; i++)
      attr.setXYZ(i, color.r, color.g, color.b);
    geo.setAttribute("color", attr);
    parts.push(geo);
  }
  function box(
    a: number,
    b: number,
    d: number,
    w: number,
    h: number,
    l: number,
    c = granite,
    r = 0,
  ) {
    add(new T.BoxGeometry(w, h, l).rotateZ(r), c, a, b, d);
  }
  function column(
    a: number,
    b: number,
    d: number,
    r: number,
    h: number,
    c = light,
    top = r,
  ) {
    add(new T.CylinderGeometry(top, r, h, 12), c, a, b, d);
  }
  function arch(a: number, b: number, d: number, r: number, h: number) {
    box(a, b - h / 2, d, r * 2, h, 0.16, glass);
    add(new T.CircleGeometry(r, 20, 0, Math.PI), glass, a, b, d + 0.09);
    add(
      new T.TorusGeometry(r + 0.1, 0.14, 6, 24, Math.PI),
      light,
      a,
      b,
      d + 0.11,
    );
    for (const s of [-1, 1])
      box(a + s * (r + 0.1), b - h / 2, d + 0.11, 0.23, h, 0.28, light);
  }
  function finial(a: number, b: number, d: number) {
    column(a, b + 0.4, d, 0.32, 0.8);
    column(a, b + 0.98, d, 0.46, 0.36, granite);
    column(a, b + 1.79, d, 0.31, 1.3, light, 0.02);
  }
  function finish() {
    const mesh = new T.Mesh(
      mergeGeometries(parts),
      new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.87 }),
    );
    mesh.position.set(x, y, z);
    mesh.rotation.y = yaw;
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
  }
  return { box, column, add, arch, finial, finish };
}
function tower(scene: T.Scene, ground: Ground, x: number, z: number) {
  const { box, column, add, finial, finish } = facade(
    scene,
    x,
    ground(x, z),
    z,
    0.32,
  );
  let base = -3;
  for (const [w, h] of [
    [10, 21],
    [9.4, 11],
    [8.6, 10],
    [8, 10],
    [7.2, 9],
    [5.8, 7],
  ]) {
    box(0, base + h / 2, 0, w, h, w, granite);
    for (const [offset, width] of [
      [0, 0.85],
      [-0.44, 0.45],
      [-0.82, 0.16],
    ]) {
      box(0, base + h + offset, 0, w + width, 0.35, w + width, light);
    }
    for (const s of [-1, 1])
      for (const t of [-1, 1]) {
        const u = s * (w / 2 - 0.2),
          v = t * (w / 2 - 0.2);
        column(u, base + h / 2, v, 0.49, h, light);
        if (base >= 39) finial(u, base + h, v);
      }
    for (let side = 0; side < 4; side++) {
      const a = (side * Math.PI) / 2,
        px = Math.sin(a),
        pz = Math.cos(a),
        r = w / 2 + 0.06;
      const cy = base + h * 0.51;
      const clock = base === 39;
      for (const sign of [-1, 1]) {
        const shift = sign * w * 0.27;
        column(
          px * r + pz * shift,
          base + h / 2,
          pz * r - px * shift,
          0.21,
          h - 0.85,
          light,
        );
        for (const y of [base + 1, base + h - 1.3])
          column(
            px * r + pz * shift,
            y,
            pz * r - px * shift,
            0.38,
            0.42,
            granite,
          );
      }
      if (base > 0) {
        add(
          new T.BoxGeometry(w * 0.55, 0.39, 0.45).rotateY(a),
          light,
          px * r,
          cy - h * 0.3,
          pz * r,
        );
        for (const sign of [-1, 1]) {
          const k = sign * w * 0.13;
          add(
            new T.BoxGeometry(w * 0.3, 0.23, 0.55)
              .rotateZ(-sign * 0.32)
              .rotateY(a),
            light,
            px * r + pz * k,
            cy + h * 0.298,
            pz * r - px * k,
          );
        }
      }
      const opening = clock
        ? new T.CircleGeometry(1.59, 32)
        : new T.CapsuleGeometry(w * 0.122, h * 0.32, 5, 12).scale(1, 1, 0.115);
      add(opening.rotateY(a), clock ? light : glass, px * r, cy, pz * r);
      const rad = clock ? 1.66 : w * 0.13;
      add(
        new T.TorusGeometry(
          rad,
          0.16,
          7,
          28,
          clock ? Math.PI * 2 : Math.PI,
        ).rotateY(a),
        clock ? shadow : light,
        px * (r + 0.11),
        cy + (clock ? 0 : h * 0.16),
        pz * (r + 0.11),
      );
      if (clock) {
        for (let j = 0; j < 12; j++) {
          const theta = (j * Math.PI) / 6,
            k = Math.sin(theta) * 1.32;
          add(
            new T.BoxGeometry(0.09, 0.26, 0.08).rotateZ(-theta).rotateY(a),
            shadow,
            px * (r + 0.08) + pz * k,
            cy + Math.cos(theta) * 1.32,
            pz * (r + 0.08) - px * k,
          );
        }
        for (const t of [-0.7, 1.31])
          add(
            new T.BoxGeometry(0.12, 1.12, 0.12).rotateZ(-t).rotateY(a),
            glass,
            px * (r + 0.16) + pz * Math.sin(t) * 0.51,
            cy + Math.cos(t) * 0.51,
            pz * (r + 0.16) - px * Math.sin(t) * 0.51,
          );
      } else if (base >= 39)
        column(px * r, cy - 0.5, pz * r, 0.66, 1.54, shadow, 0.31);
    }
    base += h;
  }
  column(0, base + 1.25, 0, 3.25, 2.5, shadow, 1.48);
  column(0, base + 3, 0, 1.64, 1.3, granite, 0.83);
  finial(0, base + 3.6, 0);
  box(0, base + 7, 0, 0.13, 2.8, 0.13, glass);
  box(0, base + 7.5, 0, 1.5, 0.14, 0.14, glass);
  finish();
}
function church(scene: T.Scene, ground: Ground, chapel: boolean) {
  const [x, z, yaw, w, h] = chapel
    ? [448.57, -471.38, -1.852, 12.4, 16.4]
    : [-441.95, -197.26, 0.058, 10.9, 14];
  const y = ground(x, z);
  const { box, column, arch, add, finial, finish } = facade(
    scene,
    x,
    y,
    z,
    yaw,
  );
  box(0, h / 2 - 2, -0.08, w, h + 4, 0.48, chapel ? 0xe0e7e5 : granite);
  for (const s of [-1, 1]) {
    box(s * w * 0.47, h / 2, 0.24, 0.61, h, 0.55, light);
    for (const offset of [2.05, w * 0.415]) {
      column(s * offset, h * 0.44, 0.46, 0.29, h * 0.88);
      for (const b of [1, 6.6, h * 0.82])
        box(s * offset, b, 0.48, 0.9, 0.42, 0.86, granite);
    }
    arch(s * w * 0.31, 10, 0.36, 0.78, 2.45);
    arch(s * w * 0.31, 4.7, 0.32, 0.58, 2.1);
    finial(s * w * 0.44, h + 0.1, 0.18);
    box(s * w * 0.23, h + 1.17, 0.29, w * 0.51, 0.42, 0.66, light, -s * 0.4);
    if (!chapel) {
      for (const b of [6.4, 11.8, 14])
        box(s * 3.1, b, 0.32, 4.8, 0.32, 1, light);
      add(new T.TorusGeometry(0.78, 0.15, 6, 24), light, s * 1.14, 12.8, 0.58);
    }
  }
  for (const s of [-1, 1]) {
    for (const j of [-1, 0, 1])
      box(s * w * 0.31 + j * 0.36, 8.8, 0.49, 0.055, 2.7, 0.06, light);
    for (let j = 0; j < 4; j++)
      box(s * w * 0.31, 7.88 + j * 0.59, 0.49, 1.49, 0.045, 0.06, light);
    box(s * 0.66, 1.92, 0.62, 1.26, 4.2, 0.1, 0x523122);
    for (const y of [1, 2.8]) box(s * 0.66, y, 0.71, 1, 0.97, 0.12, 0x382016);
  }
  arch(0, 4, 0.5, 1.46, 5.5);
  arch(0, 10.3, 0.52, 1.2, 2.72);
  box(0, 6.14, 0.53, 4.18, 0.44, 1.14, light);
  box(0, h, 0.2, w + 0.42, 0.52, 0.86, granite);
  add(
    new T.ConeGeometry(w * 0.68, 2.5, 4).rotateY(Math.PI / 4).scale(1, 1, 0.17),
    granite,
    0,
    h + 1.22,
    -0.35,
  );
  box(0, h + 3.38, 0, 0.16, 2.36, 0.2, glass);
  box(0, h + 3.7, 0, 1.32, 0.16, 0.2, glass);
  if (!chapel) {
    for (let i = -6; i <= 6; i++) {
      column(i * 0.66, 14.58, 0.22, 0.092, 0.89, light);
      column(i * 0.66, 14.56, 0.22, 0.158, 0.29, granite);
    }
    box(0, 15, 0.2, 9.3, 0.22, 0.56, light);
    for (const s of [-1, 1]) {
      finial(s * 2.35, 15.1, 0.2);
      for (const y of [5.9, 11.44]) {
        const u = s * 3.39;
        box(u, y, 0.62, 1.94, 0.27, 0.68, light);
        for (const j of [-1, 1])
          box(u + j * 0.46, y + 0.36, 0.66, 1.13, 0.22, 0.47, light, -j * 0.41);
      }
    }
  }
  if (chapel) {
    // The lateral elevation runs along Rua de Fernandes Tomás.
    for (let i = 0; i < 5; i++) {
      const depth = -2.5 - i * 4.85;
      for (const y of [2.4, 6.1, 13.4])
        box(6.22, y, depth, 0.17, 0.24, 4.85, blue);
      box(6.24, 8.85, depth, 0.13, 3.8, 1.58, glass);
      for (const sign of [-1, 1]) {
        box(6.31, 8.85, depth + sign * 0.91, 0.22, 4.25, 0.25, light);
        box(6.31, 8.85 + sign * 2, depth, 0.24, 0.31, 2, light);
      }
      box(6.34, 8.85, depth, 0.1, 3.8, 0.08, light);
      for (let j = -2; j <= 2; j++)
        box(6.34, 8.85 + j * 0.62, depth, 0.09, 0.07, 1.58, light);
    }
    for (let j = -5; j <= 5; j++)
      for (let k = 0; k < 15; k++) {
        const u = j * 1.02,
          v = k + 0.89;
        if (Math.abs(u) < 1.9 && v < 12) continue;
        box(u, v, 0.185, 0.63, 0.63, 0.035, blue, Math.PI / 4);
        box(u, v, 0.21, 0.33, 0.33, 0.035, 0xf2eee3, Math.PI / 4);
      }
  }
  finish();
}
export function landmarks(scene: T.Scene, ground: Ground, [x, z]: number[]) {
  tower(scene, ground, x, z);
  church(scene, ground, true);
  church(scene, ground, false);
}
