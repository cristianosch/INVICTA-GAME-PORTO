import * as T from "three";

type Position = { x: number; z: number };
export class Impacts {
  private hits = new Map<
    number,
    {
      start: number;
      origin: T.Vector3;
      dx: number;
      dz: number;
      punch?: boolean;
      answered?: boolean;
      hard: boolean;
    }
  >();
  private people: { id: number; p: T.Vector3 }[] = [];
  clear() {
    this.hits.clear();
    this.people = [];
  }
  observe(people: { id: number; p: T.Vector3 }[]) {
    this.people = people;
  }
  strike(
    start: number,
    id: number,
    p: T.Vector3,
    x: number,
    z: number,
    hard = false,
    punch = false,
  ) {
    const scale =
      (punch ? (hard ? 1.12 : 0.38) : hard ? 2.3 : 0.85) /
      Math.max(0.01, Math.hypot(x, z));
    this.hits.set(id, {
      start,
      origin: p.clone(),
      punch,
      dx: x * scale,
      dz: z * scale,
      hard,
    });
  }
  check(
    now: number,
    pos: Position,
    velocity: Position,
    yaw: number,
    width: number,
    length: number,
  ) {
    const speed = Math.hypot(velocity.x, velocity.z);
    if (speed < 0.7) return false;
    const sin = Math.sin(yaw),
      cos = Math.cos(yaw);
    let contact = false;
    for (const { id, p } of this.people) {
      const x = p.x - pos.x,
        z = p.z - pos.z;
      if (this.hits.has(id) || x * velocity.x + z * velocity.z <= 0) continue;
      if (
        Math.abs(x * cos - z * sin) > width + 0.24 ||
        Math.abs(x * sin + z * cos) > length + 0.24
      )
        continue;
      const hard = speed > 2.7;
      const shove = Math.min(4, 0.25 * speed + 1);
      this.hits.set(id, {
        start: now,
        origin: p.clone(),
        dx: (shove * velocity.x) / speed,
        dz: (shove * velocity.z) / speed,
        hard,
      });
      contact = true;
    }
    return contact;
  }
  update(now: number) {
    for (const [id, hit] of this.hits)
      if (now - hit.start > (hit.hard ? 5 : 1.6)) this.hits.delete(id);
  }
  pose(id: number, p: T.Vector3, now: number) {
    const hit = this.hits.get(id);
    if (!hit) return;
    const t = now - hit.start,
      fall = Math.min(1, t / 0.42);
    const restore = T.MathUtils.smoothstep(
      t,
      hit.hard ? 3.5 : 0.55,
      hit.hard ? 5 : 1.6,
    );
    const answer = hit.punch && !hit.hard;
    const counter = answer
      ? T.MathUtils.smoothstep(t, 0.63, 0.94) *
        (1 - T.MathUtils.smoothstep(t, 0.98, 1.22))
      : 0;
    const contact = !!answer && !hit.answered && t >= 0.93 && t < 1.1;
    if (contact) hit.answered = true;
    const push = 1 - (1 - fall) ** 2 - counter * 2.35;
    p.lerp(
      new T.Vector3(
        hit.origin.x + hit.dx * push,
        0,
        hit.origin.z + hit.dz * push,
      ),
      1 - restore,
    );
    return {
      punch: hit.punch,
      counter,
      contact,
      blood: hit.punch && t < 0.31 ? t / 0.31 : 0,
      angle:
        (hit.hard ? 1.52 : 0.34) *
        fall *
        (1 -
          T.MathUtils.smoothstep(
            t,
            hit.hard ? 2.45 : 0.35,
            hit.hard ? 3.5 : 0.8,
          )),
      yaw: hit.punch
        ? Math.atan2(hit.dx, hit.dz)
        : Math.atan2(-hit.dx, -hit.dz),
    };
  }
}
