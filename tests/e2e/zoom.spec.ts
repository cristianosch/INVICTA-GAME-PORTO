import { test, expect } from "@playwright/test";
test("Zoom à porta da Casa 17", async ({ page }) => {
  test.setTimeout(110000);
  await page.goto("/?inicio=casa");
  await page.locator("#play").click({ timeout: 50000 });
  for (const delta of [1500, -1500, 1500]) {
    await page.mouse.wheel(0, delta);
    const samples = await page.evaluate(async () => {
      const values = [];
      for (let i = 0; i < 17; i++) {
        await new Promise(requestAnimationFrame);
        values.push(
          Number(
            document.querySelector<HTMLCanvasElement>("body > canvas")!.dataset
              .boom,
          ),
        );
      }
      return values.slice(-5);
    });
    expect(Math.max(...samples) - Math.min(...samples)).toBeLessThan(0.035);
  }
});
test("Cais da Ribeira", async ({ page }) => {
  await page.goto("/?inicio=ribeira");
  await page.locator("#play").click({ timeout: 25000 });
  await page.waitForTimeout(1800);
  await page.screenshot({ path: "docs/ribeira.png" });
});
