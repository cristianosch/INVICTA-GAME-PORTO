import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import R from "@dimforge/rapier3d-compat";
export type Point = [number, number];
export type Building = { r: Point[][]; h: number; id: number };
export type MapData = {
  water: Point[][][];
  roads: { p: Point[]; w: number }[];
  bridge: Point[];
  spawn: Point[];
  size: number;
  keys: string[];
};
export function shape(r: Point[][]) {
  const paths = r.map((a) => a.map(([x, z]) => new T.Vector2(x, -z)));
  const s = new T.Shape(paths[0]);
  s.holes = paths.slice(1).map((a) => new T.Path(a));
  return s;
}
export function batch(parts: T.BufferGeometry[], color: string) {
  const g = mergeGeometries(parts);
  const mesh = new T.Mesh(
    g,
    new T.MeshStandardMaterial({ color, side: T.DoubleSide }),
  );
  mesh.receiveShadow = true;
  return mesh;
}
export function streets(m: MapData, scene: T.Scene) {
  const markings: T.BufferGeometry[] = [],
    pieces: T.BufferGeometry[] = [];
  for (const { p, w } of m.roads)
    p.slice(1).forEach(([x, z], i) => {
      const [a, b] = p[i],
        d = Math.hypot(x - a, z - b);
      if (d > 4)
        for (let j = 2; j < d - 1; j += 6)
          markings.push(
            new T.PlaneGeometry(0.13, 2.4)
              .rotateX(-Math.PI / 2)
              .rotateY(Math.atan2(x - a, z - b))
              .translate(a + ((x - a) * j) / d, 0.055, b + ((z - b) * j) / d),
          );
      pieces.push(
        new T.PlaneGeometry(w, d + 1)
          .rotateX(-Math.PI / 2)
          .rotateY(Math.atan2(x - a, z - b))
          .translate((x + a) / 2, 0.035, (z + b) / 2),
      );
    });
  scene.add(batch(markings, "#ffecbc"));
  scene.add(batch(pieces, "#535561"));
  const water = batch(
    m.water.map((r) =>
      new T.ShapeGeometry(shape(r)).rotateX(-Math.PI / 2).translate(0, 0.02, 0),
    ),
    "#258699",
  );
  scene.add(water);
  const [[x, z], [a, b]] = m.bridge,
    L = Math.hypot(x - a, z - b);
  const beams: T.BufferGeometry[] = [];
  function beam(
    i: number,
    h: number,
    j: number,
    k: number,
    u: number,
    w = 0.65,
  ) {
    beams.push(
      new T.BoxGeometry(Math.hypot(j - i, k - h) + 0.2, w, w)
        .rotateZ(Math.atan2(k - h, j - i))
        .translate((i + j) / 2, (h + k) / 2, u),
    );
  }
  beam(0, 44, L, 44, 0, 9);
  for (const u of [-5, 5]) {
    for (const t of [-48, -24, 0, L, L + 24, L + 48]) {
      beam(t, 0, t, 49, u, 2);
      beam(t - 3, 0, t + 3, 0, u, 6);
    }
    beam(-55, 49, L + 55, 49, u, 1.4);
    beam(0, 1, L, 1, u);
    for (let i = 0; i < 32; i++) {
      const arc = (n: number) => 4 + 36 * (1 - (n / 16 - 1) ** 2);
      const s = (i * L) / 32,
        t = s + L / 32;
      beam(s, arc(i), t, arc(i + 1), u, 1.3);
      beam(s, arc(i) + 3, t, arc(i + 1) + 3, u);
      beam(s, arc(i), t, arc(i + 1) + 3, u, 0.4);
      beam(s, arc(i), s, 49, u);
      beam(s, arc(i), t, 49, u, 0.36);
      beam(s, 45, t, 49, u);
      beam(s, 0, s, 1, u, 0.25);
    }
  }
  const arch = batch(beams, "#334958");
  arch.rotation.y = Math.atan2(z - b, a - x);
  arch.position.set(x, 0, z);
  scene.add(arch);
  return water;
}
export function sector(data: Building[], physics: R.World) {
  const group = new T.Group(),
    parts: T.BufferGeometry[][] = Array.from({ length: 6 }, () => []);
  const openings: T.Matrix4[][] = [[], []];
  const colliders: R.Collider[] = [];
  for (const { r, h, id } of data) {
    const s = shape(r);
    const g = new T.ExtrudeGeometry(s, {
      depth: h,
      bevelEnabled: false,
    }).rotateX(-Math.PI / 2);
    parts[id % 5].push(g);
    parts[5].push(
      new T.ExtrudeGeometry(s, { depth: 0.38, bevelEnabled: false })
        .rotateX(-Math.PI / 2)
        .translate(0, h, 0),
    );
    for (const ring of r)
      ring.slice(1).forEach(([x, z], i) => {
        const [a, b] = ring[i],
          len = Math.hypot(x - a, z - b),
          yaw = Math.atan2(b - z, x - a);
        if (len < 0.1) return;
        const n = Math.floor(len / 3);
        for (let j = 0; j < n; j++) {
          const t = (j + 0.5) / n;
          for (let y = 1.6; y < h - 1; y += 3.4) {
            const door = y === 1.6 && j === 0;
            const matrix = new T.Matrix4().makeRotationY(yaw);
            matrix.setPosition(a + t * (x - a), y, b + t * (z - b));
            openings[Number(door)].push(matrix);
          }
        }
      });
    const pos = g.getAttribute("position");
    const idx = Uint32Array.from({ length: pos.count }, (_, i) => i);
    colliders.push(
      physics.createCollider(
        R.ColliderDesc.trimesh(new Float32Array(pos.array), idx),
      ),
    );
  }
  openings.forEach((list, i) => {
    if (!list.length) return;
    const mesh = new T.InstancedMesh(
      new T.BoxGeometry(1.05, i ? 3 : 1.75, 0.21),
      new T.MeshStandardMaterial({ color: i ? "#624237" : "#284350" }),
      list.length,
    );
    list.forEach((m, j) => mesh.setMatrixAt(j, m));
    group.add(mesh);
  });
  parts.forEach((p, i) => {
    if (p.length) {
      const mesh = batch(
        p,
        ["#e7b369", "#f8dec0", "#cd8464", "#e4d7b5", "#94b6bd", "#bc5736"][i],
      );
      mesh.castShadow = true;
      group.add(mesh);
    }
  });
  return {
    detail(x: number, z: number) {
      for (const c of group.children)
        if (c instanceof T.InstancedMesh) {
          if (!c.boundingSphere) c.computeBoundingSphere();
          const center = c.boundingSphere!.center;
          c.visible = Math.hypot(center.x - x, center.z - z) < 255;
        }
    },
    group,
    dispose() {
      group.removeFromParent();
      group.children.forEach((c) => {
        if (c instanceof T.Mesh) {
          if (c instanceof T.InstancedMesh) c.dispose();
          c.geometry.dispose();
          c.material.dispose();
        }
      });
      colliders.forEach((c) => physics.removeCollider(c, true));
    },
  };
}
