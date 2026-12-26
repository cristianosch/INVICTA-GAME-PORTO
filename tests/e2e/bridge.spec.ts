import { test, expect } from "@playwright/test";
test("Ponte D. Luís I e Douro", async ({ page }) => {
  test.setTimeout(120000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (e) => {
    if (e.type() === "error") errors.push(e.text());
  });
  await page.goto("/?inicio=ponte");
  await page.locator("#play").waitFor({ timeout: 50000 });
  await page.locator("#play").click();
  await expect(page.locator("#hint")).toContainText("Entrar");
  await page.waitForTimeout(1400);
  await page.screenshot({ path: "docs/tabuleiro.png" });
  await page.keyboard.press("b");
  await page.waitForTimeout(1000);
  await page.screenshot({ path: "docs/ponte.png" });
  await page.keyboard.press("n");
  await expect(page.locator("#clock")).toContainText("22:");
  await page.screenshot({ path: "docs/ponte-noite.png" });
  expect(errors).toEqual([]);
});
