import { block, label } from "./Furnishings";
import * as T from "three";
import type { Ground } from "./Terrain";
import type { Point } from "./World";

const colours = [
  "#087c7e",
  "#be3632",
  "#203754",
  "#e8ba6a",
  "#f3ede0",
  "#303239",
];
const names = ["Petróleo", "Cereja", "Azul Douro", "Mel", "Marfim", "Grafite"];
const keys = [
  "casaco",
  "laranja",
  "azul",
  "mota",
  "tuk",
  "meu-coupe",
  "minha-mota",
];
export const cafeMode = keys.length;
export const cafeDoor: Point = [48, 532.6];
const drinks = ["Cimbalino", "Galão", "Sumo de laranja"];
// A fachada acompanha o lado norte do edifício da marginal de Gaia.
export const entrance: Point = [-110, 860];

function shopfront(scene: T.Scene, height: Ground) {
  const cafe = new T.Group();
  scene.add(cafe);
  cafe.position.set(cafeDoor[0], height(...cafeDoor), cafeDoor[1]);
  cafe.rotation.y = 0.2;
  block(cafe, 0, 1.6, -0.3, 5, 3.6, 0.5, "#a66a44");
  block(cafe, 0, 1.32, 0, 4.6, 2.7, 0.08, "#163642");
  for (const x of [-2, -0.8, 0.8, 2])
    block(cafe, x, 1.32, 0.08, 0.08, 2.7, 0.1, "#e8c68a");
  block(cafe, 0.6, 1, 0.15, 0.06, 0.5, 0.1, "#dfa054");
  const board = label("CAFÉ DA RIBEIRA", 4.8);
  board.position.set(0, 3, 0.1);
  cafe.add(board);
  const front = new T.Group();
  front.position.set(-109.76, height(...entrance), 861.5);
  front.rotation.y = Math.PI + 0.314;
  scene.add(front);
  for (const s of [-1, 1]) {
    const sign = label(s > 0 ? "FIO  DO  DOURO" : "OFICINA  •  05", 5.5);
    sign.position.set(s * 3, 3.54, 0.4);
    front.add(sign);
    block(front, s * 3, 1.42, 0.19, 5.6, 3.5, 0.1, "#164252");
    for (let j = -2; j <= 2; j++)
      block(front, s * 3 + j, 1.42, 0.28, 0.05, 3.4, 0.08, "#edcb90");
    block(front, s * 3, 3, 0.62, 5.8, 0.13, 1.2, "#183645").rotation.x = 0.17;
    for (const x of [-2.7, 2.7]) {
      block(front, s * 3 + x, 2.44, 0.55, 0.21, 0.45, 0.21, "#fff0bd");
      block(front, s * 3 + x, 2.71, 0.55, 0.32, 0.11, 0.32, "#202934");
    }
  }
}
function room(garage: boolean, cafe = false) {
  const scene = new T.Scene();
  scene.background = new T.Color("#172830");
  scene.add(new T.HemisphereLight(0xfff0dc, 0xc0ad9d, 1.8));
  const light = new T.PointLight(0xffe6bf, 48, 14);
  light.position.set(0, 3.8, 1);
  scene.add(light);
  const oak = "#985f40",
    ink = "#183640",
    cream = "#ede0c5";
  block(scene, 0, -0.12, 0, 11, 0.2, 12, garage ? "#555e63" : oak);
  for (let i = -5; i <= 5; i++)
    block(scene, i, 0, 0, 0.016, 0.01, 12, "#393534");
  block(scene, 0, 2.5, -4, 11, 5, 0.2, cream);
  const sign = label(
    cafe ? "CAFÉ DA RIBEIRA" : garage ? "OFICINA  •  05" : "FIO  DO  DOURO",
    6,
  );
  sign.position.set(0, 3.1, -3.85);
  scene.add(sign);
  for (const s of [-1, 1]) {
    block(scene, 5 * s, 2.5, 0, 0.2, 5, 12, ink);
    block(scene, s * 2.35, 0.58, -3.35, 4.6, 1.16, 0.94, ink);
    block(scene, s * 2.35, 1.2, -3.35, 4.7, 0.1, 1, oak);
    block(scene, s * 4.5, 1.2, 0, 0.65, 2.4, 6, ink);
    for (const y of [0.3, 1.1, 1.95])
      block(scene, s * 4.15, y, 0, 0.62, 0.06, 6, oak);
    if (cafe) {
      block(scene, s * 2, 1.65, -3.38, 1.45, 0.8, 0.67, "#929899");
      block(scene, s * 2, 1.55, -3, 1.2, 0.47, 0.12, ink);
      for (const x of [-0.35, 0, 0.35]) {
        block(scene, s * 2 + x, 1.39, -2.93, 0.19, 0.2, 0.2, cream);
        block(scene, s * 2 + x, 1.92, -3, 0.12, 0.08, 0.12, "#dc963e");
      }
      for (const y of [0.34, 1.14, 1.99])
        for (let i = 0; i < 10; i++)
          block(
            scene,
            s * 4.1,
            y + 0.14,
            i * 0.55 - 2.5,
            0.21,
            0.28,
            0.21,
            i % 2 ? cream : "#c67e53",
          );
      continue;
    }
    if (garage) {
      for (let j = 0; j < 4; j++) {
        block(
          scene,
          s * 2.35,
          0.2 + j * 0.25,
          -2.86,
          4.4,
          0.21,
          0.08,
          "#973837",
        );
        block(scene, s * 2.35, 0.23 + j * 0.25, -2.81, 1.2, 0.03, 0.04, cream);
        const tyre = new T.Mesh(
          new T.TorusGeometry(0.34, 0.115, 10, 24),
          new T.MeshStandardMaterial({ color: "#20252a" }),
        );
        tyre.position.set(s * (j + 1), 1.96, -3.69);
        scene.add(tyre);
      }
    } else {
      block(scene, s * 2.4, 2.49, -3.4, 4.7, 0.05, 0.05, ink);
      for (let j = 0; j < 4; j++) {
        const x = s * (0.63 + j * 1.12);
        block(scene, x, 2.36, -3.4, 0.04, 0.26, 0.04, ink);
        block(scene, x, 1.87, -3.4, 0.59, 0.78, 0.18, colours[j]);
        for (const side of [-1, 1])
          block(
            scene,
            x + 0.366 * side,
            2.045,
            -3.4,
            0.19,
            0.38,
            0.16,
            colours[j],
          ).rotation.z = side * 0.37;
        block(scene, x, 2.212, -3.29, 0.19, 0.085, 0.03, cream);
        block(scene, x, 1.87, -3.3, 0.016, 0.68, 0.01, ink);
      }
    }
    for (let i = 0; i < 6; i++) {
      const z = i - 2.5;
      for (const y of [0.34, 1.14]) {
        if (garage) {
          const can = new T.Mesh(
            new T.CylinderGeometry(0.19, 0.19, 0.43, 18),
            new T.MeshStandardMaterial({ color: colours[i] }),
          );
          can.position.set(s * 4.1, y + 0.22, z);
          scene.add(can);
          block(scene, s * 4.1, y + 0.45, z, 0.38, 0.04, 0.38, cream);
        } else
          for (let j = 0; j < 4; j++)
            block(
              scene,
              s * 4.12,
              y + 0.065 + j * 0.125,
              z,
              0.43,
              0.115,
              0.68,
              colours[(i + j) % 6],
            );
      }
    }
    if (garage) block(scene, s * 1.35, 0.01, 0.3, 0.085, 0.02, 6, "#eda935");
    else block(scene, s * 2.1, 0.01, 0, 0.11, 0.02, 5, cream);
  }
  if (cafe) {
    const cup = new T.Mesh(
      new T.CylinderGeometry(0.13, 0.095, 0.28, 20),
      new T.MeshStandardMaterial(),
    );
    cup.name = "pedido";
    cup.visible = false;
    scene.add(cup);
  }
  return scene;
}

