import { Impacts } from "../physics/Impact";
import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import type { Ground } from "../world/Terrain";
import type { MapData, Point } from "../world/World";

export const signal = (t: number) =>
  t % 20 < 10 ? "green" : t % 20 < 13 ? "amber" : "red";
export function nextSpeed(
  speed: number,
  gap: number,
  limit: number,
  dt: number,
) {
  const target = Math.min(limit, Math.sqrt(Math.max(0, 7 * gap)));
  return Math.max(speed - 5 * dt, Math.min(speed + 2 * dt, target));
}
function route(points: Point[]) {
  const curve = new T.CurvePath<T.Vector3>();
  points.slice(1).forEach(([x, z], i) => {
    const [a, b] = points[i];
    if (x !== a || z !== b)
      curve.add(
        new T.LineCurve3(new T.Vector3(a, 0, b), new T.Vector3(x, 0, z)),
      );
  });
  const length = curve.getLength();
  function at(d: number, side = 0) {
    const t = T.MathUtils.clamp(d / length, 0, 1);
    if (!side) return curve.getPoint(t);
    const p = curve.getPoint(t),
      dir = curve.getTangent(t);
    p.x -= side * dir.z;
    p.z += side * dir.x;
    return p;
  }
  return { length, at };
}
export function traffic(
  scene: T.Scene,
  physics: R.World,
  m: MapData,
  loops: Point[][],
  height: Ground,
  walks: Point[][] = [],
  parking: [number, number, number][] = [],
) {
  const avenue = route(
    m.roads.find(({ p }) =>
      p.some(([x, z]) => x === m.spawn[1][0] && z === m.spawn[1][1]),
    )!.p,
  );
  const local: Point[] = [];
  for (const side of [1, -1]) {
    for (let i = 0; i <= 52; i++) {
      const d = side === 1 ? 32 + 2 * i : 136 - 2 * i;
      const p = avenue.at(d, side * 1.48);
      local.push([p.x, p.z]);
    }
    for (let i = 1; i <= 8; i++) {
      const a = (i * Math.PI) / 8,
        p = avenue.at(
          (side === 1 ? 136 : 32) + side * 1.48 * Math.sin(a),
          side * 1.48 * Math.cos(a),
        );
      local.push([p.x, p.z]);
    }
  }
  const paths = [route(local), ...loops.map(route)];
  const cars = paths.flatMap((path, index) =>
    Array.from(
      {
        length:
          index === 0
            ? 4
            : Math.max(1, Math.min(7, Math.floor(path.length / 100))),
      },
      (_, j) => {
        const body = physics.createRigidBody(
          R.RigidBodyDesc.kinematicPositionBased(),
        );
        const kind = (index + j * 3) % 7;
        physics.createCollider(
          R.ColliderDesc.cuboid(
            kind === 3 ? 0.39 : kind === 6 ? 0.71 : 0.86,
            0.64,
            kind === 3 ? 1.06 : kind === 6 ? 1.35 : 1.96,
          ),
          body,
        );
        const d = index === 0 ? (j * path.length) / 4 + 5 : j * 100;
        const pos = path.at(d);
        pos.y = height(pos.x, pos.z) + 0.65;
        body.setTranslation(pos, true);
        return {
          body,
          path,
          d,
          pos,
          speed: 0,
          yaw: 0,
          index,
          kind,
          color: ["#e8c148", "#387969", "#e4e6df", "#953f31", "#537b9f"][
            (index + j) % 5
          ],
        };
      },
    ),
  );
  const parked = parking.map(([x, z, yaw], i) => {
    const y = height(x, z) + 0.65;
    physics.createCollider(
      R.ColliderDesc.cuboid(0.87, 0.64, 2)
        .setTranslation(x, y, z)
        .setRotation({
          x: 0,
          y: Math.sin(yaw / 2),
          z: 0,
          w: Math.cos(yaw / 2),
        }),
    );
    return {
      pos: new T.Vector3(x, y, z),
      yaw,
      speed: -1,
      kind: i % 3,
      color: ["#dbe1db", "#326580", "#394552", "#9a3532"][i % 4],
    };
  });
  const vehicles = [...cars, ...parked];
  const byPath = paths.map((path) => cars.filter((c) => c.path === path));
  const pedestrians = walks.map((points, i) => ({
    points,
    id: i + 15,
    path: undefined as ReturnType<typeof route> | undefined,
  }));
  let activeCars = cars;
  let activeWalks = pedestrians;
  let lastX = Infinity,
    lastZ = Infinity;
  function select(observer: R.Vector) {
    if (Math.hypot(observer.x - lastX, observer.z - lastZ) < 20) return;
    lastX = observer.x;
    lastZ = observer.z;
    activeCars = byPath
      .filter((group) =>
        group.some((c) => Math.hypot(c.pos.x - lastX, c.pos.z - lastZ) < 275),
      )
      .flat();
    activeWalks = pedestrians.filter(
      ({ points }) =>
        Math.hypot(points[0][0] - lastX, points[0][1] - lastZ) < 155,
    );
  }
  let closest: { id: number; distance: number; p: T.Vector3 } | undefined;
  let listeners: number[] = [];
  const waves = new Map<number, number>();
  function wave(id: number) {
    waves.set(id, elapsed + 2.4);
  }
  const stop = [26, paths[0].length / 2 + 62];
  let elapsed = 0;
  const impacts = new Impacts();
  function step(dt: number, obstacles: R.Vector[]) {
    elapsed += dt;
    impacts.update(elapsed);
    for (const c of activeCars) {
      const { path, d } = c;
      const ahead = path
        .at((d + 2) % path.length)
        .sub(c.pos)
        .setY(0)
        .normalize();
      let gap = Infinity;
      for (const other of byPath[c.index])
        if (other !== c && other.path === path)
          gap = Math.min(gap, ((other.d - d + path.length) % path.length) - 6);
      if (!c.index && signal(elapsed) !== "green")
        for (const mark of stop) {
          const distance = mark - d;
          if (
            distance >= 0 &&
            (distance > (c.speed * c.speed) / 10 || signal(elapsed) === "red")
          )
            gap = Math.min(gap, distance);
        }
      for (const p of obstacles) {
        const x = p.x - c.pos.x,
          z = p.z - c.pos.z,
          forward = x * ahead.x + z * ahead.z;
        if (forward > 0 && Math.abs(z * ahead.x - x * ahead.z) < 2.1)
          gap = Math.min(gap, forward - 4.9);
      }
      const bend = !c.index && d % (path.length / 2) > 98;
      c.speed = nextSpeed(c.speed, gap, bend ? 2 : c.index ? 7 : 5, dt);
      c.d = (d + Math.max(0, Math.min(gap, c.speed * dt))) % path.length;
      c.pos = path.at(c.d);
      c.pos.y = height(c.pos.x, c.pos.z) + 0.65;
      c.yaw = Math.atan2(-ahead.x, -ahead.z);
      if (
        c.speed > 0.7 &&
        impacts.check(
          elapsed,
          c.pos,
          { x: c.speed * ahead.x, z: c.speed * ahead.z },
          c.yaw,
          c.kind === 3 ? 0.39 : c.kind === 6 ? 0.71 : 0.86,
          c.kind === 3 ? 1.06 : c.kind === 6 ? 1.35 : 1.96,
        )
      )
        c.speed = 0;
      c.body.setNextKinematicTranslation(c.pos);
      c.body.setNextKinematicRotation({
        x: 0,
        y: Math.sin(c.yaw / 2),
        z: 0,
        w: Math.cos(c.yaw / 2),
      });
    }
  }
  const blocks = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshStandardMaterial(),
    vehicles.length * 18 + 1600,
  );
  const bulbs = new T.InstancedMesh(
    new T.SphereGeometry(1, 8, 6),
    new T.MeshBasicMaterial(),
    vehicles.length * 4 + 10,
  );
  const heads = new T.InstancedMesh(
    new T.SphereGeometry(0.5, 10, 8),
    new T.MeshStandardMaterial(),
    520,
  );
  const wheels = new T.InstancedMesh(
    new T.CylinderGeometry(0.5, 0.5, 1, 12).rotateZ(Math.PI / 2),
    new T.MeshStandardMaterial(),
    vehicles.length * 4,
  );
  scene.add(blocks, bulbs, heads, wheels);
  const matrix = new T.Matrix4(),
    base = new T.Matrix4(),
    color = new T.Color();
  function place(p: T.Vector3, yaw: number) {
    base.makeRotationY(yaw).setPosition(p.x, height(p.x, p.z), p.z);
  }
  function part(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    l: number,
    paint: string,
    angle = 0,
    mesh: T.InstancedMesh = blocks,
  ) {
    matrix
      .makeRotationX(angle)
      .scale(new T.Vector3(w, h, l))
      .setPosition(x, y, z)
      .premultiply(base);
    mesh.setMatrixAt(mesh.count, matrix);
    mesh.setColorAt(mesh.count++, color.set(paint));
  }
  const dark = "#172330";
  function draw(observer: R.Vector, night: boolean) {
    select(observer);
    closest = undefined;
    const people: { id: number; p: T.Vector3; yaw: number; gait: number }[] =
      [];
    for (const person of activeWalks) {
      const [x, z] = person.points[0];
      if ((x - observer.x) ** 2 + (z - observer.z) ** 2 > 125 ** 2) continue;
      const path = (person.path ??= route(person.points));
      const t =
        (elapsed * (1 + (person.id % 5) * 0.11) + person.id * 7.31) %
        (2 * path.length);
      const d = Math.min(t, 2 * path.length - t);
      const p = path.at(d),
        dir = path.at(d + 0.15).sub(path.at(d - 0.15));
      if (
        p.distanceToSquared(new T.Vector3(observer.x, 0, observer.z)) <
        90 ** 2
      )
        people.push({
          id: person.id,
          p,
          yaw: Math.atan2(dir.x, dir.z) + (t < path.length ? Math.PI : 0),
          gait: Math.sin(elapsed * 6 + person.id) * 0.44,
        });
    }
    blocks.count = bulbs.count = heads.count = wheels.count = 0;
    let visible = 0;
    for (const c of vehicles) {
      if (Math.hypot(observer.x - c.pos.x, observer.z - c.pos.z) > 210)
        continue;
      if (c.speed >= 0) visible++;
      place(c.pos, c.yaw);
      const dx = Math.sin(c.yaw),
        dz = Math.cos(c.yaw);
      base.multiply(
        new T.Matrix4().makeRotationX(
          Math.atan(
            (height(c.pos.x - dx, c.pos.z - dz) -
              height(c.pos.x + dx, c.pos.z + dz)) /
              2,
          ),
        ),
      );
      if (c.kind === 3 || c.kind === 6) {
        const tuk = c.kind === 6,
          front = tuk ? -1.03 : -0.73;
        part(0, 0.32, front, 0.19, 0.64, 0.64, dark, 0, wheels);
        part(0, 0.53, 0, tuk ? 1.25 : 0.35, 0.25, tuk ? 2.16 : 1.38, dark);
        part(
          0,
          0.86,
          front + 0.12,
          tuk ? 1.1 : 0.42,
          tuk ? 0.62 : 0.35,
          0.36,
          c.color,
        );
        part(
          0,
          0.89,
          front - 0.09,
          0.25,
          0.25,
          0.13,
          night ? "#fff0ad" : "#d6d7ce",
          0,
          bulbs,
        );
        part(0, 1.08, -0.03, 0.47, 0.65, 0.34, "#326167", -0.16);
        part(0, 1.56, -0.1, 0.42, 0.45, 0.43, tuk ? "#a56b44" : dark, 0, heads);
        if (tuk) {
          part(0, 1.92, 0.17, 1.52, 0.17, 2.4, "#1d4d40");
          part(0, 0.88, 1.14, 1.36, 0.74, 0.15, c.color);
        } else part(0, 0.32, 0.73, 0.19, 0.64, 0.64, dark, 0, wheels);
        for (const s of [-1, 1]) {
          part(0.26 * s, 1.11, -0.29, 0.14, 0.15, 0.6, "#326167", -0.24);
          part(0.2 * s, 0.69, -0.02, 0.16, 0.51, 0.23, dark);
          if (tuk) {
            part(0.58 * s, 0.32, 0.81, 0.19, 0.64, 0.64, dark, 0, wheels);
            part(0.62 * s, 1.38, 1, 0.08, 1.1, 0.08, dark);
            part(0.52 * s, 1.42, -0.74, 0.07, 1, 0.07, dark, 0.24);
          }
        }
        continue;
      }
      const van = c.kind === 1,
        h = van ? 1.12 : 0.66,
        len = c.kind === 2 ? 2.2 : 3.1;
      part(0, 0.64, 0, 1.79, 0.72, 4, c.color);
      part(0, 1 + h / 2, 0.27, 1.62, h, len, dark);
      part(0, 1 + h, 0.27, 1.69, 0.09, len, c.color);
      if (van) part(0, 1.5, 1, 1.68, 1.1, 1.74, c.color);
      part(0, 0.35, 1.99, 1.74, 0.15, 0.09, dark);
      part(0, 0.62, 2.01, 0.5, 0.13, 0.025, "#ede3c8");
      for (const side of [-1, 1]) {
        part(side * 0.82, 1.29, 0.2, 0.04, 0.55, 0.09, c.color);
        part(side * 0.96, 1.11, -0.72, 0.23, 0.11, 0.15, c.color);
        for (const z of [-1.28, 1.28])
          part(side * 0.86, 0.31, z, 0.21, 0.6, 0.65, dark, 0, wheels);
        part(
          0.59 * side,
          0.75,
          -2,
          0.22,
          0.11,
          0.08,
          night && c.speed >= 0 ? "#fff5b0" : "#d6d8d0",
          0,
          bulbs,
        );
        part(
          0.59 * side,
          0.75,
          2,
          0.22,
          0.09,
          0.08,
          c.speed >= 0 && c.speed < 1 ? "#ff4024" : "#9d2818",
          0,
          bulbs,
        );
      }
    }
    const phase = signal(elapsed);
    if (
      Math.hypot(observer.x - m.spawn[1][0], observer.z - m.spawn[1][1]) < 240
    ) {
      for (let i = -4; i <= 4; i++) {
        const p = avenue.at(66, i * 0.62);
        const dir = avenue.at(67).sub(avenue.at(66));
        place(p, Math.atan2(dir.x, dir.z));
        part(0, 0.045, 0, 0.33, 0.045, 2.7, "#ffefd2");
      }
      for (const side of [-1, 1]) {
        place(avenue.at(66 - side * 3, side * 3.35), 0);
        part(0, 1.5, 0, 0.12, 3, 0.12, dark);
        part(0, 3, 0, 0.48, 1.37, 0.48, dark);
        for (const [j, key] of ["red", "amber", "green"].entries())
          part(
            0,
            3.43 - j * 0.43,
            0,
            0.29,
            0.17,
            0.29,
            key === phase ? ["#ff2812", "#ffbd22", "#00ff85"][j] : "#343739",
            0,
            bulbs,
          );
      }
      for (let i = 0; i < 15; i++) {
        const t =
          (elapsed * (1 + (i % 4) * 0.19) + (i === 2 ? 259 : i * 17)) % 260;
        const crossing = i === 0;
        const across = T.MathUtils.clamp(((elapsed % 20) - 13.4) / 6, 0, 1);
        const side = crossing
          ? (Math.floor(elapsed / 20) % 2 ? 1 : -1) * (3.85 - 7.7 * across)
          : i % 2
            ? 4
            : -5.2;
        const d = crossing ? 66 : 7 + Math.min(t, 260 - t);
        const p = avenue.at(d, side),
          dir = avenue.at(d + 1, side).sub(p);
        const yaw =
          Math.atan2(dir.x, dir.z) +
          (crossing ? Math.PI / 2 : t < 130 ? Math.PI : 0);
        const gait =
          crossing && (across === 0 || across === 1)
            ? 0
            : Math.sin(elapsed * 6 + i) * 0.44;
        people.push({ id: i, p, yaw, gait });
      }
    }
    // Two residents waiting beside the selectable starting streets.
    for (const [id, x, z] of [
      [-1, -117.4, 849.05],
      [-2, -349.5, -11.35],
    ]) {
      if (Math.hypot(observer.x - x, observer.z - z) < 90)
        people.push({
          id: id + 10000,
          p: new T.Vector3(x, 0, z),
          yaw: Math.PI,
          gait: 0,
        });
    }
    people.sort(
      (a, b) =>
        (a.p.x - observer.x) ** 2 +
        (a.p.z - observer.z) ** 2 -
        ((b.p.x - observer.x) ** 2 + (b.p.z - observer.z) ** 2),
    );
    impacts.observe(people.slice(0, 105));
    listeners = people
      .filter(({ p }) => Math.hypot(p.x - observer.x, p.z - observer.z) < 16)
      .map((p) => p.id);
    for (const { id: i, p, yaw, gait } of people.slice(0, 105)) {
      const distance = Math.hypot(observer.x - p.x, observer.z - p.z);
      const hit = impacts.pose(i, p, elapsed);
      if (!hit && !closest && distance < 8) {
        const origin = new T.Vector3(observer.x, observer.y + 1, observer.z);
        const ray = p
          .clone()
          .setY(height(p.x, p.z) + 1.55)
          .sub(origin);
        const len = ray.length();
        if (
          !physics.castRay(
            new R.Ray(origin, ray.normalize()),
            len,
            true,
            R.QueryFilterFlags.ONLY_FIXED,
          )
        )
          closest = { id: i, distance, p };
      }
      const waving = (waves.get(i) ?? 0) > elapsed;
      place(
        p,
        hit?.yaw ??
          (waving ? Math.atan2(p.x - observer.x, p.z - observer.z) : yaw),
      );
      if (hit) {
        base.multiply(
          new T.Matrix4().makeTranslation(0, 0.23 * Math.sin(hit.angle), 0),
        );
        base.multiply(new T.Matrix4().makeRotationX(-hit.angle));
      }
      const skin = i % 3 ? "#bd805b" : "#78472f";
      part(
        0,
        1.12,
        0,
        0.45,
        0.65,
        0.29,
        ["#bd5145", "#e7ae3a", "#276477", "#f5e4ce", "#585387"][i % 5],
      );
      part(0, 1.58, 0, 0.33, 0.41, 0.335, skin, 0, heads);
      part(0, 1.43, 0, 0.17, 0.19, 0.16, skin);
      for (const sign of [-1, 1]) {
        part(sign * 0.061, 1.61, -0.156, 0.027, 0.023, 0.02, dark);
        part(
          sign * 0.28,
          1.26,
          0,
          0.155,
          0.235,
          0.175,
          ["#bd5145", "#e7ae3a", "#276477", "#f5e4ce", "#585387"][i % 5],
        );
      }
      part(
        0,
        1.72,
        0.026,
        0.36,
        0.19,
        0.36,
        i % 3 === 1 ? "#663c29" : dark,
        0,
        heads,
      );
      if (i % 3 === 0) part(0, 1.18, 0.19, 0.34, 0.4, 0.19, "#733d24");
      if (i % 4 === 0) part(0, 1.8, -0.04, 0.36, 0.1, 0.45, "#e49736");
      for (const foot of [-1, 1])
        part(
          foot * 0.12,
          0.09,
          -foot * Math.sin(gait) * 0.79 - 0.05,
          0.2,
          0.13,
          0.31,
          "#ece3cd",
        );
      for (const sign of [-1, 1]) {
        part(
          sign * 0.12,
          0.43,
          -sign * Math.sin(gait) * 0.4,
          0.19,
          0.84,
          0.21,
          dark,
          gait * sign,
        );
        part(
          sign * 0.29,
          waving && sign === 1 ? 1.56 : 1.08,
          sign * Math.sin(gait) * 0.3,
          0.13,
          0.61,
          0.16,
          skin,
          waving && sign === 1 ? Math.sin(elapsed * 10) * 0.6 : -gait * sign,
        );
      }
    }
    for (const mesh of [blocks, bulbs, heads, wheels]) {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.boundingSphere = null;
    }
    return { visible, phase, closest, people: Math.min(105, people.length) };
  }
  return {
    draw,
    step,
    wave,
    contact(car: {
      body: R.RigidBody;
      yaw: number;
      width: number;
      length: number;
    }) {
      const v = car.body.linvel();
      const hit = impacts.check(
        elapsed,
        car.body.translation(),
        v,
        car.yaw,
        car.width,
        car.length,
      );
      if (hit)
        car.body.setLinvel({ x: v.x * 0.66, y: v.y, z: v.z * 0.66 }, true);
      return hit;
    },
    honk() {
      listeners.forEach(wave);
      return listeners.length;
    },
  };
}
