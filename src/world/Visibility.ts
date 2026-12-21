import * as T from "three";

// Keep the full set in CPU memory. Only upload nearby instances when the
// viewer moves far enough to change the selection appreciably.
export function nearbyInstances(mesh: T.InstancedMesh) {
  const all = mesh.instanceMatrix.array.slice(),
    colors = mesh.instanceColor?.array.slice();
  let lastX = Infinity,
    lastZ = Infinity,
    lastRadius = 0;
  return (x: number, z: number, radius: number) => {
    if (lastRadius === radius && Math.hypot(lastX - x, lastZ - z) < 12) return;
    lastX = x;
    lastZ = z;
    lastRadius = radius;
    let count = 0;
    for (let i = 0; i < all.length; i += 16) {
      if ((all[i + 12] - x) ** 2 + (all[i + 14] - z) ** 2 > radius * radius)
        continue;
      mesh.instanceMatrix.array.set(all.subarray(i, i + 16), count * 16);
      if (colors && mesh.instanceColor) {
        const j = (i / 16) * 3;
        mesh.instanceColor.array.set(colors.subarray(j, j + 3), count * 3);
      }
      count++;
    }
    mesh.count = count;
    mesh.visible = count > 0;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.boundingSphere = null;
  };
}
