import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
  await page.reload();
});

test("starts, pauses, resumes, and returns to title", async ({ page }) => {
  await expect(page.getByTestId("title-screen")).toBeVisible();
  await page.getByTestId("start-button").click();
  await expect(page.getByTestId("title-screen")).toBeHidden();
  await page.keyboard.press("p");
  await expect(page.getByTestId("pause-screen")).toBeVisible();
  await page.getByTestId("pause-screen").getByRole("button", { name: "继续游戏" }).click();
  await expect(page.getByTestId("pause-screen")).toBeHidden();
  await page.getByRole("button", { name: "暂停游戏" }).click();
  await page.getByRole("button", { name: "返回标题" }).click();
  await expect(page.getByTestId("title-screen")).toBeVisible();
});

test("keyboard input dismisses onboarding and persists the flag", async ({ page }) => {
  await page.getByTestId("start-button").click();
  await expect(page.getByTestId("control-hint")).toBeVisible();
  await page.keyboard.press("ArrowUp");
  await expect(page.getByTestId("control-hint")).toBeHidden();
  await expect.poll(() => page.evaluate(() => localStorage.getItem("snake-seen-controls"))).toBe("true");
});

test("mute state persists", async ({ page }) => {
  const mute = page.getByTestId("mute-button");
  await mute.click();
  await expect.poll(() => page.evaluate(() => localStorage.getItem("snake-muted"))).toBe("true");
  await page.reload();
  await expect(page.getByRole("button", { name: "开启声音" })).toBeVisible();
});

test("game over can restart and high score persists", async ({ page }) => {
  await page.getByTestId("start-button").click();
  await page.keyboard.press("ArrowUp");
  await expect(page.getByTestId("gameover-screen")).toBeVisible({ timeout: 8_000 });
  await page.getByTestId("restart-button").click();
  await expect(page.getByTestId("gameover-screen")).toBeHidden();

  await page.evaluate(() => localStorage.setItem("snake-high-score", "120"));
  await page.reload();
  await expect(page.getByTestId("high-score")).toHaveText("120");
});

test("direction controls work on mobile", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.includes("mobile"), "Mobile-only control check");
  await page.getByTestId("start-button").click();
  await page.getByRole("button", { name: "向上" }).click();
  await expect(page.getByTestId("control-hint")).toBeHidden();
});

test("swipe input works on mobile", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.includes("mobile"), "Mobile-only swipe check");
  await page.getByTestId("start-button").click();
  const playfield = page.getByTestId("playfield");
  await playfield.dispatchEvent("pointerdown", { clientX: 210, clientY: 420 });
  await playfield.dispatchEvent("pointerup", { clientX: 210, clientY: 330 });
  await expect(page.getByTestId("control-hint")).toBeHidden();
  await expect.poll(() => page.evaluate(() => localStorage.getItem("snake-seen-controls"))).toBe("true");
});

test("playfield and HUD fit the viewport", async ({ page }) => {
  const hud = await page.getByTestId("hud").boundingBox();
  const playfield = await page.getByTestId("playfield").boundingBox();
  const viewport = page.viewportSize();
  expect(hud).not.toBeNull();
  expect(playfield).not.toBeNull();
  expect(viewport).not.toBeNull();
  expect(playfield!.x).toBeGreaterThanOrEqual(0);
  expect(playfield!.y).toBeGreaterThanOrEqual(hud!.y + hud!.height - 1);
  expect(playfield!.x + playfield!.width).toBeLessThanOrEqual(viewport!.width + 1);
  expect(playfield!.y + playfield!.height).toBeLessThanOrEqual(viewport!.height + 1);
});

test("representative states render without browser errors", async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });

  await page.getByTestId("start-button").click();
  await page.keyboard.press("ArrowUp");
  await page.waitForTimeout(350);
  await page.screenshot({ path: testInfo.outputPath("gameplay.png"), fullPage: true });
  expect(errors).toEqual([]);
});
