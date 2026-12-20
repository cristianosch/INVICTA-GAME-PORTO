import { test, expect } from "@playwright/test";
test("condução no Porto", async ({ page }) => {
  test.setTimeout(120000);
  const errors: string[] = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e);
  });
  page.on("console", (e) => {
    if (e.type() === "error") errors.push(e.text());
    console.log(e.text().slice(0, 200));
  });
  await page.goto("/");
  await page.locator("#play").waitFor({ timeout: 45000 });
  await page.screenshot({ path: "docs/menu.png" });
  await page.locator("#play").click();
  await page.keyboard.press("F3");
  await page.keyboard.down("w");
  await expect(page.locator("output")).not.toHaveText("0", { timeout: 15000 });
  await page.waitForTimeout(3000);
  console.log(await page.locator("pre").textContent());
  await page.keyboard.up("w");
  await page.screenshot({ path: "docs/porto.png" });
  await page.setViewportSize({ width: 850, height: 600 });
  await expect(page.locator("body>canvas")).toHaveCSS("width", "850px");
  await page.keyboard.press("Escape");
  await expect(page.locator("main")).toBeVisible();
  expect(errors).toEqual([]);
});
