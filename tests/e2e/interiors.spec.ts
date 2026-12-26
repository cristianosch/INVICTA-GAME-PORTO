import { test, expect } from "@playwright/test";
test("Loja, garagem e GPS de Gaia", async ({ page }) => {
  test.setTimeout(120000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.locator("#play").click({ timeout: 50000 });
  await expect(page.locator("#venue")).toContainText("Loja");
  for (const [key, place] of [
    ["casaco", "Fio do Douro"],
    ["laranja", "Oficina"],
  ]) {
    await page.keyboard.press("g");
    await expect(page.locator("#interior")).toContainText(place);
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    await expect(page.locator("#interior")).toContainText("Guardado");
    await page.waitForTimeout(800);
    await page.screenshot({ path: "docs/" + key + ".png" });
    await page.keyboard.press("Escape");
    await expect(page.locator("#interior")).toBeHidden();
    expect(
      await page.evaluate((k) => localStorage.getItem("invicta." + k), key),
    ).toBe("1");
    if (key === "casaco") {
      await page.keyboard.press("f");
      await expect(page.locator("#venue")).toContainText("Oficina");
    }
  }
  await page.keyboard.press("j");
  await expect(page.locator("#destination")).not.toBeEmpty();
  expect(errors).toEqual([]);
});
