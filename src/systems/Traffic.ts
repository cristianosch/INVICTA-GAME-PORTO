import { streetDetails, serviceFor, responding } from "./StreetLife";
import { roadImpact } from "../physics/RoadImpact";
import { foliage } from "../world/Foliage";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { post, furniture } from "../physics/Scenery";
import { vehicle } from "../physics/Vehicle";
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
  const promenade = m.roads
    .filter(
      (road) => road.name === "Avenida de Diogo Leite" && road.p[0][0] <= -120,
    )
    .map((road) => route(road.p));
  type Item = {
    collider: R.Collider;
    start: number;
    broken: boolean;
    direction: number;
    angle: number;
  };
  const items = new Map<number, Item>();
  const chairs: { item: Item; table: Item; yaw: number; pos: T.Vector3 }[] = [];
  const terraces: {
    props: Map<number, Item>;
    quay: T.Vector3;
    angle: number;
    planters: T.Vector3;
    cafe: T.Vector3;
    d: number;
  }[] = [];
  for (const line of promenade) {
    for (let d = 9; d < line.length - 6; d += 14) {
      const dir = line.at(d + 1).sub(line.at(d)),
        angle = Math.atan2(dir.x, dir.z);
      const quay = line.at(d, -16.8);

      const planters = line.at(d, -4.95),
        cafe = line.at(d, 5.8);
      const props = new Map<number, Item>();
      function register(key: number, collider: R.Collider) {
        const item = {
          collider,
          start: -1,
          broken: false,
          direction: 1,
          angle,
        };
        items.set(collider.handle, item);
        props.set(key, item);
      }
      terraces.push({ quay, angle, planters, cafe, d, props });
      const base = height(quay.x, quay.z);
      furniture(physics, quay, base, angle, 1, 0, 0.8, 1.1, 3);
      for (const side of [-1, 1]) {
        register(
          side * 4,
          furniture(
            physics,
            planters,
            height(planters.x, planters.z),
            angle,
            0,
            4 * side,
            0.61,
            1.5,
            0.61,
          ),
        );
        const table = side * 1.65;
        const y = height(cafe.x, cafe.z);
        register(
          table,
          furniture(physics, cafe, y, angle, 0, table, 1.25, 0.84, 1.1),
        );

        for (const sign of [-1, 1]) {
          register(
            table + sign * 0.8,
            furniture(
              physics,
              cafe,
              y,
              angle,
              0,
              table + sign * 0.8,
              0.5,
              0.98,
              0.55,
            ),
          );
          const item = props.get(table + sign * 0.8)!;
          const p = item.collider.translation();
          chairs.push({
            item,
            table: props.get(table)!,
            yaw: angle + (sign < 0 ? Math.PI : 0),
            pos: new T.Vector3(p.x, y, p.z),
          });
          furniture(
            physics,
            quay,
            base,
            angle,
            side * 1.7,
            sign * 1.8,
            0.07,
            2.5,
            0.07,
          );
        }
      }
    }
  }
  for (const side of [-1, 1]) {
    const p = avenue.at(66 - side * 3, side * 3.35);
    post(physics, p.x, height(p.x, p.z), p.z, 0.09, 3);
  }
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
        const original = (index + j * 3) % 7,
          service = serviceFor(index, j, original);
        const kind =
          service === "ambulance" ? 1 : service === "gnr" ? 0 : original;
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
          service,
          fallenUntil: 0,
          stoppedUntil: 0,
          blocked: 0,
          speed: 0,
          yaw: 0,
          index,
          kind,
          color:
            service === "gnr"
              ? "#eceff2"
              : service === "ambulance"
                ? "#ffed76"
                : ["#e8c148", "#387969", "#e4e6df", "#953f31", "#537b9f"][
                    (index + j) % 5
                  ],
        };
      },
    ),
  );
  const parked = parking.map(([x, z, yaw], i) => {
    const y = height(x, z) + 0.65;
    const collider = physics.createCollider(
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
      collider,
      speed: -1,
      kind: i % 3,
      color: ["#dbe1db", "#326580", "#394552", "#9a3532"][i % 4],
    };
  });
  const byHandle = new Map(cars.map((c) => [c.body.handle, c]));
  const vehicles = [...cars, ...parked];
  type StreetCar = (typeof vehicles)[number];
  const claimed = new Map<
    StreetCar,
    { body: R.RigidBody; yaw: number; occupied: boolean; siren: boolean }
  >();
  const drivers: { id: number; p: T.Vector3; yaw: number; start: number }[] =
    [];
  function nearest(p: R.Vector, limit: number) {
    let best: StreetCar | undefined;
    for (const c of vehicles) {
      if (
        claimed.has(c) ||
        ("fallenUntil" in c && c.fallenUntil > elapsed) ||
        Math.abs(c.pos.y - p.y) > 1.6
      )
        continue;
      const dx = p.x - c.pos.x,
        dz = p.z - c.pos.z,
        d = Math.hypot(dx, dz);
      if (
        d < limit &&
        Math.abs(dx * Math.cos(c.yaw) - dz * Math.sin(c.yaw)) < 2.35
      ) {
        best = c;
        limit = d;
      }
    }
    if (!best) return;
    const c = best,
      index = c.kind === 3 ? 2 : c.kind === 6 ? 3 : 0;
    const service = "service" in c ? c.service : undefined;
    const name =
      service === "gnr"
        ? "GNR"
        : service === "ambulance"
          ? "Ambulância"
          : index === 2
            ? "Mota"
            : index === 3
              ? "Tuk-tuk"
              : c.kind === 1
                ? "Carrinha"
                : "Automóvel";
    return {
      name,
      occupied: c.speed >= 0,
      take() {
        const width = index === 2 ? 0.39 : index === 3 ? 0.71 : 0.87,
          length = index === 2 ? 1.06 : index === 3 ? 1.35 : 2;
        if ("body" in c) {
          c.body.setEnabled(false);
          const yaw = Math.atan2(c.pos.x - p.x, c.pos.z - p.z);
          const edge = Math.min(
            Math.hypot(c.pos.x - p.x, c.pos.z - p.z),
            width + 0.23,
          );
          drivers.push({
            id: 20000 + vehicles.indexOf(c),
            p: new T.Vector3(
              c.pos.x - edge * Math.sin(yaw),
              0,
              c.pos.z - edge * Math.cos(yaw),
            ),
            yaw,
            start: elapsed,
          });
        } else c.collider.setEnabled(false);
        const body = vehicle(physics),
          model = new T.Group();
        model.position.copy(c.pos);
        model.rotation.y = c.yaw;
        physics.createCollider(
          R.ColliderDesc.cuboid(width, 0.62, length).setFriction(0),
          body,
        );
        body.setTranslation(c.pos, true);
        body.setRotation(model.quaternion, true);
        const car = {
          body,
          model,
          name,
          width,
          length,
          index,
          yaw: c.yaw,
          occupied: true,
          service,
          siren: false,
        };
        claimed.set(c, car);
        return car;
      },
    };
  }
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
  const targets: { id: number; p: T.Vector3 }[] = [];
  let listeners: number[] = [];
  const waves = new Map<number, number>();
  function wave(id: number) {
    waves.set(id, elapsed + 2.4);
  }
  const stop = [26, paths[0].length / 2 + 62];
  let elapsed = 0;
  const impacts = new Impacts();
  let complaint = false;
  function step(dt: number, obstacles: R.Vector[], player?: R.RigidBody) {
    const focus = player?.translation();
    complaint = false;
    elapsed += dt;
    impacts.update(elapsed);
    for (const c of activeCars) {
      if (claimed.has(c)) continue;
      if (c.stoppedUntil > elapsed) continue;
      const { path, d } = c;
      const ahead = path
        .at((d + 2) % path.length)
        .sub(c.pos)
        .setY(0)
        .normalize();
      let gap = Infinity;
      for (const other of byPath[c.index])
        if (!claimed.has(other) && other !== c && other.path === path)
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
      if (focus) {
        const x = focus.x - c.pos.x,
          z = focus.z - c.pos.z,
          f = x * ahead.x + z * ahead.z;
        c.blocked =
          f > 0 &&
          f < 6.2 &&
          Math.abs(z * ahead.x - x * ahead.z) < 1.9 &&
          Math.abs(focus.y - c.pos.y) < 1.6 &&
          c.speed < 0.6
            ? c.blocked + dt
            : 0;
        if (c.blocked > 2.2) {
          complaint = true;
          c.blocked = -6;
        }
      } else c.blocked = 0;
      const bend = !c.index && d % (path.length / 2) > 98;
      c.speed = nextSpeed(
        c.speed,
        gap,
        bend
          ? 2
          : c.service === "ambulance" && responding(elapsed, c.index)
            ? 10
            : c.index
              ? 7
              : 5,
        dt,
      );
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
    vehicles.length * 34 + 7500,
  );
  const bulbs = new T.InstancedMesh(
    new T.SphereGeometry(1, 8, 6),
    new T.MeshBasicMaterial(),
    vehicles.length * 6 + 10,
  );
  const heads = new T.InstancedMesh(
    new T.SphereGeometry(0.5, 10, 8),
    new T.MeshStandardMaterial(),
    520,
  );
  const wheels = new T.InstancedMesh(
    new T.CylinderGeometry(0.5, 0.5, 1, 12).rotateZ(Math.PI / 2),
    new T.MeshStandardMaterial(),
    vehicles.length * 12,
  );
  const shrubs = new T.InstancedMesh(
    foliage(true),
    new T.MeshStandardMaterial({ vertexColors: true }),
    terraces.length * 2,
  );
  const forms = new T.InstancedMesh(
    new RoundedBoxGeometry(1, 1, 1, 1, 0.28),
    new T.MeshStandardMaterial({ roughness: 0.72 }),
    2500,
  );
  const shells = new T.InstancedMesh(
    new RoundedBoxGeometry(1, 1, 1, 1, 0.16),
    new T.MeshStandardMaterial({ metalness: 0.32, roughness: 0.29 }),
    vehicles.length * 12,
  );
  const awnings = new T.InstancedMesh(
    new T.CylinderGeometry(0.075, 0.71, 1, 4).rotateY(Math.PI / 4),
    new T.MeshStandardMaterial(),
    terraces.length * 3,
  );
  const batches = [
    blocks,
    bulbs,
    heads,
    wheels,
    shrubs,
    forms,
    shells,
    awnings,
  ];
  for (const item of batches) {
    if (item !== bulbs) item.castShadow = item.receiveShadow = true;
    scene.add(item);
  }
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
  const details = streetDetails(part, forms, bulbs);
  const dark = "#172330";
  const detours = new Map<number, number>();
  const blockers = new Map<number, R.Collider>();
  function draw(observer: R.Vector, night: boolean, onFoot: boolean) {
    select(observer);
    closest = undefined;
    targets.length = 0;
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
    for (const mesh of batches) mesh.count = 0;
    let countered = false;
    let siren = 0,
      patrols = 0,
      ambulances = 0,
      officers = 0,
      dogs = 0;
    let visible = 0;
    for (const c of vehicles) {
      const owned = claimed.get(c);
      if (owned) {
        const p = owned.body.translation();
        c.pos.set(p.x, p.y, p.z);
        c.yaw = owned.yaw;
        c.speed = owned.occupied
          ? Math.hypot(owned.body.linvel().x, owned.body.linvel().z)
          : -1;
      }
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
        const remaining =
          "fallenUntil" in c && !owned ? c.fallenUntil - elapsed : 0;
        const riding = c.speed >= 0 && remaining <= 0;
        if (remaining > 0) {
          const tilt =
            1.42 * Math.min(1, (5 - remaining) / 0.38, remaining / 0.75);
          base
            .multiply(
              new T.Matrix4().makeTranslation(0, 0.17 * Math.sin(tilt), 0),
            )
            .multiply(new T.Matrix4().makeRotationZ(tilt));
        }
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
        if (!tuk) {
          part(0, 0.78, 0.26, 0.45, 0.16, 0.86, dark, 0, shells);
          part(0, 0.98, -0.33, 0.68, 0.055, 0.06, "#a5adb0");
          part(0, 0.78, 0.77, 0.24, 0.1, 0.07, "#e33329", 0, bulbs);
          for (const s of [-1, 1]) {
            part(0.155 * s, 0.54, -0.66, 0.047, 0.59, 0.056, "#b5bdc0", -0.23);
            part(0.185 * s, 0.47, 0.03, 0.095, 0.34, 0.45, "#73767a");
            part(0.22 * s, 0.36, 0.53, 0.105, 0.12, 0.65, "#bec2c4");
          }
        }
        if (riding) {
          if (!tuk)
            part(0, 1.58, -0.274, 0.36, 0.155, 0.1, "#485e69", 0, shells);
          part(0, 1.08, -0.03, 0.47, 0.65, 0.34, "#326167", -0.16);
          part(
            0,
            1.56,
            -0.1,
            0.42,
            0.45,
            0.43,
            tuk ? "#a56b44" : dark,
            0,
            heads,
          );
        }
        if (tuk) {
          part(0, 1.92, 0.17, 1.52, 0.17, 2.4, "#1d4d40");
          part(0, 0.88, 1.14, 1.36, 0.74, 0.15, c.color);
        } else part(0, 0.32, 0.73, 0.19, 0.64, 0.64, dark, 0, wheels);
        for (const s of [-1, 1]) {
          if (riding)
            part(0.26 * s, 1.11, -0.29, 0.14, 0.15, 0.6, "#326167", -0.24);
          if (riding) part(0.2 * s, 0.69, -0.02, 0.16, 0.51, 0.23, dark);
          if (tuk) {
            part(0.58 * s, 0.32, 0.81, 0.19, 0.64, 0.64, dark, 0, wheels);
            part(0.62 * s, 1.38, 1, 0.08, 1.1, 0.08, dark);
            part(0.52 * s, 1.42, -0.74, 0.07, 1, 0.07, dark, 0.24);
          }
        }
        continue;
      }
      if ("service" in c && c.service) {
        const medic = c.service === "ambulance",
          active = owned
            ? owned.occupied && owned.siren
            : responding(elapsed, c.index);
        if (owned && active) siren = 1;
        if (medic) {
          ambulances++;
          if (active)
            siren = Math.max(
              siren,
              1 - Math.hypot(c.pos.x - observer.x, c.pos.z - observer.z) / 95,
            );
        } else patrols++;
        details.emergency(medic, active, elapsed);
      }
      const van = c.kind === 1,
        h = van ? 1.12 : 0.66,
        len = c.kind === 2 ? 2.2 : 3.1;
      part(0, 0.64, 0, 1.79, 0.72, 4, c.color, 0, shells);
      part(0, 1 + h / 2 - 0.045, 0.27, 1.62, h + 0.11, len, dark, 0, shells);
      part(0, 1 + h, 0.27, 1.49, 0.082, len - 0.5, c.color, 0, shells);
      if (van) part(0, 1.5, 1, 1.68, 1.1, 1.74, c.color, 0, shells);
      part(0, 0.35, 1.99, 1.74, 0.15, 0.09, dark);
      part(0, 0.62, 2.01, 0.5, 0.13, 0.025, "#ede3c8");
      for (const side of [-1, 1]) {
        part(side * 0.82, 1.29, 0.2, 0.04, 0.55, 0.09, c.color);
        part(side * 0.96, 1.11, -0.72, 0.23, 0.11, 0.15, c.color);
        for (const z of [-1.28, 1.28]) {
          part(side * 0.86, 0.31, z, 0.21, 0.6, 0.65, dark, 0, wheels);
          part(side * 0.97, 0.31, z, 0.025, 0.395, 0.395, "#9ca4a7", 0, wheels);
          part(side * 0.989, 0.31, z, 0.025, 0.18, 0.18, "#33393c", 0, wheels);
        }
        part(side * 0.89, 0.48, 0, 0.032, 0.069, 1.92, dark);
        for (const z of [-0.35, 0.8])
          part(side * 0.9, 0.9, z, 0.04, 0.05, 0.22, "#cacacc");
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
    // Diogo Leite: river stalls to the north, café terraces to the south.
    if (Math.hypot(observer.x + 175, observer.z - 870) < 300) {
      for (const { quay, angle, planters, cafe, d, props } of terraces) {
        function fallen(z: number, paint: string, radius: number) {
          const item = props.get(z)!;
          if (item.start < 0) return false;
          const t = Math.min(1, (elapsed - item.start) * 2.8);
          if (item.broken) {
            for (let i = 0; i < 5; i++) {
              part(
                item.direction * t * (0.24 + i * 0.21),
                0.09 + 0.45 * Math.sin(t * Math.PI),
                z + Math.cos(i * 4) * t * 0.55,
                0.39,
                0.12,
                0.17,
                paint,
                i * t,
              );
            }
            return true;
          }
          const tilt = (item.direction * t * t * Math.PI) / 2;
          base.multiply(
            new T.Matrix4().makeTranslation(
              item.direction * radius * t,
              Math.abs(Math.sin(tilt)) * radius,
              0,
            ),
          );
          base.multiply(new T.Matrix4().makeRotationZ(-tilt));
          return false;
        }
        place(quay, angle);
        const cream = "#fff3d7",
          wood = "#805133";
        part(0, 2.52, 0, 3.8, 0.15, 4, cream);
        part(0, 2.88, 0, 3.8, 0.66, 4, cream, 0, awnings);
        for (const x of [-1.7, 1.7])
          for (const z of [-1.8, 1.8])
            part(x, 1.25, z, 0.065, 2.5, 0.065, cream);
        part(1, 0.49, 0, 0.8, 0.98, 3, wood);
        for (const z of [-1, 0, 1])
          part(1, 1.05, z, 0.5, 0.18, 0.84, z ? "#da9135" : "#a82f25");
        place(planters, angle);
        part(0, 0.07, 0, 1.05, 0.11, 12, "#586133");
        for (const z of [-4, 4]) {
          place(planters, angle);
          if (fallen(z, "#625852", 0.31)) continue;
          part(0, 0.37, z, 0.61, 0.64, 0.61, "#554a41", 0, forms);
          part(0, 1.02, z, 0.1, 1, 0.1, wood);
          part(0, 1.55, z, 0.61, 0.74, 0.61, "#506728", 0, shrubs);
        }
        place(cafe, angle);
        if ([-1.65, 1.65].some((key) => props.get(key)!.start < 0))
          for (const side of [-1, 1]) {
            const canvas = d % 3 ? "#efe4cd" : "#163e36";
            part(0, 2.88, 1.52 * side, 2.98, 0.54, 3, canvas, 0, awnings);
            part(0, 2.57, 1.52 * side, 3, 0.13, 3, canvas);
          }
        for (const z of [-1.65, 1.65]) {
          place(cafe, angle);
          if (props.get(z)!.start < 0) part(0, 1.31, z, 0.07, 2.65, 0.07, dark);
          if (!fallen(z, wood, 0.62)) {
            part(0, 0.39, z, 0.14, 0.78, 0.14, wood);
            part(0, 0.78, z, 1.25, 0.1, 1.1, wood);
          }
          for (const sign of [-1, 1]) {
            place(cafe, angle);
            if (fallen(z + sign * 0.8, wood, 0.25)) continue;
            part(0, 0.44, z + sign * 0.8, 0.5, 0.08, 0.51, wood);
            for (const y of [0.68, 0.79, 0.9])
              part(0, y, z + sign * 1.04, 0.5, 0.083, 0.045, wood);
            for (const x of [-0.19, 0.19])
              part(x, 0.69, z + sign * 1.04, 0.033, 0.51, 0.035, dark);
            for (const x of [-0.19, 0.19])
              for (const a of [-1, 1])
                part(
                  x,
                  0.22,
                  z + sign * 0.8,
                  0.041,
                  0.53,
                  0.041,
                  dark,
                  a * 0.61,
                );
          }
        }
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
    for (let i = drivers.length - 1; i >= 0; i--)
      if (drivers[i].id >= 40000 && elapsed - drivers[i].start >= 5)
        drivers.splice(i, 1);
    for (const driver of drivers) {
      const t = elapsed - driver.start;
      const p = driver.p
        .clone()
        .addScaledVector(
          new T.Vector3(-Math.sin(driver.yaw), 0, -Math.cos(driver.yaw)),
          Math.min(1.2, t * 1.6),
        );
      if (Math.hypot(p.x - observer.x, p.z - observer.z) < 85)
        people.push({
          id: driver.id,
          p,
          yaw: driver.yaw + (t > 1 ? Math.PI : 0),
          gait: t < 1 ? 0.45 * Math.sin(t * 9) : 0,
        });
    }
    people.sort(
      (a, b) =>
        (a.p.x - observer.x) ** 2 +
        (a.p.z - observer.z) ** 2 -
        ((b.p.x - observer.x) ** 2 + (b.p.z - observer.z) ** 2),
    );
    const nearby = new Set<number>();
    impacts.observe(people.slice(0, 105));
    listeners = people
      .filter(({ p }) => Math.hypot(p.x - observer.x, p.z - observer.z) < 16)
      .map((p) => p.id);
    for (const { id: i, p, yaw, gait } of people.slice(0, 105)) {
      const distance = Math.hypot(observer.x - p.x, observer.z - p.z);
      const hit = impacts.pose(i, p, elapsed);
      if (onFoot && hit?.contact) {
        const x = observer.x - p.x,
          z = observer.z - p.z;
        if (
          Math.hypot(x, z) < 1.17 &&
          -x * Math.sin(hit.yaw) - z * Math.cos(hit.yaw) > 0.25 &&
          Math.abs(observer.y - height(p.x, p.z)) < 1.6
        )
          countered = true;
      }
      if (onFoot && !hit && distance < 5) {
        nearby.add(i);
        // Follow a continuous semicircle around a stationary player.
        if (gait !== 0 && distance < 1.12) {
          const dx = Math.cos(yaw),
            dz = -Math.sin(yaw);
          const lateral = (p.x - observer.x) * dx + (p.z - observer.z) * dz;
          const sign = detours.get(i) ?? (Math.sign(lateral) || 1);
          detours.set(i, sign);
          const offset = (1.12 - distance) * sign;
          p.x += dx * offset;
          p.z += dz * offset;
        } else detours.delete(i);
        const separation = Math.hypot(p.x - observer.x, p.z - observer.z);
        if (gait !== 0 && separation < 0.5) {
          const angle = Math.atan2(p.x - observer.x, p.z - observer.z);
          p.x = observer.x + 0.72 * Math.sin(angle);
          p.z = observer.z + 0.72 * Math.cos(angle);
        }
        let collider = blockers.get(i);
        if (!collider) {
          collider = physics.createCollider(
            R.ColliderDesc.capsule(0.54, 0.34)
              .setFriction(0)
              .setCollisionGroups(0x00020004),
          );
          blockers.set(i, collider);
        }
        collider.setTranslation({ x: p.x, y: height(p.x, p.z) + 0.87, z: p.z });
      }
      if (!hit && ((!closest && distance < 8) || distance < 2.1)) {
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
            0x00010001,
          )
        ) {
          closest ??= { id: i, distance, p };
          if (distance < 2.1) targets.push({ id: i, p });
        }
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
        if (hit.blood > 0)
          for (let k = 0; k < 6; k++) {
            const t = hit.blood;
            part(
              (k - 2.5) * t * 0.14,
              1.51 + 0.65 * t * (k % 3) - 1.33 * t * t,
              -0.14 - 0.35 * t,
              0.027,
              0.046,
              0.026,
              "#982432",
              t * 6,
              forms,
            );
          }
        base.multiply(
          new T.Matrix4().makeRotationX(
            (hit.punch ? hit.angle : -hit.angle) - 0.19 * hit.counter,
          ),
        );
      }
      const officer = i < 9900 && i % 13 === 2;
      if (officer) {
        officers++;
        part(0, 1.74, 0, 0.285, 0.12, 0.3, "#122640", 0, forms);
        part(0, 1.705, -0.13, 0.27, 0.033, 0.18, dark);
        part(0, 1.75, -0.154, 0.047, 0.06, 0.02, "#f4cc56");
        part(0, 1.22, -0.14, 0.44, 0.38, 0.09, dark, 0, forms);
        part(-0.12, 1.26, -0.19, 0.067, 0.088, 0.022, "#f1cb60");
        part(0, 1.24, 0.146, 0.39, 0.094, 0.018, "#dbe6f5");
        part(0, 0.914, 0, 0.49, 0.108, 0.334, "#091523");
        part(0.23, 0.893, 0.03, 0.122, 0.18, 0.17, dark);
      } else if (!hit && i < 9900 && i % 11 === 1 && distance < 65) {
        details.dog(gait, base);
        dogs++;
      }
      const skin = i % 3 ? "#bd805b" : "#78472f";
      part(
        0,
        1.12,
        0,
        0.45,
        0.65,
        0.29,
        officer
          ? "#294565"
          : ["#bd5145", "#e7ae3a", "#276477", "#f5e4ce", "#585387"][i % 5],
        0,
        forms,
      );
      part(0, 1.58, 0, 0.246, 0.316, 0.265, skin, 0, heads);
      part(0, 1.43, 0, 0.17, 0.19, 0.16, skin);
      for (const sign of [-1, 1]) {
        part(sign * 0.051, 1.61, -0.125, 0.022, 0.013, 0.02, dark);
        part(
          sign * 0.246,
          1.26,
          0,
          0.155,
          0.235,
          0.175,
          officer
            ? "#294565"
            : ["#bd5145", "#e7ae3a", "#276477", "#f5e4ce", "#585387"][i % 5],
          0,
          forms,
        );
      }
      part(
        0,
        1.72,
        0.026,
        0.263,
        0.16,
        0.28,
        i % 3 === 1 ? "#663c29" : dark,
        0,
        heads,
      );
      if (!officer && i % 3 === 0)
        part(0, 1.18, 0.19, 0.32, 0.4, 0.175, "#50382b", 0, forms);
      if (!officer && i % 4 === 0)
        part(0, 1.8, -0.04, 0.26, 0.1, 0.37, "#a96128", 0, forms);
      for (const foot of [-1, 1])
        part(
          foot * 0.12,
          0.09,
          -foot * Math.sin(gait) * 0.79 - 0.05,
          0.2,
          0.13,
          0.31,
          "#c3b9a2",
          0,
          forms,
        );
      for (const sign of [-1, 1]) {
        part(
          sign * 0.12,
          0.43,
          -sign * Math.sin(gait) * 0.4,
          0.174,
          0.84,
          0.21,
          dark,
          gait * sign,
          forms,
        );
        if (hit?.counter && sign === 1) {
          const a = hit.counter * 1.63;
          part(
            0.24,
            1.37 - 0.33 * Math.cos(a),
            -0.33 * Math.sin(a),
            0.141,
            0.68,
            0.15,
            skin,
            a,
            forms,
          );
          part(
            0.24,
            1.37 - 0.68 * Math.cos(a),
            -0.68 * Math.sin(a),
            0.16,
            0.16,
            0.17,
            skin,
            a,
            forms,
          );
          continue;
        }
        part(
          sign * 0.248,
          waving && sign === 1 ? 1.56 : 1.08,
          sign * Math.sin(gait) * 0.3,
          0.13,
          0.61,
          0.16,
          skin,
          waving && sign === 1 ? Math.sin(elapsed * 10) * 0.6 : -gait * sign,
          forms,
        );
      }
    }
    for (const [id, col] of blockers)
      if (!nearby.has(id)) {
        physics.removeCollider(col, true);
        blockers.delete(id);
      }
    for (const mesh of batches) {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.boundingSphere = null;
    }
    return {
      countered,
      siren,
      patrols,
      ambulances,
      dogs,
      officers,
      visible,
      phase,
      closest,
      people: Math.min(105, people.length),
    };
  }
  return {
    nearest,
    seat(p: R.Vector) {
      let best: (typeof chairs)[number] | undefined,
        range = 1.65;
      for (const chair of chairs) {
        const { item, table, pos } = chair;
        if (
          item.start >= 0 ||
          table.start >= 0 ||
          Math.abs(pos.y + 0.9 - p.y) > 1
        )
          continue;
        const dx = pos.x - p.x,
          dz = pos.z - p.z,
          d = Math.hypot(dx, dz);
        if (d >= range || d < 0.01) continue;
        const wall = physics.castRay(
          new R.Ray(
            { x: p.x, y: p.y + 0.22, z: p.z },
            { x: dx / d, y: 0, z: dz / d },
          ),
          d,
          true,
          R.QueryFilterFlags.ONLY_FIXED,
          0x00010001,
        );
        if (!wall) {
          best = chair;
          range = d;
        }
      }
      return best;
    },
    // Remove furniture from the solver before it can cancel the car's speed.
    damage(body: R.RigidBody, before: R.Vector) {
      const speed = Math.hypot(before.x, before.z);
      if (speed < 0.01) return;
      const p = body.translation(),
        shape = body.collider(0).shape;
      const contacts = new Set<Item>();
      const steps = Math.max(1, Math.ceil(speed / 18));
      for (let i = 0; i <= steps; i++) {
        const t = i / (steps * 60);
        physics.intersectionsWithShape(
          { x: p.x + before.x * t, y: p.y, z: p.z + before.z * t },
          body.rotation(),
          shape,
          (other) => {
            const item = items.get(other.handle);
            if (item && item.start < 0) contacts.add(item);
            return true;
          },
          R.QueryFilterFlags.ONLY_FIXED,
        );
      }
      if (contacts.size)
        body.setLinvel(
          { x: before.x * 0.91, y: before.y, z: before.z * 0.91 },
          true,
        );
      for (const item of contacts) {
        item.start = elapsed;
        item.broken = speed >= 10;
        item.direction =
          Math.sign(
            before.x * Math.cos(item.angle) - before.z * Math.sin(item.angle),
          ) || 1;
        item.collider.setEnabled(false);
      }
    },
    reset() {
      for (const item of items.values())
        if (item.start >= 0) {
          item.start = -1;
          item.collider.setEnabled(true);
        }
      for (const collider of blockers.values())
        physics.removeCollider(collider, true);
      blockers.clear();
      detours.clear();
      for (const [c, owned] of claimed) {
        physics.removeRigidBody(owned.body);
        if ("body" in c) {
          c.body.setEnabled(true);
          c.pos = c.path.at(c.d);
          c.pos.y = height(c.pos.x, c.pos.z) + 0.65;
          c.speed = 0;
        } else {
          c.collider.setEnabled(true);
          const p = c.collider.translation();
          c.pos.set(p.x, p.y, p.z);
          c.yaw = parking[parked.indexOf(c)][2];
          c.speed = -1;
        }
      }
      claimed.clear();
      for (const c of cars) {
        c.fallenUntil = c.stoppedUntil = 0;
        c.blocked = 0;
      }
      impacts.clear();
      drivers.length = 0;
      lastX = Infinity;
    },
    get complaint() {
      return complaint;
    },
    crash(body: R.RigidBody, before: R.Vector) {
      const after = body.linvel(),
        x = before.x - after.x,
        z = before.z - after.z;
      const delta = Math.hypot(x, z);
      if (delta < 1.15) return;
      const effect = roadImpact(delta);
      let vehicle = false;
      physics.contactPairsWith(body.collider(0), (other) => {
        const parent = other.parent();
        if (!parent) return;
        const c = byHandle.get(parent.handle);
        if (!c || claimed.has(c) || c.stoppedUntil > elapsed) return;
        vehicle = true;
        c.speed = 0;
        c.stoppedUntil = elapsed + effect.stop;
        if (c.kind === 3 && effect.fall) {
          c.fallenUntil = c.stoppedUntil = elapsed + 5;
          const id = 40000 + cars.indexOf(c),
            p = c.pos.clone();
          drivers.push({ id, p, yaw: Math.atan2(-x, -z), start: elapsed });
          impacts.strike(elapsed, id, p, x, z, true);
        }
      });
      return { ...effect, vehicle };
    },
    punch(p: R.Vector, yaw: number) {
      for (const target of targets) {
        const dx = target.p.x - p.x,
          dz = target.p.z - p.z,
          d = Math.hypot(dx, dz);
        if (d > 1.48 || -dx * Math.sin(yaw) - dz * Math.cos(yaw) < 0.52 * d)
          continue;
        impacts.strike(elapsed, target.id, target.p, dx, dz, d < 1.17, true);
        return true;
      }
      return false;
    },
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
