import {
  app,
  BrowserWindow,
  ipcMain,
  Menu,
  screen,
  session,
  shell,
  type Event,
} from "electron";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import {
  APPLICATION_NAME,
  createErrorPageUrl,
  isAllowedExternalUrl,
  MINIMUM_WINDOW_SIZE,
  restoreWindowState,
  selectLoadTarget,
  type WindowState,
} from "./runtime.js";

const WINDOW_STATE_FILE = "window-state.json";
const ERROR_PAGE_URL = createErrorPageUrl();

let mainWindow: BrowserWindow | null = null;

app.setName(APPLICATION_NAME);
ipcMain.on("youshe:get-app-version", (event) => {
  event.returnValue = app.getVersion();
});

const hasSingleInstanceLock = app.requestSingleInstanceLock();

if (!hasSingleInstanceLock) {
  app.quit();
} else {
  app.on("second-instance", focusMainWindow);
  app.whenReady().then(() => {
    createMainWindow();

    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createMainWindow();
      } else {
        focusMainWindow();
      }
    });
  });

  app.on("window-all-closed", () => {
    app.quit();
  });
}

function createMainWindow(): BrowserWindow {
  configureSessionSecurity();
  Menu.setApplicationMenu(null);

  const primaryDisplay = screen.getPrimaryDisplay();
  const displayWorkAreas = [
    primaryDisplay.workArea,
    ...screen
      .getAllDisplays()
      .filter(({ id }) => id !== primaryDisplay.id)
      .map(({ workArea }) => workArea),
  ];
  const windowState = restoreWindowState(readPersistedWindowState(), displayWorkAreas);
  const window = new BrowserWindow({
    ...windowState.bounds,
    minWidth: MINIMUM_WINDOW_SIZE.width,
    minHeight: MINIMUM_WINDOW_SIZE.height,
    title: APPLICATION_NAME,
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      webviewTag: false,
      devTools: !app.isPackaged,
    },
  });

  mainWindow = window;
  window.setMenuBarVisibility(false);
  installNavigationGuards(window);

  window.once("ready-to-show", () => {
    if (windowState.isMaximized) {
      window.maximize();
    }
    window.show();
  });
  window.on("close", () => persistWindowState(window));
  window.on("closed", () => {
    if (mainWindow === window) {
      mainWindow = null;
    }
  });

  const target = selectLoadTarget(
    app.isPackaged,
    process.env.VITE_DEV_SERVER_URL,
    path.join(__dirname, "../dist/index.html"),
  );
  if (target.kind === "url") {
    window.loadURL(target.value).catch(() => undefined);
  } else {
    window.loadFile(target.value).catch(() => undefined);
  }

  return window;
}

function configureSessionSecurity(): void {
  session.defaultSession.setPermissionCheckHandler(() => false);
  session.defaultSession.setPermissionRequestHandler((_webContents, _permission, callback) => {
    callback(false);
  });
}

function installNavigationGuards(window: BrowserWindow): void {
  const openAllowedExternalUrl = (url: string): void => {
    if (isAllowedExternalUrl(url)) {
      shell.openExternal(url).catch(() => undefined);
    }
  };

  window.webContents.setWindowOpenHandler(({ url }) => {
    openAllowedExternalUrl(url);
    return { action: "deny" };
  });

  window.on("page-title-updated", (event) => {
    event.preventDefault();
    window.setTitle(APPLICATION_NAME);
  });

  const preventNavigation = (event: Event, url: string): void => {
    event.preventDefault();
    openAllowedExternalUrl(url);
  };
  window.webContents.on("will-navigate", preventNavigation);
  window.webContents.on("will-redirect", preventNavigation);

  window.webContents.on(
    "did-fail-load",
    (_event, errorCode, _errorDescription, validatedUrl, isMainFrame) => {
      if (isMainFrame && errorCode !== -3 && validatedUrl !== ERROR_PAGE_URL) {
        window.loadURL(ERROR_PAGE_URL).catch(() => undefined);
      }
    },
  );

  if (app.isPackaged) {
    window.webContents.on("devtools-opened", () => window.webContents.closeDevTools());
  }
}

function readPersistedWindowState(): string | null {
  try {
    return readFileSync(getWindowStatePath(), "utf8");
  } catch {
    return null;
  }
}

function persistWindowState(window: BrowserWindow): void {
  const state: WindowState = {
    bounds: window.getNormalBounds(),
    isMaximized: window.isMaximized(),
  };

  try {
    writeFileSync(getWindowStatePath(), JSON.stringify(state), "utf8");
  } catch {
    // A read-only profile must not prevent the application from closing.
  }
}

function getWindowStatePath(): string {
  return path.join(app.getPath("userData"), WINDOW_STATE_FILE);
}

function focusMainWindow(): void {
  if (!mainWindow || mainWindow.isDestroyed()) {
    return;
  }
  if (mainWindow.isMinimized()) {
    mainWindow.restore();
  }
  mainWindow.show();
  mainWindow.focus();
}
