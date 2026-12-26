import { test, expect } from "@playwright/test";
test("Esplanada · sentar, permanecer sentado e levantar", async ({ page }) => {
  test.setTimeout(90000);
  // Position one terrace next to the standard spawn for a deterministic approach.
  await page.route("**/manifest.json", async (route) => {
    const response = await route.fetch(),
      map = await response.json();
    map.roads.push({
      name: "Avenida de Diogo Leite",
      w: 6,
      p: [
        [-124.55, 844.08],
        [-104.55, 844.08],
      ],
    });
    await route.fulfill({ response, json: map });
  });
  await page.goto("/");
  await page.locator("#play").click({ timeout: 50000 });
  const hint = page.locator("#hint");
  await expect(hint).toContainText("Sentar");
  await page.keyboard.press("t");
  await expect(page.locator("#status")).toHaveText("Sentado");
  await page.keyboard.press("f");
  await expect(hint).toContainText("Levantar");
  await page.waitForTimeout(1000);
  await page.screenshot({ path: "docs/sentado.png" });
  await page.keyboard.press("t");
  await expect(page.locator("#status")).toHaveText("A pé");
});
