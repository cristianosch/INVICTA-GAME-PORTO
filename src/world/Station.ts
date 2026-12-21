import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Ground } from "./Terrain";

// West elevation of OSM way 1159533444, along Praça de Almeida Garrett.
export function station(scene: T.Scene, ground: Ground) {
  const facade = new T.Group();
  facade.position.set(32.71, ground(32.71, 3.59), 3.59);
  facade.rotation.y = -0.104;
  const stone = "#b29e88",
    light = "#e1cfb5",
    slate = "#354354",
    glass = "#223543";
  const pieces: T.BufferGeometry[] = [];
  function add(
    geo: T.BufferGeometry,
    color: string,
    x: number,
    y: number,
    z: number,
  ) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.translate(x, y, z);
    const colors = new Float32Array(g.getAttribute("position").count * 3),
      c = new T.Color(color);
    for (let j = 0; j < colors.length; j += 3) c.toArray(colors, j);
    g.setAttribute("color", new T.BufferAttribute(colors, 3));
    pieces.push(g);
  }
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    l: number,
    c: string,
  ) {
    add(new T.BoxGeometry(w, h, l), c, x, y, z);
  }
  box(6, 5, 0, 12.5, 20, 42, stone);
  box(6, 16, 0, 12, 2, 42, slate);
  for (let i = -4; i <= 4; i++) {
    const z = i * 4.5;
    box(-0.31, 7, z - 2.1, 0.65, 14, 0.62, light);
    box(-0.36, 1.4, z, 0.45, 8, 2.84, glass);
    add(
      new T.CylinderGeometry(1.42, 1.42, 0.43, 20).rotateZ(Math.PI / 2),
      glass,
      -0.37,
      5.4,
      z,
    );
    box(-0.72, 3.1, z, 0.1, 6.2, 0.11, stone);
    box(-0.72, 5.35, z, 0.12, 0.16, 2.9, light);
    box(-0.4, 11.2, z, 0.36, 3.7, 2.3, glass);
    box(-0.63, 11.2, z, 0.15, 3.7, 0.16, stone);
    box(-0.63, 13.2, z, 0.5, 0.3, 2.9, light);
  }
  for (const y of [7.6, 8.35, 14.4, 15]) box(5.5, y, 0, 13, 0.4, 42, light);
  for (const side of [-1, 1]) {
    const z = side * 28;
    box(7, 6, z, 13, 23, 15.2, stone);
    for (const y of [7.6, 15, 17.4]) box(7, y, z, 14, 0.52, 16, light);
    for (const offset of [-5, 0, 5]) {
      box(0.15, 6, z + offset, 1, 16, 0.85, light);
    }
    for (const offset of [-2.5, 2.5]) {
      box(0.21, 2, z + offset, 0.9, 8.7, 3, glass);
      box(0.21, 11, z + offset, 0.9, 4, 3, glass);
    }
    add(
      new T.CylinderGeometry(6.7, 9.5, 5.4, 4).rotateY(Math.PI / 4),
      slate,
      7,
      20.2,
      z,
    );
    add(
      new T.CylinderGeometry(2.2, 2.2, 1.3, 32).rotateZ(Math.PI / 2),
      light,
      0.29,
      17.3,
      z,
    );
    add(
      new T.CylinderGeometry(1.8, 1.8, 0.14, 32).rotateZ(Math.PI / 2),
      "#fff5d8",
      -0.4,
      17.3,
      z,
    );
    for (let j = 0; j < 12; j++) {
      const a = (j * Math.PI) / 6;
      box(
        -0.5,
        17.3 + 1.53 * Math.cos(a),
        z + 1.53 * Math.sin(a),
        0.12,
        0.15,
        0.15,
        slate,
      );
    }
    box(-0.52, 17.9, z, 0.12, 1.24, 0.12, slate);
    box(-0.52, 17.3, z + 0.45, 0.12, 0.13, 1, slate);
  }
  const mesh = new T.Mesh(
    mergeGeometries(pieces),
    new T.MeshStandardMaterial({ vertexColors: true }),
  );
  mesh.castShadow = mesh.receiveShadow = true;
  facade.add(mesh);
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 96;
  const c = canvas.getContext("2d")!;
  c.fillStyle = "#183455";
  c.fillRect(0, 0, 768, 96);
  c.fillStyle = "#fff3ca";
  c.font = "bold 60px Georgia";
  c.textAlign = "center";
  c.fillText("PORTO  •  SÃO BENTO", 384, 69);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  const sign = new T.Mesh(
    new T.PlaneGeometry(14, 1.75),
    new T.MeshBasicMaterial({ map: texture }),
  );
  sign.rotation.y = -Math.PI / 2;
  sign.position.set(-1.1, 8, 0);
  facade.add(sign);
  scene.add(facade);
}
