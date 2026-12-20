import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
export function car() {
  const g = new T.Group();
  function part(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: string,
    r = 0.05,
  ) {
    const mesh = new T.Mesh(
      new RoundedBoxGeometry(w, h, d, 3, r),
      new T.MeshStandardMaterial({ color, roughness: 0.38 }),
    );
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    g.add(mesh);
    return mesh;
  }
  const paint = "#f35520",
    black = "#171922";
  part(0, -0.08, 0, 1.94, 0.64, 4.35, paint, 0.18);
  part(0, 0.41, 0.19, 1.72, 0.72, 2.44, "#182c3a", 0.31);
  part(0, 0.754, 0.21, 1.55, 0.09, 1.88, paint);
  part(0, -0.3, 0, 1.96, 0.14, 4.39, black);
  part(0, 0.04, 2.15, 1.83, 0.24, 0.1, black);
  part(0, -0.16, 2.21, 0.53, 0.14, 0.02, "white");
  part(0, 0.34, 1.97, 2, 0.07, 0.29, black);
  for (const side of [-1, 1]) {
    part(side * 0.62, 0.05, 2.215, 0.51, 0.105, 0.04, "#ff1925");
    part(side * 0.64, 0.075, -2.16, 0.5, 0.13, 0.04, "#fffada");
    part(side * 0.87, 0.4, 0.4, 0.04, 0.65, 0.1, paint);
    part(side * 1, 0.29, -0.77, 0.25, 0.13, 0.22, paint);
    part(side * 0.62, 0.26, 1.97, 0.055, 0.17, 0.1, black);
    for (const z of [-1.33, 1.38]) {
      for (const radius of [0.37, 0.23, 0.13]) {
        const wheel = new T.Mesh(
          new T.CylinderGeometry(radius, radius, 0.27 - radius * 0.1, 24),
          new T.MeshStandardMaterial({
            color: radius === 0.23 ? "#b8b2a1" : black,
          }),
        );
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(side * 0.91, -0.22, z);
        g.add(wheel);
      }
    }
  }
  return g;
}
export function vehicle(world: R.World) {
  return world.createRigidBody(
    R.RigidBodyDesc.dynamic().lockRotations().setCcdEnabled(true),
  );
}
export function drive(
  body: R.RigidBody,
  yaw: number,
  gas: number,
  turn: number,
  brake: boolean,
) {
  const v = body.linvel();
  let speed = -v.x * Math.sin(yaw) - v.z * Math.cos(yaw);
  speed = T.MathUtils.clamp(
    speed * (brake ? 0.91 : gas ? 0.997 : 0.981) +
      gas * (gas * speed < 0 ? 0.29 : 0.145),
    -10,
    32,
  );
  yaw += turn * Math.sign(speed) * Math.min(0.032, Math.abs(speed) * 0.005);
  body.setRotation(
    { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) },
    true,
  );
  body.setLinvel(
    { x: -speed * Math.sin(yaw), y: v.y, z: -speed * Math.cos(yaw) },
    true,
  );
  return yaw;
}
