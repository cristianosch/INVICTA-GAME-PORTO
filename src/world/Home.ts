import * as T from "three";
import type { Ground } from "./Terrain";
import type { Point } from "./World";
import { block, label } from "./Furnishings";

export const address: Point = [-232, 927.9];
export const streetYaw = Math.atan2(-1, 0.317);
export function residentialFront(scene: T.Scene, height: Ground) {
  const g = new T.Group();
  g.position.set(-231.76, height(...address), 924.35);
  g.rotation.y = 0.307;
  scene.add(g);
  const pine = "#165652",
    stone = "#ecd8ae";
  block(g, 0, 1.58, 0, 9.3, 3.3, 0.25, stone);
  block(g, -2.9, 1.33, 0.16, 1.52, 2.7, 0.15, pine);
  block(g, -2.9, 2.25, 0.25, 1.25, 0.58, 0.04, "#ffe4a0");
  block(g, -2.35, 1.1, 0.29, 0.12, 0.12, 0.09, "#dda350");
  for (let i = 0; i < 14; i++)
    block(g, 1.28, 0.102 + i * 0.196, 0.15, 5.7, 0.18, 0.18, pine);
  for (const x of [-4.3, -1.89, 4.4])
    block(g, x, 1.5, 0.23, 0.27, 3, 0.32, "#bca78b");
  block(g, 0, 3.28, 0.4, 9.65, 0.23, 1.1, "#b95738");
  const plaque = label("⌂    CASA    •    17", 3.1);
  plaque.position.set(-2.6, 2.92, 0.34);
  g.add(plaque);
}

