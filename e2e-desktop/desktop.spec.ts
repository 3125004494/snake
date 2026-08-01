import { expect, test, _electron as electron } from "@playwright/test";
import { existsSync } from "node:fs";
import path from "node:path";

const executablePath = path.resolve("release", "win-unpacked", "游蛇.exe");

test("packaged app loads the local game with the restricted desktop bridge", async () => {
  expect(existsSync(executablePath), `Missing packaged executable: ${executablePath}`).toBe(true);

  const electronApp = await electron.launch({ executablePath });
  const errors: string[] = [];
  electronApp.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });

  try {
    const window = await electronApp.firstWindow();
    window.on("pageerror", (error) => errors.push(error.message));
    window.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });

    await expect
      .poll(() =>
        electronApp.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]?.getTitle()),
      )
      .toBe("游蛇");
    await expect
      .poll(() =>
        electronApp.evaluate(({ BrowserWindow, screen }) => {
          const window = BrowserWindow.getAllWindows()[0];
          if (!window) return null;
          const bounds = window.getBounds();
          const fitsCurrentDisplay = screen.getAllDisplays().some(({ workArea }) =>
            bounds.x >= workArea.x &&
            bounds.y >= workArea.y &&
            bounds.x + bounds.width <= workArea.x + workArea.width &&
            bounds.y + bounds.height <= workArea.y + workArea.height,
          );
          return {
            fitsCurrentDisplay,
            minimumSize: window.getMinimumSize(),
          };
        }),
      )
      .toEqual({ fitsCurrentDisplay: true, minimumSize: [760, 680] });
    await expect
      .poll(async () => {
        return electronApp.evaluate(async ({ BrowserWindow }) => {
          const window = BrowserWindow.getAllWindows()[0];
          if (!window) return null;
          window.webContents.openDevTools();
          await new Promise((resolve) => setTimeout(resolve, 100));
          return window.webContents.isDevToolsOpened();
        });
      })
      .toBe(false);
    await expect(window.getByTestId("title-screen")).toBeVisible();
    await expect
      .poll(() => window.evaluate(() => window.youshe))
      .toEqual({ isDesktop: true, platform: "win32", appVersion: "1.0.0" });
    expect(
      await window.evaluate(() => ({
        extensible: Object.isExtensible(window.youshe),
        frozen: Object.isFrozen(window.youshe),
      })),
    ).toEqual({ extensible: false, frozen: true });
    expect(await window.evaluate(() => location.protocol)).toBe("file:");
    expect(errors).toEqual([]);
  } finally {
    await electronApp.close();
  }
});
