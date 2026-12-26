import { test, expect } from "@playwright/test";
test("Casa 17 · divisões, roupa e veículos próprios", async ({ page }) => {
  test.setTimeout(155000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      this.addEventListener(
        "playing",
        () => {
          if (this.src.includes("/efeitos/"))
            document.body.dataset.effect = this.src;
        },
        { once: true },
      );
      return play.call(this);
    };
  });
  await page.goto("/?inicio=casa");
  await page.locator("#play").click({ timeout: 50000 });
  const panel = page.locator("#housePanel");
  const press = (key: string) => page.keyboard.press(key);
  await expect(page.locator("#venue")).toContainText("Entrar em casa", {
    timeout: 10000,
  });
  await page.screenshot({ path: "docs/porta.png" });
  await press("k");
  await expect(page.locator("#destination")).toContainText("Casa 17");
  await press("m");
  await page.waitForTimeout(500);
  await page.screenshot({ path: "docs/mapa-casa.png" });
  await press("m");
  await press("x");
  await press("g");
  await expect(panel).toContainText("Sala");
  await page.screenshot({ path: "docs/casa.png" });
  async function walk(key: string, end: number) {
    await page.evaluate(
      async ({ key, end }) => {
        const el = document.querySelector<HTMLElement>("#housePanel")!;
        const axis = "ad".includes(key) ? "x" : "z";
        const code = "Key" + key.toUpperCase();
        window.dispatchEvent(new KeyboardEvent("keydown", { code }));
        const start = performance.now();
        while (
          (Number(el.dataset[axis]) - end) * ("aw".includes(key) ? -1 : 1) <
          0
        ) {
          if (key === "s" && el.dataset.action === "Mota") break;
          if (performance.now() - start > 6000)
            throw Error(key + " " + JSON.stringify(el.dataset));
          await new Promise(requestAnimationFrame);
        }
        window.dispatchEvent(new KeyboardEvent("keyup", { code }));
      },
      { key, end },
    );
  }
  async function use(action: string, text: string) {
    await expect(panel).toHaveAttribute("data-action", action);
    await press("e");
    await expect(panel).toContainText(text);
    if (action !== "Mudar de roupa")
      await expect(page.locator("body")).toHaveAttribute(
        "data-effect",
        new RegExp((action === "Urinar" ? "sanita" : "sumo") + ".wav$"),
      );
    await expect(panel).toContainText("E ·");
  }
  await walk("w", -3.25);
  await use("Urinar", "sanita");
  await walk("s", 0.83);
  await walk("a", -3.92);
  await walk("w", -3.25);
  await use("Beber sumo", "sumo");
  await walk("s", 0.83);
  await walk("d", 2.68);
  await walk("w", -3.25);
  await use("Mudar de roupa", "Conjunto");
  expect(
    await page.evaluate(() => localStorage.getItem("invicta.casaco")),
  ).toBe("1");
  await walk("s", 2.75);
  await expect(panel).toContainText("Coupé");
  await press("f");
  await expect(page.locator("#status")).toContainText("meu coupé");
  await expect(page.locator("#venue")).toContainText("Guardar");
  await press("g");
  await expect(panel).toContainText("Sala");
  await walk("w", 2.95);
  await walk("d", 2.66);
  await walk("w", 0.8);
  await walk("d", 6.55);
  await walk("s", 2.5);
  await expect(panel).toContainText("Mota");
  await press("f");
  await expect(page.locator("#status")).toContainText("minha mota");
  expect(errors).toEqual([]);
});
