interface YouSheDesktopInfo {
  readonly isDesktop: true;
  readonly platform: "win32";
  readonly appVersion: string;
}

interface Window {
  readonly youshe?: YouSheDesktopInfo;
}
