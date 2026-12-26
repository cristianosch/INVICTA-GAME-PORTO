import * as T from "three";
import R from "@dimforge/rapier3d-compat";

// Local -Z points towards the bow. Keep the canopy below the lower deck.
function excursion(jet: boolean, paint: number) {
  const group = new T.Group();
  group.name = jet ? "Mota de água" : "Cruzeiro do Douro";
  const parts: { matrix: T.Matrix4; color: number }[] = [];
  const white = 0xfff9e6,
    navy = 0x172b42,
    glass = 0x396177;
  function part(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    l: number,
    color: number,
    tilt = 0,
  ) {
    const obj = new T.Object3D();
    obj.position.set(x, y, z);
    obj.scale.set(w, h, l);
    obj.rotation.x = tilt;
    obj.updateMatrix();
    parts.push({ matrix: obj.matrix, color });
  }
  function person(x: number, z: number, index: number) {
    const y = jet ? 0.5 : 0.84,
      skin = [0xbd7954, 0xedbd91, 0x905637][index % 3];
    const shirt = jet
      ? 0xff6819
      : [0x214677, 0xe85243, 0xffc745, 0x358070, white][index % 5];
    part(x, y + 0.69, z, 0.39, 0.61, 0.27, shirt, jet ? -0.27 : 0);
    part(x, y + 1.12, z - (jet ? 0.16 : 0), 0.24, 0.27, 0.25, skin);
    part(
      x,
      y + 1.24,
      z - (jet ? 0.16 : 0),
      0.27,
      0.1,
      0.27,
      jet ? navy : index % 2 ? 0x543225 : 0x221b1d,
    );
    if (jet) part(x, y + 0.67, z, 0.41, 0.09, 0.31, navy);
    for (const side of [-1, 1]) {
      part(x + side * 0.12, y + 0.43, z - 0.15, 0.17, 0.17, 0.46, navy);
      part(x + side * 0.12, y + 0.23, z - 0.34, 0.15, 0.41, 0.16, navy);
      part(x + side * 0.23, y + 0.8, z - 0.11, 0.11, 0.14, 0.35, shirt);
      part(
        x + side * 0.23,
        y + 0.76,
        z - 0.4,
        0.1,
        0.11,
        0.31,
        skin,
        jet ? 0 : -0.4,
      );
    }
  }
  if (jet) {
    part(0, 0.1, 0, 1.14, 0.36, 2.95, navy);
    part(0, 0.34, -0.16, 1.08, 0.34, 2.73, paint, -0.08);
    part(0, 0.62, 0.47, 0.54, 0.52, 1.67, navy);
    part(0, 0.66, -1.07, 0.75, 0.39, 0.99, white, -0.25);
    part(0, 0.99, -0.75, 0.15, 0.53, 0.17, navy, 0.32);
    part(0, 1.22, -0.65, 0.83, 0.09, 0.09, navy);
    person(0, -0.12, 0);
  } else {
    for (let k = -9; k <= 9; k++) {
      const width = 4.4 * (1 - 0.82 * Math.pow(Math.max(0, -k) / 10, 3));
      part(0, 0.23, k, width, 0.94, 1.01, paint);
      part(0, 0.74, k, width + 0.07, 0.2, 1.01, white);
    }
    part(0, 1.55, -5.7, 3.55, 1.5, 2.7, white);
    part(0, 1.86, -5.7, 3.61, 0.71, 2.78, glass);
    part(0, 2.42, -5.7, 3.93, 0.19, 3.13, white);
    part(0, 2.52, 1.9, 4.23, 0.16, 11.8, white);
    part(0, 2.62, 1.9, 4.26, 0.08, 11.83, paint);
    for (const s of [-1, 1]) {
      for (let i = -6; i <= 9; i++)
        part(s * 2, 1.17, i, 0.054, 0.78, 0.054, navy);
      part(s * 2, 1.56, 1.5, 0.07, 0.07, 15.2, white);
      for (let i = -4; i <= 8; i += 3)
        part(s * 1.94, 1.68, i, 0.08, 1.68, 0.08, white);
      for (let i = 0; i < 8; i++) {
        const z = -2.9 + i * 1.43;
        part(s * 1.25, 1.04, z, 1.27, 0.4, 0.51, navy);
        part(s * 1.25, 1.48, z + 0.26, 1.27, 0.54, 0.08, navy);
        person(s * 1.51, z, i + (s + 1) * 3);
        if (i % 3 === 0) person(s * 0.92, z, i + 2);
      }
    }
  }
  const mesh = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshStandardMaterial(),
    parts.length,
  );
  parts.forEach(({ matrix, color }, i) => {
    mesh.setMatrixAt(i, matrix);
    mesh.setColorAt(i, new T.Color(color));
  });
  group.add(mesh);
  const foam = new T.Points(
    new T.BufferGeometry(),
    new T.PointsMaterial({
      color: 0xe1ffff,
      size: jet ? 0.21 : 0.35,
      transparent: true,
      opacity: 0.63,
      depthWrite: false,
    }),
  );
  const spray = new T.BufferAttribute(new Float32Array(96 * 3), 3);
  foam.geometry.setAttribute("position", spray);
  foam.frustumCulled = false;
  group.add(foam);
  return { group, spray };
}

