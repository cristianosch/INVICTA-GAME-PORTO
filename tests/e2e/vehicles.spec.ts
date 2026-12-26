import { test, expect } from "@playwright/test";
test("Conduzir a mota e o tuk-tuk em Gaia", async ({ page }) => {
  test.setTimeout(120000);
  await page.route("https://**", (route) => route.abort());
  await page.goto("/");
  await page.locator("#play").click({ timeout: 50000 });
  // Walk to the right of the orange coupé, then along the parked vehicles.
  await page.keyboard.down("w");
  await page.waitForFunction(
    () => !document.querySelector("#hint")!.textContent!.includes("Entrar"),
  );
  await page.keyboard.down("d");
  await page.waitForFunction(
    () => document.querySelector("#hint")!.textContent!.includes("Mota"),
    undefined,
    { timeout: 10000 },
  );
  await page.keyboard.up("d");
  await page.keyboard.up("w");
  await page.keyboard.press("f");
  await expect(page.locator("#status")).toHaveText("Mota");
  await expect(page.locator("#radio")).toBeVisible();
  await page.keyboard.press("q");
  await expect(page.locator("#tuner")).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await expect(page.locator("#tuner")).toBeHidden();
  await page.keyboard.down("w");
  await expect(page.locator("output")).not.toHaveText("0");
  await page.keyboard.up("w");
  await page.keyboard.down("Space");
  await expect(page.locator("#hint")).toContainText("Sair");
  await page.keyboard.up("Space");
  await page.screenshot({ path: "docs/mota.png" });
  await page.keyboard.press("f");
  await expect(page.locator("strong")).toBeHidden();
  await page.keyboard.down("w");
  await page.waitForFunction(
    () => document.querySelector("#hint")!.textContent!.includes("Tuk-tuk"),
    undefined,
    { timeout: 10000 },
  );
  await page.keyboard.up("w");
  await page.keyboard.press("f");
  await expect(page.locator("#status")).toHaveText("Tuk-tuk");
  await expect(page.locator("#radio")).toBeVisible();
  await page.keyboard.press("q");
  await expect(page.locator("#tuner")).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await expect(page.locator("#tuner")).toBeHidden();
  await page.keyboard.down("w");
  await expect(page.locator("output")).not.toHaveText("0");
  await page.keyboard.up("w");
  await page.screenshot({ path: "docs/tuktuk.png" });
  await page.keyboard.press("u");
  await expect(page.locator("#social")).toContainText("desatolado");
  await expect(page.locator("#status")).toHaveText("Tuk-tuk");
});
