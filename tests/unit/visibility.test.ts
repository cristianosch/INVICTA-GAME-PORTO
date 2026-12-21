import { test, expect } from "vitest";
import * as T from "three";
import { nearbyInstances } from "../../src/world/Visibility";
import { car } from "../../src/physics/Vehicle";
test("a seleção recupera as cores e posições ao regressar", () => {
  const m = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshBasicMaterial(),
    2,
  );
  for (let i = 0; i < 2; i++) {
    m.setMatrixAt(i, new T.Matrix4().makeTranslation(i * 100, 0, 0));
    m.setColorAt(i, new T.Color(i ? "blue" : "red"));
  }
  const update = nearbyInstances(m);
  update(100, 0, 30);
  expect(m.count).toBe(1);
  expect(m.instanceMatrix.array[12]).toBe(100);
  update(50, 0, 20);
  expect(m.visible).toBe(false);
  update(0, 0, 30);
  expect(m.visible).toBe(true);
  expect(m.instanceMatrix.array[12]).toBe(0);
  const color = new T.Color();
  m.getColorAt(0, color);
  expect(color.getHex()).toBe(0xff0000);
  update(0, 0, 120);
  expect(m.count).toBe(2);
});
test("carro agrupado conserva ambas as portas articuladas", () => {
  const model = car();
  expect(model.children).toHaveLength(3);
  for (const name of ["door1", "door-1"])
    expect(model.getObjectByName(name)?.children).toHaveLength(1);
});