export function riverTraffic(scene: T.Scene, sea: R.World) {
  const vessels = [0xb32e36, 0x156185, 0xf5c025, 0x00b8c2, 0xe4362b].map(
    (paint, i) => {
      const jet = i >= 2,
        inset = jet ? 14 : 0;
      const path = new T.CatmullRomCurve3(
        [
          [-65, 642],
          [0, 616 + inset],
          [90, 616 + inset],
          [181, 620 + inset],
          [211 - inset, 638],
          [176, 663 - inset],
          [90, 675 - inset],
          [0, 681 - inset],
          [-64, 675 - inset],
        ].map(([x, z]) => new T.Vector3(x, 0, z)),
        true,
      );
      const { group, spray } = excursion(jet, paint);
      scene.add(group);
      const body = sea.createRigidBody(
        R.RigidBodyDesc.dynamic()
          .enabledTranslations(true, false, true)
          .enabledRotations(false, true, false)
          .setAngularDamping(1),
      );
      const collider = sea.createCollider(
        R.ColliderDesc.cuboid(jet ? 0.56 : 2.2, 0.4, jet ? 1.5 : 9.5)
          .setRestitution(0.22)
          .setDensity(jet ? 0.6 : 1.2),
        body,
      );
      const start = [0.15, 0.65, 0.23, 0.56, 0.89][i],
        length = path.getLength(),
        cruise = jet ? 10 : 4;
      let phase = start;
      function reset() {
        phase = start;
        const p = path.getPointAt(phase),
          dir = path.getTangentAt(phase);
        body.setTranslation(p, true);
        body.setRotation(
          new T.Quaternion().setFromAxisAngle(
            new T.Vector3(0, 1, 0),
            Math.atan2(-dir.x, -dir.z),
          ),
          true,
        );
        body.setLinvel(dir.multiplyScalar(cruise), true);
        body.setAngvel({ x: 0, y: 0, z: 0 }, true);
        group.position.set(p.x, -0.94, p.z);
      }
      reset();
      return {
        reset,
        body,
        collider,
        group,
        step(t: number) {
          const p = body.translation(),
            u = body.linvel(),
            q = body.rotation();
          const heading = 2 * Math.atan2(q.y, q.w);
          const goal = path.getPointAt((phase + 6 / length) % 1);
          const dx = goal.x - p.x,
            dz = goal.z - p.z,
            dist = Math.hypot(dx, dz);
          if (dist < 10) phase = (phase + cruise / (60 * length)) % 1;
          const delta = Math.atan2(-dx, -dz) - heading;
          const turn = T.MathUtils.clamp(
            Math.atan2(Math.sin(delta), Math.cos(delta)) * 3,
            -1.65,
            1.65,
          );
          body.setAngvel(
            {
              x: 0,
              y: T.MathUtils.damp(body.angvel().y, turn, 5, 1 / 60),
              z: 0,
            },
            true,
          );
          const speed = cruise * Math.min(1.25, dist / 6);
          body.setLinvel(
            {
              x: T.MathUtils.damp(u.x, -Math.sin(heading) * speed, 2, 1 / 60),
              y: 0,
              z: T.MathUtils.damp(u.z, -Math.cos(heading) * speed, 2, 1 / 60),
            },
            true,
          );
          group.position.set(p.x, -0.94 + 0.045 * Math.sin(t * 3 + i), p.z);
          group.rotation.set(
            jet ? 0.045 + 0.025 * Math.cos(t * 7) : 0,
            heading,
            turn * (jet ? 0.23 : 0.03),
            "YXZ",
          );
          for (let j = 0; j < spray.count; j++) {
            const progress = (j / spray.count + t * (jet ? 1.1 : 0.51)) % 1;
            spray.setXYZ(
              j,
              (j % 2 ? 1 : -1) *
                ((jet ? 0.35 : 1.5) + progress * 2 + 0.34 * Math.sin(j * 17)),
              0.05 + Math.sin(progress * Math.PI) * (0.16 + 0.13 * Math.cos(j)),
              (jet ? 1 : 8) + progress * 8,
            );
          }
          spray.needsUpdate = true;
        },
      };
    },
  );
  return vessels;
}
