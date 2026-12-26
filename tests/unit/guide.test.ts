import { address } from "../../src/world/Home";
import { readFileSync, existsSync } from "node:fs";
import { expect, test } from "vitest";
import { places } from "../../src/ui/Guide";
import { network } from "../../src/systems/GPS";
import type { MapData } from "../../src/world/World";
const map: MapData = JSON.parse(
  readFileSync("public/maps/porto/manifest.json", "utf8"),
);
const routes = network(map.roads);
test.each(places)("Guia de Gaia até $name", ({ photo, point }) => {
  expect(existsSync("public/guia/" + photo + ".webp")).toBe(true);
  const path = routes.directions(map.spawn[1], point);
  expect(path).not.toBeNull();
  expect(path!.gap).toBeLessThan(15);
});
test("GPS da partida de Gaia até à Casa 17", () => {
  const path = routes.directions(map.spawn[1], address);
  expect(path).not.toBeNull();
  expect(path!.gap).toBeLessThan(5);
  expect(path!.meters).toBeGreaterThan(100);
});
