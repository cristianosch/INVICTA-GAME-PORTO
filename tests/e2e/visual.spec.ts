import { test, expect } from "@playwright/test";
test("Vista da rua e do coupé", async ({ page }) => {
  test.setTimeout(110000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.text().includes("Shader Error")) errors.push(m.text());
  });
  await page.route("https://**", (r) => r.abort());
  await page.goto("/");
  await page.locator("#play").click({ timeout: 60000 });
  console.log(
    await page.evaluate(() =>
      performance
        .getEntriesByType("resource")
        .reduce((n, r) => n + (r as PerformanceResourceTiming).transferSize, 0),
    ),
  );
  for (const name of ["rua", "coupe"]) {
    if (name === "coupe") await page.keyboard.press("f");
    if (name === "coupe") {
      await expect(page.locator("#status")).toContainText("Coupé");
      await page.evaluate(async () => {
        for (let i = 0; i < 9; i++) await new Promise(requestAnimationFrame);
      });
    }
    await page.waitForTimeout(900);
    await page.screenshot({ path: "docs/" + name + ".png" });
  }
  await page.keyboard.press("n");
  await expect(page.locator("#clock")).toContainText("22:");
  await page.screenshot({ path: "docs/avenida-noite.png" });
  expect(errors).toEqual([]);
});