export function interiors(
  scene: T.Scene,
  height: Ground,
  player: T.Group,
  cars: T.Group[],
) {
  shopfront(scene, height);
  const models = [player, ...cars];
  const rooms = [room(false), room(true), room(false, true)];
  const camera = new T.PerspectiveCamera(54, 1, 0.05, 30);
  const panel = document.createElement("div");
  panel.id = "interior";
  panel.hidden = true;
  document.body.append(panel);
  let phase = 0;
  let mode = -1,
    choice = 0,
    preview: T.Group | undefined;
  const saved = keys.map((key, i) => {
    const n = Number(localStorage.getItem("invicta." + key) ?? -1);
    if (Number.isInteger(n) && colours[n]) {
      apply(i, n);
      return n;
    }
    return -1;
  });
  function outfit(n: number) {
    const tones = [
      "#203754",
      "#303239",
      "#ba956c",
      "#2d4856",
      "#456882",
      "#1e2529",
    ];
    player.traverse((obj) => {
      if (!(obj instanceof T.Mesh)) return;
      if (obj.name === "trousers") obj.material.color.set(tones[n]);
      if (obj.name === "cap") obj.material.color.set(colours[n]);
    });
  }
  const lastOutfit = Number(localStorage.getItem("invicta.conjunto") ?? -1);
  if (Number.isInteger(lastOutfit) && colours[lastOutfit]) outfit(lastOutfit);
  function apply(index: number, n: number, model = models[index]) {
    model.traverse((obj) => {
      if (!(obj instanceof T.Mesh)) return;
      if (obj.name === "coat") obj.material.color.set(colours[n]);
      const mask = obj.geometry.getAttribute("paint");
      if (!mask) return;
      const attr = obj.geometry.getAttribute("color");
      const rgb = new T.Color(colours[n]);
      for (let i = 0; i < mask.count; i++)
        if (mask.getX(i)) attr.setXYZ(i, rgb.r, rgb.g, rgb.b);
      attr.needsUpdate = true;
    });
  }
  const isCafe = () => mode === cafeMode;
  const garage = () => mode > 0 && !isCafe();
  const currentRoom = () => rooms[isCafe() ? 2 : Number(garage())];
  function show() {
    const touch = document.body.classList.contains("mobile");
    if (isCafe()) {
      panel.innerHTML =
        "<b>Café da Ribeira</b><br>← " +
        drinks[choice] +
        (touch
          ? " → · OK para pedir ao balcão"
          : " → · WASD andar · Enter pedir ao balcão · G sair");
      return;
    }
    panel.innerHTML =
      "<b>" +
      (mode ? "Oficina 05 · Pintura" : "Fio do Douro · Casacos") +
      "</b><br>← " +
      names[choice] +
      (touch
        ? " → · OK para aplicar"
        : " → · Enter aplicar · G sair" + (mode ? "" : " · WASD andar"));
  }
  function close() {
    if (mode < 0) return;
    if (preview) preview.removeFromParent();
    if (isCafe()) rooms[2].getObjectByName("pedido")!.visible = false;
    mode = -1;
    panel.hidden = true;
  }
  return {
    changeCoat() {
      saved[0] = (Math.max(0, saved[0]) + 1) % colours.length;
      apply(0, saved[0]);
      outfit(saved[0]);
      localStorage.setItem("invicta.conjunto", String(saved[0]));
      localStorage.setItem("invicta.casaco", String(saved[0]));
      return names[saved[0]];
    },
    get open() {
      return mode >= 0;
    },
    enter(index: number) {
      mode = index;
      choice = isCafe() ? 0 : Math.max(0, saved[index]);
      const space = currentRoom();
      preview = models[isCafe() ? 0 : index].clone();
      preview.visible = true;
      // A pré-visualização usa materiais independentes. Só Enter altera o mundo.
      preview.traverse((obj) => {
        if (obj.name === "driver") obj.visible = false;
        if (obj.name.startsWith("door")) obj.rotation.y = 0;
        if (!(obj instanceof T.Mesh)) return;
        if (obj.name === "coat") obj.material = obj.material.clone();
        if (obj.geometry.hasAttribute("paint"))
          obj.geometry = obj.geometry.clone();
      });
      preview.position.set(0, 0, 0);
      if (garage())
        preview.position.y = -new T.Box3().setFromObject(preview, true).min.y;
      preview.rotation.set(0, garage() ? 2.45 : Math.PI, 0);
      space.add(preview);
      panel.hidden = false;
      update();
    },
    key(code: string) {
      if (code === "KeyG" || code === "Escape") {
        disposePreview();
        close();
        return;
      }
      if (code === "ArrowLeft" || code === "ArrowRight") {
        const count = isCafe() ? drinks.length : colours.length;
        choice = (choice + (code === "ArrowLeft" ? -1 : 1) + count) % count;
        update();
      }
      if (code === "Enter") {
        if (isCafe()) {
          show();
          if (preview!.position.z > -1.15) {
            panel.innerHTML += "<br>Aproxime-se do balcão";
            return;
          }
          const cup = rooms[2].getObjectByName("pedido") as T.Mesh<
            T.BoxGeometry,
            T.MeshStandardMaterial
          >;
          cup.position.set(preview!.position.x, 1.39, -2.97);
          cup.material.color.set(["#623921", "#c39d78", "#ffa021"][choice]);
          cup.visible = true;
          panel.innerHTML +=
            "<br>" + drinks[choice] + " servido · Por conta da casa";
          return;
        }
        apply(mode, choice);
        saved[mode] = choice;
        localStorage.setItem("invicta." + keys[mode], String(choice));
        show();
        panel.innerHTML += "<br>Guardado";
      }
    },
    draw(renderer: T.WebGLRenderer, dt: number, pressed: Set<string>) {
      const obj = preview!;
      if (garage()) obj.rotation.y += dt * 0.4;
      else {
        const dx = Number(pressed.has("KeyD")) - Number(pressed.has("KeyA"));
        const dz = Number(pressed.has("KeyS")) - Number(pressed.has("KeyW"));
        obj.position.x = T.MathUtils.clamp(
          obj.position.x + dx * dt * 3,
          -3.4,
          3.4,
        );
        obj.position.z = T.MathUtils.clamp(obj.position.z + dz * dt * 3, -2, 2);
        phase += dt * 9;
        for (const side of [-1, 1]) {
          const swing = dx || dz ? Math.sin(phase) * side * 0.55 : 0;
          obj.getObjectByName("arm" + side)!.rotation.x = -swing;
          obj.getObjectByName("leg" + side)!.rotation.x = swing;
        }
        if (dx || dz) obj.rotation.y = Math.atan2(-dx, -dz);
      }
      camera.aspect = innerWidth / innerHeight;
      camera.updateProjectionMatrix();
      camera.position.set(
        obj.position.x * 0.84,
        garage() ? 3 : 2.3,
        obj.position.z + (garage() ? 6.7 : 4.4),
      );
      camera.lookAt(obj.position.x, 1, obj.position.z);
      renderer.render(currentRoom(), camera);
    },
  };
  function update() {
    if (!isCafe()) apply(mode, choice, preview);
    show();
  }
  function disposePreview() {
    preview?.traverse((obj) => {
      if (!(obj instanceof T.Mesh)) return;
      if (obj.name === "coat") obj.material.dispose();
      if (obj.geometry.hasAttribute("paint")) obj.geometry.dispose();
    });
  }
}
