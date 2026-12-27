import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export function lightVehicle(tuk: boolean) {
  const model = new T.Group(),
    driver = new T.Group();
  const rubber = "#171b22",
    chrome = "#bccad0",
    paint = tuk ? "#f7b520" : "#df252d";
  function mesh(
    geo: T.BufferGeometry,
    x: number,
    y: number,
    z: number,
    color: string,
    group = model,
  ) {
    const piece = new T.Mesh(geo, new T.MeshStandardMaterial({ color }));
    piece.position.set(x, y - 0.635, z);
    group.add(piece);
    return piece;
  }
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    l: number,
    color: string,
    group = model,
  ) {
    return mesh(
      new RoundedBoxGeometry(w, h, l, 2, 0.05),
      x,
      y,
      z,
      color,
      group,
    );
  }
  function wheel(x: number, z: number) {
    for (const [radius, width, color] of [
      [0.32, 0.19, rubber],
      [0.216, 0.201, chrome],
      [0.135, 0.207, "#38414a"],
    ] as const)
      mesh(
        new T.CylinderGeometry(radius, radius, width, 22).rotateZ(Math.PI / 2),
        x,
        0.32,
        z,
        color,
      );
  }
  const front = tuk ? -1.04 : -0.73;
  wheel(0, front);
  box(0, 0.52, 0, tuk ? 1.26 : 0.32, 0.22, tuk ? 2.16 : 1.39, rubber);
  box(0, 0.75, 0.22, 0.52, 0.15, 0.78, rubber);
  box(0, 1.04, front + 0.23, 0.8, 0.075, 0.09, chrome);
  for (const s of [-1, 1]) {
    box(0.115 * s, 0.69, front + 0.105, 0.058, 0.82, 0.055, chrome).rotation.x =
      0.26;
    box(s * 0.19, 0.68, -0.06, 0.16, 0.46, 0.21, "#24334a", driver).rotation.x =
      -0.24;
    box(s * 0.19, 0.45, -0.03, 0.18, 0.13, 0.34, rubber, driver);
    box(s * 0.28, 1.11, -0.26, 0.13, 0.15, 0.58, "#168782", driver).rotation.x =
      -0.21;
  }
  box(0, 1.12, -0.025, 0.47, 0.59, 0.32, "#168782", driver).rotation.x = -0.15;
  mesh(
    new T.SphereGeometry(0.203, 14, 10),
    0,
    1.57,
    -0.1,
    tuk ? "#a66343" : rubber,
    driver,
  );
  box(0, 1.59, -0.259, 0.32, 0.13, 0.08, tuk ? "#392719" : "#526676", driver);
  if (tuk) {
    for (const s of [-1, 1]) {
      wheel(0.61 * s, 0.81);
      box(0.65 * s, 1.33, 0.98, 0.07, 1.22, 0.075, rubber);
      box(0.56 * s, 1.47, -0.74, 0.06, 0.98, 0.065, rubber).rotation.x = 0.21;
      box(0.63 * s, 0.86, 0.75, 0.1, 0.56, 1, paint);
      box(0.46 * s, 0.75, 1.23, 0.2, 0.17, 0.045, "#f53723");
    }
    box(0, 1.96, 0.21, 1.51, 0.19, 2.4, "#204842");
    box(0, 1.84, 0.22, 1.51, 0.09, 2.39, "#fff2c5");
    box(0, 0.87, 1.14, 1.31, 0.76, 0.14, paint);
    box(0, 1, 0.92, 1.14, 0.47, 0.21, "#573325");
    box(0, 0.83, 0.66, 1.09, 0.12, 0.55, "#764834");
    box(0, 0.87, -0.91, 1.12, 0.62, 0.22, paint);
    box(0, 1.78, -0.77, 1.14, 0.12, 0.07, chrome);
  } else {
    wheel(0, 0.74);
    box(0, 0.84, -0.32, 0.47, 0.31, 0.59, paint).rotation.x = -0.18;
    box(0, 0.82, 0.64, 0.4, 0.19, 0.5, paint).rotation.x = -0.18;
    box(0.22, 0.39, 0.61, 0.12, 0.16, 0.65, chrome);
    box(0, 0.86, 0.9, 0.29, 0.07, 0.07, "#ff3737");
  }
  mesh(
    new T.CylinderGeometry(0.13, 0.13, 0.13, 20).rotateX(Math.PI / 2),
    0,
    0.91,
    front - 0.05,
    "#fff5bf",
  );
  for (const group of [model, driver]) {
    const pieces = group.children.map((obj) => {
      const part = obj as T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>;
      part.updateMatrix();
      const g = part.geometry.index
        ? part.geometry.toNonIndexed()
        : part.geometry;
      g.applyMatrix4(part.matrix);
      const rgb = new Float32Array(g.getAttribute("position").count * 3);
      for (let i = 0; i < rgb.length; i += 3)
        part.material.color.toArray(rgb, i);
      g.setAttribute("color", new T.BufferAttribute(rgb, 3));
      g.setAttribute(
        "paint",
        new T.BufferAttribute(
          new Uint8Array(rgb.length / 3).fill(
            Number(part.material.color.equals(new T.Color(paint))),
          ),
          1,
        ),
      );
      part.material.dispose();
      return g;
    });
    group.clear();
    const shell = new T.Mesh(
      mergeGeometries(pieces),
      new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }),
    );
    shell.castShadow = true;
    group.add(shell);
  }
  driver.name = "driver";
  driver.visible = false;
  model.add(driver);
  return model;
}
