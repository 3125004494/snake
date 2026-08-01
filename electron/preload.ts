import { contextBridge, ipcRenderer } from "electron";

interface YouSheDesktopInfo {
  readonly isDesktop: true;
  readonly platform: "win32";
  readonly appVersion: string;
}

const youshe: YouSheDesktopInfo = Object.freeze({
  isDesktop: true,
  platform: "win32",
  appVersion: ipcRenderer.sendSync("youshe:get-app-version") as string,
});

contextBridge.exposeInMainWorld("youshe", youshe);
