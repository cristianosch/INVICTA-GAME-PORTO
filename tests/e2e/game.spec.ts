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
  await expect(page.locator("#hint")).toContainText("Entrar");
  await page.screenshot({ path: "docs/player.png" });
  await expect(page.locator("#clock")).toHaveAttribute(
    "data-vehicles",
    /^[1-9]/,
  );
  await page.keyboard.press("n");
  await expect(page.locator("#clock")).toContainText("22:");
  await page.keyboard.press("v");
  await expect(page.locator("#clock")).toContainText("Sem som");
  await page.screenshot({ path: "docs/night.png" });
  await page.keyboard.press("n");
  await page.keyboard.press("v");
  await expect(page.locator("#clock")).toContainText("10:");
  await page.keyboard.press("m");
  await expect(page.locator("aside canvas")).toHaveClass("large");
  await page.screenshot({ path: "docs/map.png" });
  const bounds = await page.locator("aside canvas").boundingBox();
  await page.mouse.click(
    bounds!.x + bounds!.width * 0.43,
    bounds!.y + bounds!.height * 0.38,
  );
  await expect(page.locator("aside canvas")).not.toHaveAttribute(
    "data-route",
    "0",
  );
  await page.screenshot({ path: "docs/gps.png" });
  await page.keyboard.press("m");
  await page.keyboard.press("Space");
  await expect(page.locator("#status")).toHaveText("No ar");
  await expect(page.locator("#hint")).toContainText("Entrar");
  await page.keyboard.press("f");
  await expect(page.locator("strong")).toBeVisible();
  await page.keyboard.press("F3");
  await page.keyboard.down("w");
  await expect(page.locator("output")).not.toHaveText("0", { timeout: 15000 });
  await page.waitForTimeout(3000);
  console.log(await page.locator("pre").textContent());
  await page.keyboard.up("w");
  await page.screenshot({ path: "docs/porto.png" });
  await page.keyboard.down("Space");
  await expect(page.locator("#hint")).toContainText("Sair", { timeout: 15000 });
  await page.keyboard.up("Space");
  await page.keyboard.press("f");
  await expect(page.locator("strong")).toBeHidden();
  await page.keyboard.down("Shift");
  await page.keyboard.down("w");
  await expect(page.locator("#status")).toHaveText("A correr");
  await page.keyboard.up("w");
  await page.keyboard.up("Shift");
  await page.keyboard.press("r");
  await expect(page.locator("#hint")).toContainText("Entrar");
  await page.keyboard.down("w");
  await expect(page.locator("#status")).toHaveText("A caminhar");
  await page.keyboard.down("Shift");
  await expect(page.locator("#hint")).toContainText("Correr");
  // Sample each frame so a runner cannot cross the door between polls.
  await page.waitForFunction(
    () => document.querySelector("#hint")?.textContent?.includes("Entrar"),
    undefined,
    { polling: "raf", timeout: 20000 },
  );
  await page.keyboard.up("w");
  await page.keyboard.up("Shift");
  await expect(page.locator("#hint")).toContainText("Entrar");
  await page.keyboard.press("f");
  await expect(page.locator("#status")).toHaveText("Coupé azul");
  await page.keyboard.press("n");
  await expect(page.locator("#clock")).toContainText("22:");
  await page.screenshot({ path: "docs/headlights.png" });
  await page.keyboard.press("u");
  await expect(page.locator("#social")).toContainText("desatolado");
  await expect(page.locator("#status")).toHaveText("Coupé azul");
  await expect(page.locator("aside canvas")).not.toHaveAttribute(
    "data-route",
    "0",
  );
  await page.setViewportSize({ width: 850, height: 600 });
  await expect(page.locator("body>canvas")).toHaveCSS("width", "850px");
  await page.keyboard.press("Escape");
  await expect(page.locator("main")).toBeVisible();
  expect(errors).toEqual([]);
});
