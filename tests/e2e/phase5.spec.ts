import { test, expect } from "@playwright/test";
test("Café da Ribeira e atendimento ao balcão", async ({ page }) => {
  test.setTimeout(150000);
  await page.route("https://**", (route) => route.abort());
  await page.goto("/?inicio=ribeira");
  await page.locator("#play").click({ timeout: 75000 });
  await expect(page.locator("#venue")).toContainText("Café");
  await page.keyboard.press("g");
  const panel = page.locator("#interior");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await expect(panel).toContainText("Aproxime");
  await page.keyboard.down("w");
  await expect(async () => {
    await page.keyboard.press("Enter");
    await expect(panel).toContainText("Galão servido", { timeout: 800 });
  }).toPass({ timeout: 40000 });
  await page.keyboard.up("w");
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
});
