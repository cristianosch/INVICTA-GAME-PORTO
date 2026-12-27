import { test, expect } from "@playwright/test";
test("Diálogo falado e tomada de um veículo com F", async ({ page }) => {
  test.setTimeout(120000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  // A nona rota é uma patrulha. Mantê-la ao alcance da personagem.
  await page.route("**/traffic.json", async (route) => {
    const response = await route.fetch();
    const routes = await response.json();
    routes[8] = [
      [-119.65, 850.92],
      [-119.65, 850.62],
      [-119.65, 850.92],
    ];
    await route.fulfill({ response, json: routes });
  });
  await page.route("**/districts.json", async (route) => {
    const response = await route.fetch();
    const data = await response.json();
    data.walks.push([
      [-116.82, 850.59],
      [-116.76, 850.58],
    ]);
    await route.fulfill({ response, json: data });
  });
  await page.addInitScript(() => {
    const original = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      this.addEventListener(
        "playing",
        () => {
          if (this.src.includes("/falas/jogador-"))
            document.body.dataset.playerClip = this.src;
          if (this.src.includes("/falas/"))
            document.body.dataset.clip = this.src;
        },
        { once: true },
      );
      return original.call(this);
    };
  });
  await page.goto("/");
  await page.locator("#play").click({ timeout: 50000 });
  await expect(page.locator("#hint")).toContainText("Retirar condutor", {
    timeout: 12000,
  });
  await page.keyboard.press("e");
  await expect(page.locator("body")).toHaveAttribute(
    "data-clip",
    /falas\/\d-[mf]3.mp3/,
  );
  await page.locator("#ask").click();
  await expect(page.locator("body")).toHaveAttribute(
    "data-clip",
    /falas\/10-[mf]3.mp3/,
  );
  await expect(page.locator("body")).toHaveAttribute(
    "data-player-clip",
    /jogador-ask\.mp3/,
  );
  await page.locator("#close").click();
  await page.mouse.click(600, 380, { button: "right" });
  await expect(page.locator("#social")).toContainText("Acertaste", {
    timeout: 8000,
  });
  await expect(page.locator("#social")).not.toContainText("Soco", {
    timeout: 8000,
  });
  await page.mouse.click(600, 380);
  await expect(page.locator("#social")).toContainText("Soco", {
    timeout: 8000,
  });
  await page.keyboard.press("f");
  await expect(page.locator("strong")).toBeVisible();
  await expect(page.locator("#social")).toContainText("condutor");
  await expect(page.locator("#hint")).toContainText("Ligar sirene");
  await page.keyboard.press("l");
  await expect(page.locator("#hint")).toContainText("Desligar sirene");
  await page.keyboard.press("l");
  await expect(page.locator("#hint")).toContainText("Ligar sirene");
  await page.keyboard.press("f");
  await expect(page.locator("strong")).toBeHidden();
  await page.keyboard.press("r");
  await expect(page.locator("#hint")).toContainText("Retirar condutor", {
    timeout: 12000,
  });
  expect(errors).toEqual([]);
});
