import { wallUV, finish } from "./Facade";
import { nearbyInstances } from "./Visibility";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import R from "@dimforge/rapier3d-compat";
export type Point = [number, number];
export type Building = { r: Point[][]; h: number; id: number };
export type MapData = {
  water: Point[][][];
  roads: { p: Point[]; w: number; name?: string }[];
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
  const water = batch(
    m.water.map((r) =>
      new T.ShapeGeometry(shape(r)).rotateX(-Math.PI / 2).translate(0, 3.04, 0),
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
  beam(0, -4.47, L, -4.47, 0, 9);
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
  arch.position.set(x, 3.06, z);
  scene.add(arch);
  return water;
}
function pitchedRoof(r: Point[], y: number) {
  const corners = r.slice(0, -1).map(([x, z]) => new T.Vector3(x, y, z));
  const center = corners
    .reduce((sum, p) => sum.add(p), new T.Vector3())
    .multiplyScalar(0.25);
  center.y += Math.min(
    3,
    corners[0].distanceTo(corners[1]) * 0.28,
    corners[1].distanceTo(corners[2]) * 0.28,
  );
  const points: T.Vector3[] = [];
  for (let i = 0; i < 4; i++)
    points.push(corners[i], corners[(i + 1) % 4], center);
  const roof = new T.BufferGeometry().setFromPoints(points);
  roof.computeVertexNormals();
  roof.setAttribute("uv", new T.BufferAttribute(new Float32Array(24), 2));
  return roof;
}
function glazing() {
  const pixels = new Uint8Array(32 * 48 * 4);
  for (let y = 0; y < 48; y++)
    for (let x = 0; x < 32; x++) {
      const edge = x < 3 || x > 28 || y < 3 || y > 44;
      const frame = x === 15 || x === 16 || y === 22 || y === 23;
      pixels.set(
        edge
          ? [231, 218, 191, 255]
          : frame
            ? [173, 167, 151, 255]
            : [31 + y / 2, 50 + y, 60 + y, 255],
        (y * 32 + x) * 4,
      );
    }
  const texture = new T.DataTexture(pixels, 32, 48);
  texture.colorSpace = T.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}
export function sector(
  data: Building[],
  physics: R.World,
  height: (x: number, z: number) => number = () => 0,
) {
  const group = new T.Group(),
    parts: T.BufferGeometry[][] = Array.from({ length: 6 }, () => []);
  const balconies: T.Matrix4[] = [];
  const openings: T.Matrix4[][] = [[], []];
  const colliders: R.Collider[] = [];
  for (const { r, h, id } of data) {
    const elevations = r[0].map(([x, z]) => height(x, z));
    const low = Math.min(...elevations) - 0.3,
      base =
        id === 1159533444
          ? height(32.71, 3.59) + 5
          : (low + Math.max(...elevations)) / 2;
    const s = shape(r);
    const g = new T.ExtrudeGeometry(s, {
      depth: h + base - low,
      bevelEnabled: false,
    })
      .rotateX(-Math.PI / 2)
      .translate(0, low, 0);
    wallUV(g, base);
    parts[id % 5].push(g);
    parts[5].push(
      new T.ExtrudeGeometry(s, { depth: 0.38, bevelEnabled: false })
        .rotateX(-Math.PI / 2)
        .translate(0, base + h, 0),
    );
    if (r.length === 1 && r[0].length === 5 && id % 5 !== 0)
      parts[5].push(pitchedRoof(r[0], base + h + 0.37));
    for (const ring of r)
      ring.slice(1).forEach(([x, z], i) => {
        const [a, b] = ring[i],
          len = Math.hypot(x - a, z - b),
          yaw = Math.atan2(b - z, x - a);
        if (len < 0.1 || (id === 1159533444 && x < 43 && a < 43)) return;
        const n = Math.floor(len / 3);
        for (let j = 0; j < n; j++) {
          const t = (j + 0.5) / n;
          for (let y = 1.6; y < h - 1; y += 3.4) {
            const door = y === 1.6 && j === 0;
            const matrix = new T.Matrix4().makeRotationY(yaw);
            matrix.setPosition(a + t * (x - a), base + y, b + t * (z - b));
            openings[Number(door)].push(matrix);
            if (y > 3 && y < 10 && id % 3 !== 0 && len > 4)
              balconies.push(
                matrix
                  .clone()
                  .multiply(new T.Matrix4().makeTranslation(0, -0.93, 0)),
              );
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
  const updates: ReturnType<typeof nearbyInstances>[] = [];
  const night = { value: 0 };
  openings.forEach((list, i) => {
    if (!list.length) return;
    const mesh = new T.InstancedMesh(
      new T.BoxGeometry(1.05, i ? 3 : 1.75, 0.21),
      new T.MeshStandardMaterial({
        color: i ? "#624237" : "#ffffff",
        map: i ? null : glazing(),
      }),
      list.length,
    );
    if (!i)
      mesh.material.onBeforeCompile = (shader) => {
        shader.uniforms.night = night;
        shader.vertexShader =
          "varying float lit;\n" +
          shader.vertexShader.replace(
            "#include <begin_vertex>",
            `#include <begin_vertex>
     lit=step(.55,fract(dot(instanceMatrix[3].xyz,vec3(.381,.758,.527))));`,
          );
        shader.fragmentShader =
          "varying float lit;uniform float night;\n" +
          shader.fragmentShader.replace(
            "#include <emissivemap_fragment>",
            `#include <emissivemap_fragment>
     totalEmissiveRadiance+=night*lit*vec3(1.,.51,.15)*(1.-smoothstep(.085,.28,diffuseColor.r));`,
          );
      };
    list.forEach((m, j) => mesh.setMatrixAt(j, m));
    updates.push(nearbyInstances(mesh));
    group.add(mesh);
  });
  if (balconies.length) {
    const sections = [new T.BoxGeometry(1.65, 0.12, 1.3)];
    for (const side of [-0.61, 0.61]) {
      sections.push(
        new T.BoxGeometry(1.65, 0.05, 0.05).translate(0, 0.68, side),
      );
      for (let j = -3; j <= 3; j++)
        sections.push(
          new T.BoxGeometry(0.035, 0.68, 0.035).translate(j * 0.25, 0.34, side),
        );
    }
    const rails = new T.InstancedMesh(
      mergeGeometries(sections),
      new T.MeshStandardMaterial({ color: "#344043" }),
      balconies.length,
    );
    balconies.forEach((mat, i) => rails.setMatrixAt(i, mat));
    const select = nearbyInstances(rails);
    updates.push((x, z, r) => select(x, z, Math.min(58, r * 0.55)));
    group.add(rails);
  }
  parts.forEach((p, i) => {
    if (p.length) {
      const mesh = batch(
        p,
        ["#e7b369", "#f8dec0", "#cd8464", "#e4d7b5", "#94b6bd", "#bc5736"][i],
      );
      if (i < 5) finish(mesh.material, i === 4);
      mesh.castShadow = true;
      group.add(mesh);
    }
  });
  return {
    illuminate(value: number) {
      night.value = value;
    },
    detail(x: number, z: number, radius = 115) {
      updates.forEach((update) => update(x, z, radius));
    },
    group,
    dispose() {
      group.removeFromParent();
      group.children.forEach((c) => {
        if (c instanceof T.Mesh) {
          if (c instanceof T.InstancedMesh) c.dispose();
          c.geometry.dispose();
          c.material.map?.dispose();
          c.material.dispose();
        }
      });
      colliders.forEach((c) => physics.removeCollider(c, true));
    },
  };
}
