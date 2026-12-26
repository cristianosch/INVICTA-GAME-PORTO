import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
export function car(paint = "#f35520") {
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
  const black = "#171922";
  part(0, -0.08, 0, 1.94, 0.64, 4.35, paint, 0.18);
  part(0, 0.41, 0.19, 1.72, 0.72, 2.44, "#182c3a", 0.31);
  part(0, 0.754, 0.21, 1.55, 0.09, 1.88, paint);
  part(0, -0.3, 0, 1.96, 0.14, 4.39, black);
  part(0, 0.04, 2.15, 1.83, 0.24, 0.1, black);
  part(0, -0.16, 2.21, 0.53, 0.14, 0.02, "white");
  part(0, 0.145, 2.17, 1.62, 0.038, 0.06, "#e33229");
  part(0, -0.165, 2.24, 0.055, 0.135, 0.01, "#225bbb");
  for (const s of [-1, 1]) {
    part(0.66 * s, -0.34, 2.2, 0.23, 0.09, 0.1, "#a4abb2");
    part(0.66 * s, -0.34, 2.26, 0.18, 0.065, 0.03, black);
    part(s * 0.966, -0.28, 0, 0.085, 0.11, 2.29, black);
    for (let i = 0; i < 4; i++)
      part(
        0.77 * s,
        0.515,
        1.19 + i * 0.045,
        0.06,
        0.34,
        0.018,
        black,
      ).rotation.x = 0.35;
  }
  part(0, 0.34, 1.97, 2, 0.07, 0.29, black);
  for (const side of [-1, 1]) {
    const door = new T.Group();
    door.name = "door" + side;
    door.position.set(side * 0.97, 0, -0.74);
    g.add(door);
    door.attach(part(side * 0.99, -0.015, 0, 0.07, 0.45, 1.48, paint));
    door.attach(part(side * 0.99, 0.395, 0, 0.055, 0.38, 1.46, "#182c3a"));
    door.attach(part(side * 1.04, 0.105, 0.51, 0.03, 0.045, 0.22, black));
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
  // Keep the door pivots independent and batch the rigid body by vertex colour.
  for (const group of [
    g,
    ...g.children.filter((child) => child instanceof T.Group),
  ]) {
    const pieces: T.BufferGeometry[] = [];
    for (const child of [...group.children]) {
      if (!(child instanceof T.Mesh)) continue;
      child.updateMatrix();
      const geo: T.BufferGeometry = child.geometry.index
        ? child.geometry.toNonIndexed()
        : child.geometry;
      geo.applyMatrix4(child.matrix);
      const rgb = new Float32Array(geo.getAttribute("position").count * 3);
      for (let i = 0; i < rgb.length; i += 3)
        child.material.color.toArray(rgb, i);
      geo.setAttribute("color", new T.BufferAttribute(rgb, 3));
      geo.setAttribute(
        "paint",
        new T.BufferAttribute(
          new Uint8Array(rgb.length / 3).fill(
            Number(
              child.material.color.getHex() === new T.Color(paint).getHex(),
            ),
          ),
          1,
        ),
      );
      pieces.push(geo);
      child.removeFromParent();
      child.material.dispose();
    }
    const shell = new T.Mesh(
      mergeGeometries(pieces),
      new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.38 }),
    );
    // Reflexo estilizado do horizonte nos vidros e na pintura.
    shell.material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
     vec3 reflected=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
     float fresnel=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
     float band=smoothstep(-.05,.08,reflected.y)*(1.-smoothstep(.08,.75,reflected.y));
     float lightLevel=clamp(length(outgoingLight)*1.6,.035,1.);
     outgoingLight+=vec3(.69,.82,1.)*lightLevel*(.045+.32*fresnel+.13*band)*smoothstep(-.3,.1,reflected.y);
     #include <opaque_fragment>`,
      );
    };
    shell.castShadow = true;
    group.add(shell);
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
  kind = 0,
  canTurn?: (angle: number) => boolean,
) {
  const v = body.linvel();
  let speed = -v.x * Math.sin(yaw) - v.z * Math.cos(yaw);
  speed = T.MathUtils.clamp(
    speed * (brake ? 0.91 : gas ? 0.997 : 0.981) +
      gas *
        (gas * speed < 0
          ? 0.29
          : kind === 2
            ? 0.18
            : kind === 3
              ? 0.102
              : 0.145),
    -10,
    kind === 3 ? 17 : kind === 2 ? 35 : 32,
  );
  const change =
    turn *
    Math.sign(speed) *
    Math.min(kind === 2 ? 0.044 : 0.032, Math.abs(speed) * 0.005);
  if (change && (!canTurn || canTurn(yaw + change))) yaw += change;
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
