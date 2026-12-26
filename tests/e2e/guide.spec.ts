import { test, expect } from "@playwright/test";
test("Guia da cidade, destino e regresso ao carro", async ({ page }) => {
  test.setTimeout(150000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.locator("#play").click({ timeout: 50000 });
  await expect(page.locator("#hint")).toContainText("Entrar");
  await page.keyboard.press("i");
  const select = page.getByLabel("Escolher local");
  await expect(select.locator("option")).toHaveCount(7);
  for (let i = 0; i < 7; i++) {
    await select.selectOption(String(i));
    await page
      .locator(".guide img")
      .evaluate((img) => (img as HTMLImageElement).decode());
    await page.waitForTimeout(1000);
    await page.screenshot({ path: "docs/guia-" + i + ".png" });
  }
  await select.selectOption("1");
  await page.locator("#guideRoute").click();
  await expect(page.locator("#destination")).toContainText("Capela das Almas");
  await page.keyboard.press("f");
  await expect(page.locator("strong")).toBeVisible();
  await page.locator("#cityGuide").click();
  await page.keyboard.press("Escape");
  await expect(page.locator("strong")).toBeVisible();
  await page.keyboard.press("i");
  await expect(page.locator("dialog.guide")).toBeVisible();
  await page.keyboard.press("i");
  await expect(page.locator("dialog")).toBeHidden();
  expect(errors).toEqual([]);
});
