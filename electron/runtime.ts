export const DEFAULT_WINDOW_SIZE = Object.freeze({ width: 1000, height: 900 });
export const MINIMUM_WINDOW_SIZE = Object.freeze({ width: 760, height: 680 });
export const APPLICATION_NAME = "\u6e38\u86c7";

const LOAD_FAILURE_TITLE = "\u6e38\u620f\u52a0\u8f7d\u5931\u8d25";
const LOAD_FAILURE_MESSAGE =
  "\u65e0\u6cd5\u52a0\u8f7d\u6e38\u86c7\uff0c\u8bf7\u91cd\u65b0\u542f\u52a8\u5e94\u7528\u3002\u82e5\u95ee\u9898\u6301\u7eed\u5b58\u5728\uff0c\u8bf7\u91cd\u65b0\u4e0b\u8f7d\u5b89\u88c5\u5305\u3002";

export interface WindowBounds {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface WindowState {
  readonly bounds: WindowBounds;
  readonly isMaximized: boolean;
}

export interface DisplayWorkArea extends WindowBounds {}

export type LoadTarget =
  | { readonly kind: "url"; readonly value: string }
  | { readonly kind: "file"; readonly value: string };

const GITHUB_ORIGIN = "https://github.com";
const REPOSITORY_PATH = "/3125004494/snake";
const RELEASES_PATH = `${REPOSITORY_PATH}/releases`;

export function selectLoadTarget(
  isPackaged: boolean,
  developmentUrl: string | undefined,
  productionIndexPath: string,
): LoadTarget {
  if (isPackaged) {
    return { kind: "file", value: productionIndexPath };
  }

  if (!developmentUrl) {
    throw new Error("Vite development server URL is required");
  }

  return { kind: "url", value: developmentUrl };
}

export function isAllowedExternalUrl(value: string): boolean {
  try {
    const url = new URL(value);
    if (url.origin !== GITHUB_ORIGIN || url.username || url.password) {
      return false;
    }

    return (
      url.pathname === REPOSITORY_PATH ||
      url.pathname === `${REPOSITORY_PATH}/` ||
      url.pathname === RELEASES_PATH ||
      url.pathname.startsWith(`${RELEASES_PATH}/`)
    );
  } catch {
    return false;
  }
}

export function readWindowState(serialized: string | null | undefined): WindowState | null {
  if (!serialized) {
    return null;
  }

  try {
    const value: unknown = JSON.parse(serialized);
    if (!isRecord(value) || !isRecord(value.bounds) || typeof value.isMaximized !== "boolean") {
      return null;
    }

    const { x, y, width, height } = value.bounds;
    if (
      !isFiniteNumber(x) ||
      !isFiniteNumber(y) ||
      !isFiniteNumber(width) ||
      !isFiniteNumber(height) ||
      width < MINIMUM_WINDOW_SIZE.width ||
      height < MINIMUM_WINDOW_SIZE.height
    ) {
      return null;
    }

    return {
      bounds: { x, y, width, height },
      isMaximized: value.isMaximized,
    };
  } catch {
    return null;
  }
}

export function centerBounds(
  workArea: DisplayWorkArea,
  size: Readonly<{ width: number; height: number }> = DEFAULT_WINDOW_SIZE,
): WindowBounds {
  const width = Math.min(size.width, workArea.width);
  const height = Math.min(size.height, workArea.height);

  return {
    x: Math.round(workArea.x + (workArea.width - width) / 2),
    y: Math.round(workArea.y + (workArea.height - height) / 2),
    width,
    height,
  };
}

export function restoreWindowState(
  serialized: string | null | undefined,
  displays: readonly DisplayWorkArea[],
): WindowState {
  const primaryWorkArea = displays[0] ?? {
    x: 0,
    y: 0,
    width: DEFAULT_WINDOW_SIZE.width,
    height: DEFAULT_WINDOW_SIZE.height,
  };
  const fallback: WindowState = {
    bounds: centerBounds(primaryWorkArea),
    isMaximized: false,
  };
  const saved = readWindowState(serialized);

  if (!saved || !displays.some((display) => contains(display, saved.bounds))) {
    return fallback;
  }

  return saved;
}

export function createErrorPageUrl(): string {
  const html = `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${APPLICATION_NAME}</title>
    <style>
      body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #eff7f1; color: #173d2a; font-family: "Microsoft YaHei", sans-serif; }
      main { max-width: 32rem; padding: 2rem; text-align: center; }
      h1 { margin: 0 0 1rem; font-size: 1.6rem; }
      p { margin: 0; line-height: 1.7; }
    </style>
  </head>
  <body><main><h1>${LOAD_FAILURE_TITLE}</h1><p>${LOAD_FAILURE_MESSAGE}</p></main></body>
</html>`;
  return `data:text/html;charset=UTF-8,${encodeURIComponent(html)}`;
}

function contains(display: DisplayWorkArea, bounds: WindowBounds): boolean {
  return (
    bounds.x >= display.x &&
    bounds.y >= display.y &&
    bounds.x + bounds.width <= display.x + display.width &&
    bounds.y + bounds.height <= display.y + display.height
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}
