import { test, expect } from "@playwright/test";
test("Conversar nos Clérigos a pé e no carro", async ({ page }) => {
  test.setTimeout(100000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (e) => {
    if (e.type() === "error") errors.push(e.text());
  });
  await page.goto("/?inicio=clerigos");
  await page.locator("#play").click({ timeout: 50000 });
  await expect(page.locator("#social")).toContainText("Conversar");
  await expect(page.locator("#clock")).toHaveAttribute("data-people", /^[1-9]/);
  await expect(page.locator("#clock")).toHaveAttribute(
    "data-vehicles",
    /^[1-9]/,
  );
  await page.keyboard.press("n");
  await page.waitForTimeout(1100);
  await page.screenshot({ path: "docs/clerigos.png" });
  await page.keyboard.press("e");
  await page.locator("#ask").click();
  await page.getByRole("button", { name: "São Bento" }).click();
  await expect(page.locator("#destination")).toContainText("São Bento");
  await page.keyboard.press("x");
  await page.keyboard.press("f");
  await expect(page.locator("strong")).toBeVisible();
  await page.keyboard.press("e");
  await page.locator("#say").click();
  await expect(page.locator("dialog")).toContainText("Boa viagem");
  await page.screenshot({ path: "docs/conversa.png" });
  await page.locator("#close").click();
  await page.keyboard.press("h");
  await expect(page.locator("#social")).toContainText("Acenaram");
  expect(errors).toEqual([]);
});
