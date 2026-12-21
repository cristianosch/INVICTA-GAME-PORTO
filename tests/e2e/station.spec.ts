import { test, expect } from "@playwright/test";
test("Estação de São Bento", async ({ page }) => {
  test.setTimeout(80000);
  await page.goto("/?inicio=bento");
  await page.locator("#play").waitFor({ timeout: 50000 });
  await page.screenshot({ path: "docs/bento.png" });
  await page.locator("#play").click();
  await expect(page.locator("#hint")).toContainText("Entrar");
  await expect(page.locator("#street")).toContainText("Almeida Garrett");
});
