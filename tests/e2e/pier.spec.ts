import { test, expect } from "@playwright/test";
test("Rampa, embarque e navegação", async ({ page }) => {
  test.setTimeout(170000);
  await page.route("https://**", (route) => route.abort());
  await page.setViewportSize({ width: 480, height: 300 });
  await page.goto("/?inicio=pontao");
  await page.locator("#play").click({ timeout: 45000 });
  await page.keyboard.down("Shift");
  await page.keyboard.down("w");
  await expect(page.locator("#hint")).toContainText("Embarcar", {
    timeout: 85000,
  });
  await page.keyboard.up("w");
  await page.keyboard.up("Shift");
  const position = async () =>
    JSON.parse((await page.locator("body > canvas").getAttribute("data-xyz"))!);
  expect((await position()).y).toBeLessThan(1.25);
  await page.keyboard.press("f");
  await expect(page.locator("#hint")).toContainText("Ligar motor");
  await page.keyboard.press("q");
  await expect(page.locator("#tuner")).toBeVisible();
  await page.keyboard.press("q");
  await expect(page.locator("#tuner")).toBeHidden();
  await page.keyboard.press("Space");
  await expect(page.locator("#status")).toHaveText("Rabelo 2", {
    timeout: 12000,
  });
  await page.keyboard.press("g");
  await page.keyboard.down("w");
  await expect
    .poll(async () => (await position()).x, { timeout: 15000 })
    .toBeLessThan(44);
  await page.screenshot({ path: "test-results/barco.png" });
  await page.keyboard.up("w");
  await page.keyboard.press("u");
  await page.keyboard.press("f");
  await expect(page.locator("#hint")).toContainText("Embarcar");
});
