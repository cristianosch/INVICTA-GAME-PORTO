import { riverTraffic } from "./RiverTraffic";
import * as T from "three";
import R from "@dimforge/rapier3d-compat";

export function onPier(x: number, z: number) {
  return (
    (Math.abs(x - 48) <= 2 && z >= 544 && z <= 580) ||
    (Math.abs(x - 48) <= 12 && Math.abs(z - 580) <= 2)
  );
}
export function deck(z: number) {
  return 3.11 - 3.1 * T.MathUtils.clamp((z - 550) / 28, 0, 1);
}

export function pier(
  scene: T.Scene,
  physics: R.World,
  boats: T.Group[],
  span: T.Group,
) {
  const timber = new T.MeshStandardMaterial({ color: 0x98603b }),
    iron = new T.MeshStandardMaterial({ color: 0x344351 });
  function block(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    l: number,
    angle = 0,
    material = timber,
  ) {
    const mesh = new T.Mesh(new T.BoxGeometry(w, h, l), material);
    mesh.position.set(x, y, z);
    mesh.rotation.x = angle;
    mesh.receiveShadow = true;
    scene.add(mesh);
    physics.createCollider(
      R.ColliderDesc.cuboid(w / 2, h / 2, l / 2)
        .setTranslation(x, y, z)
        .setRotation(mesh.quaternion),
    );
  }
  block(48, 2.96, 547, 4, 0.3, 6);
  const tilt = Math.atan2(3.1, 28);
  block(48, deck(564) - 0.15, 564, 4, 0.3, Math.hypot(28, 3.1), tilt);
  block(48, -0.19, 580, 24, 0.4, 4);
  for (const side of [-1, 1]) {
    const x = 48 + side * 1.94;
    block(x, 4, 547, 0.1, 0.12, 6, 0, iron);
    block(x, deck(564) + 0.89, 564, 0.1, 0.12, Math.hypot(28, 3.1), tilt, iron);
    for (let z = 544; z <= 578; z += 2)
      block(x, deck(z) + 0.42, z, 0.09, 1, 0.09, 0, iron);
    for (const offset of [4, 11])
      block(48 + side * offset, -0.55, 578.3, 0.28, 2.2, 0.28, 0, iron);
  }
  // A separate planar world keeps the road collider above the shipping channel.
  const sea = new R.World({ x: 0, y: 0, z: 0 });
  const traffic = riverTraffic(scene, sea);
  const zero = { x: 0, y: 0, z: 0 };
  const hull: number[] = [];
  for (let z = -10; z <= 10; z += 2)
    for (const side of [-1, 1])
      for (const y of [-0.4, 0.4])
        hull.push(side * 2 * (1 - (z / 11) ** 2), y, z);
  const fleet = boats.map((model, i) => {
    scene.attach(model);
    const origin =
      i === 1
        ? new T.Vector3(48, -0.94, 590)
        : i
          ? model.position.clone()
          : new T.Vector3(48, -0.94, 584.5);
    const angle =
      i > 1
        ? new T.Euler().setFromQuaternion(model.quaternion, "YXZ").y
        : Math.PI / 2;
    const body = sea.createRigidBody(
      R.RigidBodyDesc.dynamic()
        .enabledTranslations(true, false, true)
        .enabledRotations(false, true, false)
        .setLinearDamping(0.42)
        .setAngularDamping(1.3),
    );
    const collider = sea.createCollider(
      R.ColliderDesc.convexHull(new Float32Array(hull))!
        .setRestitution(0.26)
        .setFriction(0.35),
      body,
    );
    return { body, collider, model, origin, angle, roll: 0 };
  });
  type Vessel = (typeof fleet)[number];
  let current = fleet[0],
    aboard = false,
    motor = false,
    time = 0,
    impact = 0;
  let jump:
    | {
        from: T.Vector3;
        to: T.Vector3;
        target: Vessel;
        offset: number;
        t: number;
      }
    | undefined;
  const yaw = (v: Vessel) => {
    const q = v.body.rotation();
    return 2 * Math.atan2(q.y, q.w);
  };
  const speed = (v: Vessel) => {
    const u = v.body.linvel();
    return Math.hypot(u.x, u.z);
  };
  function place(v: Vessel, p: T.Vector3, angle: number) {
    v.body.setTranslation({ x: p.x, y: 0, z: p.z }, true);
    v.body.setRotation(
      new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), angle),
      true,
    );
    v.body.setLinvel(zero, true);
    v.body.setAngvel(zero, true);
    v.model.position.copy(p);
    v.model.rotation.set(0, angle, 0);
    v.roll = 0;
  }
  function reset() {
    aboard = motor = false;
    jump = undefined;
    impact = 0;
    current = fleet[0];
    for (const craft of traffic) craft.reset();
    for (const v of fleet) place(v, v.origin, v.angle);
  }
  reset();
  function near(p: { x: number; z: number }) {
    return (
      onPier(p.x, p.z) &&
      p.z > 578 &&
      Math.abs(p.x - current.model.position.x) < 9
    );
  }
  function transfer() {
    if (speed(current) > 3 || distance(current.model.position) < 19) return;
    let best = 6.6,
      result: typeof jump;
    for (const target of fleet) {
      if (
        target === current ||
        speed(target) > 3 ||
        current.model.position.distanceToSquared(target.model.position) > 441 ||
        distance(target.model.position) < 19
      )
        continue;
      for (const a of [-7, -5, 5, 7])
        for (const b of [-7, -5, 5, 7]) {
          const from = current.model.localToWorld(new T.Vector3(0, 0.82, a)),
            to = target.model.localToWorld(new T.Vector3(0, 0.82, b));
          const d = from.distanceTo(to);
          if (d < best) {
            best = d;
            result = { from, to, target, offset: b, t: 0 };
          }
        }
    }
    return result;
  }
  const distance = (p: T.Vector3) => Math.abs(span.worldToLocal(p.clone()).z);
  function animate() {
    fleet.forEach((v, i) => {
      const p = v.body.translation();
      v.roll *= 0.96;
      v.model.position.set(p.x, -0.94 + 0.06 * Math.sin(time * 1.6 + i), p.z);
      v.model.rotation.set(
        0,
        yaw(v),
        v.roll + 0.016 * Math.sin(time + i),
        "YXZ",
      );
      const mast = v.model.children.at(-1)!;
      mast.scale.y =
        0.25 +
        0.75 * T.MathUtils.smoothstep(distance(v.model.position), 12, 27);
    });
  }
  return {
    reset,
    near,
    get aboard() {
      return aboard;
    },
    get speed() {
      return speed(current);
    },
    get heading() {
      return yaw(current);
    },
    get running() {
      return motor;
    },
    get number() {
      return fleet.indexOf(current) + 1;
    },
    get clearance() {
      return T.MathUtils.smoothstep(distance(current.model.position), 25, 42);
    },
    get jumpAngle() {
      return jump
        ? Math.atan2(jump.from.x - jump.to.x, jump.from.z - jump.to.z)
        : yaw(current);
    },
    get wakeAngle() {
      const v = current.body.linvel();
      return Math.atan2(-v.x, -v.z);
    },
    get flight() {
      if (!jump) return;
      const p = jump.from.clone().lerp(jump.to, jump.t);
      p.y += 1.55 * 4 * jump.t * (1 - jump.t);
      return p;
    },
    get hint() {
      if (jump) return "A saltar…";
      if (typeof window !== "undefined" && window.innerWidth <= 800)
        return !motor
          ? "G · Ligar motor"
          : transfer()
            ? "Espaço · Saltar"
            : "G · Desligar";
      const extra = transfer()
        ? "Espaço · Saltar para outro barco"
        : "Q · Rádio";
      return motor
        ? "G · Desligar   W/S · Acelerar/recuar   A/D · Virar   " + extra
        : "G · Ligar motor   F · Desembarcar no pontão   U · Regressar   " +
            extra;
    },
    interact(body: R.RigidBody) {
      if (!aboard) {
        if (!near(body.translation())) return false;
        aboard = true;
        body.setLinvel(zero, true);
        body.setEnabled(false);
      } else if (
        !jump &&
        speed(current) < 0.6 &&
        Math.abs(current.model.position.x - 48) < 10 &&
        Math.abs(current.model.position.z - 584.5) < 3
      ) {
        reset();
        body.setEnabled(true);
        body.setTranslation({ x: 48, y: 0.94, z: 580 }, true);
      }
      return true;
    },
    toggle() {
      if (!jump) motor = !motor;
    },
    leap() {
      if (!jump) jump = transfer();
      if (jump) motor = false;
      return !!jump;
    },
    returnHome() {
      reset();
      aboard = true;
    },
    takeImpact() {
      const value = impact;
      impact = 0;
      return value;
    },
    step(
      player: R.RigidBody,
      throttle: number,
      turn: number,
      water: (x: number, z: number) => boolean,
    ) {
      time += 1 / 60;
      const before = fleet.map((v) => ({
        p: v.body.translation(),
        q: v.body.rotation(),
        u: v.body.linvel(),
      }));
      const ship = current.body,
        angle = yaw(current),
        u = ship.linvel();
      if (motor) {
        const x = -Math.sin(angle),
          z = -Math.cos(angle),
          forward = u.x * x + u.z * z;
        const thrust =
          (throttle * (throttle < 0 ? 4 : 10) - forward) * 1.4 + forward * 0.42;
        ship.setLinvel(
          {
            x: u.x + (thrust * x - 2 * (u.x - forward * x)) / 60,
            y: 0,
            z: u.z + (thrust * z - 2 * (u.z - forward * z)) / 60,
          },
          true,
        );
        ship.setAngvel(
          {
            x: 0,
            y: T.MathUtils.damp(ship.angvel().y, turn * 0.78, 4, 1 / 60),
            z: 0,
          },
          true,
        );
      }
      const trafficBefore = traffic.map((c) => c.body.translation());
      traffic.forEach((c) => c.step(time));
      sea.step();
      traffic.forEach((c, i) => {
        const p = c.body.translation();
        if (!water(p.x, p.z) || onPier(p.x, p.z)) {
          c.body.setTranslation(trafficBefore[i], true);
          c.body.setLinvel(zero, true);
        }
        if (aboard)
          sea.contactPair(current.collider, c.collider, (m) => {
            for (let j = 0; j < m.numContacts(); j++) {
              const force =
                m.contactImpulse(j) /
                Math.min(current.body.mass(), c.body.mass());
              if (force > 0.14) {
                impact = Math.max(impact, force);
                current.roll = Math.min(0.16, force * 0.035);
              }
            }
          });
      });
      fleet.forEach((v, i) => {
        const p = v.body.translation(),
          a = yaw(v),
          prev = before[i];
        for (const d of [-10, -5, 0, 5, 10])
          for (const side of [-1, 1]) {
            const w = side * 2 * (1 - (d / 11) ** 2),
              x = p.x + d * Math.sin(a) + w * Math.cos(a),
              z = p.z + d * Math.cos(a) - w * Math.sin(a);
            if (
              !water(x, z) ||
              onPier(x, z) ||
              x < -1140 ||
              x > 890 ||
              z > 1250
            ) {
              v.body.setTranslation(prev.p, true);
              v.body.setRotation(prev.q, true);
              v.body.setLinvel(
                { x: -prev.u.x * 0.22, y: 0, z: -prev.u.z * 0.22 },
                true,
              );
              v.body.setAngvel(zero, true);
              return;
            }
          }
        if (v === current) return;
        sea.contactPair(current.collider, v.collider, (manifold) => {
          for (let k = 0; k < manifold.numContacts(); k++) {
            const force = manifold.contactImpulse(k) / v.body.mass();
            if (force > 0.14) {
              impact = Math.max(impact, force);
              current.roll = Math.min(0.18, force * 0.04);
              v.roll = -current.roll;
            }
          }
        });
      });
      animate();
      if (jump) {
        jump.t = Math.min(1, jump.t + 1 / 42);
        jump.target.model.localToWorld(jump.to.set(0, 0.82, jump.offset));
        if (jump.t >= 1) {
          current = jump.target;
          jump = undefined;
        }
      }
      if (!aboard) return;
      const p = current.model.position;
      player.setTranslation({ x: p.x, y: 1, z: p.z }, true);
    },
  };
}