export function createHome(
  player: T.Group,
  vehicles: T.Group[],
  panel: HTMLElement,
  change: () => string,
  launch: (index: number) => boolean,
  effect: (name: "sumo" | "sanita") => void,
) {
  const space = new T.Scene(),
    camera = new T.OrthographicCamera(-9, 9, 7, -7, 0.1, 65);
  space.background = new T.Color("#12242c");
  space.add(new T.HemisphereLight(0xfff1dc, 0xc0ad9c, 1.9));
  const sun = new T.DirectionalLight(0xfff0cc, 1.85);
  sun.position.set(-4, 10, 5);
  space.add(sun);
  const cream = "#f9e9cf",
    teal = "#216566",
    wood = "#945531",
    white = "#fff8e9",
    ink = "#233840",
    gold = "#eab055";
  const obstacles: number[][] = [];
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: string,
    solid = false,
  ) {
    if (solid) obstacles.push([x, z, w / 2 + 0.29, d / 2 + 0.29]);
    return block(space, x, y, z, w, h, d, c);
  }
  function wall(x: number, z: number, w: number, d: number, h = 1.05) {
    box(x, h / 2, z, w, h, d, cream, true);
    box(x, h, z, w + 0.02, 0.08, d + 0.02, wood);
  }
  function sign(text: string, x: number, z: number, y: number, w: number) {
    const item = label(text, w);
    item.position.set(x, y, z);
    item.rotation.x = -0.57;
    space.add(item);
  }
  // Low partitions leave doorways and the floor visible from above.
  for (let i = 0; i < 24; i++)
    box(
      0,
      -0.08,
      -5.75 + i * 0.5,
      16,
      0.15,
      0.49,
      ["#bd8355", "#c89061", "#b67952"][i % 3],
    );
  for (const [x, w, c] of [
    [-5, 6, "#85afac"],
    [0, 4, "#9cbcc4"],
    [5, 6, "#dfb18a"],
  ] as const) {
    box(x, 1.32, -6, w, 2.65, 0.2, c, true);
  }
  for (let i = 0; i < 10; i++)
    for (let j = 0; j < 7; j++)
      box(
        -1.7 + j * 0.565,
        0,
        -5.6 + i * 0.56,
        0.55,
        0.025,
        0.55,
        (i + j) % 2 ? "#faf2d9" : "#7bacbd",
      );
  wall(-8, 0, 0.2, 12);
  wall(8, 0, 0.2, 12);
  for (const x of [-2, 2]) wall(x, -3, 0.18, 6);
  for (const [x, w] of [
    [-6.5, 3],
    [-2.2, 2.4],
    [1.5, 1],
    [6, 4],
  ])
    wall(x, 0, w, 0.18);
  wall(2, 5, 0.18, 2);
  wall(-4.5, 6, 7, 0.2, 0.4);
  wall(4.5, 6, 7, 0.2, 0.4);
  // Kitchen
  sign("COZINHA", -5, -5.8, 2.35, 2.5);
  box(-6.2, 0.46, -5.3, 3.4, 0.92, 1, teal, true);
  box(-6.2, 0.96, -5.3, 3.5, 0.1, 1.1, cream);
  for (const x of [-7.3, -6.2, -5.1]) {
    box(x, 0.49, -4.78, 1, 0.8, 0.05, "#397977");
    box(x, 0.76, -4.72, 0.38, 0.05, 0.06, gold);
  }
  box(-6.8, 1.02, -5.3, 1, 0.04, 0.65, ink);
  box(-4, 1, -5.28, 1.04, 2, 0.92, "#d8e6e5", true);
  const door = new T.Group();
  door.position.set(-4.53, 0, -4.61);
  space.add(door);
  block(door, 0.53, 1, 0, 1.06, 2, 0.09, white);
  block(door, 0.94, 1, 0.1, 0.07, 0.63, 0.1, ink);
  box(-4, 1, -4.76, 0.96, 1.86, 0.02, teal);
  for (let i = 0; i < 3; i++)
    box(-4.3 + i * 0.3, 0.9, -4.68, 0.17, 0.48, 0.12, gold);
  // Bathroom
  sign("BANHO", 0, -5.8, 2.24, 2.2);
  box(0, 0.52, -5.55, 0.76, 1, 0.53, white, true);
  box(0, 0.27, -4.97, 0.72, 0.48, 0.91, white, true);
  const seat = new T.Mesh(
    new T.TorusGeometry(0.31, 0.075, 8, 24),
    new T.MeshStandardMaterial({ color: cream }),
  );
  seat.position.set(0, 0.52, -4.91);
  seat.rotation.x = Math.PI / 2;
  space.add(seat);
  box(1.38, 0.46, -3, 0.88, 0.92, 1.32, teal, true);
  box(1.38, 0.96, -3, 0.95, 0.12, 1.39, white);
  box(1.38, 1.03, -3, 0.6, 0.03, 0.86, "#82b3c2");
  // Bedroom
  sign("QUARTO", 4.9, -5.8, 2.36, 2.5);
  box(6, 0.38, -3.52, 2.65, 0.78, 3.84, cream, true);
  box(6, 0.82, -3, 2.73, 0.19, 2.75, "#bd654c");
  for (const x of [5.38, 6.6]) box(x, 0.84, -4.9, 1.06, 0.22, 0.71, white);
  for (const x of [2.67, 3.57]) {
    box(x, 1.11, -5.36, 0.88, 2.22, 1, wood, true);
    box(x, 1.17, -4.82, 0.74, 1.9, 0.05, "#c18a57");
    box(x, 1, -4.75, 0.08, 0.32, 0.08, gold);
  }
  // Lounge
  box(-4, 0.02, 3.15, 5.1, 0.04, 3.92, "#d8965a");
  box(-4, 0.05, 3.15, 4.85, 0.03, 3.66, "#ead1a0");
  box(-6.65, 0.41, 3, 1.54, 0.8, 4, teal, true);
  box(-7.3, 1, 3, 0.32, 0.64, 4, teal);
  for (let i = 0; i < 3; i++)
    box(-6.5, 0.83, 1.76 + i * 1.25, 1.13, 0.14, 1.18, "#347e79");
  box(-4, 0.32, 3, 1.55, 0.58, 2.1, wood, true);
  box(-4, 0.64, 3, 1.68, 0.09, 2.25, cream);
  box(-4, 0.75, 3, 0.62, 0.14, 0.83, teal);
  box(0, 0.03, 5.3, 1.8, 0.05, 0.92, ink);
  sign("SAÍDA", 0, 5.45, 0.16, 1.48);
  // Garage
  box(5, 0.01, 3, 5.82, 0.04, 5.8, "#56636b");
  for (const x of [2.44, 5.8, 7.53]) box(x, 0.04, 3, 0.08, 0.02, 5.1, gold);
  sign("GARAGEM", 5.5, 0.12, 1.23, 2.9);
  const parked = vehicles.map((model, i) => {
    const clone = model.clone();
    clone.position.set(i ? 6.75 : 4.39, 0.68, i ? 3 : 3.48);
    clone.rotation.y = Math.PI;
    const driver = clone.getObjectByName("driver");
    if (driver) driver.visible = false;
    space.add(clone);
    return clone;
  });
  // Small details and contact shadows help separate furniture from the floor.
  for (const [x, z, w, d] of [
    [-4, 3, 1.96, 2.52],
    [-6.65, 3, 1.86, 4.35],
    [6, -3.52, 3.04, 4.13],
    [3.1, -5.36, 2.12, 1.28],
    [-4, -5.26, 1.32, 1.33],
  ]) {
    const shadow = box(x + 0.08, 0.087, z + 0.04, w, 0.01, d, "#36231e");
    shadow.material.transparent = true;
    shadow.material.opacity = 0.23;
  }
  for (const [x, z] of [
    [-7.35, 5.4],
    [-7.35, -0.84],
    [7.35, -0.75],
  ]) {
    box(x, 0.24, z, 0.46, 0.48, 0.46, "#ad5a40", true);
    for (let i = 0; i < 6; i++) {
      const leaf = new T.Mesh(
        new T.IcosahedronGeometry(0.34, 0),
        new T.MeshStandardMaterial({ color: i % 2 ? "#498345" : "#295745" }),
      );
      leaf.scale.set(0.5, 1.45, 0.5);
      leaf.rotation.z = Math.sin(i) * 0.97;
      leaf.position.set(x + Math.sin(i) * 0.24, 0.79, z + Math.cos(i) * 0.24);
      space.add(leaf);
    }
  }
  for (const x of [-7, -2.85, 6.65]) {
    box(x, 1.83, -5.84, 1.57, 1.34, 0.08, white);
    for (const dx of [-0.35, 0.35])
      box(x + dx, 1.83, -5.78, 0.65, 1.14, 0.06, "#7ab7c6");
  }
  for (const z of [1.73, 4.22])
    box(-6.72, 1.13, z, 0.44, 0.55, 0.72, gold).rotation.z = 0.28;
  for (let i = 0; i < 5; i++)
    box(6, 0.93, -2.39 + i * 0.12, 2.7, 0.025, 0.048, cream);
  box(-4, 0.85, 3, 0.54, 0.07, 0.71, "#eaba63").rotation.y = 0.3;
  box(-4.23, 0.74, 2.35, 0.22, 0.21, 0.22, "#c84c31");
  const actor = player.clone();
  actor.visible = true;
  space.add(actor);
  const cup = block(actor, -0.32, 1.42, -0.57, 0.16, 0.27, 0.16, gold);
  let lastHint = "",
    time = 0,
    action = "",
    message = "",
    phase = 0;
  const pos = actor.position;
  function free(x: number, z: number) {
    return (
      Math.abs(x) < 7.65 &&
      Math.abs(z) < 5.62 &&
      !obstacles.some(
        ([a, b, w, d]) => Math.abs(x - a) < w && Math.abs(z - b) < d,
      ) &&
      !parked.some(
        (obj, i) =>
          obj.visible &&
          Math.abs(x - obj.position.x) < (i ? 0.67 : 1.28) &&
          Math.abs(z - obj.position.z) < (i ? 1.38 : 2.48),
      )
    );
  }
  function prompt() {
    const { x, z } = pos;
    if (z < -3 && Math.abs(x + 4) < 1.25) return "Beber sumo";
    if (z < -2.94 && Math.abs(x) < 1) return "Urinar";
    if (z < -3 && Math.abs(x - 3.1) < 1.2) return "Mudar de roupa";
    if (x > 2 && z > 0) {
      if (parked[1].visible && Math.hypot(x - 6.75, z - 3) < 1.72)
        return "Mota";
      if (
        parked[0].visible &&
        Math.abs(x - 4.39) < 2.06 &&
        Math.abs(z - 3.48) < 2.5
      )
        return "Coupé";
    }
    return "";
  }
  function room() {
    const { x, z } = pos;
    return z > 0
      ? x > 2
        ? "Garagem"
        : "Sala"
      : x < -2
        ? "Cozinha"
        : x > 2
          ? "Quarto"
          : "Casa de banho";
  }
  return {
    enter(stored: boolean[]) {
      parked.forEach((v, i) => (v.visible = stored[i]));
      pos.set(0, 0, 4.55);
      actor.rotation.set(0, 0, 0);
      time = 0;
      message = action = "";
    },
    key(code: string) {
      if (code === "Escape" || code === "KeyG") return true;
      if (time > 0) return false;
      const a = prompt();
      if (code === "KeyF" && (a === "Mota" || a === "Coupé")) {
        if (launch(Number(a === "Mota"))) return true;
        message = "Saída ocupada · Liberta a rua";
        time = 1.6;
        return false;
      }
      if (code !== "KeyE" || !a || a === "Mota" || a === "Coupé") return false;
      action = a;
      if (a === "Urinar" || a === "Beber sumo")
        effect(a === "Urinar" ? "sanita" : "sumo");
      actor.rotation.y = 0;
      message =
        a === "Mudar de roupa"
          ? "Conjunto · " + change()
          : a === "Urinar"
            ? "A usar a sanita…"
            : "A beber sumo…";
      time = a === "Mudar de roupa" ? 0.55 : 1.8;
      return false;
    },
    draw(renderer: T.WebGLRenderer, dt: number, keys: Set<string>) {
      time = Math.max(0, time - dt);
      const dx = Number(keys.has("KeyD")) - Number(keys.has("KeyA")),
        dz = Number(keys.has("KeyS")) - Number(keys.has("KeyW"));
      const step = (dt * 3.35) / Math.max(1, Math.hypot(dx, dz));
      if (!time) {
        action = "";
        if (free(pos.x + dx * step, pos.z)) pos.x += dx * step;
        if (free(pos.x, pos.z + dz * step)) pos.z += dz * step;
        if (dx || dz) actor.rotation.y = Math.atan2(-dx, -dz);
      }
      phase += dt * 9;
      cup.visible = action === "Beber sumo";
      door.rotation.y = cup.visible
        ? -1.35 * Math.sin((time * Math.PI) / 1.8)
        : 0;
      for (const side of [-1, 1]) {
        const swing = !time && (dx || dz) ? Math.sin(phase) * side * 0.55 : 0;
        actor.getObjectByName("leg" + side)!.rotation.x = swing;
        actor.getObjectByName("arm" + side)!.rotation.x =
          cup.visible && side === -1
            ? 1.62
            : action === "Urinar"
              ? 0.55
              : -swing;
      }
      const a = prompt(),
        hint = time
          ? message
          : a
            ? (a === "Mota" || a === "Coupé" ? "F · Sair com " : "E · ") + a
            : "WASD · Andar";
      const text = document.body.classList.contains("mobile")
        ? "<b>Casa 17 · " +
          room() +
          "</b><br>" +
          (time ? message : a || "Usa o joystick para andar")
        : "<b>Casa 17 · " +
          room() +
          "</b><br>" +
          hint +
          " &nbsp; / &nbsp; G · Sair de casa";
      if (lastHint !== text) {
        panel.innerHTML = text;
        lastHint = text;
      }
      panel.dataset.room = room();
      panel.dataset.x = pos.x.toFixed(2);
      panel.dataset.z = pos.z.toFixed(2);
      panel.dataset.action = a;
      const aspect = innerWidth / innerHeight,
        half = Math.max(7.5, 8.65 / aspect);
      camera.left = -half * aspect;
      camera.right = half * aspect;
      camera.top = half;
      camera.bottom = -half;
      camera.position.set(0, 18, 13.45);
      camera.lookAt(0, 0, 0.45);
      camera.updateProjectionMatrix();
      renderer.render(space, camera);
    },
  };
}
