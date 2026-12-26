import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export function createPlayer(
  world: R.World,
  height: (x: number, z: number) => number,
) {
  const body = world.createRigidBody(
    R.RigidBodyDesc.dynamic().lockRotations().setCcdEnabled(true),
  );
  world.createCollider(
    R.ColliderDesc.capsule(0.57, 0.33)
      .setCollisionGroups(0x0004ffff)
      .setFriction(0),
    body,
  );
  const root = new T.Group(),
    torso = new T.Group();
  root.add(torso);
  const navy = "#18263c",
    skin = "#c17c55",
    coat = "#078c90",
    cream = "#fff0ce";
  function box(
    parent: T.Group,
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    const mesh = new T.Mesh(
      new RoundedBoxGeometry(w, h, d, 2, 0.055),
      new T.MeshStandardMaterial({ color }),
    );
    mesh.position.set(x, y, z);
    if (color === navy && parent !== torso) mesh.name = "trousers";
    if (color === "#ff632d") mesh.name = "cap";
    if (color === coat) mesh.name = "coat";
    mesh.castShadow = true;
    parent.add(mesh);
  }
  box(torso, coat, 0, 1.19, 0, 0.49, 0.63, 0.3);
  box(torso, skin, 0, 1.62, 0, 0.29, 0.34, 0.29);
  box(torso, "#382329", 0, 1.71, 0.045, 0.315, 0.23, 0.26);
  box(torso, "#ff632d", 0, 1.81, 0, 0.34, 0.14, 0.34);
  box(torso, "#ff632d", 0, 1.77, -0.17, 0.31, 0.05, 0.22);
  box(torso, navy, 0, 1.19, 0.18, 0.36, 0.45, 0.18);
  box(torso, "#f59449", 0, 1.13, 0.28, 0.26, 0.14, 0.04);
  const hair = "#382329";
  for (const s of [-1, 1]) {
    box(torso, hair, s * 0.066, 1.66, -0.143, 0.072, 0.014, 0.017);
    box(torso, navy, s * 0.065, 1.625, -0.146, 0.035, 0.033, 0.014);
    box(torso, skin, s * 0.148, 1.598, 0, 0.039, 0.08, 0.063);
    box(torso, hair, s * 0.124, 1.55, -0.075, 0.035, 0.095, 0.075);
    box(torso, navy, s * 0.166, 1.145, -0.15, 0.095, 0.025, 0.014);
  }
  box(torso, skin, 0, 1.584, -0.153, 0.047, 0.06, 0.045);
  box(torso, hair, 0, 1.505, -0.098, 0.246, 0.086, 0.096);
  box(torso, "#c37959", 0, 1.536, -0.15, 0.084, 0.013, 0.012);
  box(torso, navy, 0, 1.19, -0.154, 0.017, 0.57, 0.012);
  box(torso, navy, 0, 1.454, 0, 0.39, 0.092, 0.326);
  const limbs = [-1, 1].map((side) => {
    const arm = new T.Group(),
      leg = new T.Group(),
      shin = new T.Group();
    arm.name = "arm" + side;
    leg.name = "leg" + side;
    arm.position.set(0.31 * side, 1.41, 0);
    leg.position.set(0.135 * side, 0.91, 0);
    shin.position.y = -0.41;
    torso.add(arm);
    root.add(leg);
    leg.add(shin);
    box(arm, coat, 0, -0.2, 0, 0.16, 0.53, 0.2);
    box(arm, skin, 0, -0.54, -0.035, 0.13, 0.2, 0.14);
    box(leg, navy, 0, -0.19, 0, 0.215, 0.47, 0.25);
    box(shin, navy, 0, -0.18, 0, 0.18, 0.41, 0.2);
    box(shin, cream, 0, -0.4, -0.055, 0.205, 0.15, 0.34);
    return { arm, leg, shin, side };
  });
  const shadow = new T.Mesh(
    new T.CircleGeometry(0.42, 20),
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.38,
      color: 0x111421,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  root.add(shadow);
  let phase = 0,
    clock = 0;
  function grounded() {
    const p = body.translation();
    return p.y - height(p.x, p.z) < 0.97 && body.linvel().y < 3;
  }
  function step(
    forward: number,
    left: number,
    angle: number,
    run: boolean,
    jump: boolean,
  ) {
    const speed = (run ? 6.6 : 2.6) / Math.max(1, Math.hypot(forward, left));
    const x = (-Math.sin(angle) * forward - Math.cos(angle) * left) * speed,
      z = (-Math.cos(angle) * forward + Math.sin(angle) * left) * speed;
    body.setLinvel(
      { x, y: jump && grounded() ? 5.3 : body.linvel().y, z },
      true,
    );
    if (forward || left) root.rotation.y = Math.atan2(-x, -z);
  }
  function animate(dt: number) {
    const p = body.translation(),
      v = body.linvel(),
      speed = Math.hypot(v.x, v.z),
      air = !grounded();
    root.position.set(p.x, p.y - 0.85, p.z);
    shadow.position.y = height(p.x, p.z) + 0.065 - root.position.y;
    clock += dt;
    phase += dt * (speed > 4 ? 13 : 9);
    const strength = Math.min(0.87, speed * 0.2);
    torso.position.y =
      0.012 * Math.sin(clock * 3) + strength * 0.06 * Math.abs(Math.sin(phase));
    for (const { arm, leg, shin, side } of limbs) {
      const swing = side * Math.sin(phase) * strength;
      arm.rotation.x = air ? -1 : -swing;
      leg.rotation.x = air ? 0.36 + side * 0.35 : swing;
      shin.rotation.x = air
        ? -0.8
        : -Math.max(0, side * Math.cos(phase)) * strength;
    }
    return air
      ? "No ar"
      : speed > 4
        ? "A correr"
        : speed > 0.1
          ? "A caminhar"
          : "A pé";
  }
  function sit(pos: T.Vector3, yaw: number) {
    root.position.copy(pos);
    root.position.y -= 0.33;
    root.rotation.y = yaw;
    torso.position.y = 0;
    shadow.position.y = 0.39;
    for (const { arm, leg, shin } of limbs) {
      leg.rotation.x = Math.PI / 2;
      shin.rotation.x = -Math.PI / 2;
      arm.rotation.x = 0.65;
    }
    return "Sentado";
  }
  return { body, root, step, animate, grounded, sit };
}
