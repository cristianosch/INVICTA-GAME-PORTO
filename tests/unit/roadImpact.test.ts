import { test, expect } from "vitest";
import { bridgeAccess, roadImpact } from "../../src/physics/RoadImpact";
import type { Point } from "../../src/world/World";
test("O acesso à ponte deixa livre a via e conserva a guarda da marginal", () => {
  const span: Point[] = [
    [109.26, 549.5],
    [149.62, 723.67],
  ];
  expect(bridgeAccess(span, 106, 537)).toBe(true);
  expect(bridgeAccess(span, 124, 537)).toBe(false);
});
test("O toque leve não derruba o condutor", () => {
  expect(roadImpact(1.7).fall).toBe(false);
  expect(roadImpact(7).fall).toBe(true);
});
