import { test, expect } from "@playwright/test";
test("O jogador atravessa o acesso norte da ponte", async ({ page }) => {
  test.setTimeout(155000);
  await page.setViewportSize({ width: 720, height: 405 });
  await page.route("https://**", (r) => r.abort());
  await page.goto("/?inicio=acesso");
  await page.locator("#play").click({ timeout: 58000 });
  await page.waitForTimeout(1700);
  await page.screenshot({ path: "test-results/acesso.png" });
  await page.keyboard.down("Shift");
  await page.keyboard.down("w");
  await expect
    .poll(
      async () =>
        JSON.parse(
          (await page.locator("body > canvas").getAttribute("data-xyz"))!,
        ).z,
      { timeout: 85000 },
    )
    .toBeGreaterThan(551);
  await page.keyboard.up("w");
});
