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
    coat = "#23525b",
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
      new RoundedBoxGeometry(
        w,
        h,
        d,
        2,
        Math.min(0.07, w * 0.45, h * 0.45, d * 0.45),
      ),
      new T.MeshStandardMaterial({ color }),
    );
    mesh.position.set(x, y, z);
    if (color === navy && parent !== torso) mesh.name = "trousers";
    if (color === "#ff632d") mesh.name = "cap";
    if (color === coat) mesh.name = "coat";
    mesh.castShadow = true;
    parent.add(mesh);
  }
  // Horizontal sections from waist to shoulders, in metres.
  function profile(
    parent: T.Group,
    color: string,
    rings: number[][],
    depth: number,
    z = 0,
  ) {
    const geometry = new T.LatheGeometry(
      rings.map(([y, r]) => new T.Vector2(r, y)),
      24,
    ).scale(1, 1, depth);
    const mesh = new T.Mesh(
      geometry,
      new T.MeshStandardMaterial({ color, roughness: 0.82 }),
    );
    mesh.position.z = z;
    mesh.castShadow = mesh.receiveShadow = true;
    if (color === coat) mesh.name = "coat";
    if (color === navy) mesh.name = "trousers";
    parent.add(mesh);
    return mesh;
  }
  function oval(
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    const item = new T.Mesh(
      new T.SphereGeometry(1, 20, 14),
      new T.MeshStandardMaterial({ color }),
    );
    item.scale.set(w, h, d);
    item.position.set(x, y, z);
    item.castShadow = true;
    torso.add(item);
    return item;
  }
  profile(
    torso,
    coat,
    [
      [0.83, 0],
      [0.836, 0.202],
      [0.89, 0.209],
      [0.91, 0.222],
      [0.945, 0.212],
      [0.98, 0.217],
      [1.08, 0.195],
      [1.22, 0.228],
      [1.31, 0.244],
      [1.37, 0.234],
      [1.414, 0.185],
      [1.44, 0.095],
      [1.44, 0],
    ],
    0.64,
  );
  oval(skin, 0, 1.46, 0, 0.077, 0.124, 0.08);
  profile(
    torso,
    skin,
    [
      [1.478, 0],
      [1.49, 0.065],
      [1.536, 0.095],
      [1.616, 0.113],
      [1.69, 0.105],
      [1.726, 0.075],
      [1.737, 0],
    ],
    1.15,
    -0.025,
  );
  const hair = "#291f1d";
  oval(hair, 0, 1.664, 0.021, 0.12, 0.128, 0.121);
  oval(hair, 0, 1.701, -0.04, 0.123, 0.082, 0.122);
  oval("#b14c2b", 0, 1.75, 0.001, 0.137, 0.077, 0.148).name = "cap";
  oval("#b14c2b", 0, 1.73, -0.143, 0.117, 0.012, 0.097).name = "cap";
  oval(hair, 0, 1.514, -0.07, 0.091, 0.042, 0.063);
  oval(skin, 0, 1.582, -0.151, 0.019, 0.032, 0.018);
  for (const side of [-1, 1]) {
    oval(skin, side * 0.112, 1.592, -0.003, 0.018, 0.036, 0.024);
    oval(hair, side * 0.043, 1.61, -0.145, 0.013, 0.008, 0.006);
    oval(hair, side * 0.045, 1.63, -0.141, 0.03, 0.006, 0.007);
    oval(hair, side * 0.097, 1.652, -0.059, 0.018, 0.054, 0.04);
    box(torso, "#232833", side * 0.125, 1.214, 0.093, 0.055, 0.41, 0.062);
  }
  profile(
    torso,
    coat,
    [
      [1.355, 0.075],
      [1.37, 0.168],
      [1.43, 0.148],
      [1.47, 0.112],
      [1.46, 0.092],
    ],
    0.93,
    0.038,
  );
  box(torso, "#1d2931", 0, 1.18, 0.167, 0.32, 0.412, 0.162);
  box(torso, "#35414a", 0, 1.12, 0.243, 0.277, 0.19, 0.04);
  box(torso, "#bc7546", 0, 1.162, 0.265, 0.079, 0.04, 0.008);
  box(torso, navy, 0, 1.149, -0.139, 0.014, 0.528, 0.018);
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
    const elbow = new T.Group();
    arm.add(elbow);
    elbow.position.y = -0.3;
    profile(
      elbow,
      coat,
      [
        [-0.27, 0],
        [-0.26, 0.06],
        [-0.17, 0.074],
        [-0.04, 0.08],
        [0.02, 0.067],
        [0.04, 0],
      ],
      1.08,
    );
    profile(
      arm,
      coat,
      [
        [-0.36, 0],
        [-0.345, 0.062],
        [-0.32, 0.081],
        [-0.27, 0.075],
        [-0.17, 0.085],
        [-0.09, 0.088],
        [-0.05, 0.076],
        [-0.025, 0.046],
        [-0.02, 0],
      ],
      1.12,
    );
    box(elbow, skin, 0, -0.32, -0.018, 0.112, 0.15, 0.124);
    profile(
      leg,
      navy,
      [
        [-0.47, 0],
        [-0.45, 0.077],
        [-0.39, 0.082],
        [-0.195, 0.089],
        [-0.077, 0.104],
        [0.008, 0.097],
        [0.02, 0],
      ],
      1.17,
    );
    profile(
      shin,
      navy,
      [
        [-0.37, 0],
        [-0.365, 0.074],
        [-0.31, 0.069],
        [-0.285, 0.076],
        [-0.25, 0.071],
        [-0.15, 0.084],
        [-0.06, 0.08],
        [0.02, 0.079],
        [0.055, 0],
      ],
      1.14,
    );
    box(shin, "#382e2b", 0, -0.411, -0.045, 0.157, 0.14, 0.299);
    box(shin, cream, 0, -0.466, -0.045, 0.162, 0.04, 0.306);
    return { arm, elbow, leg, shin, side };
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
  function combat(time: number, hand: number, down: number) {
    const t = 0.5 - time;
    const extend =
      T.MathUtils.smoothstep(t, 0.055, 0.17) *
      (1 - T.MathUtils.smoothstep(t, 0.19, 0.41));
    const guard =
      T.MathUtils.smoothstep(t, 0, 0.08) *
      (1 - T.MathUtils.smoothstep(t, 0.28, 0.5));
    torso.rotation.y = hand * (0.57 * extend - 0.16 * guard);
    torso.rotation.x = -0.14 * extend;
    root.rotation.x =
      -1.43 *
      T.MathUtils.smoothstep(down, 0, 0.65) *
      (1 - T.MathUtils.smoothstep(down, 1.3, 1.75));
    root.position.y += 0.23 * Math.abs(Math.sin(root.rotation.x));
    for (const { arm, elbow, side } of limbs) {
      const reach = side === hand ? extend : 0;
      elbow.rotation.x = 1.86 * guard - 1.74 * reach;
      arm.rotation.z = side * 0.19 * (guard - reach);
      arm.rotation.x =
        T.MathUtils.lerp(arm.rotation.x, 0.58, guard) + 0.95 * reach;
    }
  }
  return { body, root, step, animate, grounded, sit, combat };
}
