import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Ground } from "./Terrain";

// Eixo local X para sul, Z para o terreiro. Metros estimados, fachada a poente.
export function cathedral(scene: T.Scene, ground: Ground) {
  const root = new T.Group();
  root.name = "Sé do Porto";
  root.position.set(-53.65, ground(-53, 311), 311);
  root.rotation.y = -Math.PI / 2;
  scene.add(root);
  const stone = 0x9d9587,
    trim = 0xc4b9a2,
    shade = 0x70695e,
    iron = 0x292a2a,
    window = 0x252731;
  const groups = new Map<number, T.BufferGeometry[]>();
  function add(
    g: T.BufferGeometry,
    x: number,
    y: number,
    z: number,
    c: number,
  ) {
    const parts = groups.get(c) ?? [];
    parts.push(g.translate(x, y, z));
    groups.set(c, parts);
  }
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c = stone,
    angle = 0,
  ) {
    add(new T.BoxGeometry(w, h, d).rotateZ(angle), x, y, z, c);
  }
  function col(
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    c = trim,
    r2 = r,
  ) {
    add(new T.CylinderGeometry(r2, r, h, 16), x, y, z, c);
  }
  function ring(
    x: number,
    y: number,
    z: number,
    r: number,
    w: number,
    c = trim,
    arc = Math.PI * 2,
  ) {
    add(new T.TorusGeometry(r, w, 7, 40, arc), x, y, z, c);
  }
  function arch(x: number, y: number, z: number, r: number, h: number) {
    box(x, y - h / 2, z, 2 * r, h, 0.15, window);
    add(new T.CircleGeometry(r, 28, 0, Math.PI), x, y, z + 0.08, window);
    ring(x, y, z + 0.09, r + 0.12, 0.17, shade, Math.PI);
    for (const s of [-1, 1])
      box(x + s * (r + 0.12), y - h / 2, z + 0.09, 0.23, h, 0.19, shade);
  }
  // Nave, platibanda e contrafortes
  box(0, 9, -7.2, 12, 23, 14.4);
  box(0, 17, -28, 11, 5, 39);
  for (const s of [-1, 1]) {
    const x = s * 8.6;
    box(x, 12.2, -4.5, 7.3, 30, 9);
    for (const y of [2, 10, 19.5, 26.5, 27.1])
      box(x, y, -4.5, 7.8, 0.32, 9.5, trim);
    for (const side of [-1, 1]) {
      const j = x + side * 2.7;
      box(j, 8, 0.35, 1.05, 22, 0.95);
      for (const y of [2, 10, 18.9]) box(j, y, 0.42, 1.26, 0.27, 1.1, trim);
      for (const depth of [-8.4, -0.45]) {
        col(j, 28.15, depth, 0.34, 1.85);
        col(j, 29.3, depth, 0.57, 0.45);
        col(j, 30.28, depth, 0.48, 1.54, trim, 0.02);
      }
    }
    arch(x, 24.5, 0.04, 1.17, 3.2);
    col(x, 21.88, 0.18, 0.59, 0.92, shade, 0.29);
    for (const y of [5.1, 13.4, 17.4]) box(x, y, 0.072, 0.21, 1.52, 0.1, iron);
    for (let i = -5; i <= 5; i++) col(x + i * 0.49, 27.84, -0.23, 0.09, 1.12);
    box(x, 28.45, -0.27, 5.75, 0.22, 0.35, trim);
    col(x, 27.88, -4.4, 3.16, 1.5, shade);
    add(
      new T.SphereGeometry(3.21, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(
        1,
        0.84,
        1,
      ),
      x,
      28.5,
      -4.4,
      shade,
    );
    col(x, 31.48, -4.4, 0.48, 0.82);
    col(x, 32.45, -4.4, 0.1, 1.4, iron);
    box(x, 32.61, -4.4, 0.9, 0.13, 0.13, iron);
    // Telhado de duas águas
    add(
      new T.BoxGeometry(6.7, 0.32, 39).rotateZ(-s * 0.41),
      s * 3,
      20.72,
      -28,
      0xa45334,
    );
  }
  for (let i = -4; i <= 4; i++) {
    box(i * 1.14, 20.83, 0, 0.62, 0.75, 0.73, trim);
    col(i * 1.14, 21.41, 0, 0.43, 0.48, trim, 0.01);
  }
  // Rosácea e arquivoltas
  add(new T.CircleGeometry(3.07, 48), 0, 15, 0.13, window);
  for (const r of [0.49, 2.88, 3.16, 3.48]) ring(0, 15, 0.27, r, 0.134);
  ring(0, 14.8, 0.21, 4.46, 0.24, trim, Math.PI);
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5;
    box(
      -1.68 * Math.sin(a),
      15 + 1.68 * Math.cos(a),
      0.31,
      0.154,
      2.49,
      0.18,
      trim,
      a,
    );
    ring(
      -2.2 * Math.sin(a + 0.314),
      15 + 2.2 * Math.cos(a + 0.314),
      0.31,
      0.67,
      0.092,
    );
  }
  // Portal barroco, nicho e escadaria
  arch(0, 5.6, 0.21, 1.96, 5.6);
  box(0, 3.09, 0.39, 3.82, 5.95, 0.18, 0x382a23);
  for (let i = -3; i <= 3; i++)
    box(i * 0.53, 3.13, 0.51, 0.035, 5.76, 0.05, iron);
  for (const s of [-1, 1]) {
    for (const x of [2.4, 3.22]) {
      box(s * x, 1, 0.52, 0.94, 2, 1.18, trim);
      col(s * x, 4.29, 0.89, 0.34, 4.85, trim, 0.29);
      for (const y of [1.95, 6.65, 7.08])
        box(s * x, y, 0.79, 0.92, 0.3, 1.14, trim);
    }
    box(2.65 * s, 7.48, 0.65, 2.64, 0.42, 1.6, trim);
    box(2.25 * s, 8.13, 0.67, 2.99, 0.44, 1.2, trim, -s * 0.37);
    ring(s * 1.45, 8.28, 1.21, 0.4, 0.15);
    col(s * 3.23, 8.32, 0.81, 0.21, 1.32);
  }
  box(0, 6.87, 0.52, 5.2, 0.38, 0.84, trim);
  arch(0, 10.5, 0.3, 0.76, 1.75);
  col(0, 9.63, 0.66, 0.36, 1.45, trim, 0.21);
  col(0, 10.52, 0.66, 0.21, 0.33);
  for (let i = 0; i < 5; i++)
    box(0, -0.55 + i * 0.12, 2.91 - i * 0.44, 9 - i * 0.4, 1.1, 0.52, trim);
  const material = new T.MeshStandardMaterial({ color: stone });
  for (const [color, parts] of groups) {
    const m =
      color === stone ? material : new T.MeshStandardMaterial({ color });
    if (color === stone || color === trim || color === shade)
      m.onBeforeCompile = (shader) => {
        shader.vertexShader =
          "varying vec3 rock;\n" +
          shader.vertexShader.replace(
            "#include <begin_vertex>",
            "#include <begin_vertex>\nrock=position;",
          );
        shader.fragmentShader =
          "varying vec3 rock;\n" +
          shader.fragmentShader.replace(
            "#include <color_fragment>",
            `
 #include <color_fragment>
 vec2 block=vec2(rock.x+rock.z,rock.y)*vec2(1.34,2.55);
 block.x+=.5*mod(floor(block.y),2.);
 vec2 seam=abs(fract(block)-.5);
 float grain=fract(sin(dot(floor(block),vec2(13.71,47.41)))*812.71);
 diffuseColor.rgb*=.87+.22*grain-.25*smoothstep(.467,.5,max(seam.x,seam.y))*(1.-smoothstep(.15,.55,length(fwidth(block))));
 `,
          );
      };
    const mesh = new T.Mesh(mergeGeometries(parts), m);
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
  }
  return material;
}
