import * as T from "three";

// A closed core keeps distant canopies opaque. Leaf pairs break up the silhouette.
export function foliage(dense = false) {
  const pos: number[] = [],
    colors: number[] = [],
    normals: number[] = [];
  let seed = 153;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  function vertex(p: T.Vector3, n: T.Vector3, light: number) {
    pos.push(p.x, p.y, p.z);
    normals.push(n.x, n.y, n.z);
    colors.push(light * (1.04 + 0.22 * p.y), light, 0.74 * light);
  }
  const radius = (p: T.Vector3) =>
    0.85 +
    0.067 * Math.sin(9 * p.x + 7 * p.y) +
    0.043 * Math.cos(11 * p.z + 8 * p.y) +
    0.046 * Math.sin(6 * p.z - 5 * p.x);
  const core = new T.IcosahedronGeometry(1, 3);
  const v = core.getAttribute("position");
  for (let j = 0; j < v.count; j++) {
    const n = new T.Vector3().fromBufferAttribute(v, j).normalize();
    vertex(n.clone().multiplyScalar(radius(n) - 0.065), n, 0.43 + 0.21 * n.y);
  }
  core.dispose();
  const count = dense ? 1350 : 485;
  for (let i = 0; i < count; i++) {
    const a = i * 2.39996,
      h = ((i + 0.5) * 2) / count - 1,
      r = Math.sqrt(1 - h * h);
    const axis = new T.Vector3(Math.cos(a) * r, h, Math.sin(a) * r);
    const center = axis.clone().multiplyScalar(radius(axis) + random() * 0.105);
    const u = new T.Vector3(-Math.sin(a), 0, Math.cos(a)).applyAxisAngle(
      axis,
      random() * 6.28,
    );
    const side = new T.Vector3().crossVectors(axis, u);
    const size = (dense ? 0.065 : 0.125) * (1 + random());
    const tone = (0.65 + random() * 0.85) * (1 + 0.42 * h);
    const start = center
      .clone()
      .addScaledVector(u, -size)
      .addScaledVector(axis, -0.085);
    const end = center.clone().addScaledVector(u, size);
    const left = center.clone().addScaledVector(side, size * 0.53),
      right = center.clone().addScaledVector(side, -size * 0.53);
    const normal = axis
      .clone()
      .addScaledVector(u, -0.28)
      .addScaledVector(side, random() - 0.5)
      .normalize();
    for (const p of [start, right, end, start, end, left])
      vertex(p, normal, p === start ? tone * 0.48 : tone);
  }
  const g = new T.BufferGeometry();
  for (const [name, values] of [
    ["position", pos],
    ["color", colors],
    ["normal", normals],
  ] as const)
    g.setAttribute(name, new T.Float32BufferAttribute(values, 3));
  return g;
}
