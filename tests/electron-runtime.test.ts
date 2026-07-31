import { describe, expect, it } from "vitest";
import {
  APPLICATION_NAME,
  centerBounds,
  createErrorPageUrl,
  isAllowedExternalUrl,
  readWindowState,
  restoreWindowState,
  selectLoadTarget,
  type DisplayWorkArea,
} from "../electron/runtime";

const displays: DisplayWorkArea[] = [
  { x: 0, y: 0, width: 1920, height: 1080 },
  { x: 1920, y: 0, width: 1280, height: 1024 },
];

describe("desktop branding", () => {
  it("uses the intended Chinese application name", () => {
    expect(APPLICATION_NAME).toBe("\u6e38\u86c7");
  });

  it("renders the intended Chinese load failure message", () => {
    const html = decodeURIComponent(createErrorPageUrl().split(",", 2)[1]);

    expect(html).toContain("\u6e38\u620f\u52a0\u8f7d\u5931\u8d25");
    expect(html).toContain(
      "\u65e0\u6cd5\u52a0\u8f7d\u6e38\u86c7\uff0c\u8bf7\u91cd\u65b0\u542f\u52a8\u5e94\u7528\u3002\u82e5\u95ee\u9898\u6301\u7eed\u5b58\u5728\uff0c\u8bf7\u91cd\u65b0\u4e0b\u8f7d\u5b89\u88c5\u5305\u3002",
    );
  });
});

describe("Electron renderer target", () => {
  it("uses the Vite URL in development", () => {
    expect(selectLoadTarget(false, "http://127.0.0.1:5173", "C:\\app\\dist\\index.html")).toEqual({
      kind: "url",
      value: "http://127.0.0.1:5173",
    });
  });

  it("uses the packaged index even when a development URL is present", () => {
    expect(selectLoadTarget(true, "http://127.0.0.1:5173", "C:\\app\\dist\\index.html")).toEqual({
      kind: "file",
      value: "C:\\app\\dist\\index.html",
    });
  });

  it("rejects development startup without a Vite URL", () => {
    expect(() => selectLoadTarget(false, "", "C:\\app\\dist\\index.html")).toThrow(
      "Vite development server URL is required",
    );
  });
});

describe("GitHub external URL allowlist", () => {
  it.each([
    "https://github.com/3125004494/snake",
    "https://github.com/3125004494/snake/",
    "https://github.com/3125004494/snake/releases",
    "https://github.com/3125004494/snake/releases/tag/v1.0.0",
    "https://github.com/3125004494/snake/releases/latest?download=1",
  ])("allows %s", (url) => {
    expect(isAllowedExternalUrl(url)).toBe(true);
  });

  it.each([
    "http://github.com/3125004494/snake/releases",
    "https://www.github.com/3125004494/snake/releases",
    "https://github.com/3125004494/snake/issues",
    "https://github.com/3125004494/snake/pulls",
    "https://github.com/3125004494/snake-releases",
    "https://github.com/other/snake/releases",
    "javascript:alert(1)",
    "not a URL",
  ])("rejects %s", (url) => {
    expect(isAllowedExternalUrl(url)).toBe(false);
  });
});

describe("window state", () => {
  it("fits the default window inside a smaller usable display area", () => {
    expect(centerBounds({ x: 0, y: 0, width: 1366, height: 728 })).toEqual({
      x: 183,
      y: 0,
      width: 1000,
      height: 728,
    });
  });

  it("reads valid JSON state", () => {
    expect(
      readWindowState(
        JSON.stringify({
          bounds: { x: 120, y: 80, width: 1000, height: 900 },
          isMaximized: true,
        }),
      ),
    ).toEqual({
      bounds: { x: 120, y: 80, width: 1000, height: 900 },
      isMaximized: true,
    });
  });

  it.each([
    null,
    "",
    "not-json",
    JSON.stringify({ bounds: { x: 0, y: 0, width: 759, height: 680 }, isMaximized: false }),
    JSON.stringify({ bounds: { x: 0, y: 0, width: 1000, height: 900 }, isMaximized: "yes" }),
    JSON.stringify({ bounds: { x: Number.NaN, y: 0, width: 1000, height: 900 }, isMaximized: false }),
  ])("rejects invalid state %s", (value) => {
    expect(readWindowState(value)).toBeNull();
  });

  it("restores saved bounds and maximized state on a current display", () => {
    const restored = restoreWindowState(
      JSON.stringify({
        bounds: { x: 2050, y: 50, width: 900, height: 800 },
        isMaximized: true,
      }),
      displays,
    );

    expect(restored).toEqual({
      bounds: { x: 2050, y: 50, width: 900, height: 800 },
      isMaximized: true,
    });
  });

  it("centers the default window when saved bounds are outside current displays", () => {
    const restored = restoreWindowState(
      JSON.stringify({
        bounds: { x: 7000, y: 4000, width: 900, height: 800 },
        isMaximized: true,
      }),
      displays,
    );

    expect(restored).toEqual({
      bounds: centerBounds(displays[0], { width: 1000, height: 900 }),
      isMaximized: false,
    });
  });

  it("centers the default window when saved bounds are only partially visible", () => {
    const restored = restoreWindowState(
      JSON.stringify({
        bounds: { x: -999, y: 40, width: 1000, height: 900 },
        isMaximized: false,
      }),
      displays,
    );

    expect(restored).toEqual({
      bounds: centerBounds(displays[0], { width: 1000, height: 900 }),
      isMaximized: false,
    });
  });

  it("centers the default window when saved bounds exceed every display work area", () => {
    const restored = restoreWindowState(
      JSON.stringify({
        bounds: { x: 0, y: 0, width: 2400, height: 1200 },
        isMaximized: true,
      }),
      displays,
    );

    expect(restored).toEqual({
      bounds: centerBounds(displays[0], { width: 1000, height: 900 }),
      isMaximized: false,
    });
  });

  it("centers the default window when persisted state is missing", () => {
    expect(restoreWindowState(null, displays)).toEqual({
      bounds: centerBounds(displays[0], { width: 1000, height: 900 }),
      isMaximized: false,
    });
  });
});
