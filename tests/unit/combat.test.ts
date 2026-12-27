import { expect, test } from "vitest";
import { Vector3 } from "three";
import { Impacts } from "../../src/physics/Impact";
test("O golpe forte derruba, o sangue desaparece e não há resposta no chão", () => {
  const hits = new Impacts();
  hits.strike(0, 8, new Vector3(), 0, -1, true, true);
  expect(hits.pose(8, new Vector3(), 0.16)?.blood).toBeGreaterThan(0);
  const fallen = hits.pose(8, new Vector3(), 0.96)!;
  expect(fallen.blood).toBe(0);
  expect(fallen.angle).toBeGreaterThan(1.45);
  expect(fallen.contact).toBe(false);
  hits.update(5.1);
  expect(hits.pose(8, new Vector3(), 5.1)).toBeUndefined();
});
test("A resposta do peão tem uma única janela de contacto", () => {
  const hits = new Impacts();
  hits.strike(0, 8, new Vector3(), 0, -1, false, true);
  expect(hits.pose(8, new Vector3(), 0.5)?.contact).toBe(false);
  expect(hits.pose(8, new Vector3(), 0.95)?.contact).toBe(true);
  expect(hits.pose(8, new Vector3(), 1)?.contact).toBe(false);
});
