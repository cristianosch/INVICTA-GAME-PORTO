import { expect, test } from "vitest";
import { Mesh } from "three";
import { lightVehicle } from "../../src/physics/LightVehicle";

test.each([true, false])(
  "A pintura dos veículos leves exclui pneus e condutor (tuk = %s)",
  (tuk) => {
    const model = lightVehicle(tuk);
    const shell = model.children[0] as Mesh;
    const mask = shell.geometry.getAttribute("paint");
    expect(mask.count).toBe(shell.geometry.getAttribute("color").count);
    expect(mask.array).toContain(1);
    expect(mask.array).toContain(0);
    const driver = model.getObjectByName("driver")!.children[0] as Mesh;
    expect(driver.geometry.getAttribute("paint").array).not.toContain(1);
  },
);
