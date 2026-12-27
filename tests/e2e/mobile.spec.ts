import { test, expect } from "@playwright/test";
test.use({
  hasTouch: true,
  viewport: { width: 812, height: 375 },
  deviceScaleFactor: 2,
});
test("Toque no mapa, condução, rádio e pausa", async ({ page }) => {
  test.setTimeout(180000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route("https://**", (r) => r.abort());
  await page.goto("/");
  await page.locator("#play").tap({ timeout: 80000 });
  const pad = page.locator("#touchPad");
  const tap = async (code: string) =>
    page.locator('[data-code="' + code + '"]').tap({ timeout: 16000 });
  await expect(pad).toHaveAttribute("data-mode", "foot", { timeout: 12000 });
  await page.screenshot({ path: "test-results/mobile-foot.png" });
  await page.locator("aside canvas").tap();
  await expect(pad).toHaveAttribute("data-mode", "map");
  await tap("KeyK");
  await expect(pad).toHaveAttribute("data-mode", "foot");
  await tap("KeyF");
  await expect(pad).toHaveAttribute("data-mode", "car", { timeout: 13000 });
  await page.screenshot({ path: "test-results/mobile-car.png" });
  await tap("KeyQ");
  await page.getByRole("button", { name: "Desligar", exact: true }).tap();
  await expect(pad).toBeVisible();
  const stick = (await page.locator("#stick").boundingBox())!;
  const x = stick.x + stick.width / 2;
  const y = stick.y + stick.height / 2;
  await page.evaluate(() => {
    const keys = new Set<string>();
    for (const type of ["keydown", "keyup"] as const)
      window.addEventListener(type, (e) => {
        if (type === "keydown") keys.add(e.code);
        else keys.delete(e.code);
        document.body.dataset.drive = [...keys].sort().join(",");
      });
  });
  const client = await page.context().newCDPSession(page);
  await client.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x, y: y + stick.height * 0.4 }],
  });
  await expect(page.locator("output")).not.toHaveText("0", { timeout: 17000 });
  const body = page.locator("body");
  await expect(body).toHaveAttribute("data-drive", "KeyS");
  await client.send("Input.dispatchTouchEvent", {
    type: "touchMove",
    touchPoints: [{ x: x + 28, y: y - 32 }],
  });
  await expect(body).toHaveAttribute("data-drive", "KeyD,KeyW");
  await client.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await expect(body).toHaveAttribute("data-drive", "");
  await tap("Escape");
  await expect(page.locator("#play")).toBeVisible();
  expect(errors).toEqual([]);
});

test("Casa 17 com joystick e saída da garagem", async ({ page }) => {
  test.setTimeout(155000);
  await page.route("https://**", (r) => r.abort());
  await page.goto("/?inicio=casa");
  await page.locator("#play").tap({ timeout: 80000 });
  const pad = page.locator("#touchPad");
  await page.locator('[data-code="KeyG"]').tap({ timeout: 18000 });
  await expect(pad).toHaveAttribute("data-mode", "home", { timeout: 12000 });
  const panel = page.locator("#housePanel");
  const stick = (await page.locator("#stick").boundingBox())!;
  const client = await page.context().newCDPSession(page);
  const move = async (x: number, y: number, axis: string, end: number) => {
    await client.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [
        { x: stick.x + stick.width * x, y: stick.y + stick.height * y },
      ],
    });
    await page.waitForFunction(
      ({ axis, end }) =>
        Number(document.getElementById("housePanel")!.dataset[axis]) *
          (axis === "x" ? 1 : -1) >=
        end,
      { axis, end },
      { timeout: 20000 },
    );
    await client.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
  };
  await move(0.5, 0.12, "z", -3);
  await move(0.88, 0.5, "x", 2.5);
  await expect(panel).toHaveAttribute("data-action", "Coupé");
  await page.locator('[data-code="KeyF"]').tap();
  await expect(page.locator("#status")).toContainText("meu coupé", {
    timeout: 12000,
  });
});
