import { test, expect } from "@playwright/test";
test("Sé do Porto e referências opcionais", async ({ page }) => {
  test.setTimeout(120000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (e) => {
    if (e.text().includes("Shader Error")) errors.push(e.text());
  });
  expect(
    (await page.request.get("/data/imagery/catalog.sqlite")).status(),
  ).not.toBe(200);
  expect((await page.request.get("/__refs/catalog.sqlite")).status()).toBe(404);
  await page.goto("/?inicio=se&referencias");
  await page.locator("#play").click({ timeout: 50000 });
  await page.keyboard.press("p");
  await page.waitForTimeout(1400);
  if (await page.locator("#photo option").count()) {
    await page.screenshot({ path: "data/imagery/referencias.png" });
    await page.selectOption("#ortho", "512");
    if ((await page.locator("#feedback").innerText()) === "")
      await page.waitForTimeout(1600);
    await page.screenshot({ path: "data/imagery/ortofoto.png" });
    await page.selectOption("#ortho", "0");
    await page.click("#front");
  }
  await page.click("#hideRefs");
  await page.waitForTimeout(1200);
  await expect(page.locator("main")).toBeHidden();
  await page.screenshot({ path: "docs/se.png" });
  expect(errors).toEqual([]);
});
