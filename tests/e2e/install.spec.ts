import { test, expect } from "@playwright/test";

test("Instalação pelo menu e instruções alternativas", async ({ page }) => {
  await page.goto("/", {waitUntil:"domcontentloaded"});
  const button = page.locator("#install");
  await page.evaluate(() => {
    window.dispatchEvent(Object.assign(new Event("beforeinstallprompt"), {
      prompt: async () => { document.body.dataset.prompted = "yes"; }
    }));
  });
  await button.click();
  await expect(page.locator("body")).toHaveAttribute("data-prompted","yes");
  await button.click();
  await expect(page.locator("#installHelp")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("#installHelp")).toBeHidden();
  await page.evaluate(() => window.dispatchEvent(new Event("appinstalled")));
  await expect(button).toBeHidden();
});

test("Oculta a instalação quando já abriu como aplicação", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "standalone", { value: true });
  });
  await page.goto("/", {waitUntil:"domcontentloaded"});
  await expect(page.locator("#install")).toHaveJSProperty("hidden",true);
});
